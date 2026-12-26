"""Private invite cups and optional seasons. Only the server referee can post a duel result."""
import calendar
from contextlib import closing
from datetime import UTC, datetime
import json
import os
import re
import secrets
import time
from weakref import WeakValueDictionary

from aiohttp import web

if __package__:
    from . import profiles
else:
    import profiles

CUP_ID = re.compile("[a-zA-Z0-9_-]{12}")
WINDOW = 180


def create(title, person, rating, at=0):
    return dict(code=secrets.token_urlsafe(9), title=title, at=at, owner=person[0],
                members=[dict(pid=person[0], name=person[1], rating=rating)],
                phase="Open", groups=0, series=[], past=[], champion=None)


def standings(cup):
    rows = {m["pid"]: dict(m, wins=0, against=[], beat=[], rest=False) for m in cup["members"]}
    for s in cup["past"]:
        if not s["phase"].startswith("Round"):
            continue
        a, b = s["pair"]
        if b is None:
            rows[a]["rest"] = True
        else:
            rows[a]["against"].append(b)
            rows[b]["against"].append(a)
        if s["won"] is not None:
            win = rows[s["won"]]
            win["wins"] += 1
            win["beat"].append(a if win["pid"] == b else b)
    for r in rows.values():
        r["strength"] = sum(rows[i]["wins"] for i in r["against"])
    for r in rows.values():
        r["direct"] = sum(1 for p in r["beat"] if p and r["wins"] == rows[p]["wins"]
                          and r["strength"] == rows[p]["strength"])
    return sorted(rows.values(), key=lambda r: (-r["wins"], -r["strength"], -r["direct"], -r["rating"], r["name"].lower()))


def pairings(entries, first):
    # Backtrack if a greedy pairing would force someone to play a repeat opponent.
    def solve(left):
        if not left:
            return []
        a = left[0]
        for i, b in enumerate(left[1:], 1):
            if b["pid"] not in a["against"]:
                tail = solve(left[1:i] + left[i+1:])
                if tail is not None:
                    return [[a["pid"], b["pid"]], *tail]
        return None

    byes = [e for e in reversed(entries) if not e["rest"]] if len(entries) % 2 else [None]
    for bye in byes:
        pool = [e for e in entries if e != bye]
        if first:
            half = len(pool) // 2
            pairs = [[a["pid"], b["pid"]] for a, b in zip(pool[:half], pool[half:])]
        else:
            pairs = solve(pool)
        if pairs is not None:
            return pairs + ([[bye["pid"], None]] if bye else [])
    raise ValueError("No legal draw")


def draw(cup, now):
    roster = standings(cup)
    previous = cup["phase"]
    if cup["groups"] < 3:
        pairs = pairings(roster, not cup["groups"])
        cup["groups"] += 1
        cup["phase"] = f"Round {cup['groups']}"
    elif previous == "Final":
        cup.update(phase="Complete", champion=cup["past"][-1]["won"], series=[])
        return
    elif previous == "Semifinals":
        pairs = [[s["won"] for s in cup["past"][-2:]]]
        cup["phase"] = "Final"
    else:
        ids = [p["pid"] for p in roster]
        pairs = [[ids[0], ids[3]], [ids[1], ids[2]]] if len(ids) >= 8 else [ids[:2]]
        cup["phase"] = "Semifinals" if len(pairs) == 2 else "Final"
    cup["series"] = []
    for pair in pairs:
        s = dict(phase=cup["phase"], pair=pair, score=[0, 0], won=None, games=[], reason="")
        if pair[1] is None:
            s.update(won=pair[0], reason="bye")
            cup["past"].append(s)
        else:
            next_game(cup, s, now)
            cup["series"].append(s)


def next_game(cup, series, now):
    series.update(fixture=cup["code"] + secrets.token_urlsafe(6), deadline=now + WINDOW, checked=[])


def settle(cup, s, winner, now, reason, row=None):
    if s not in cup["series"] or (winner is not None and winner not in s["pair"]):
        return False
    if row is not None:
        if any(row in m["games"] for m in cup["past"] + cup["series"]):
            return False
        s["games"].append(row)
    if winner is not None:
        s["score"][s["pair"].index(winner)] += 1
    if not s["phase"].startswith("Round") and max(s["score"]) < 2 and reason != "absent":
        next_game(cup, s, now)
        return True
    s.update(won=winner, reason=reason)
    cup["series"].remove(s)
    cup["past"].append(s)
    if not cup["series"]:
        draw(cup, now)
    return True


def expire(cup, now):
    changed = False
    for s in list(cup["series"]):
        if now < s["deadline"] or len(s["checked"]) == 2:
            continue
        if not s["checked"] and not s["phase"].startswith("Round"):
            # Never invent a champion. Allow either finalist to reopen this pairing.
            continue
        winner = s["checked"][0] if s["checked"] else None
        changed |= settle(cup, s, winner, now, "absent")
    return changed


