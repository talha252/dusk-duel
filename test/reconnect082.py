"""Reconnect running duels through real local WebSocket connections."""
import asyncio
import unittest
from unittest.mock import patch

from aiohttp import WSMsgType

from teamnet08 import PATH, VERSION, TeamRelay, serve

reconnect = serve.rooms.reconnect
DUEL = "/duel"


class Reconnect(TeamRelay):
    async def duel(self):
        # Host chooses the second fighter slot. The connection's role and
        # player index must stay separate when either socket is replaced.
        self.path = DUEL
        host = await self.open(dict(op="host", version=VERSION, seat=1), DUEL)
        invite = await host.receive_json(timeout=2)
        self.assertEqual(set(invite), {"op", "key", "ticket"})
        self.assertEqual(invite["op"], "created")
        self.join = dict(op="join", version=VERSION, key=invite["key"])
        guest = await self.open(self.join, DUEL)
        self.players = [host, guest]
        for ws in self.players:
            self.assertEqual(await ws.receive_json(timeout=2), dict(op="paired", seat=1))
        start = dict(k="start", n=0, pair=[5, 1], route=[2])
        await host.send_json(start)
        self.tickets = []
        for ws in self.players:
            seat = await ws.receive_json(timeout=2)
            self.assertEqual(set(seat), {"op", "ticket"})
            self.assertEqual(seat["op"], "seat")
            self.assertRegex(seat["ticket"], "^[a-zA-Z0-9_-]{43}$")
            self.assertNotIn(seat["ticket"], self.tickets)
            self.tickets.append(seat["ticket"])
        self.assertEqual(await guest.receive_json(timeout=2), start)

    async def team(self, count=4):
        self.path = PATH
        await self.create(count=count)
        for i in range(1, count):
            await self.add(i)
        for i in range(count):
            await self.ready(i, starts=i == count - 1)

    async def notice(self, op):
        for ws in self.players:
            if not ws.closed:
                msg = await ws.receive_json(timeout=2)
                self.assertEqual(set(msg), {"op", "remaining"})
                self.assertEqual(msg["op"], op)
                self.assertIs(type(msg["remaining"]), int)
                if op == "hold":
                    self.assertGreater(msg["remaining"], 0)
                    self.assertLessEqual(msg["remaining"], reconnect.GRACE * 1000)
                else:
                    self.assertEqual(msg["remaining"], 0)

    async def drop(self, i):
        await self.players[i].close()
        await self.notice("hold")

    async def resume(self, i, op="back"):
        # A stale seat hint must never determine the sender's role.
        packet = dict(op="resume", version=VERSION, ticket=self.tickets[i], seat=int(i == 0))
        self.players[i] = await self.open(packet, self.path)
        await self.notice(op)

    async def traffic(self):
        host = self.players[0]
        world = dict(k="world", g={"clock": 34, "score": [1, 0]}, matchNo=1)
        await host.send_json(world)
        for i, guest in enumerate(self.players[1:], 1):
            expected = world if self.path == DUEL else {"from": 0, "msg": world}
            self.assertEqual(await guest.receive_json(timeout=2), expected)
            ctrl = dict(k="ctrl", a=dict(atk=True, aimAt=i ^ 2), matchNo=1)
            await guest.send_json(ctrl)
            expected = ctrl if self.path == DUEL else {"from": i, "msg": ctrl}
            self.assertEqual(await host.receive_json(timeout=2), expected)

    async def ended(self, code=4001):
        for ws in self.players:
            if not ws.closed:
                msg = await ws.receive(timeout=2)
                self.assertEqual(msg.type, WSMsgType.CLOSE)
                self.assertEqual(msg.data, code)
        self.assertTrue(set(self.tickets).isdisjoint(reconnect.tickets))
        await self.reject(dict(op="resume", version=VERSION, ticket=self.tickets[0]), "expired", self.path)

    async def test_duel_both_roles(self):
        self.assertEqual(reconnect.GRACE, 15)
        await self.duel()
        await self.drop(1)
        host = self.players[0]
        # Heartbeats still work while normal game packets are suspended.
        await host.send_json(dict(k="world", g={"clock": 0}))
        await host.send_json(dict(k="ping", heartbeat=True))
        self.assertEqual(await host.receive_json(timeout=2), dict(op="pulse"))
        await self.resume(1)
        await self.traffic()
        await self.drop(0)
        await self.resume(0)
        await self.traffic()
        await self.players[1].send_json(dict(k="bye"))
        await self.ended()

    async def check_stall(self):
        # A phone line can hold five seconds of play and deliver them at once.
        host, guest = self.players[:2]
        ctrl = dict(k="ctrl", a=dict(x=1, z=0, seen=12.25), matchNo=1)
        world = dict(k="world", g=dict(fx="." * 3000), matchNo=1)
        for sender, receiver, packet, count in ((guest, host, ctrl, 220), (host, guest, world, 160)):
            for _ in range(count):
                await sender.send_json(packet)
            for _ in range(count):
                msg = await receiver.receive_json(timeout=2)
                self.assertEqual(msg.get("msg", msg), packet)
        # A sender who never stops is still turned away.
        for _ in range(1200):
            if guest.closed:
                break
            await guest.send_json(ctrl)
        while (msg := await guest.receive(timeout=2)).type == WSMsgType.TEXT and "error" not in msg.data:
            pass
        self.assertEqual(msg.json(), dict(op="error", reason="limit"))

    async def test_duel_stalled_line_catches_up(self):
        await self.duel()
        await self.check_stall()

    async def test_team_stalled_line_catches_up(self):
        await self.team()
        await self.check_stall()

    async def check_tickets(self, wrong_path, version_error):
        await self.drop(1)
        packet = dict(op="resume", version=VERSION, ticket=self.tickets[1])
        await self.reject(packet, "expired", wrong_path)
        await self.reject(self.join, "expired", self.path)
        await self.reject(dict(packet, version=9), version_error, self.path)
        for invalid in [None, True, [], self.join["key"], "X" * 43]:
            await self.reject(dict(packet, ticket=invalid), "expired", self.path)
        await self.resume(1)
        await self.traffic()
        await self.players[0].send_json(dict(k="bye"))
        await self.ended()

    async def test_duel_rejects_wrong_route_invitation_and_invalid_tickets(self):
        await self.duel()
        await self.check_tickets(PATH, "expired")

    async def test_team_rejects_wrong_route_invitation_and_invalid_tickets(self):
        await self.team()
        await self.check_tickets(DUEL, "version")

    async def test_team_multiple_missing_seats(self):
        await self.team()
        await self.drop(3)
        seats = reconnect.tickets[self.tickets[0]][0]
        deadline = seats.deadline
        await self.drop(0)
        await self.resume(3, "hold")
        self.assertEqual(seats.deadline, deadline)
        await self.players[2].send_json(dict(k="ctrl", a=dict(atk=True)))
        await self.players[2].send_json(dict(k="ping", heartbeat=True))
        self.assertEqual(await self.players[2].receive_json(timeout=2), dict(op="pulse"))
        await self.resume(0)
        self.assertIsNone(seats.deadline)
        self.assertIsNone(seats.timer)
        await self.traffic()
        await self.drop(2)
        await self.players[1].send_json(dict(k="bye"))
        await self.ended()

    async def test_coop_replaces_stale_socket(self):
        await self.team(2)
        old = self.players[1]
        await self.resume(1)
        msg = await old.receive(timeout=2)
        self.assertEqual((msg.type, msg.data), (WSMsgType.CLOSE, 4003))
        await self.traffic()
        await self.players[0].send_json(dict(k="bye"))
        await self.ended()

    async def test_coop_loss_while_replying_to_heartbeat(self):
        await self.team(2)
        seats = reconnect.tickets[self.tickets[0]][0]
        guest = self.players[1]
        with patch.object(seats.peers[1], "send_json", side_effect=ConnectionError):
            await guest.send_json(dict(k="ping", heartbeat=True))
            self.assertEqual((await guest.receive(timeout=2)).type, WSMsgType.CLOSE)
            await self.notice("hold")
        await self.resume(1)
        await self.traffic()
        await self.players[0].send_json(dict(k="bye"))
        await self.ended()

    async def check_role(self, index, packet):
        for create in [self.duel, self.team]:
            await create()
            await self.drop(index)
            await self.resume(index)
            peer = self.players[index]
            await peer.send_json(packet)
            self.assertEqual(await peer.receive_json(timeout=2), dict(op="error", reason="invalid"))
            await peer.close()
            await self.ended()

    async def test_resumed_guest_cannot_publish_world(self):
        await self.check_role(1, dict(k="world", g={}))

    async def test_resumed_host_cannot_issue_guest_input(self):
        await self.check_role(0, dict(k="ctrl", a={"dash": True}))

    async def test_expiry_releases_all_tickets(self):
        with patch.object(reconnect, "GRACE", 0.25):
            for create in [self.duel, self.team]:
                await create()
                await self.drop(0)
                await self.ended(4002)

    async def test_expiry_without_remaining_players(self):
        with patch.object(reconnect, "GRACE", 0.25):
            await self.duel()
            seats = reconnect.tickets[self.tickets[0]][0]
            await self.drop(1)
            await self.drop(0)
            await asyncio.wait_for(seats.timer, timeout=2)
            self.assertTrue(seats.room.done)
            self.assertTrue(all(peer is None for peer in seats.peers))
            await self.ended(4002)


if __name__ == "__main__":
    unittest.main()
