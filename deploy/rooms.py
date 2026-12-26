"""Relay for unlisted invitations and explicitly public rooms."""
import asyncio, json, os, socket, time
from collections import Counter
from aiohttp import web, WSMsgType
if __package__:
    from . import authority, teams, profiles, reconnect, directory, usage, ranked, matchlog
else:
    # The isolated systemd process (-I) omits the script directory.
    if __name__ == "__main__":
        import sys
        from pathlib import Path
        sys.path.insert(0, str(Path(__file__).resolve().parent))
    import authority, teams, profiles, reconnect, directory, usage, ranked, matchlog

# A second copy, such as a test version, sets its own address.
ORIGIN = os.environ.get("DUEL_ORIGIN") or "https://duel.021c3e6c.nip.io"
ROOM_TTL = 15*60
MATCH_TTL = 3*3600
# Connections to rooms. One address may hold a quarter, since a school or a phone network shares one.
PLAYERS = int(os.environ.get("DUEL_PLAYERS") or 64)
BOARD = web.AppKey("matches", directory.Directory)
LADDER = web.AppKey("ladder", ranked.Ladder)
LOCAL_PRACTICE = web.AppKey("local_practice", bool)


class Room:
    def __init__(self, seat, host, key):
        self.key = key
        self.seat = seat
        self.host = host
        self.guest = None
        self.fixture = None
        self.judged = False
        self.accounts = [None, None]
        self.ranked = None  # The host's account in a ranked room.
        self.contest = None
        self.expires = time.monotonic()+ROOM_TTL
        self.done = False
        self.recovery = None
        self.listing = None
    async def close(self):
        if self.recovery:
            return await self.recovery.end()
        if self.done:
            return
        self.done = True
        if pending.get(self.key) is self:
            pending.pop(self.key, None)
        for ws in (self.host, self.guest):
            if ws is not None and not ws.closed:
                await ws.close(code=1000, message=b'Room closed')

pending = {}
counts = Counter()
joins = {}
# Only a short greeting may exceed room capacity. It cannot become a new
# seat. This also covers an ordinary tab whose old socket appears half-open.
handshakes = Counter()
PROBES, PROBES_PER_IP, PROBE_TIMEOUT = 16, 4, 2


