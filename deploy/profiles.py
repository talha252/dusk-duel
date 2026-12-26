"""Account preferences, inventory and verified match receipts for same-origin cloud saves."""
import asyncio
from contextlib import asynccontextmanager, closing
import functools
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import time

from aiohttp import web

if __package__:
    from .judge import page
else:
    from judge import page

LIFETIME = 30 * 86400
HANDLE = re.compile(r"[A-Za-z0-9_-]{3,24}")
LIMIT = 999_999_999
QUEUE = 8
# Older and newer copies of the game share these saves, so never require an exact number of fighters.
FEWEST, MOST = 8, 99
WELCOME = 300  # Coins of a new player.
WIN, PLAYED, CAST, CASTS = 30, 60, 5, 6  # XP of a result, the same as earnCareer() in progress.js.
OWNER = """SELECT players.* FROM sessions JOIN players ON players.id=sessions.player
           WHERE sessions.id=? AND expires>?"""


def valid_looks(looks):
    """What someone owns and what each fighter wears. The page knows the goods, the server only their form."""
    def name(x):
        return isinstance(x, str) and re.fullmatch("[a-z0-9-]{1,30}", x)

    if not isinstance(looks, dict) or set(looks) != {"owned", "worn"}:
        return False
    owned, worn = looks["owned"], looks["worn"]
    if not isinstance(owned, list) or len(owned) > 512 or not all(map(name, owned)):
        return False
    return isinstance(worn, list) and len(worn) <= MOST and all(
        isinstance(one, dict) and len(one) <= 12 and all(name(slot) and name(item) for slot, item in one.items())
        for one in worn)


def valid_save(save):
    def number(n, cap=LIMIT):
        return type(n) is int and 0 <= n <= cap

    def triple(data, cap):
        return isinstance(data, list) and len(data) == 3 and all(number(x, cap) for x in data)

    # A page from before the market sends no looks.
    if not isinstance(save, dict) or set(save) - {"looks"} != {"career", "lessons", "best"}:
        return False
    if "looks" in save and not valid_looks(save["looks"]):
        return False
    lessons = save["lessons"]
    if not number(save["best"]) or not isinstance(lessons, list) or len(lessons) > 512:
        return False
    if any(not isinstance(x, str) or not re.fullmatch("[a-z0-9-]{1,60}", x) for x in lessons):
        return False
    career = save["career"]
    if not isinstance(career, dict) or set(career) != {"v", "fighters"} or type(career["v"]) is not int or career["v"] != 1:
        return False
    fighters = career["fighters"]
    if not isinstance(fighters, list) or not FEWEST <= len(fighters) <= MOST:
        return False
    for f in fighters:
        if not isinstance(f, dict) or set(f) != {"xp", "wins", "matches", "uses", "gear", "paths"}:
            return False
        if not (number(f["xp"]) and number(f["matches"]) and number(f["wins"], f["matches"])
                and triple(f["uses"], LIMIT) and triple(f["gear"], 3) and triple(f["paths"], 1)):
            return False
    return True


@functools.lru_cache(maxsize=1)
def catalog(path, changed):
    # Slot, id, price, fun. The same packed page supplies the referee and the market.
    pattern = r"\bslot:'([a-z]+)',id:'([a-z0-9-]+)',([^{}\n]*?)\bprice:(\d+)"
    return {good: (slot, int(price), "fun:true" in flags) for slot, good, flags, price in
            re.findall(pattern, path.read_text(encoding="utf-8"))}


def goods():
    path = page()
    return catalog(path, path.stat().st_mtime_ns) if path else {}


def prices():
    return {good: entry[1] for good, entry in goods().items()}


# Mirrors inventory and gearBonus in progress.js and market.js. A server never takes build values from a seat.
INVENTORY = (
    ((2, (4, 0, 0)), (6, (3, 0, 2)), (15, (3, 2, 0))),
    ((3, (0, 4, 0)), (8, (2, 3, 0)), (20, (0, 3, 2))),
    ((4, (0, 0, 4)), (10, (0, 2, 3)), (30, (2, 0, 3))),
)
BONUS = dict(weapon=0, face=0, hat=1, outfit=1, back=2)


