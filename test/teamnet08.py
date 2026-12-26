"""Team relay tests using only loopback sockets."""
import asyncio
from pathlib import Path
import sys
import unittest

from aiohttp import WSServerHandshakeError, WSMsgType
from aiohttp.test_utils import AioHTTPTestCase

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import serve

ORIGIN = "https://127.0.0.1:8443"
PATH = "/duel?teams=1"
VERSION = serve.rooms.reconnect.VERSION
HOST = dict(op="host", version=VERSION, count=4, picks=[0, 1, 2, 3], venue=8, upgraded=False)
BUILD = dict(power=4, speed=5, guard=1, skills=[1, 5, 3], paths=[0, 1, 1])


class TeamRelay(AioHTTPTestCase):
    async def get_application(self):
        serve.rooms.joins.clear()
        self.clients = []
        return serve.application(ORIGIN, local_practice=True)

    async def asyncTearDown(self):
        await asyncio.gather(*(ws.close() for ws in self.clients))
        await super().asyncTearDown()

    async def open(self, packet, path=PATH):
        ws = await self.client.ws_connect(path, origin=ORIGIN)
        self.clients.append(ws)
        await ws.send_json(packet)
        return ws

    async def reject(self, packet, reason="invalid", path=PATH):
        ws = await self.open(packet, path)
        self.assertEqual(await ws.receive_json(timeout=2), dict(op="error", reason=reason))
        await ws.close()

    async def snapshot(self, op="lobby"):
        entries = [await ws.receive_json(timeout=3) for ws in self.players]
        self.tickets = []
        for i, entry in enumerate(entries):
            self.assertEqual(entry["op"], op)
            self.assertEqual(entry.pop("seat"), self.seats[i])
            ticket = entry.pop("ticket")
            if op == "start":
                self.assertRegex(ticket, "^[a-zA-Z0-9_-]{43}$")
                self.assertNotIn(ticket, self.tickets)
                self.tickets.append(ticket)
            elif i == 0:
                self.host_ticket = ticket
            else:
                self.assertIsNone(ticket)
            key = entry.pop("key")
            if i == 0 and op == "lobby":
                self.assertRegex(key, "^[a-zA-Z0-9_-]{32}$")
                self.assertNotEqual(key, self.host_ticket)
                self.join = dict(op="join", version=VERSION, key=key)
            else:
                self.assertIsNone(key)
        self.assertTrue(all(e == entries[0] for e in entries))
        for ticket in self.tickets:
            self.assertNotIn(ticket, str(entries))
        self.current = entries[0]
        return self.current

    async def create(self, **options):
        self.players = [await self.open(dict(HOST, **options))]
        self.seats = [0]
        await self.snapshot()

    async def add(self, seat):
        self.players.append(await self.open(self.join))
        self.seats.append(seat)
        return await self.snapshot()

    async def ready(self, i, starts=False, build=BUILD, look=None):
        seat = self.seats[i]
        await self.players[i].send_json(dict(op="ready", seat=seat, value=True,
                                             hero=self.current["picks"][seat], build=build, look=look))
        return await self.snapshot("start" if starts else "lobby")


