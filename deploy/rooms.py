"""Invitation service. No room list, request logs or persistent match state."""
import asyncio, json, socket, time, re
from collections import Counter
from aiohttp import web, WSMsgType
if __package__:
    from . import teams, profiles, reconnect
else:
    # The isolated systemd process (-I) omits the script directory.
    if __name__ == "__main__":
        import sys
        from pathlib import Path
        sys.path.insert(0, str(Path(__file__).resolve().parent))
    import teams, profiles, reconnect

ORIGIN = "https://duel.021c3e6c.nip.io"
ROOM_TTL = 15*60
MATCH_TTL = 3*3600
class Room:
    def __init__(self, seat, host, key):
        self.key = key
        self.seat = seat
        self.host = host
        self.guest = None
        self.expires = time.monotonic()+ROOM_TTL
        self.done = False
        self.recovery = None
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
    lost = True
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
        if hello.get("op") == "resume":
            room = await reconnect.resume(ws, hello, False)
            if room is None:
                return await refuse(ws, "expired")
            host = room.recovery.peers[0] is ws
        elif host and type(hello.get("seat")) is int and hello["seat"] in (0,1):
            ticket,key=reconnect.invitation(hello)
            old=pending.get(key)
            room=Room(hello["seat"],ws,key)
            room.version = hello.get("version")
            pending[key]=room
            await ws.send_json({"op":"created","key":key,"ticket":ticket})
            if old:
                # The host is back before the server noticed the dead line.
                await old.close()
        elif hello.get("op") == "join" and isinstance(hello.get("key"),str) and re.fullmatch('[A-Za-z0-9_-]{32}',hello["key"]):
            # Removing before awaiting makes a join exclusive even for simultaneous requests.
            room=pending.pop(hello["key"],None)
            if not room or room.done or room.host.closed or time.monotonic() > room.expires:
                return await refuse(ws,"expired")
            if room.version != hello.get("version"):
                return await refuse(ws, "version")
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
                lost = False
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
            now=time.monotonic()
            if now-window>1:
                window=now
                msgs=size=0
            msgs+=1
            size+=len(msg.data)
            lost = False
            if msgs>150 or size>490000:
                return await refuse(ws,"limit")
            data=json.loads(msg.data)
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
                target = room.recovery.peers[int(host)]
            else:
                target=room.guest if host else room.host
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
    app.router.add_get('/duel',duel,allow_head=False)
    app.router.add_post('/duel', profiles.handler(lambda: ORIGIN))
    return app

if __name__=="__main__":
    endpoint=socket.socket(fileno=3)
    if endpoint.family!=socket.AF_UNIX:
        raise RuntimeError('Expected a local systemd socket')
    web.run_app(application(),sock=endpoint,access_log=None,print=None,shutdown_timeout=3)