def loadout(data, hero):
    fighters, looks = data["career"]["fighters"], data.get("looks", {})
    f = fighters[hero] if 0 <= hero < len(fighters) else blank()
    level, xp = 1, f["xp"]
    while level < 30 and xp >= 60 + 20 * (level - 1):
        xp -= 60 + 20 * (level - 1)
        level += 1
    skills = [sum(n >= target for target in (0, 3, 8, 18, 36)) for n in f["uses"]]
    paths = [p if rank >= 3 else 0 for p, rank in zip(f["paths"], skills)]
    stats, look = [0, 0, 0], {}
    for slot, choice in enumerate(f["gear"]):
        if 1 <= choice <= len(INVENTORY[slot]):
            need, bonuses = INVENTORY[slot][choice - 1]
            if level >= need:
                stats = [n + bonus for n, bonus in zip(stats, bonuses)]
    worn, owned, items = looks.get("worn", []), set(looks.get("owned", [])), goods()
    if 0 <= hero < len(worn):
        for slot, good in worn[hero].items():
            if good in owned and good in items and items[good][0] == slot:
                look[slot] = good
                if slot in BONUS and not items[good][2]:
                    stats[BONUS[slot]] += 2 if items[good][1] >= 700 else 1
    return dict(power=min(8, stats[0]), guard=min(8, stats[1]), speed=min(8, stats[2]),
                skills=skills, paths=paths), look


def equipment(directory, player_id, hero):
    if player_id is not None:
        with closing(connect(directory)) as db:
            user = db.execute("SELECT data FROM players WHERE id=?", (player_id,)).fetchone()
        if user:
            return loadout(json.loads(user["data"]), hero)
    return dict(power=0, guard=0, speed=0, skills=[1] * 3, paths=[0] * 3), {}


def blank():
    return dict(xp=0, wins=0, matches=0, uses=[0, 0, 0], gear=[0, 0, 0], paths=[0, 0, 0])


def settle(stored, save):
    """Keep authoritative progress. A normal save can choose equipment, lessons and purchases only."""
    fighters, known = save["career"]["fighters"], stored["career"]["fighters"]
    save["best"] = stored["best"]
    # Keep fighters that a shorter, older client doesn't know about.
    fighters += known[len(fighters):]
    for i, f in enumerate(fighters):
        old = known[i] if i < len(known) else blank()
        f.update({k: old[k] for k in ("matches", "wins", "xp", "uses")})
    if "looks" in stored:
        save.setdefault("looks", stored["looks"])
    if "looks" in save:
        price = prices()
        owned = list(stored.get("looks", {}).get("owned", []))
        coins = WELCOME + sum(f["xp"] for f in fighters) - sum(price.get(good, 0) for good in owned)
        for good in save["looks"]["owned"]:
            if good not in owned and good in price and price[good] <= coins and len(owned) < 512:
                coins -= price[good]
                owned.append(good)
        save["looks"]["owned"] = owned
        # An unsuccessful purchase must not leave a phantom hat or weapon selected.
        items = goods()
        save["looks"]["worn"] = [{slot: item for slot, item in worn.items()
                                  if item in owned and (item not in items or items[item][0] == slot)}
                                 for worn in save["looks"]["worn"]]


def award(db, player, match_id, hero, won, uses, mode):
    """Append a receipt and apply its counters in the same transaction as the result.

    The caller supplies a stable server-issued id for one game. A rematch has a fresh id.
    The preferences revision stays independent, so a delayed tab can still save its choices.
    """
    if not db.in_transaction:
        db.execute("BEGIN IMMEDIATE")
    row = db.execute("SELECT data FROM players WHERE id=?", (player,)).fetchone()
    if not row:
        return False
    uses = [min(99, n) for n in uses]
    gain = PLAYED + WIN * won + CAST * min(CASTS, sum(uses))
    if not db.execute("""INSERT INTO awards(player,match_id,at,mode,hero,won,casts,xp)
                VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(player,match_id) DO NOTHING""",
                      (player, match_id, int(time.time()), mode, hero, int(won), json.dumps(uses), gain)).rowcount:
        return False
    data = json.loads(row["data"])
    fighters = data["career"]["fighters"]
    fighters += [blank() for _ in range(hero + 1 - len(fighters))]
    f = fighters[hero]
    f["matches"] = min(LIMIT, f["matches"] + 1)
    f["wins"] = min(LIMIT, f["wins"] + won)
    f["xp"] = min(LIMIT, f["xp"] + gain)
    f["uses"] = [min(LIMIT, a + b) for a, b in zip(f["uses"], uses)]
    db.execute("UPDATE players SET data=? WHERE id=?", (json.dumps(data), player))
    return True