def after_two_months(start):
    date = datetime.fromtimestamp(start, UTC)
    year, month = divmod(date.year * 12 + date.month + 1, 12)
    return int(date.replace(year=year, month=month + 1,
                            day=min(date.day, calendar.monthrange(year, month+1)[1])).timestamp())


def schema(db):
    db.execute("CREATE TABLE IF NOT EXISTS cups(code TEXT PRIMARY KEY, data TEXT NOT NULL)")
    db.execute("""CREATE TABLE IF NOT EXISTS cup_members(
                    player INTEGER, code TEXT, PRIMARY KEY(player,code))""")
    db.execute("""CREATE TABLE IF NOT EXISTS seasons(
                    started INTEGER PRIMARY KEY, finished INTEGER, after_row INTEGER, board TEXT)""")
    db.execute("CREATE TABLE IF NOT EXISTS archive_revision(id INTEGER PRIMARY KEY, n INTEGER)")


def read(db, code):
    row = db.execute("SELECT data FROM cups WHERE code=?", (code,)).fetchone()
    return json.loads(row[0]) if row else None


def persist(db, cup):
    db.execute("INSERT OR REPLACE INTO cups VALUES(?,?)", (cup["code"], json.dumps(cup)))
    db.executemany("INSERT OR IGNORE INTO cup_members VALUES(?,?)",
                   [(m["pid"], cup["code"]) for m in cup["members"]])


def current(cup, ref):
    return next((s for s in cup["series"] if s["fixture"] == ref), None) if cup else None


