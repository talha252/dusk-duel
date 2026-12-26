"""Ephemeral, private seat reservations and invitations that outlive a dropped line."""
import asyncio
import base64
import hashlib
import re
import secrets
import time

try:
    from aiohttp.web import ResponseKey
except ImportError:
    # The offline packer also reads VERSION with only the standard library.
    ResponseKey = str

try:
    from . import guests
except ImportError:
    import guests

PLACE = ResponseKey("place")
APP = ResponseKey("application")
ACCOUNT = ResponseKey("account")
VERSION = 19
GRACE = 15
# Everyone in the game, in the order of the game's roster. Append new fighters. Saves and statistics use the position.
FIGHTERS = ("Kaien", "Yura", "Ren", "Merve", "Talha", "Enes", "Ferit", "Ahmet Hakan", "Haluk", "Arda", "Sanjar")
FIGHTERS = guests.joined(FIGHTERS)
IDLE = 5
# Keys are delivered only to their own socket, never in the shareable invitation.
tickets = {}


def invitation(hello):
    """Return the host's private ticket and the key for the link they share.

    Phones drop the line while the host sends the link from another app. The same
    ticket opens the same link again. The key is only a digest, so a friend who
    has the link cannot take the host's place.
    """
    ticket = hello.get("ticket")
    if not isinstance(ticket, str) or not re.fullmatch("[A-Za-z0-9_-]{32}", ticket):
        ticket = secrets.token_urlsafe(24)
    digest = hashlib.sha256(ticket.encode()).digest()
    return ticket, base64.urlsafe_b64encode(digest[:24]).decode()


class Seats:
    def __init__(self, room, peers, team):
        self.room = room
        self.app = peers[0][APP]
        self.peers = peers
        self.team = team
        self.lock = asyncio.Lock()
        self.deadline = self.timer = None
        self.closing = set()
        # Move capacity from the sockets to the seats. A disconnected seat
        # remains occupied throughout the grace window, even on another IP.
        self.places = [peer[PLACE] for peer in peers]
        for place in self.places:
            place.reserved = True
        self.keys = [secrets.token_urlsafe(32) for _ in peers]
        for seat, key in enumerate(self.keys):
            tickets[key] = (self, seat)

    def remaining(self):
        return max(0, self.deadline - time.monotonic()) if self.deadline else 0

    async def notify(self, op):
        msg = {"op": op, "remaining": round(1000 * self.remaining())}
        # Do not let one stalled write keep the room locked past expiry.
        await asyncio.gather(*(asyncio.wait_for(ws.send_json(msg), timeout=1)
                               for ws in self.peers if ws is not None and not ws.closed),
                             return_exceptions=True)
        contest = getattr(self.room, "contest", None)
        if contest:
            contest.freeze()

    async def lost(self, ws):
        async with self.lock:
            if self.room.done or ws not in self.peers:
                return
            self.peers[self.peers.index(ws)] = None
            if not self.deadline:
                self.deadline = time.monotonic() + GRACE
                self.timer = asyncio.create_task(self.expire())
            await self.notify("hold")

    async def expire(self):
        await asyncio.sleep(self.remaining())
        async with self.lock:
            if self.timer is asyncio.current_task():
                contest = getattr(self.room, "contest", None)
                if contest:
                    await contest.expired([i for i, ws in enumerate(self.peers) if ws is None])
                await self.end(4002)

    async def end(self, code=4001):
        if self.room.done:
            return
        self.room.done = True
        for place in self.places:
            place.release()
        for key in self.keys:
            tickets.pop(key, None)
        if self.timer and self.timer is not asyncio.current_task():
            self.timer.cancel()
        await asyncio.gather(*(ws.close(code=code) for ws in self.peers
                               if ws is not None and not ws.closed), return_exceptions=True)

    async def attach(self, ws, seat):
        async with self.lock:
            if (self.room.done or self.room.expires <= time.monotonic()
                    or (self.deadline and not self.remaining())):
                return False
            # Relinquish this handshake's temporary quota. Only the original
            # seat counts, even if the old handler has not noticed the drop.
            ws[PLACE].release()
            self.places[seat].move(ws[PLACE].ip)
            ws[PLACE] = self.places[seat]
            old = self.peers[seat]
            # A mobile network switch can leave the old TCP socket half-open.
            # Replace its identity first, so late packets and cleanup are harmless.
            self.peers[seat] = ws
            if old is not None and not old.closed:
                # Python holds running tasks only weakly. Keep this one until the old socket has closed.
                closing = asyncio.create_task(old.close(code=4003))
                self.closing.add(closing)
                closing.add_done_callback(self.closing.discard)
            if None in self.peers:
                await self.notify("hold")
            else:
                if self.timer:
                    self.timer.cancel()
                self.deadline = self.timer = None
                await self.notify("back")
            return True


async def resume(ws, hello, team):
    key = hello.get("ticket")
    entry = tickets.get(key) if isinstance(key, str) else None
    if not entry or hello.get("version") != VERSION:
        return None
    seats, seat = entry
    if seats.team != team or not await seats.attach(ws, seat):
        return None
    return seats.room

async def shutdown(app):
    # Close reservations even when all their sockets are temporarily offline.
    active = {seats for seats, _ in tickets.values() if seats.app is app}
    await asyncio.gather(*(seats.end() for seats in active))