def reply(status=200, **data):
    return web.json_response(data, status=status, headers={"Cache-Control": "no-store"})


def account(user):
    """What the page learns about its own account."""
    return dict(name=user["name"], revision=user["revision"], data=json.loads(user["data"]),
                **dict(role=user["role"]) if user["role"] else {})


def digest(token):
    return hashlib.sha256(token.encode()).digest()


def password_hash(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=32768, r=8, p=3,
                          maxmem=48 * 1024 * 1024, dklen=32)


def folder():
    return Path(os.environ.get("STATE_DIRECTORY") or Path.home()/".local"/"share"/"dusk-duel")


def connect(directory):
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    db = sqlite3.connect(directory/"profiles.sqlite3", timeout=0.5)
    db.row_factory = sqlite3.Row
    db.executescript("""
        CREATE TABLE IF NOT EXISTS players(
          id INTEGER PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE,
          salt BLOB, verifier BLOB, data TEXT, revision INTEGER DEFAULT 1);
        CREATE TABLE IF NOT EXISTS sessions(
          id BLOB PRIMARY KEY, player INTEGER, expires INTEGER);
        CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);
        CREATE TABLE IF NOT EXISTS ranked(
          id INTEGER PRIMARY KEY, at INTEGER, version INTEGER, host INTEGER, guest INTEGER,
          host_fighter INTEGER, guest_fighter INTEGER, host_score INTEGER, guest_score INTEGER,
          winner INTEGER, ended TEXT, state TEXT);
        CREATE TABLE IF NOT EXISTS awards(
          player INTEGER, match_id TEXT, at INTEGER, mode TEXT, hero INTEGER, won INTEGER,
          casts TEXT, xp INTEGER, PRIMARY KEY(player,match_id));
        CREATE TABLE IF NOT EXISTS solo_tickets(
          id TEXT PRIMARY KEY, player INTEGER, at INTEGER, ticket TEXT, outcome TEXT);
        CREATE INDEX IF NOT EXISTS solo_expiry ON solo_tickets(at);
        CREATE TRIGGER IF NOT EXISTS clean_account AFTER DELETE ON players
          BEGIN
            DELETE FROM solo_tickets WHERE player=OLD.id;
            DELETE FROM sessions WHERE player=OLD.id;
          END;
        CREATE TABLE IF NOT EXISTS rated_matches(match_id TEXT PRIMARY KEY, result INTEGER UNIQUE);
        CREATE TABLE IF NOT EXISTS season_resets(after_row INTEGER PRIMARY KEY);
        CREATE TABLE IF NOT EXISTS ranking_revision(id INTEGER PRIMARY KEY, n INTEGER);

        CREATE TRIGGER IF NOT EXISTS rating_update AFTER UPDATE ON ranked
          BEGIN UPDATE ranking_revision SET n=n+1 WHERE id=1; END;
        CREATE TRIGGER IF NOT EXISTS rating_delete AFTER DELETE ON ranked
          BEGIN UPDATE ranking_revision SET n=n+1 WHERE id=1; END;
        CREATE TRIGGER IF NOT EXISTS rating_reordered AFTER INSERT ON ranked
          WHEN NEW.id < (SELECT MAX(id) FROM ranked)
          BEGIN UPDATE ranking_revision SET n=n+1 WHERE id=1; END;
        CREATE TRIGGER IF NOT EXISTS rating_rename AFTER UPDATE OF name ON players
          BEGIN UPDATE ranking_revision SET n=n+1 WHERE id=1; END;
        CREATE TRIGGER IF NOT EXISTS rating_removed AFTER DELETE ON players
          BEGIN UPDATE ranking_revision SET n=n+1 WHERE id=1; END;
    """)
    if not db.execute("SELECT 1 FROM ranking_revision WHERE id=1").fetchone():
        with db:
            db.execute("INSERT OR IGNORE INTO ranking_revision VALUES(1,0)")

    # Only the owner gives a role, in the admin panel. As a part of the account it leaves with it.
    if "role" not in {column["name"] for column in db.execute("PRAGMA table_info(players)")}:
        db.execute("ALTER TABLE players ADD COLUMN role TEXT")
    return db


