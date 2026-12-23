"""Invitation service. No room list, request logs or persistent match state."""
import asyncio, json, secrets, socket, time, re
from collections import Counter
from aiohttp import web, WSMsgType
if __package__:
    from . import teams, profiles
else:
    # The isolated systemd process (-I) omits the script directory.
    if __name__ == "__main__":
        import sys
        from pathlib import Path
        sys.path.insert(0, str(Path(__file__).resolve().parent))
    import teams, profiles

ORIGIN = "https://duel.021c3e6c.nip.io"
ROOM_TTL = 15*60
MATCH_TTL = 3*3600
class Room:
    def __init__(self, seat, host):
        self.key = secrets.token_urlsafe(24)
        self.seat = seat
        self.host = host
        self.guest = None
        self.expires = time.monotonic()+ROOM_TTL
        self.done = False
    async def close(self):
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
    if sum(counts.values()) >= 64 or counts[ip] >= 8 or len(joins) >= 2048:
        return False
    old,n = joins.get(ip,(now,0))
    if n>=24:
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
    team = req.query.get("teams") == "1"
    ws = web.WebSocketResponse(heartbeat=25,timeout=2,compress=False,max_msg_size=65536 if team else 32768)
    if not ws.can_prepare(req).ok:
        raise web.HTTPBadRequest()
    counts[ip] += 1
    room = None
    try:
        await ws.prepare(req)
        raw = await ws.receive(timeout=8)
        if raw.type != WSMsgType.TEXT or len(raw.data)>180:
            return await refuse(ws, "invalid")
        hello = json.loads(raw.data)
        if not isinstance(hello,dict):
            return await refuse(ws, "invalid")
        if team:
            return await teams.play(ws, hello, refuse, ROOM_TTL, MATCH_TTL)
        host = hello.get("op") == "host"
        if host and type(hello.get("seat")) is int and hello["seat"] in (0,1):
            room=Room(hello["seat"],ws)
            pending[room.key]=room
            await ws.send_json({"op":"created","key":room.key})
        elif hello.get("op") == "join" and isinstance(hello.get("key"),str) and re.fullmatch('[A-Za-z0-9_-]{32}',hello["key"]):
            # Removing before awaiting makes a join exclusive even for simultaneous requests.
            room=pending.pop(hello["key"],None)
            if not room or room.done or room.host.closed or time.monotonic() > room.expires:
                return await refuse(ws,"expired")
            room.guest=ws
            room.expires=time.monotonic()+MATCH_TTL
            event={"op":"paired","seat":room.seat}
            await ws.send_json(event)
            await room.host.send_json(event)
        else:
            return await refuse(ws,"invalid")
        window=time.monotonic()
        msgs=size=0
        kinds={'ready','pause','ping','pong','bye','ice','path','sdp','start' if host else 'ctrl'}
        if host:
            kinds.add('world')
        while not room.done and not ws.closed:
            if time.monotonic() > room.expires:
                return await refuse(ws, "expired" if room.guest is None else "limit")
            try:
                msg=await ws.receive(timeout=10)
            except asyncio.TimeoutError:
                continue
            if msg.type != WSMsgType.TEXT:
                break
            now=time.monotonic()
            if now-window>1:
                window=now
                msgs=size=0
            msgs+=1
            size+=len(msg.data)
            if msgs>150 or size>490000:
                return await refuse(ws,"limit")
            data=json.loads(msg.data)
            if not isinstance(data,dict) or data.get("k") not in kinds or "op" in data:
                return await refuse(ws,"invalid")
            if data["k"]=='bye':
                break
            target=room.guest if host else room.host
            if target is not None and not target.closed:
                await asyncio.wait_for(target.send_str(msg.data), timeout=3)
    except (asyncio.TimeoutError,ConnectionError,ValueError,TypeError,RecursionError):
        pass
    finally:
        counts[ip]-=1
        if not counts[ip]:
            del counts[ip]
        if room is not None:
            await room.close()
        if not ws.closed:
            await ws.close()
    return ws

def application():
    app=web.Application(client_max_size=32768)
    app.router.add_get('/duel',duel,allow_head=False)
    app.router.add_post('/duel', profiles.handler(lambda: ORIGIN))
    return app

if __name__=="__main__":
    endpoint=socket.socket(fileno=3)
    if endpoint.family!=socket.AF_UNIX:
        raise RuntimeError('Expected a local systemd socket')
    web.run_app(application(),sock=endpoint,access_log=None,print=None,shutdown_timeout=3)
