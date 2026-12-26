"""Local sockets, real referee and disposable accounts. No deployed room is contacted."""
from contextlib import closing
import json
import sqlite3
import unittest
from unittest.mock import patch

from aiohttp import WSServerHandshakeError

from ranked130 import Room, VERSION, judge, rooms


@unittest.skipUnless(judge.Judge.ready(), "requires a built page and Node.js")
class Matches(Room):
    def referee(self):
        return judge.Judge()

    async def socket(self, packet, *, ip="local", team=False, device=None):
        ws = await (device or self.ada).ws_connect("/duel?teams=1" if team else "/duel",
                                                   headers={"X-Duel-IP": ip})
        self.addAsyncCleanup(ws.close)
        if packet:
            await ws.send_json(dict(packet, version=VERSION))
        return ws

    async def casual(self, kind="classic", guest=None):
        self.host = await self.socket(dict(op="host", account="Ada", seat=1, mode=kind, venue=3, public=True, upgraded=True))
        created = await self.hear(self.host, "created")
        self.guest = await self.socket(dict(op="join", account=None if guest else "Bob", id=created["publicId"]), device=guest or self.bob)
        for ws in (self.host, self.guest):
            self.assertTrue((await self.hear(ws, "paired"))["judged"])
        await self.ready(kind)

    async def ready(self, kind, n=0):
        for i, ws in enumerate((self.host, self.guest)):
            await ws.send_json(dict(k="ready", n=n, hero=i, venue=3+i, format=kind, upgraded=True,
                                    build={"power": 8}, look={"hand": "fiction"}, values={"life": 101}))
        while (data := await self.host.receive_json(timeout=3)).get("k") != "ready":
            pass
        self.assertFalse(data.get("values") or data.get("look") or data.get("build"))
        route = rooms.authority.route(kind, 3, 4, n)
        await self.host.send_json(dict(k="start", n=n, pair=[1, 0], route=route))
        if not n:
            self.keys = [(await self.hear(ws, "seat"))["ticket"] for ws in (self.host, self.guest)]
        for ws in (self.host, self.guest):
            while (data := await ws.receive_json(timeout=3)).get("k") != "start":
                pass
            self.assertEqual(data["route"], route)
            self.assertEqual([b["power"] for b in data["builds"]], [0, 0])
            self.assertEqual(data["looks"], [{}, {}])
        self.game = (await self.world(self.host))["g"]
        self.assertTrue(self.game["verified"])
        self.match = self.judge.duels[self.game["match"]]

    async def resume(self, key, *, team=False, ip="local"):
        ws = await self.socket(dict(op="resume", ticket=key), team=team, ip=ip)
        await self.hear(ws, "back")
        return ws

    def awards(self):
        with closing(sqlite3.connect(self.database)) as db:
            return db.execute("SELECT match_id,hero,won,casts FROM awards ORDER BY rowid").fetchall()

    async def test_account_opt_in(self):
        denied = await self.socket(dict(op="host", account="Bob", seat=1))
        self.assertEqual((await self.hear(denied, "error"))["reason"], "account")
        # A new guest tab sharing Ada's cookie must not play for Ada.
        await self.casual(guest=self.ada)
        self.assertIsNone(self.match.accounts[0])
        self.assertEqual(self.match.accounts[1][1], "Ada")
        self.judge.drop(self.match)
        self.game.update(stage="over", score=[2, 0], winner=0, round=2)
        self.match.picture(dict(g=self.game))
        self.assertEqual([row[1:3] for row in self.awards()], [(0, 0)])

    async def test_classic_reserve_replace_and_bound_handshakes(self):
        self.enterContext(patch.object(rooms, "PLAYERS", 8))
        await self.casual(guest=await self.device())
        # The original socket is still open and both seats fill the address.
        self.host = await self.resume(self.keys[0])
        self.assertEqual(rooms.counts["local"], 2)
        self.assertEqual((await self.world(self.host))["g"]["match"], self.game["match"])
        await self.guest.close()
        await self.hear(self.host, "hold")
        stray = await self.socket(dict(op="host", seat=0))
        self.assertEqual((await self.hear(stray, "error"))["reason"], "limit")
        probes = [await self.socket(None) for _ in range(rooms.PROBES_PER_IP)]
        with self.assertRaises(WSServerHandshakeError) as error:
            await self.socket(None)
        self.assertEqual(error.exception.status, 429)
        for ws in probes:
            await ws.close()
        self.guest = await self.resume(self.keys[1], ip="new")
        self.assertEqual(dict(rooms.counts), {"local": 1, "new": 1})
        self.assertEqual((await self.world(self.guest))["g"]["match"], self.game["match"])
        await self.host.send_json(dict(k="stats", stage="over", score=[2, 0], round=2, matchNo=0,
                                       venue=3, paused=False, latency=19))
        await self.host.send_json(dict(k="pause", v=True))
        while (await self.guest.receive_json(timeout=3)).get("k") != "pause":
            pass
        self.assertEqual(self.match.room.listing.live["score"], [0, 0])
        # An invented final picture cannot grant XP.
        await self.host.send_json(dict(k="world", g=dict(stage="over", score=[0, 2])))
        self.assertEqual((await self.hear(self.host, "error"))["reason"], "invalid")
        self.assertEqual(self.awards(), [])

    async def test_tour_route_receipts_and_rematch(self):
        await self.casual("tour")
        self.assertEqual(self.match.route, [3, 4, 5, 6, 7])
        await self.host.close()
        await self.hear(self.guest, "hold")
        self.host = await self.resume(self.keys[0])
        self.assertEqual((await self.world(self.host))["g"]["stop"], 0)
        # Inject referee results at the Node/Python boundary instead of waiting
        # for ten minutes. Repeated pictures never repeat a receipt.
        self.judge.drop(self.match)
        game = self.game
        for i in range(1, 6):
            game.update(stage="result", winner=1, score=[0, i], round=i, stop=i-1)
            game["players"][1]["uses"] = [i, 0, 0]
            self.match.picture(dict(g=game))
            self.match.picture(dict(g=game))
            self.assertEqual(self.match.room.listing.live["venue"], i+2)
        game["stage"] = "over"
        self.match.picture(dict(g=game))
        awards = self.awards()
        self.assertEqual(len(awards), 10)
        self.assertEqual(len({r[0] for r in awards}), 5)
        self.assertEqual([json.loads(r[3]) for r in awards if r[2]], [[1, 0, 0]] * 5)
        self.assertEqual(awards[-1][0], game["match"])
        await self.ready("tour", 1)
        self.assertNotEqual(game["match"], self.game["match"])
        self.assertEqual(self.match.route, [3, 4, 6, 5, 7])

    async def test_ranked_isolation(self):
        await self.pair()
        await self.begin()
        bad, line = self.host, self.guest
        key = (await self.world(bad))["g"]["match"]
        await self.pair(await self.player("Cat"), await self.player("Dog"))
        await self.begin()
        good = (await self.world(self.host))["g"]
        await bad.send_json(dict(k="ctrl", roundId=0, a=dict(x={}, seen=[2], guard="1", skill=None)))
        broken = self.judge.duels[key]
        with patch.object(broken, "picture", side_effect=RuntimeError("failed simulation")):
            await self.closed(line)
        self.assertNotIn(key, self.judge.duels)
        self.assertEqual(self.rows(), [])
        next_frame = (await self.world(self.host))["g"]
        self.assertEqual(next_frame["match"], good["match"])
        self.assertGreater(next_frame["t"], good["t"])
        await self.guest.send_json(dict(k="bye"))
        self.assertTrue((await self.hear(self.host, "ranked"))["won"])
        self.assertEqual(len(self.rows()), 1)

    async def team(self, count, public=False):
        self.enterContext(patch.object(rooms, "PLAYERS", 4))
        host = await self.socket(dict(op="host", account="Ada", public=public, count=count,
                                      picks=[0, 1, 2, 3], venue=1, upgraded=True), team=True)
        key = (await self.hear(host, "lobby"))["key"]
        invite = dict(id=self.app[rooms.BOARD].snapshot()["waiting"][0]["id"]) if public else dict(key=key)
        peers = [host]
        for i in range(1, count):
            ws = await self.socket(dict(op="join", **invite), ip=str(i), team=True, device=await self.device())
            await self.hear(ws, "lobby")
            peers.append(ws)
        for i, ws in enumerate(peers):
            await ws.send_json(dict(op="ready", seat=i, hero=i, value=True, build=dict(power=8)))
        starts = [await self.hear(ws, "start") for ws in peers]
        self.assertTrue(all(p["judged"] and p["builds"][0]["power"] == 0 for p in starts))
        return peers, starts

    async def team_packet(self, ws, **fields):
        while True:
            data = await ws.receive_json(timeout=4)
            if data.get("source") == "judge" and all(data["msg"].get(k) == v for k, v in fields.items()):
                return data["msg"]

    async def test_four_seat_global_limit_pause_and_rematch(self):
        peers, starts = await self.team(4)
        packet = await self.team_packet(peers[0], k="world")
        self.assertNotIn("viewers", packet)
        self.assertEqual(self.app[rooms.BOARD].snapshot()["live"], [])
        game = packet["g"]
        self.assertEqual(len(game["players"]), 4)
        denied = await self.socket(dict(op="host", seat=0), ip="visitor")
        self.assertEqual((await self.hear(denied, "error"))["reason"], "limit")
        peers[2] = await self.resume(starts[2]["ticket"], team=True, ip="moved")
        self.assertEqual(sum(rooms.counts.values()), 4)
        self.assertEqual((await self.team_packet(peers[2], k="world"))["g"]["match"], game["match"])
        for pause in (True, False):
            await peers[3].send_json(dict(k="pause", matchNo=0, v=pause))
            await self.team_packet(peers[0], k="pause", seats=[3] if pause else [])
        match = self.judge.duels[game["match"]]
        self.judge.drop(match)
        game.update(stage="over", score=[2, 0], winner=0, round=2)
        match.picture(dict(g=game))
        for ws in peers:
            await ws.send_json(dict(k="ctrl", rematch=True, matchNo=0, build=dict(power=8)))
        new = await self.team_packet(peers[1], rematch=True, ready=[0, 1, 2, 3])
        self.assertEqual(new["builds"][0]["power"], 0)
        again = await self.team_packet(peers[0], k="world", matchNo=1)
        self.assertNotEqual(again["g"]["match"], game["match"])
        self.assertEqual(len(self.awards()), 1)

    async def test_public_team_gallery(self):
        peers, starts = await self.team(4, public=True)
        first = await self.team_packet(peers[0], k="world")
        self.assertEqual(first["viewers"], 0)
        board = self.app[rooms.BOARD]
        code = board.snapshot()["live"][0]["watch"]
        viewer = await self.device()
        async with viewer.ws_connect(f"/duel?watch={code}&version={VERSION}") as feed:
            frame = await feed.receive_json(timeout=3)
            self.assertEqual(frame["viewers"], 1)
            self.assertEqual(len(frame["g"]["players"]), 4)
            self.assertNotIn("match", frame["g"])
            self.assertEqual(sum(rooms.counts.values()), 4)
            peers[2] = await self.resume(starts[2]["ticket"], team=True, ip="moved")
            for ws in peers:
                packet = await self.team_packet(ws, k="world", viewers=1)
                self.assertEqual(packet["g"]["match"], first["g"]["match"])
                self.assertNotIn("viewers", packet["g"])
            self.assertEqual(board.snapshot()["live"][0]["viewers"], 1)
        for ws in peers:
            await self.team_packet(ws, k="world", viewers=0)
        self.assertEqual(board.snapshot()["live"][0]["viewers"], 0)

    async def test_co_op(self):
        peers, _ = await self.team(2)
        game = (await self.team_packet(peers[0], k="world"))["g"]
        self.assertEqual(len(game["players"]), 4)
        self.assertEqual(game["score"], [0, 0])


if __name__ == "__main__":
    unittest.main()