def signed_in(directory, cookie):
    """The player of a session cookie, as (id, name), or None."""
    if not cookie:
        return None
    with closing(connect(directory)) as db:
        user = db.execute("""SELECT players.id,name FROM sessions JOIN players ON players.id=sessions.player
                             WHERE sessions.id=? AND expires>?""", (digest(cookie), int(time.time()))).fetchone()
    return tuple(user) if user else None


def handler(origin):
    directory = folder()
    limits = {}
    # Limit memory and CPU use on the shared play server. Never hash on the game loop.
    worker = asyncio.Semaphore(1)
    replay_worker = asyncio.Semaphore(1)
    # When a link is shared, many people sign up at once. A few wait in line instead of being sent away.
    line = [0]

    def allowed(ip, auth):
        now = time.monotonic()
        for key in list(limits):
            if now - limits[key][0] >= 60:
                del limits[key]
        if len(limits) >= 4096:
            return False
        key = ip, auth
        start, used = limits.get(key, (now, 0))
        if used >= (12 if auth else 180):
            return False
        limits[key] = (start, used + 1)
        return True

    @asynccontextmanager
    async def turn():
        """Wait for the one place where passphrases are hashed."""
        line[0] += 1
        try:
            async with worker:
                yield
        finally:
            line[0] -= 1

    async def sign_in(data, token_id, now, new):
        name, password = data.get("name"), data.get("password")
        if not (isinstance(name, str) and HANDLE.fullmatch(name) and isinstance(password, str)
                and 10 <= len(password) <= 128 and password.isprintable()):
            return reply(400)
        if line[0] >= QUEUE:
            return reply(503)
        with closing(connect(directory)) as db:
            user = db.execute("SELECT * FROM players WHERE name=?", (name,)).fetchone()
        if user and new:
            return reply(409)
        salt = user["salt"] if user else secrets.token_bytes(16)
        async with turn():
            verifier = await asyncio.to_thread(password_hash, password, salt)
        with closing(connect(directory)) as db, db:
            if new:
                # Somebody else in the line may have taken the name meanwhile.
                if db.execute("SELECT 1 FROM players WHERE name=?", (name,)).fetchone():
                    return reply(409)
                # Ranked results outlive a deleted account, so never give its number to somebody else.
                # The guest slot stays on this device. Preserve lesson preferences only.
                save = data["data"]
                save.pop("looks", None)
                save["career"]["fighters"] = [blank() for _ in save["career"]["fighters"]]
                save["best"] = 0
                db.execute("""INSERT INTO players(id,name,salt,verifier,data) VALUES(1+max(
                              (SELECT ifnull(max(id),0) FROM players), (SELECT ifnull(max(host),0) FROM ranked),
                              (SELECT ifnull(max(guest),0) FROM ranked), (SELECT ifnull(max(player),0) FROM awards)),?,?,?,?)""",
                           (name, salt, verifier, json.dumps(save)))
            # Read the player again: the passphrase may have changed while this sign-in waited.
            user = db.execute("SELECT * FROM players WHERE name=?", (name,)).fetchone()
            if not user or not hmac.compare_digest(user["verifier"], verifier):
                return reply(401)
            db.execute("DELETE FROM sessions WHERE expires<=? OR id=?", (now, token_id))
            token = secrets.token_urlsafe(32)
            db.execute("INSERT INTO sessions VALUES(?,?,?)", (digest(token), user["id"], now+LIFETIME))
            response = reply(**account(user))
            response.set_cookie("dusk_session", token, path="/duel", max_age=LIFETIME,
                                secure=True, httponly=True, samesite="Strict")
            return response

    async def new_password(data, token_id, now):
        # The signed-in player proves the current passphrase, then chooses a new one.
        old, fresh = data.get("password"), data.get("fresh")
        if not all(isinstance(p, str) and 10 <= len(p) <= 128 and p.isprintable() for p in (old, fresh)) or old == fresh:
            return reply(400)
        if line[0] >= QUEUE:
            return reply(503)
        with closing(connect(directory)) as db:
            user = db.execute(OWNER, (token_id, now)).fetchone()
        if not user:
            return reply(401)
        salt = secrets.token_bytes(16)
        async with turn():
            known = await asyncio.to_thread(password_hash, old, user["salt"])
            if not hmac.compare_digest(user["verifier"], known):
                return reply(403)
            verifier = await asyncio.to_thread(password_hash, fresh, salt)
        with closing(connect(directory)) as db, db:
            # Nothing may have changed while the line moved: same session, same passphrase.
            still = db.execute(OWNER, (token_id, int(time.time()))).fetchone()
            if not still or still["verifier"] != user["verifier"]:
                return reply(401)
            db.execute("UPDATE players SET salt=?,verifier=? WHERE id=?", (salt, verifier, user["id"]))
            # Every other device signs in again with the new passphrase. The save is untouched.
            db.execute("DELETE FROM sessions WHERE player=? AND id<>?", (user["id"], token_id))
        return reply(name=user["name"])

    def logout(token_id):
        with closing(connect(directory)) as db, db:
            db.execute("DELETE FROM sessions WHERE id=?", (token_id,))
        response = reply(name=None)
        response.del_cookie("dusk_session", path="/duel")
        return response

    def state(token_id, now):
        with closing(connect(directory)) as db:
            user = db.execute(OWNER, (token_id, now)).fetchone()
        return reply(**account(user)) if user else reply(name=None)

    def store(data, token_id, now):
        with closing(connect(directory)) as db, db:
            db.execute("BEGIN IMMEDIATE")
            user = db.execute(OWNER, (token_id, now)).fetchone()
            if not user or data.get("name") != user["name"]:
                return reply(401)
            rev = data.get("revision")
            if type(rev) is not int or not 0 < rev <= LIMIT:
                return reply(400)
            save, sent = data["data"], json.dumps(data["data"])
            settle(json.loads(user["data"]), save)
            saved = db.execute("UPDATE players SET data=?,revision=revision+1 WHERE id=? AND revision=?",
                               (json.dumps(save), user["id"], rev))
            if saved.rowcount:
                # Tell the page when the account differs from what it sent.
                return reply(revision=rev+1, **{} if json.dumps(save) == sent else dict(data=save))
            return reply(409, revision=user["revision"], data=json.loads(user["data"]))

    async def profile(req):
        if req.headers.get("Origin") != origin() or req.query.get("profile") != "1":
            raise web.HTTPForbidden()
        if req.content_type != "application/json":
            return reply(415)
        try:
            if req.query.get("receipt") == "1":
                data = await req.clone(client_max_size=1_600_000).json()
                if not isinstance(data, dict) or data.get("op") != "claim":
                    return reply(400)
            else:
                data = await req.json()
        except (ValueError, RecursionError, LookupError):
            return reply(400)
        op = data.get("op") if isinstance(data, dict) else None
        if op not in ("state", "login", "register", "save", "logout", "password", "claim", "solo"):
            return reply(400)
        auth = op in ("login", "register")
        if not allowed(req.headers.get("X-Duel-IP", "local"), auth or op == "password"):
            return reply(429)
        if op in ("register", "save") and not valid_save(data.get("data")):
            return reply(400)
        cookie = req.cookies.get("dusk_session", "")
        token_id = digest(cookie)
        now = int(time.time())
        if auth:
            return await sign_in(data, token_id, now, op == "register")
        if op in ("claim", "solo"):
            if __package__:
                from . import solo
            else:
                import solo
            return await solo.handle(directory, token_id, data, replay_worker)
        if op == "password":
            return await new_password(data, token_id, now)
        if op == "logout":
            return logout(token_id)
        if op == "save":
            return store(data, token_id, now)
        return state(token_id, now) if cookie else reply(name=None)

    return profile
