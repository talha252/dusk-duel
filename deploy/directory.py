"""Public waiting rooms, live scoreboards and seven UTC days of anonymous counts."""
import asyncio
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
import secrets
import time
from weakref import WeakValueDictionary

from aiohttp import web


def today():
    return datetime.now(timezone.utc).date()


VENUES = 11  # Keep in step with venues in src/combat/modes.js.


def number(value, low, high):
    return type(value) is int and low <= value <= high


class Totals:
    """Only the event date and aggregate counters ever leave memory."""

    def __init__(self):
        root = os.environ.get("STATE_DIRECTORY")
        self.path = Path(root) / "duel-totals.json" if root else None
        self.rows = {}
        self.writer = None
        self.dirty = False
        if self.path:
            try:
                rows = json.loads(self.path.read_bytes())
                if isinstance(rows, dict):
                    for day, values in rows.items():
                        if (isinstance(values, dict) and set(values) == {"started", "completed"}
                                and all(number(n, 0, 10**12) for n in values.values())):
                            self.rows[day] = values
            except (OSError, ValueError, RecursionError):
                # An unavailable totals file must never prevent players connecting.
                pass
        self.date = None

    def roll(self):
        date = today()
        if date == self.date:
            return
        self.date = date
        days = [(date - timedelta(days=i)).isoformat() for i in range(7)]
        stale = self.rows.keys() - set(days)
        self.rows = {day: self.rows.get(day, dict(started=0, completed=0)) for day in days}
        if stale:
            self.save()

    def record(self, event):
        self.roll()
        self.rows[self.date.isoformat()][event] += 1
        self.save()

    def save(self):
        if self.path:
            self.dirty = True
            if self.writer is None or self.writer.done():
                self.writer = asyncio.create_task(self.flush())

    async def flush(self):
        # Serialize small snapshots on the event loop, do disk I/O off it.
        while self.dirty:
            self.dirty = False
            await asyncio.to_thread(self.write, json.dumps(self.rows))

    def write(self, text):
        try:
            self.path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
            scratch = self.path.with_suffix(".tmp")
            scratch.write_text(text, encoding="utf-8")
            scratch.replace(self.path)
        except OSError:
            # Retain counts in memory, retry at the next event.
            pass

    async def close(self, app):
        if self.writer:
            await self.writer


class Listing:
    def __init__(self, mode, hello, totals, judged=True):
        self.id = secrets.token_urlsafe(16)
        self.mode = mode
        self.target = 5 if judged and mode == "tour" else 2
        self.venue = hello["venue"]
        self.count = hello["count"] if mode == "team" else 2
        self.upgraded = hello["upgraded"]
        self.ranked = hello.get("ranked") is True
        self.totals = totals
        self.serial = -1
        self.viewers = 0
        self.permitted = 0
        self.live = None

    def observe(self, packet):
        # A new number alone cannot inflate totals. The relay must have seen
        # the restart for a duel or the all-ready barrier for a team.
        if packet["k"] == "start":
            if packet.get("n") == self.serial + 1:
                self.permitted = self.serial + 1
            return
        serial = packet.get("matchNo" if self.mode == "team" else "roundId")
        if serial != self.serial or self.serial < 0:
            return
        if self.mode == "team" and packet.get("rematch") is True:
            ready = packet.get("ready")
            if (isinstance(ready, list) and len(ready) == self.count
                    and all(i in ready for i in range(self.count))):
                self.permitted = self.serial + 1
            return
        # The final world always uses the ordered relay. A host can leave
        # immediately afterwards, before a separate final stats packet arrives.
        game = packet.get("g")
        if self.live and isinstance(game, dict) and game.get("stage") == "over":
            self.report(dict(matchNo=serial, stage="over", score=game.get("score"),
                             round=game.get("round"), venue=self.live["venue"], paused=False))

    def report(self, data):
        # Validate every displayed value. Ignore bad or old reports, including
        # any score update replayed after a result during a seat recovery.
        serial, stage = data.get("matchNo"), data.get("stage")
        venue, score, round_no = data.get("venue"), data.get("score"), data.get("round")
        latency, paused = data.get("latency"), data.get("paused")
        target = self.target
        if (not number(serial, 0, 9999) or stage not in ("ready", "fight", "result", "over")
                or not number(venue, 0, VENUES - 1) or (self.mode != "tour" and venue != self.venue)
                or not number(round_no, 1, 999) or type(paused) is not bool
                or not isinstance(score, list) or len(score) != 2
                or not all(number(p, 0, target) for p in score) or sum(score) > round_no
                or min(score) == target or (stage == "over" and max(score) != target)
                or (latency is not None and not number(latency, 0, 60_000))):
            return
        if serial == self.serial + 1 and serial == self.permitted and self.live is None:
            self.serial = serial
            self.viewers = 0  # A rematch has a fresh audience, even while the old sockets close.
            self.totals.record("started")
        elif (serial != self.serial or self.live is None or round_no < self.live["round"]
              or any(value < old for value, old in zip(score, self.live["score"]))):
            return
        if stage == "over":
            self.live = None
            self.totals.record("completed")
        else:
            self.live = dict(mode=self.mode, venue=venue, count=self.count, upgraded=self.upgraded, ranked=self.ranked,
                             round=round_no, score=score, latency=latency, paused=paused)


