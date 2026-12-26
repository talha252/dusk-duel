"""Public and private Team Duel lobbies. The server simulates online matches."""
import asyncio
import json
import re
import time

from aiohttp import WSMsgType

if __package__:
    from . import authority, directory, reconnect
else:
    import authority, directory, reconnect

waiting = {}
VERSION = reconnect.VERSION


def index(value, count):
    return type(value) is int and 0 <= value < count


def invalid_constant(_):
    raise ValueError("Non-finite JSON number")


def loadout(build):
    """Only pass bounded upgrade data, never the player's profile."""
    if not isinstance(build, dict):
        return None
    result = {}
    for key in ("power", "guard", "speed"):
        if not index(build.get(key), 9):
            return None
        result[key] = build[key]
    for key, minimum, maximum in (("skills", 1, 5), ("paths", 0, 1)):
        values = build.get(key)
        if not isinstance(values, list) or len(values) != 3:
            return None
        if any(not index(v, maximum+1) or v < minimum for v in values):
            return None
        result[key] = values
    return result


def outfit(look):
    """What a fighter wears, by slot. It is only shown, so anything odd is left out."""
    look = look if isinstance(look, dict) else {}
    names = [(k, v) for k, v in look.items() if isinstance(v, str) and all(re.fullmatch("[a-z0-9-]{1,30}", x) for x in (k, v))]
    return dict(names[:12])


class TeamRoom:
    def __init__(self, hello, room_ttl, match_ttl, ladder):
        self.ladder, self.contest = ladder, None
        self.ticket, self.key = reconnect.invitation(hello)
        self.expires = time.monotonic() + room_ttl
        self.match_ttl = match_ttl
        self.picks = hello["picks"]
        self.venue = hello["venue"]
        self.upgraded = hello["upgraded"]
        self.seats = [None] * hello["count"]
        self.lock = asyncio.Lock()
        self.started = self.done = False
        self.recovery = None
        self.listing = None
        self.reset()

    async def close(self):
        if self.recovery:
            await self.recovery.end()

    def reset(self):
        self.offers = [-1] * len(self.seats)
        self.ready = [False] * len(self.seats)
        self.builds = [None] * 4
        self.looks = [{}] * 4

    async def publish(self):
        if all(self.ready):
            if self.ladder:
                self.accounts = [ws.get(reconnect.ACCOUNT) for ws in self.seats]
                self.contest = authority.Casual(self.ladder, self, team=True)
                self.contest.route = [self.venue]
                self.contest.setup(self.picks)
                self.builds, self.looks = self.contest.builds, self.contest.looks
            self.started = True
            self.recovery = reconnect.Seats(self, self.seats, True)
            self.expires = time.monotonic() + self.match_ttl
            waiting.pop(self.key, None)
        snapshot = dict(op="start" if self.started else "lobby", version=VERSION,
                        venue=self.venue, picks=self.picks, upgraded=self.upgraded,
                        humans=[i for i, peer in enumerate(self.seats) if peer is not None],
                        ready=self.ready, offers=self.offers)
        if self.ladder:
            snapshot["judged"] = True
        if self.started:
            snapshot["looks"] = self.looks
            snapshot["builds"] = self.builds
        await asyncio.wait_for(asyncio.gather(*(
            peer.send_json(dict(snapshot, seat=i,
                                ticket=self.recovery.keys[i] if self.started else self.ticket if i == 0 else None,
                                key=self.key if i == 0 and not self.started else None))
            for i, peer in enumerate(self.seats) if peer is not None and not peer.closed
        )), timeout=3)
        if self.contest:
            self.contest.begin()

    async def enter(self, ws):
        async with self.lock:
            if self.done or self.started or time.monotonic() >= self.expires:
                return "expired"
            if None not in self.seats:
                return "full"
            if self.ladder and ws.get(reconnect.ACCOUNT) and any(
                    peer is not None and peer.get(reconnect.ACCOUNT) == ws[reconnect.ACCOUNT] for peer in self.seats):
                return "self"
            self.seats[self.seats.index(None)] = ws
            await self.publish()

    async def leave(self, ws, lost):
        if self.recovery:
            if ws not in self.seats:
                return
            if lost:
                return await self.recovery.lost(ws)
            return await self.recovery.end()
        async with self.lock:
            if self.done or ws not in self.seats:
                return
            self.seats[self.seats.index(ws)] = None
            if not self.started and self.seats[0] is not None:
                self.reset()
                try:
                    await self.publish()
                    return
                except (asyncio.TimeoutError, ConnectionError):
                    pass
            self.done = True
            if waiting.get(self.key) is self:
                del waiting[self.key]
        await asyncio.gather(*(s.close() for s in self.seats if s is not None and not s.closed),
                             return_exceptions=True)

    def edit(self, seat, msg):
        op, target = msg.get("op"), msg.get("seat")
        if op == "ready" and type(msg.get("value")) is bool:
            # A queued Ready click may refer to a previous pick or team.
            if target != seat or msg.get("hero") != self.picks[seat]:
                return True
            build = None
            if not self.ladder and self.upgraded and msg["value"]:
                build = loadout(msg.get("build"))
                if build is None:
                    return False
            self.ready[seat] = msg["value"]
            self.builds[seat] = build
            self.looks[seat] = outfit(msg.get("look"))
            self.offers[seat] = -1
            return True
        if self.ready[seat]:
            return True
        count = len(self.seats)
        if op == "pick" and index(target, 4) and index(msg.get("hero"), len(reconnect.FIGHTERS)):
            if target != seat and not (seat == 0 and target >= count):
                return False
            hero = msg["hero"]
            if hero in self.picks:
                other = self.picks.index(hero)
                if other < count and self.seats[other] is not None:
                    return True
                self.picks[other] = self.picks[target]
            self.picks[target] = hero
            return True
        if op == "move" and seat and index(target, count) and target:
            if target == seat or self.offers[seat] == target:
                self.offers[seat] = -1
            elif self.seats[target] is None or self.offers[target] == seat:
                self.seats[seat], self.seats[target] = self.seats[target], self.seats[seat]
                self.picks[seat], self.picks[target] = self.picks[target], self.picks[seat]
                self.reset()
            else:
                self.offers[seat] = target
            return True
        return False

    async def route(self, ws, msg, raw):
        if msg.get("k") == "stats":
            if self.listing and self.started and ws is self.seats[0] and not self.recovery.deadline:
                if self.contest:
                    self.contest.latency = msg.get("latency") if directory.number(msg.get("latency"), 0, 60000) else None
                else:
                    self.listing.report(msg)
            return True
        if "op" in msg:
            async with self.lock:
                if not self.done and not self.started:
                    if not self.edit(self.seats.index(ws), msg):
                        return False
                    await self.publish()
            return True
        if not self.started:
            return False
        seat = self.seats.index(ws)
        if msg.get("k") == "ping" and msg.get("heartbeat") is True:
            await ws.send_json({"op": "pulse"})
            return True
        if self.recovery.deadline:
            return True
        if self.contest:
            if msg.get("k") == "ping" and type(msg.get("v")) in (int, float) and 0 <= msg["v"] < 2**53:
                await ws.send_json(dict(source="judge", msg=dict(k="pong", matchNo=self.contest.n, v=msg["v"])))
                return True
            return await self.contest.team_input(seat, msg)
        if msg.get("k") not in ("pause", "ping", "world" if seat == 0 else "ctrl"):
            return False
        if self.listing and seat == 0 and msg["k"] == "world":
            self.listing.observe(msg)
        # Sender identity is assigned here, outside the user-supplied payload.
        frame = '{"from":%d,"msg":%s}' % (seat, raw)
        recipients = self.seats[1:] if seat == 0 else self.seats[:1]
        async def deliver(peer):
            try:
                async with asyncio.timeout(3):
                    await peer.send_str(frame)
            except (asyncio.TimeoutError, ConnectionError):
                await self.recovery.lost(peer)
        ready = [peer for peer in recipients if peer is not None and not peer.closed]
        if len(ready) == 1:
            await deliver(ready[0])
        elif ready:
            await asyncio.gather(*(deliver(peer) for peer in ready))
        return True


