"""One record per match and browser, to find errors while the game is in development.

A record holds what one player's browser showed: fighters, health, hits, waits for the other browser and errors,
with the account if the player is signed in. No request returns a record. The admin panel reads the file.
Browsers can send anything, so use records to look for errors, never for rewards.
"""
import asyncio
from collections import Counter
from contextlib import closing
import json
import logging
from pathlib import Path
import os
import re
import sqlite3
import time
import zlib

from aiohttp import web

if __package__:
    from . import profiles
    from .directory import number
    from .reconnect import FIGHTERS
else:
    import profiles
    from directory import number
    from reconnect import FIGHTERS

KEEP = 30 * 86400
log = logging.getLogger(__name__)
LARGEST = 600_000  # Bytes of one record. The host's holds the controls of the whole match.
MOST = 300 * 2**20  # Bytes of the whole file. The oldest records make room.
PER_HOUR = 240
MODES = ("classic", "tour", "survival", "team")
FIELDS = {"id", "match", "release", "mode", "venue", "role", "ranked", "upgraded", "seat", "heroes", "builds", "wave", "score",
          "result", "ended", "seconds", "frames", "rounds", "hits", "waits", "slow", "errors", "replay"}
ROWS = 600
RELEASE = re.compile(r"v\d{1,3}\.\d{1,3}\.\d{1,3}")
HEX = re.compile(r"[0-9a-f]{20}")
MOVE = re.compile(r"[\w-]{0,24}")


def amount(value, low=0, high=10**6):
    return type(value) in (int, float) and low <= value <= high


def wrong(r):
    """The first part of a record that is not as this version writes it, or None. The admin panel relies on these shapes."""
    if not isinstance(r, dict) or set(r) != FIELDS:
        return "fields"
    heroes = r["heroes"]
    size = 4 if r["mode"] == "team" else 2

    def text(key, pattern):
        return isinstance(r[key], str) and pattern.fullmatch(r[key])

    def one_of(key, *names):
        return isinstance(r[key], str) and r[key] in names

    def health(row):
        return isinstance(row, list) and len(row) == size and all(amount(n, 0, 999) for n in row)

    def rows(key, check):
        return isinstance(r[key], list) and len(r[key]) <= ROWS and all(isinstance(row, list) and check(row) for row in r[key])

    checks = {
        "id": lambda: text("id", HEX),
        "match": lambda: r["match"] == "" or text("match", HEX),
        "release": lambda: text("release", RELEASE),
        "mode": lambda: one_of("mode", *MODES),
        "role": lambda: one_of("role", "solo", "host", "guest"),
        "result": lambda: one_of("result", "won", "lost", "draw", "open"),
        "ended": lambda: one_of("ended", "done", "left", "hidden"),
        "heroes": lambda: isinstance(heroes, list) and len(heroes) == size and all(number(h, 0, len(FIGHTERS) - 1) for h in heroes),
        "seat": lambda: number(r["seat"], 0, size - 1),
        "rules": lambda: all(type(r[k]) is bool for k in ("ranked", "upgraded")),
        "venue": lambda: number(r["venue"], 0, 98),
        "wave": lambda: number(r["wave"], 0, 10**6),
        "seconds": lambda: number(r["seconds"], 0, 10**6),
        "frames": lambda: number(r["frames"], 0, 10**9),
        "builds": lambda: isinstance(r["builds"], list) and len(r["builds"]) <= 4,
        "score": lambda: isinstance(r["score"], list) and len(r["score"]) == 2 and all(number(n, 0, 9) for n in r["score"]),
        "rounds": lambda: rows("rounds", lambda x: len(x) == 5 and amount(x[0]) and amount(x[1]) and health(x[2])
                               and (x[3] is None or health(x[3])) and x[4] in (-1, 0, 1)),
        "hits": lambda: rows("hits", lambda x: len(x) == 6 and amount(x[0]) and amount(x[1]) and number(x[2], 0, size - 1)
                             and isinstance(x[3], str) and MOVE.fullmatch(x[3]) and amount(x[4]) and amount(x[5])),
        "waits": lambda: rows("waits", lambda x: len(x) == 5 and all(amount(n, 0, 10**8) for n in x[:3]) and health(x[3]) and health(x[4])),
        "slow": lambda: rows("slow", lambda x: len(x) == 3 and all(amount(n, 0, 10**8) for n in x)),
        "errors": lambda: isinstance(r["errors"], list) and len(r["errors"]) <= 10
        and all(isinstance(e, str) and len(e) <= 300 for e in r["errors"]),
        "replay": lambda: r["replay"] is None or isinstance(r["replay"], dict),
    }
    return next((name for name, check in checks.items() if not check()), None)