class Teams(TeamRelay):
    async def test_invites(self):
        with self.assertRaises(WSServerHandshakeError) as denied:
            await self.client.ws_connect(PATH, origin="https://invalid.example")
        self.assertEqual(denied.exception.status, 403)
        await self.reject(dict(HOST, version=8), "version")
        await self.reject(dict(HOST, count=3))
        await self.reject(dict(HOST, picks=[1, 2, 3, 1]))
        await self.reject(dict(HOST, picks=[True, 2, 3, 4]))
        await self.reject(dict(HOST, venue=11))
        await self.reject(dict(HOST, upgraded=1))
        await self.create(count=2)
        await self.reject(self.join, "expired", path="/duel")
        await self.add(1)
        await self.reject(self.join, "full")

    async def test_host_returns(self):
        await self.create(count=2)
        await self.add(1)
        link, ticket, guest = self.join, self.host_ticket, self.players[1]
        # A friend knows the link but not the ticket. Hosting with it opens another room.
        await self.create(count=2, ticket=link["key"])
        self.assertNotEqual(self.join, link)
        # The previous line still looks open when the host comes back.
        await self.create(count=2, ticket=ticket, picks=[5, 1, 2, 3])
        self.assertEqual(self.join, link)
        self.assertEqual((await guest.receive(timeout=3)).type, WSMsgType.CLOSE)
        self.assertEqual((await self.add(1))["picks"], [5, 1, 2, 3])
        # The next time the server notices first, and the guest is too early.
        await self.players[0].close()
        await self.reject(link, "expired")
        await self.create(count=2, ticket=ticket)
        self.assertEqual(self.join, link)
        await self.add(1)

    async def test_teams_and_disconnect(self):
        await self.create()
        await self.add(1)
        await self.players[1].send_json(dict(op="move", seat=2))
        self.seats[1] = 2
        self.assertEqual((await self.snapshot())["picks"], [0, 2, 1, 3])
        await self.add(1)
        await self.add(3)
        await self.players[1].send_json(dict(op="move", seat=1))
        self.assertEqual((await self.snapshot())["offers"], [-1, -1, 1, -1])
        await self.players[2].send_json(dict(op="move", seat=2))
        self.seats = [0, 1, 2, 3]
        self.assertEqual((await self.snapshot())["picks"], [0, 1, 2, 3])
        await self.ready(0)
        await self.players.pop().close()
        self.seats.pop()
        state = await self.snapshot()
        self.assertEqual(state["humans"], [0, 1, 2])
        self.assertFalse(any(state["ready"]))
        await self.add(3)
        await self.players[2].send_json(dict(op="pick", seat=2, hero=0))
        self.assertEqual((await self.snapshot())["picks"], [0, 1, 2, 3])
        await self.players[2].send_json(dict(op="pick", seat=2, hero=7))
        self.assertEqual((await self.snapshot())["picks"], [0, 1, 7, 3])
        for i in range(3):
            await self.ready(i, look=dict(hat="fez", face="<b>", back=7) if i == 1 else "odd")
        start = await self.ready(3, starts=True)
        self.assertEqual(start["builds"], [None]*4)
        # What someone wears travels along, and anything odd in it is left out.
        self.assertEqual(start["looks"], [{}, dict(hat="fez"), {}, {}])
        await self.reject(self.join, "expired")
        # Clients cannot choose the envelope's from field. A guest can reach
        # only the host. Host packets fan out to all three guests.
        control = {"k": "ctrl", "from": 1, "a": {"atk": True}}
        await self.players[3].send_json(control)
        self.assertEqual(await self.players[0].receive_json(timeout=2), {"from": 3, "msg": control})
        for packet in [dict(k="pause", v=True), dict(k="ping", v=9)] + [dict(k="world", g="X"*40960)]*26:
            await self.players[0].send_json(packet)
            for ws in self.players[1:]:
                self.assertEqual(await ws.receive_json(timeout=2), {"from": 0, "msg": packet})
        await self.players[2].send_json(dict(k="world", g={}))
        self.assertEqual((await self.players[2].receive_json(timeout=2))["reason"], "invalid")
        await self.players[2].close()
        for i in (0, 1, 3):
            self.assertEqual((await self.players[i].receive(timeout=3)).type, WSMsgType.CLOSE)

    async def test_coop(self):
        await self.create(count=2, upgraded=True)
        await self.add(1)
        await self.players[0].send_json(dict(op="pick", seat=2, hero=6))
        self.assertEqual((await self.snapshot())["picks"], [0, 1, 6, 3])
        await self.players[1].send_json(dict(op="pick", seat=1, hero=6))
        self.assertEqual((await self.snapshot())["picks"], [0, 6, 1, 3])
        await self.players[1].send_json(dict(op="ready", seat=1, value=True, hero=6,
                                             build=dict(BUILD, skills=[1, 2, 6])))
        invalid = self.players.pop()
        self.seats.pop()
        self.assertEqual((await invalid.receive_json(timeout=2))["reason"], "invalid")
        await invalid.close()
        await self.snapshot()
        await self.add(1)
        await self.ready(1, build=dict(BUILD, privateData="unused"))
        start = await self.ready(0, starts=True)
        self.assertEqual(start["builds"], [BUILD, BUILD, None, None])
        await self.players[0].send_json(dict(k="bye"))
        self.assertEqual((await self.players[1].receive(timeout=3)).type, WSMsgType.CLOSE)


if __name__ == "__main__":
    unittest.main()