def full(ip):
    return sum(counts.values()) >= PLAYERS or counts[ip] >= max(1, PLAYERS // 4)


def allowed(ip, *, returning=False):
    now = time.monotonic()
    for key in list(joins):
        if now-joins[key][0] > 60:
            joins.pop(key, None)
    if (not returning and full(ip)) or (len(joins) >= 2048 and ip not in joins):
        return False
    old,n = joins.get(ip,(now,0))
    if n>=96:
        return False
    joins[ip] = (old,n+1)
    return True


class Place:
    def __init__(self, ip):
        self.ip, self.reserved = ip, False
        self.probe = full(ip)
        self.counter = handshakes if self.probe else counts
        self.counter[ip] += 1

    def release(self):
        if self.counter is not None:
            self.counter[self.ip] -= 1
            if not self.counter[self.ip]:
                del self.counter[self.ip]
            self.counter = None

    def move(self, ip):
        # A network switch can bring existing players together on one IP.
        # Count them there and prohibit new seats until the count falls.
        if self.ip != ip:
            self.release()
            self.ip, self.counter = ip, counts
            counts[ip] += 1


async def refuse(ws, reason):
    await ws.send_json({"op":"error","reason":reason})
    await ws.close(code=1008)
    return ws

class Connection:
    """Forward a paired socket, tracking how it ended even when a receive raises."""
    def __init__(self):
        self.lost = True
        self.blame = True

    async def forward(self, ws, room, host, ladder):
        window=time.monotonic()
        msgs=size=0
        kinds={'ready','pause','ping','pong','bye','start' if host else 'ctrl'}
        if room.judged:
            kinds.add('ctrl')
        elif host:
            kinds.add('world')
        if not room.judged and not room.listing:
            kinds.update(('ice','path','sdp'))
        while not room.done and not ws.closed:
            if time.monotonic() > room.expires:
                self.lost = self.blame = False
                return await refuse(ws, "expired" if room.guest is None else "limit")
            try:
                msg=await ws.receive(timeout=reconnect.IDLE if room.recovery else 10)
            except asyncio.TimeoutError:
                if room.recovery:
                    break
                continue
            if msg.type != WSMsgType.TEXT:
                break
            if room.recovery and ws not in room.recovery.peers:
                break
            # Drain at a steady pace. A line that stalled delivers several seconds at once.
            now=time.monotonic()
            msgs=max(0,msgs-150*(now-window))+1
            size=max(0,size-490000*(now-window))+len(msg.data)
            window=now
            if room.contest and await room.contest.watch():
                self.lost = False
                return await refuse(ws, "limit")
            self.lost = False
            if msgs>450 or size>1470000:
                return await refuse(ws,"limit")
            data=json.loads(msg.data, parse_constant=teams.invalid_constant)
            if isinstance(data, dict) and data.get("k") == "stats":
                self.lost = True
                if host and room.listing and room.recovery and not room.recovery.deadline:
                    if room.contest:
                        ping = data.get("latency")
                        room.contest.latency = ping if directory.number(ping, 0, 60000) else None
                    else:
                        room.listing.report(data)
                continue
            if not isinstance(data,dict) or data.get("k") not in kinds or "op" in data:
                return await refuse(ws,"invalid")
            if data["k"]=='bye':
                break
            self.lost = True
            if (data["k"] == "start" and room.guest is not None and not room.recovery
                    and room.version == reconnect.VERSION):
                room.recovery = reconnect.Seats(room, [room.host, room.guest], False)
                for peer, key in zip(room.recovery.peers, room.recovery.keys):
                    await peer.send_json({"op":"seat","ticket":key})
            if room.recovery:
                if data["k"] == "ping" and data.get("heartbeat") is True:
                    await ws.send_json({"op":"pulse"})
                    continue
                if room.recovery.deadline:
                    continue
                if host and room.listing and data["k"] in ("start", "world"):
                    room.listing.observe(data)
                target = room.recovery.peers[int(host)]
            else:
                target=room.guest if host else room.host
            if room.contest:
                if data["k"] == "ping":
                    # The server decides, so what counts is the way to the server.
                    await ws.send_json({"k":"pong","v":data.get("v")})
                    continue
                heard = room.contest.hear(int(not host), data)
                if heard is False:
                    self.lost = False
                    return await refuse(ws, "invalid")
                if heard is None:
                    continue
                if data["k"] == "ready":
                    data.pop("values", None)
                    data["build"], data["look"] = None, {}
                if data["k"] == "start":
                    if room.ranked:
                        accounts = [room.accounts[room.contest.seat(i)] for i in (0, 1)]
                        data["builds"], data["looks"] = authority.equipment(ladder.root, accounts, data["pair"], False)
                    # Neither host nor guest starts with client-claimed gear.
                    await ws.send_json(data)
            payload = json.dumps(data, allow_nan=False) if room.judged else msg.data
            if target is not None and not target.closed:
                try:
                    async with asyncio.timeout(3):
                        await target.send_str(payload)
                except (ConnectionError, asyncio.TimeoutError):
                    if not room.recovery:
                        break
                    await room.recovery.lost(target)


async def duel(req):
    if req.headers.get("Origin") != ORIGIN:
        raise web.HTTPForbidden()
    ip = req.headers.get('X-Duel-IP','local')
    if not allowed(ip, returning=True) or (full(ip) and (
            sum(handshakes.values()) >= PROBES or handshakes[ip] >= PROBES_PER_IP)):
        raise web.HTTPTooManyRequests()
    board = req.app[BOARD]
    team = req.query.get("teams") == "1"
    ws = web.WebSocketResponse(heartbeat=25,timeout=2,compress=False,max_msg_size=65536 if team else 32768)
    if not ws.can_prepare(req).ok:
        raise web.HTTPBadRequest()
    ws[reconnect.APP] = req.app
    place = ws[reconnect.PLACE] = Place(ip)
    room = None
    line = Connection()
    try:
        await ws.prepare(req)
        raw = await ws.receive(timeout=PROBE_TIMEOUT if place.probe else 8)
        if raw.type != WSMsgType.TEXT or len(raw.data)>512:
            return await refuse(ws, "invalid")
        hello = json.loads(raw.data)
        if not isinstance(hello,dict):
            return await refuse(ws, "invalid")
        if place.probe and hello.get("op") != "resume":
            return await refuse(ws, "limit")
        ladder = req.app[LADDER]
        judged = not req.app[LOCAL_PRACTICE] or hello.get("ranked") is True
        if judged and hello.get("op") != "resume":
            if type(hello.get("version")) is not int or hello["version"] != reconnect.VERSION:
                return await refuse(ws, "version")
            if not ladder.judge.ready():
                return await refuse(ws, "unavailable")
        if team:
            if judged and hello.get("op") != "resume":
                ws[reconnect.ACCOUNT] = authority.participant(ladder, req, hello)
                if ws[reconnect.ACCOUNT] is False:
                    return await refuse(ws, "account")
            return await teams.play(ws, hello, refuse, ROOM_TTL, MATCH_TTL, board, ladder if judged else None)
        host = hello.get("op") == "host"
        if hello.get("op") == "resume":
            room = await reconnect.resume(ws, hello, False)
            if room is None:
                return await refuse(ws, "expired")
            host = room.recovery.peers[0] is ws
        elif host and type(hello.get("seat")) is int and hello["seat"] in (0,1):
            if type(hello.get("public", False)) is not bool:
                return await refuse(ws, "invalid")
            if type(hello.get("ranked", False)) is not bool:
                return await refuse(ws, "invalid")
            player = None
            if hello.get("ranked"):
                if type(hello.get("version")) is not int or hello["version"] != reconnect.VERSION:
                    return await refuse(ws, "version")
                if hello.get("public") and (hello.get("mode") != "classic" or hello.get("upgraded") is not False):
                    return await refuse(ws, "invalid")
                player = req.app[LADDER].who(req)
                if not player:
                    return await refuse(ws, "signin")
                if not req.app[LADDER].judge.ready():
                    return await refuse(ws, "unavailable")
            fixture = hello.get("fixture")
            if fixture is not None and (not player or hello.get("public") or
                                         not hasattr(ladder, "authorize_fixture") or
                                         not ladder.authorize_fixture(fixture, player[0])):
                return await refuse(ws, "fixture")
            ticket,key=reconnect.invitation(hello)
            room=Room(hello["seat"],ws,key)
            room.ranked, room.fixture, room.judged = player, fixture, judged
            if judged:
                room.accounts[0] = player or authority.participant(ladder, req, hello)
                if room.accounts[0] is False:
                    return await refuse(ws, "account")
            if fixture is not None:
                ladder.publish_fixture(fixture, room)
            room.version = hello.get("version")
            if hello.get("public"):
                if type(room.version) is not int or room.version != reconnect.VERSION:
                    return await refuse(ws, "version")
                if (hello.get("mode") not in ("classic", "tour")
                        or not directory.number(hello.get("venue"), 0, directory.VENUES - 1)
                        or type(hello.get("upgraded")) is not bool):
                    return await refuse(ws, "invalid")
                board.register(room, hello["mode"], hello)
            old, pending[key] = pending.get(key), room
            created = {"op":"created","key":key,"ticket":ticket}
            if room.listing:
                created["publicId"] = room.listing.id
            await ws.send_json(created)
            if old:
                # The host is back before the server noticed the dead line.
                await old.close()
        elif hello.get("op") == "join":
            candidate = board.lookup(hello, False, pending)
            if not candidate or candidate.done or candidate.host.closed or time.monotonic() >= candidate.expires:
                return await refuse(ws,"expired")
            if (candidate.version != hello.get("version")
                    or type(candidate.version) is not type(hello.get("version"))):
                return await refuse(ws, "version")
            player = None
            if candidate.ranked:
                # Nobody plays for points, or shows their name, without having agreed to it.
                if hello.get("ranked") is not True:
                    return await refuse(ws, "ranked")
                player = req.app[LADDER].who(req)
                if not player:
                    return await refuse(ws, "signin")
                if player[0] == candidate.ranked[0]:
                    return await refuse(ws, "self")
            if candidate.fixture != hello.get("fixture") or (candidate.fixture is not None and
                    not ladder.authorize_fixture(candidate.fixture, player[0], candidate.ranked[0])):
                return await refuse(ws, "fixture")
            if candidate.judged:
                guest = player or authority.participant(ladder, req, hello)
                if guest is False:
                    return await refuse(ws, "account")
                if guest and candidate.accounts[0] and guest[0] == candidate.accounts[0][0]:
                    return await refuse(ws, "self")
                candidate.accounts[1] = guest
            # Claim only after validation, without yielding to concurrent joins.
            room = pending.pop(candidate.key)
            room.guest=ws
            room.expires=time.monotonic()+MATCH_TTL
            event={"op":"paired","seat":room.seat}
            if room.judged:
                event["judged"] = True
            if room.fixture is not None:
                event["fixture"] = room.fixture
            if player:
                room.contest = ranked.Contest(req.app[LADDER], room, player)
                event["ranked"] = [req.app[LADDER].card(p) for p in room.contest.players]
            elif room.judged:
                room.contest = authority.Casual(ladder, room)
            await ws.send_json(event)
            await room.host.send_json(event)
        else:
            return await refuse(ws,"invalid")
        await line.forward(ws, room, host, ladder)
    except (asyncio.TimeoutError,ConnectionError,ValueError,TypeError,RecursionError):
        pass
    finally:
        if not place.reserved:
            place.release()
        if room is not None:
            # A room that is already closed, also by its operator, blames nobody.
            back = room.recovery and (line.lost or ws not in room.recovery.peers)
            if room.contest and line.blame and not back and not room.done:
                await asyncio.shield(room.contest.left(int(not host)))
            if room.recovery and ws not in room.recovery.peers:
                pass
            elif room.recovery and line.lost:
                await asyncio.shield(room.recovery.lost(ws))
            else:
                await asyncio.shield(room.close())
        if not ws.closed:
            await ws.close()
    return ws

def application(*, local_practice=False):
    if __package__:
        from . import competition, spectate
    else:
        import competition, spectate
    app=web.Application(client_max_size=32768)
    # Only a local test harness can turn on the host-driven practice transport.
    app[LOCAL_PRACTICE] = local_practice
    board = app[BOARD] = directory.Directory(reconnect.VERSION)
    app.on_cleanup.append(board.totals.close)
    ladder = app[LADDER] = ranked.Ladder()
    app.on_startup.append(ladder.warmup)
    events = competition.Competition(ladder, pending)
    gallery = spectate.Spectators()
    app.on_cleanup.append(ladder.judge.close)
    played, records = usage.Usage(), matchlog.MatchLog()
    app.on_shutdown.append(reconnect.shutdown)
    app.on_cleanup.append(played.close)
    profile = profiles.handler(lambda: ORIGIN)

    async def post(req):
        if req.query.get("competition") == "1":
            return await events.handle(req, ORIGIN, board)
        if req.query.get("record") == "1":
            return await records.handle(req, ORIGIN)
        if req.query.get("matches") == "1":
            return (await played.handle(req, ORIGIN) or await ladder.handle(req, ORIGIN, board)
                    or await board.browse(req, ORIGIN))
        return await profile(req)

    async def entry(req):
        if "watch" in req.query:
            return await gallery.watch(req, ORIGIN, board)
        return await duel(req)

    app.router.add_get('/duel',entry,allow_head=False)
    app.router.add_post('/duel', post)
    return app

if __name__=="__main__":
    endpoint=socket.socket(fileno=3)
    if endpoint.family!=socket.AF_UNIX:
        raise RuntimeError('Expected a local systemd socket')
    web.run_app(application(),sock=endpoint,access_log=None,print=None,shutdown_timeout=3)