def fall(r):
    """Shortest time from this player's first lost health to their knockout, in seconds, or None."""
    times = []
    for row in r["rounds"]:
        lost = [h[1] for h in r["hits"] if h[0] == row[0] and h[2] == r["seat"]]
        if lost and row[3] and row[3][r["seat"]] == 0:
            times.append(max(lost) - min(lost))
    return min(times, default=None)


class MatchLog:
    def __init__(self):
        root = os.environ.get("STATE_DIRECTORY")
        self.path = Path(root) / "duel-matches.sqlite3" if root else None
        self.since, self.sent = time.monotonic(), Counter()
        self.busy = asyncio.Lock()

    def allowed(self, ip):
        now = time.monotonic()
        if now - self.since >= 3600:
            self.since, self.sent = now, Counter()
        if self.sent[ip] >= PER_HOUR or (ip not in self.sent and len(self.sent) >= 4096):
            return False
        self.sent[ip] += 1
        return True

    def save(self, r, cookie):
        user = profiles.signed_in(self.path.parent, cookie)
        now = int(time.time())
        with closing(sqlite3.connect(self.path, timeout=1)) as db:
            db.execute("""CREATE TABLE IF NOT EXISTS matches(
                id TEXT PRIMARY KEY, match TEXT, at INTEGER, player TEXT, release TEXT, mode TEXT, role TEXT, seat INTEGER,
                heroes TEXT, result TEXT, ended TEXT, seconds INTEGER, wave INTEGER, wait INTEGER, slow INTEGER,
                fall REAL, errors INTEGER, detail BLOB)""")
            db.execute("CREATE INDEX IF NOT EXISTS matches_at ON matches(at)")
            with db:
                # What a page sent while it was put aside never replaces its finished record.
                db.execute("""INSERT INTO matches VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                    ON CONFLICT(id) DO UPDATE SET match=excluded.match, at=excluded.at, player=excluded.player,
                      result=excluded.result, ended=excluded.ended, seconds=excluded.seconds, wait=excluded.wait,
                      slow=excluded.slow, fall=excluded.fall, errors=excluded.errors, detail=excluded.detail
                    WHERE matches.ended='hidden'""",
                           (r["id"], r["match"], now, user[1] if user else "", r["release"], r["mode"], r["role"], r["seat"],
                            json.dumps(r["heroes"]), r["result"], r["ended"], r["seconds"], r["wave"],
                            max((int(w[2]) for w in r["waits"]), default=0), max((int(s[2]) for s in r["slow"]), default=0),
                            fall(r), len(r["errors"]), zlib.compress(json.dumps(r, separators=(",", ":")).encode(), 6)))
                db.execute("DELETE FROM matches WHERE at<?", (now - KEEP,))
                size, pages, free = (db.execute("PRAGMA " + name).fetchone()[0] for name in ("page_size", "page_count", "freelist_count"))
                if size * (pages - free) > MOST:
                    db.execute("DELETE FROM matches WHERE id IN (SELECT id FROM matches ORDER BY at LIMIT 100)")

    async def handle(self, req, origin):
        """Shares the address of the accounts, so a proxy needs no new rule and passes the cookie on."""
        def reply(status, why=""):
            if status != 200:
                # Why a match is missing, never what the record says or who sent it.
                log.warning("Match record not saved: %s %s", status, why)
            return web.json_response({}, status=status, headers={"Cache-Control": "no-store"})

        if req.headers.get("Origin") != origin:
            return reply(403)
        if not self.allowed(req.headers.get("X-Duel-IP", "local")):
            return reply(429)
        if req.content_type != "application/json":
            return reply(415)
        try:
            # Records are larger than any other request. A small body may have been read before, and then only req still has it.
            small = req.content_length is not None and req.content_length <= req.client_max_size
            raw = await (req if small else req.clone(client_max_size=LARGEST)).read()
            data = json.loads(raw, parse_constant=float)
        except web.HTTPRequestEntityTooLarge:
            return reply(413)
        except (ValueError, RecursionError):
            return reply(400, "not JSON")
        if (field := wrong(data)):
            return reply(400, field)
        if self.path:
            try:
                async with self.busy:
                    await asyncio.to_thread(self.save, data, req.cookies.get("dusk_session", ""))
            except (OSError, sqlite3.Error) as error:
                return reply(503, error)  # The page tries again after its next match.
        return reply(200)
