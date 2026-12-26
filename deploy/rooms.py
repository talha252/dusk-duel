"""Relay for unlisted invitations and explicitly public rooms."""
import asyncio, json, os, socket, time
from collections import Counter
from aiohttp import web, WSMsgType
if __package__:
    from . import teams, profiles, reconnect, directory, usage, ranked, matchlog
else:
    # The isolated systemd process (-I) omits the script directory.
    if __name__ == "__main__":
        import sys
        from pathlib import Path
        sys.path.insert(0, str(Path(__file__).resolve().parent))
    import teams, profiles, reconnect, directory, usage, ranked, matchlog

# A second copy, such as a test version, sets its own address.
ORIGIN = os.environ.get("DUEL_ORIGIN") or "https://duel.021c3e6c.nip.io"
ROOM_TTL = 15*60
MATCH_TTL = 3*3600
# Connections to rooms. One address may hold a quarter, since a school or a phone network shares one.
PLAYERS = int(os.environ.get("DUEL_PLAYERS") or 64)
BOARD = web.AppKey("matches", directory.Directory)
LADDER = web.AppKey("ladder", ranked.Ladder)


class Room:
    def __init__(self, seat, host, key):
        self.key = key
        self.seat = seat
        self.host = host
        self.guest = None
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
def allowed(ip):
    now = time.monotonic()
    for key in list(joins):
        if now-joins[key][0] > 60:
            joins.pop(key, None)
    if sum(counts.values()) >= PLAYERS or counts[ip] >= PLAYERS//4 or len(joins) >= 2048:
        return False
    old,n = joins.get(ip,(now,0))
    if n>=96:
        return False
    joins[ip] = (old,n+1)
    return True

async def refuse(ws, reason):
    await ws.send_json({"op":"error","reason":reason})
    await ws.close(code=1008)
    return ws

async def duel(req):
    if req.headers.get("Origin") != ORIGIN:
        raise web.HTTPForbidden()
    ip = req.headers.get('X-Duel-IP','local')
    if not allowed(ip):
        raise web.HTTPTooManyRequests()
    board = req.app[BOARD]
    team = req.query.get("teams") == "1"
    ws = web.WebSocketResponse(heartbeat=25,timeout=2,compress=False,max_msg_size=65536 if team else 32768)
    if not ws.can_prepare(req).ok:
        raise web.HTTPBadRequest()
    counts[ip] += 1
    room = None
    lost = True
    blame = True
    try:
        await ws.prepare(req)
        raw = await ws.receive(timeout=8)
        if raw.type != WSMsgType.TEXT or len(raw.data)>180:
            return await refuse(ws, "invalid")
        hello = json.loads(raw.data)
        if not isinstance(hello,dict):
            return await refuse(ws, "invalid")
        if team:
            return await teams.play(ws, hello, refuse, ROOM_TTL, MATCH_TTL, board)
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
            ticket,key=reconnect.invitation(hello)
            room=Room(hello["seat"],ws,key)
            room.ranked = player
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
            await ws.send_json({"op":"created","key":key,"ticket":ticket})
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
            # Claim only after validation, without yielding to concurrent joins.
            room = pending.pop(candidate.key)
            room.guest=ws
            room.expires=time.monotonic()+MATCH_TTL
            event={"op":"paired","seat":room.seat}
            if player:
                room.contest = ranked.Contest(req.app[LADDER], room, player)
                event["ranked"] = [req.app[LADDER].card(p) for p in room.contest.players]
            await ws.send_json(event)
            await room.host.send_json(event)
        else:
            return await refuse(ws,"invalid")
        window=time.monotonic()
        msgs=size=0
        kinds={'ready','pause','ping','pong','bye','start' if host else 'ctrl'}
        if room.ranked:
            kinds.add('ctrl')
        elif host:
            kinds.add('world')
        if not room.ranked and not room.listing:
            kinds.update(('ice','path','sdp'))
        while not room.done and not ws.closed:
            if time.monotonic() > room.expires:
                lost = blame = False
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
                lost = False
                return await refuse(ws, "limit")
            lost = False
            if msgs>450 or size>1470000:
                return await refuse(ws,"limit")
            data=json.loads(msg.data)
            if isinstance(data, dict) and data.get("k") == "stats":
                lost = True
                if host and room.listing and room.recovery and not room.recovery.deadline:
                    room.listing.report(data)
                continue
            if not isinstance(data,dict) or data.get("k") not in kinds or "op" in data:
                return await refuse(ws,"invalid")
            if data["k"]=='bye':
                break
            lost = True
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
                    lost = False
                    return await refuse(ws, "invalid")
                if heard is None:
                    continue
            if target is not None and not target.closed:
                try:
                    await asyncio.wait_for(target.send_str(msg.data), timeout=3)
                except (ConnectionError, asyncio.TimeoutError):
                    if not room.recovery:
                        break
                    await room.recovery.lost(target)
    except (asyncio.TimeoutError,ConnectionError,ValueError,TypeError,RecursionError):
        pass
    finally:
        counts[ip]-=1
        if not counts[ip]:
            del counts[ip]
        if room is not None:
            # A room that is already closed, also by its operator, blames nobody.
            back = room.recovery and (lost or ws not in room.recovery.peers)
            if room.contest and blame and not back and not room.done:
                await asyncio.shield(room.contest.left(int(not host)))
            if room.recovery and ws not in room.recovery.peers:
                pass
            elif room.recovery and lost:
                await asyncio.shield(room.recovery.lost(ws))
            else:
                await asyncio.shield(room.close())
        if not ws.closed:
            await ws.close()
    return ws

def application():
    app=web.Application(client_max_size=32768)
    board = app[BOARD] = directory.Directory(reconnect.VERSION)
    app.on_cleanup.append(board.totals.close)
    ladder = app[LADDER] = ranked.Ladder()
    app.on_cleanup.append(ladder.judge.close)
    played, records = usage.Usage(), matchlog.MatchLog()
    app.on_cleanup.append(played.close)
    profile = profiles.handler(lambda: ORIGIN)

    async def post(req):
        if req.query.get("record") == "1":
            return await records.handle(req, ORIGIN)
        if req.query.get("matches") == "1":
            return (await played.handle(req, ORIGIN) or await ladder.handle(req, ORIGIN, board)
                    or await board.browse(req, ORIGIN))
        return await profile(req)

    app.router.add_get('/duel',duel,allow_head=False)
    app.router.add_post('/duel', post)
    return app

if __name__=="__main__":
    endpoint=socket.socket(fileno=3)
    if endpoint.family!=socket.AF_UNIX:
        raise RuntimeError('Expected a local systemd socket')
    web.run_app(application(),sock=endpoint,access_log=None,print=None,shutdown_timeout=3)