class Directory:
    def __init__(self, version):
        self.version = version
        # The relay owns room lifetimes. Browsing cannot keep one alive.
        self.rooms = WeakValueDictionary()
        self.totals = Totals()
        self.polls = {}

    def register(self, room, mode, hello):
        room.listing = Listing(mode, hello, self.totals, getattr(room, "judged", True))
        self.rooms[room.listing.id] = room

    def lookup(self, hello, team, waiting):
        key = hello.get("key")
        if "id" not in hello:
            if isinstance(key, str) and re.fullmatch("[A-Za-z0-9_-]{32}", key):
                room = waiting.get(key)
                return room if room and not room.listing else None
            return None
        code = hello["id"]
        if "key" in hello or not isinstance(code, str) or not re.fullmatch("[A-Za-z0-9_-]{22}", code):
            return None
        room = self.rooms.get(code)
        if (room is not None and (room.listing.mode == "team") == team
                and waiting.get(room.key) is room):
            return room
        return None

    def snapshot(self):
        waiting, live = [], []
        now = time.monotonic()
        for room in self.rooms.values():
            if room.done or room.expires <= now:
                continue
            row = room.listing
            if room.recovery:
                if row.live:
                    held = room.recovery.deadline is not None
                    live.append(dict(row.live, paused=held or row.live["paused"]))
                    if getattr(getattr(room, "contest", None), "shown", None):
                        live[-1]["watch"] = row.id
                        live[-1]["viewers"] = row.viewers
                continue
            seats = room.seats if row.mode == "team" else [room.host, room.guest]
            filled = sum(peer is not None for peer in seats)
            if seats[0] is not None and not seats[0].closed and filled < row.count:
                waiting.append(dict(id=row.id, mode=row.mode, count=row.count, filled=filled,
                                    venue=row.venue, upgraded=row.upgraded, ranked=row.ranked))
        self.totals.roll()
        return dict(waiting=waiting, live=live,
                    days=[dict(date=day, **row) for day, row in self.totals.rows.items()])

    def allowed(self, ip):
        # Polling the board never consumes a match admission or profile quota.
        now = time.monotonic()
        for address, (since, _) in list(self.polls.items()):
            if now - since >= 60:
                del self.polls[address]
        if len(self.polls) >= 2048 and ip not in self.polls:
            return False
        start, count = self.polls.get(ip, (now, 0))
        if count >= 480:  # 40 open lobbies behind one address.
            return False
        self.polls[ip] = start, count + 1
        return True

    async def browse(self, req, origin):
        def reply(status, data=None):
            return web.json_response(data or {}, status=status, headers={"Cache-Control": "no-store"})

        if req.headers.get("Origin") != origin:
            return reply(403)
        if not self.allowed(req.headers.get("X-Duel-IP", "local")):
            return reply(429)
        if req.content_type != "application/json":
            return reply(415)
        try:
            data = await req.json()
        except (ValueError, LookupError, RecursionError):
            return reply(400)
        if not isinstance(data, dict) or data.get("op") != "browse":
            return reply(400)
        if type(data.get("version")) is not int or data["version"] != self.version:
            return reply(409, {"reason": "version"})
        return reply(200, self.snapshot())
