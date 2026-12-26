"""Optional same-origin cloud saves. Only ranked rooms learn who plays, and only the name."""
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
# Nobody but the browser sees a solo fight, so a save may add only this many results: some per hour, saved up to a limit.
HOURLY, SAVED = 60, 200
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
def price_list(path, changed):
    return {good: int(price) for good, price in
            re.findall(r"\bid:'([a-z0-9-]+)',[^{}\n]*?\bprice:(\d+)", path.read_text(encoding="utf-8"))}


def prices():
    """What the market sells, read from the page that the players load. Without a page nothing is for sale."""
    path = page()
    return price_list(path, path.stat().st_mtime_ns) if path else {}


def blank():
    return dict(xp=0, wins=0, matches=0, uses=[0, 0, 0], gear=[0, 0, 0], paths=[0, 0, 0])


def settle(stored, save, budget):
    """Turn what a browser claims into what the account gets. Changes save and returns the number of new results.

    Counters never fall. Each new result brings at most what one match can, and a new good has to be paid for."""
    fighters, known = save["career"]["fighters"], stored["career"]["fighters"]
    # A page from before a fighter joined, or before the market, does not know them. Keep what is stored.
    fighters += known[len(fighters):]
    left = budget
    for i, f in enumerate(fighters):
        old = known[i] if i < len(known) else blank()

        def grow(now, before, most):
            return min(max(now, before), before + most)

        new = min(max(0, f["matches"] - old["matches"]), left)
        left -= new
        f["matches"] = old["matches"] + new
        f["wins"] = grow(f["wins"], old["wins"], new)
        f["xp"] = grow(f["xp"], old["xp"], (PLAYED + WIN + CAST * CASTS) * new)
        f["uses"] = [grow(a, b, 99 * new) for a, b in zip(f["uses"], old["uses"])]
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
    return budget - left


def budget(db, player, now):
    """How many results a save may add now."""
    row = db.execute("SELECT results,at FROM pace WHERE player=?", (player,)).fetchone()
    return min(SAVED, row["results"] + max(0, now - row["at"]) * HOURLY / 3600) if row else SAVED


def spend(db, player, now, rest):
    db.execute("INSERT OR REPLACE INTO pace VALUES(?,?,?)", (player, rest, now))


def earn(db, player, hero, won, uses):
    """XP for a match that the server decided. The page adds the same by itself, and settle() finds nothing new in that."""
    row = db.execute("SELECT data FROM players WHERE id=?", (player,)).fetchone()
    if not row:
        return
    data = json.loads(row["data"])
    fighters = data["career"]["fighters"]
    fighters += [blank() for _ in range(hero + 1 - len(fighters))]
    f, uses = fighters[hero], [min(99, n) for n in uses]
    f["matches"] = min(LIMIT, f["matches"] + 1)
    f["wins"] = min(LIMIT, f["wins"] + won)
    f["xp"] = min(LIMIT, f["xp"] + PLAYED + WIN * won + CAST * min(CASTS, sum(uses)))
    f["uses"] = [min(LIMIT, a + b) for a, b in zip(f["uses"], uses)]
    # The revision stays, or every ranked duel would look like a save from another device.
    # ponytail: a page that missed the end of the duel can lose one later match to this. Send it the new save if that hurts.
    db.execute("UPDATE players SET data=? WHERE id=?", (json.dumps(data), player))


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
        CREATE TABLE IF NOT EXISTS pace(player INTEGER PRIMARY KEY, results REAL, at INTEGER);
    """)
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
                # A guest brings as much along as a save may add. The page keeps the rest in the browser.
                save = data["data"]
                used = settle(dict(career=dict(fighters=[])), save, SAVED)
                player = db.execute("""INSERT INTO players(id,name,salt,verifier,data) VALUES(1+max(
                              (SELECT ifnull(max(id),0) FROM players), (SELECT ifnull(max(host),0) FROM ranked),
                              (SELECT ifnull(max(guest),0) FROM ranked)),?,?,?,?)""",
                           (name, salt, verifier, json.dumps(save))).lastrowid
                spend(db, player, now, SAVED - used)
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
            user = db.execute(OWNER, (token_id, now)).fetchone()
            if not user or data.get("name") != user["name"]:
                return reply(401)
            rev = data.get("revision")
            if type(rev) is not int or not 0 < rev <= LIMIT:
                return reply(400)
            save, sent = data["data"], json.dumps(data["data"])
            may = budget(db, user["id"], now)
            used = settle(json.loads(user["data"]), save, int(may))
            saved = db.execute("UPDATE players SET data=?,revision=revision+1 WHERE id=? AND revision=?",
                               (json.dumps(save), user["id"], rev))
            if saved.rowcount:
                if used:
                    spend(db, user["id"], now, may - used)
                # Tell the page when the account differs from what it sent.
                return reply(revision=rev+1, **{} if json.dumps(save) == sent else dict(data=save))
            return reply(409, revision=user["revision"], data=json.loads(user["data"]))

    async def profile(req):
        if req.headers.get("Origin") != origin() or req.query.get("profile") != "1":
            raise web.HTTPForbidden()
        if req.content_type != "application/json":
            return reply(415)
        try:
            data = await req.json()
        except (ValueError, RecursionError, LookupError):
            return reply(400)
        op = data.get("op") if isinstance(data, dict) else None
        if op not in ("state", "login", "register", "save", "logout", "password"):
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
        if op == "password":
            return await new_password(data, token_id, now)
        if op == "logout":
            return logout(token_id)
        if op == "save":
            return store(data, token_id, now)
        return state(token_id, now) if cookie else reply(name=None)

    return profile