async def play(ws, hello, refuse, room_ttl, match_ttl, board, ladder=None):
    if type(hello.get("version")) is not int or hello["version"] != VERSION:
        return await refuse(ws, "version")
    host = hello.get("op") == "host"
    resume = hello.get("op") == "resume"
    old = None
    if resume:
        room = await reconnect.resume(ws, hello, True)
        if room is None:
            return await refuse(ws, "expired")
        host = room.seats[0] is ws
    elif host:
        picks = hello.get("picks")
        if (type(hello.get("public", False)) is not bool
                or type(hello.get("count")) is not int or hello["count"] not in (2, 4)
                or type(hello.get("upgraded")) is not bool or not index(hello.get("venue"), directory.VENUES)
                or not isinstance(picks, list) or len(picks) != 4
                or not all(index(hero, len(reconnect.FIGHTERS)) for hero in picks) or len(set(picks)) != 4):
            return await refuse(ws, "invalid")
        room = TeamRoom(hello, room_ttl, match_ttl, ladder)
        if hello.get("public"):
            board.register(room, "team", hello)
        old, waiting[room.key] = waiting.get(room.key), room
    elif hello.get("op") == "join":
        room = board.lookup(hello, True, waiting)
        if room is None:
            return await refuse(ws, "expired")
    else:
        return await refuse(ws, "invalid")
    lost = True
    try:
        error = None if resume else await room.enter(ws)
        if error:
            return await refuse(ws, error)
        if old:
            # The host is back before the server noticed the dead line. Guests join again.
            await old.leave(old.seats[0], True)
        window = time.monotonic()
        packets = size = 0
        while not ws.closed and not room.done:
            remaining = room.expires - time.monotonic()
            if remaining <= 0:
                lost = False
                return await refuse(ws, "limit" if room.started else "expired")
            try:
                msg = await ws.receive(timeout=min(reconnect.IDLE if room.started else 10, remaining))
            except asyncio.TimeoutError:
                if room.started:
                    break
                continue
            if msg.type != WSMsgType.TEXT or room.done or ws not in room.seats:
                break
            # Drain at a steady pace. A line that stalled mid-match delivers several seconds at once.
            pace, flow, burst = (100, 2_000_000 if host else 100_000, 3) if room.started else (20, 100_000, 1)
            now = time.monotonic()
            length = len(msg.data.encode("utf-8"))
            packets = max(0, packets - pace * (now - window)) + 1
            size = max(0, size - flow * (now - window)) + length
            window = now
            lost = False
            if (packets > burst * pace or size > burst * flow
                    or (length > 2048 and not (room.started and host))):
                return await refuse(ws, "limit")
            data = json.loads(msg.data, parse_constant=invalid_constant)
            if isinstance(data, dict) and data.get("k") == "bye":
                break
            # The caller can disappear while awaiting a pulse or fan-out.
            lost = True
            if not isinstance(data, dict) or not await room.route(ws, data, msg.data):
                lost = False
                return await refuse(ws, "invalid")
    finally:
        # aiohttp may cancel this handler as soon as the TCP connection closes.
        # The remaining clients still need a fresh lobby or a clean match end.
        await asyncio.shield(room.leave(ws, lost))
    return ws
