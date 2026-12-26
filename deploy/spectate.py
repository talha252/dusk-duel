"""Only public listings expose a read-only feed. Viewers never enter the seat allocator."""
import asyncio
from collections import Counter
import json

from aiohttp import web


class Spectators:
    LIMIT = 32
    PER_IP = 12

    def __init__(self):
        self.active = Counter()

    @staticmethod
    def project(room):
        source = room.contest.shown
        paused = bool(room.recovery.deadline or (room.listing.live or {}).get("paused"))
        venue = (room.listing.live or {}).get("venue", room.listing.venue)
        viewers = room.listing.viewers
        old = getattr(room, "_gallery", None)
        if old and old[0] is source and old[1:4] == (paused, venue, viewers):
            return old[-1]
        data = json.loads(source)
        game = data.get("msg", data)["g"]
        for private in ("match", "receipt", "verified", "seed", "ticket", "replay"):
            game.pop(private, None)
        payload = json.dumps(dict(g=game, paused=paused, venue=venue, viewers=viewers), separators=(",", ":"))
        room._gallery = source, paused, venue, viewers, payload
        return payload

    async def watch(self, req, origin, board):
        if req.headers.get("Origin") != origin or req.query.get("version") != str(board.version):
            raise web.HTTPForbidden()
        ip = req.headers.get("X-Duel-IP", "local")
        if not board.allowed(ip) or self.active.total() >= self.LIMIT or self.active[ip] >= self.PER_IP:
            raise web.HTTPTooManyRequests()
        room = board.rooms.get(req.query["watch"])
        if not (room and not room.done and room.listing.live and room.recovery and
                room.contest and room.contest.shown):
            raise web.HTTPNotFound()
        listing = room.listing
        serial = listing.serial
        self.active[ip] += 1
        try:
            ws = web.WebSocketResponse(max_msg_size=256, heartbeat=15)
            await ws.prepare(req)
            if room.done or not listing.live or listing.serial != serial:
                await ws.close()
                return ws
            read = asyncio.create_task(ws.receive())
            listing.viewers += 1
            try:
                sent = None
                while (not read.done() and not ws.closed and not room.done and
                       listing.serial == serial and room.contest.shown):
                    # One outstanding send, no frame queue. A client sending any application data exits.
                    latest = self.project(room)
                    if latest is not sent:
                        await asyncio.wait_for(ws.send_str(latest), .75)
                        sent = latest
                    if not room.listing.live:
                        break
                    await asyncio.sleep(.05)
            except (TimeoutError, ConnectionError):
                pass
            finally:
                if listing.serial == serial:
                    listing.viewers -= 1
                read.cancel()
                await asyncio.gather(read, return_exceptions=True)
                await ws.close()
            return ws
        finally:
            self.active[ip] -= 1
            if not self.active[ip]:
                del self.active[ip]