class Competition:
    def __init__(self, ladder, pending):
        self.ladder, self.pending = ladder, pending
        self.rooms = WeakValueDictionary()
        self.start = int(os.getenv("DUEL_SEASON_START") or 0)
        self.next_check = 0
        ladder.on_result = self.result
        ladder.authorize_fixture = self.authorize
        ladder.publish_fixture = self.publish
        if self.start:
            ladder.competition = self

    def roll(self):
        if time.time() >= self.next_check:
            self.seasons(int(time.time()))

    def publish(self, fixture, room):
        self.rooms[fixture] = room

    def authorize(self, fixture, player, host_id=None):
        if not isinstance(fixture, str) or not re.fullmatch("[A-Za-z0-9_-]{20}", fixture):
            return False
        with closing(profiles.connect(self.ladder.root)) as db:
            schema(db)
            s = current(read(db, fixture[:12]), fixture)
        if not s or not s["checked"] or player not in s["checked"]:
            return False
        if host_id is None:
            room = self.rooms.get(fixture)
            return s["checked"][0] == player and (not room or room.done or room.host.closed and not room.guest)
        return s["checked"] == [host_id, player]

    def result(self, db, contest, row, loser, ended, state):
        ref = getattr(getattr(contest, "room", None), "fixture", None)
        if not ref or state != "ok":
            return
        cup = read(db, ref[:12])
        s = current(cup, ref)
        if not s or set(s["pair"]) != {p[0] for p in contest.players}:
            return
        if settle(cup, s, contest.players[1-loser][0], int(time.time()), ended, row):
            persist(db, cup)
            self.rooms.pop(ref, None)

    def seasons(self, now):
        # No clock starts until the operator enables a season. Boundaries are UTC and persisted.
        with closing(profiles.connect(self.ladder.root)) as db, db:
            schema(db)
            last = db.execute("SELECT finished,after_row FROM seasons ORDER BY started DESC LIMIT 1").fetchone()
            start, prev = (last[0], last[1]) if last else (self.start, 0)
            revision = db.execute("SELECT n FROM ranking_revision WHERE id=1").fetchone()[0]
            old = db.execute("SELECT n FROM archive_revision WHERE id=1").fetchone()
            if not old or revision != old[0]:
                # Rebuild archived places too after edits, reversals or a deleted account.
                prior = 0
                for stamp, bound in db.execute("SELECT started,after_row FROM seasons ORDER BY started").fetchall():
                    board = self.archive(db, prior, bound) if bound > prior else []
                    db.execute("UPDATE seasons SET board=? WHERE started=?", (json.dumps(board), stamp))
                    prior = bound
                db.execute("INSERT OR REPLACE INTO archive_revision VALUES(1,?)", (revision,))
            while start and after_two_months(start) <= now:
                end = after_two_months(start)
                final = db.execute("SELECT ifnull(max(id),0) FROM ranked WHERE at<?", (end,)).fetchone()[0]
                summary = self.archive(db, prev, final) if final > prev else []
                db.execute("INSERT OR IGNORE INTO seasons VALUES(?,?,?,?)",
                           (start, end, final, json.dumps(summary)))
                if final > prev:
                    db.execute("INSERT OR IGNORE INTO season_resets VALUES(?)", (final,))
                    self.ladder.cached = None
                start, prev = end, final
            archives = [dict(start=a, end=b, players=json.loads(c)) for a, b, c in db.execute(
                "SELECT started,finished,board FROM seasons ORDER BY started DESC LIMIT 12")]
            self.next_check = after_two_months(start) if start else 0
            return dict(active=bool(start and start <= now), start=start, end=self.next_check, archives=archives)

    @staticmethod
    def archive(db, prev, final):
        if __package__:
            from . import ranked
        else:
            import ranked
        from collections import Counter, defaultdict
        data = dict(table=defaultdict(ranked.new_rating), met=Counter(), changes={},
                    names=dict(db.execute("SELECT id,name FROM players")))
        resets = [r[0] for r in db.execute("SELECT after_row FROM season_resets WHERE after_row<=? ORDER BY after_row DESC", (prev,))]
        for result in db.execute("SELECT * FROM ranked WHERE id<=? ORDER BY id", (final,)):
            while resets and result["id"] > resets[-1]:
                resets.pop()
                ranked.reset_season(data["table"])
            ranked.apply_result(data, result)
        scores = [dict(name=data["names"][k], rating=round(r["rating"]), wins=r["wins"], losses=r["losses"])
                  for k, r in data["table"].items()
                  if k in data["names"] and r["wins"] + r["losses"] >= ranked.SETTLED]
        scores.sort(key=lambda r: (-r["rating"], r["name"].lower()))
        return scores

    def act(self, op, data, person, now):
        pid = person[0] if person else None
        if op == "seasons":
            return profiles.reply(**self.seasons(now))
        if not person and op != "view":
            return profiles.reply(401)
        code = data.get("code")
        if op not in ("mine", "create") and (not isinstance(code, str) or not CUP_ID.fullmatch(code)):
            return profiles.reply(400)
        rating = self.ladder.card(person)["rating"] if op in ("create", "join") else 0
        with closing(profiles.connect(self.ladder.root)) as db, db:
            schema(db)
            if op == "mine":
                rows = db.execute("""SELECT data FROM cups JOIN cup_members USING(code)
                                  WHERE player=? ORDER BY cups.rowid DESC LIMIT 16""", (pid,))
                return profiles.reply(cups=[{k: c[k] for k in ("code", "title", "phase")} for c in
                                            (json.loads(row[0]) for row in rows)])
            if op == "create":
                title, at = data.get("title"), data.get("at", 0)
                if not isinstance(title, str) or not 2 <= len(title.strip()) <= 40 or not title.isprintable():
                    return profiles.reply(400)
                if type(at) is not int or not 0 <= at <= now+366*86400:
                    return profiles.reply(400)
                cup = create(title.strip(), person, rating, at)
                persist(db, cup)
                return profiles.reply(code=cup["code"])
            cup = read(db, code)
            if not cup:
                return profiles.reply(404)
            if expire(cup, now):
                persist(db, cup)
            members = [p["pid"] for p in cup["members"]]
            if op == "join":
                if pid not in members:
                    if cup["phase"] != "Open" or len(members) >= 16:
                        return profiles.reply(409)
                    cup["members"].append(dict(pid=pid, name=person[1], rating=rating))
                    persist(db, cup)
            elif op == "start":
                if pid != cup["owner"] or cup["phase"] != "Open" or len(members) < 4 or now < cup["at"]:
                    return profiles.reply(409)
                draw(cup, now)
                persist(db, cup)
            elif op == "fight":
                ref = data.get("fixture")
                s = current(cup, ref)
                if not s or pid not in s["pair"]:
                    return profiles.reply(409)
                if now >= s["deadline"] and not s["checked"]:
                    s["deadline"] = now + WINDOW
                if pid not in s["checked"]:
                    s["checked"].append(pid)
                    persist(db, cup)
                room = self.rooms.get(ref)
                key = room.key if room and not room.done else None
                host = s["checked"][0] == pid
                return profiles.reply(host=host, key=key if not host and key in self.pending else None)
            elif op != "view":
                return profiles.reply(400)
            names = {p["pid"]: p["name"] for p in cup["members"]}

            def match(s):
                mine = pid is not None and pid in s["pair"]
                return dict(phase=s["phase"], names=[names.get(p) for p in s["pair"]], score=s["score"],
                            winner=names.get(s["won"]), reason=s["reason"], deadline=s.get("deadline"),
                            ready=[names[p] for p in s.get("checked", [])], fixture=s.get("fixture") if mine else None)
            return profiles.reply(title=cup["title"], code=code, phase=cup["phase"], at=cup["at"],
                                  member=pid in names, owner=pid == cup["owner"], champion=names.get(cup["champion"]),
                                  table=[dict(name=p["name"], wins=p["wins"], strength=p["strength"], rating=p["rating"])
                                         for p in standings(cup)], games=list(map(match, cup["series"])),
                                  past=list(map(match, cup["past"])), now=now)

    async def handle(self, req, origin, board):
        if req.headers.get("Origin") != origin or req.content_type != "application/json":
            raise web.HTTPForbidden()
        if not board.allowed(req.headers.get("X-Duel-IP", "local")):
            return profiles.reply(429)
        try:
            data = await req.json()
        except (ValueError, RecursionError, LookupError):
            return profiles.reply(400)
        if not isinstance(data, dict):
            return profiles.reply(400)
        return self.act(data.get("op"), data, self.ladder.who(req), int(time.time()))
