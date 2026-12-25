"""Ranked duels: who may play, what counts, and the ratings that follow. Loopback relay, disposable database."""
import asyncio
from contextlib import closing
import os
from pathlib import Path
import sqlite3
import sys
import tempfile
import time
import unittest
from unittest.mock import patch

from aiohttp import ClientSession, CookieJar, WSMsgType
from aiohttp.test_utils import TestServer

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from deploy import profiles, ranked, reconnect, rooms

VERSION = reconnect.VERSION
HOST = dict(op="host", version=VERSION, seat=1, ranked=True)
SECRET = "a long passphrase"


class Ranked(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        tmp = self.enterContext(tempfile.TemporaryDirectory())
        self.database = Path(tmp) / "profiles.sqlite3"
        self.enterContext(patch.dict(os.environ, {"STATE_DIRECTORY": tmp}))
        self.enterContext(patch.object(rooms, "ORIGIN", "https://duel.invalid"))
        self.enterContext(patch.object(ranked, "SHORTEST", 0))
        # A cheap hash. These tests are not about passphrases.
        self.enterContext(patch.object(profiles, "password_hash", lambda word, salt: (word.encode() + salt)[:32]))
        rooms.joins.clear()
        self.app = rooms.application()
        self.server = await self.enterAsyncContext(TestServer(self.app))
        self.ada, self.bob = await self.player("Ada"), await self.player("Bob")

    async def device(self):
        rooms.joins.clear()
        endpoint = self.server.make_url("/")
        return await self.enterAsyncContext(ClientSession(
            base_url=endpoint, headers={"Origin": rooms.ORIGIN},
            cookie_jar=CookieJar(unsafe=True, treat_as_secure_origin=[endpoint])))

    async def player(self, name):
        device = await self.device()
        fighters = [dict(xp=0, matches=0, wins=0, uses=[0] * 3, paths=[0] * 3, gear=[0] * 3) for _ in range(8)]
        async with device.post("/duel?profile=1", json=dict(op="register", name=name, password=SECRET, data=dict(
                career=dict(v=1, fighters=fighters), lessons=[], best=0))) as response:
            self.assertEqual(response.status, 200)
        return device

    async def ask(self, **data):
        async with self.ada.post("/duel?matches=1", json=data) as response:
            self.assertEqual(response.status, 200)
            return await response.json()

    async def open(self, device, **packet):
        rooms.joins.clear()
        ws = await device.ws_connect("/duel")
        self.addAsyncCleanup(ws.close)
        await ws.send_json(packet)
        return ws

    async def hear(self, ws, op):
        """The next message of this kind. The seat tickets and the game's own messages pass by."""
        while True:
            message = await ws.receive(timeout=3)
            self.assertEqual(message.type, WSMsgType.TEXT, f"closed before {op}")
            data = message.json()
            if data.get("op") == op:
                if op == "error":
                    await ws.close()
                return data

    async def closed(self, ws):
        while (await ws.receive(timeout=3)).type == WSMsgType.TEXT:
            pass

    async def pair(self, host=None, guest=None):
        self.host = await self.open(host or self.ada, **HOST)
        key = (await self.hear(self.host, "created"))["key"]
        self.guest = await self.open(guest or self.bob, op="join", version=VERSION, key=key, ranked=True)
        self.cards = [(await self.hear(ws, "paired"))["ranked"] for ws in (self.host, self.guest)]
        self.assertEqual(*self.cards)

    async def begin(self, n=0, heroes=(3, 3)):
        for ws, hero in zip((self.guest, self.host), reversed(heroes)):
            await ws.send_json(dict(k="ready", n=n, hero=hero, format="classic", upgraded=False))
        # The relay reads the two lines on its own. Let the guest's message arrive first.
        while (await self.host.receive_json(timeout=3)).get("k") != "ready":
            pass
        # The host plays the second fighter, so the pair is in the other order.
        await self.host.send_json(dict(k="start", n=n, pair=[heroes[1], heroes[0]], route=[0]))
        while (await self.guest.receive_json(timeout=3)).get("k") != "start":
            pass

    async def show(self, host, guest, stage="fight", n=0):
        await self.host.send_json(dict(k="world", roundId=n, seq=1, g=dict(score=[guest, host], stage=stage)))
        while (await self.guest.receive_json(timeout=3)).get("k") != "world":
            pass

    async def play(self, n=0, won=True, seen=None):
        """A whole duel, two to nothing. seen is the score the guest's page reports, or None for the real one."""
        await self.begin(n)
        for points in (0, 1, 2):
            await self.show(*(points, 0)[::1 if won else -1], n=n)
        await self.show(*(2, 0)[::1 if won else -1], stage="over", n=n)
        await self.guest.send_json(dict(k="result", n=n, score=seen or ([0, 2] if won else [2, 0])))
        return [await self.hear(ws, "ranked") for ws in (self.host, self.guest)]

    def rows(self):
        with closing(sqlite3.connect(self.database)) as db:
            return db.execute("SELECT host_fighter,guest_fighter,host_score,guest_score,winner,ended,state FROM ranked").fetchall()

    async def test_who_may_play(self):
        stranger = await self.device()
        self.assertEqual((await self.hear(await self.open(stranger, **HOST), "error"))["reason"], "signin")
        self.assertEqual((await self.hear(await self.open(self.ada, **dict(HOST, version=VERSION - 1)), "error"))["reason"], "version")
        for bad in (dict(upgraded=True), dict(mode="tour")):
            packet = dict(HOST, **dict(dict(public=True, mode="classic", venue=0, upgraded=False), **bad))
            self.assertEqual((await self.hear(await self.open(self.ada, **packet), "error"))["reason"], "invalid")
        host = await self.open(self.ada, **HOST)
        key = (await self.hear(host, "created"))["key"]
        for device, consent, reason in ((self.bob, {}, "ranked"), (stranger, dict(ranked=True), "signin"),
                                        (self.ada, dict(ranked=True), "self")):
            ws = await self.open(device, op="join", version=VERSION, key=key, **consent)
            self.assertEqual((await self.hear(ws, "error"))["reason"], reason)
        # None of them used up the seat.
        ws = await self.open(self.bob, op="join", version=VERSION, key=key, ranked=True)
        self.assertEqual((await self.hear(ws, "paired"))["ranked"],
                         [dict(name=name, rating=1000, duels=0) for name in ("Ada", "Bob")])

    async def test_the_list_marks_ranked_rooms(self):
        await self.open(self.ada, **dict(HOST, public=True, mode="classic", venue=0, upgraded=False))
        await self.open(self.bob, op="host", version=VERSION, seat=0, public=True, mode="classic", venue=0, upgraded=False)
        for _ in range(50):
            rows = (await self.ask(op="browse", version=VERSION))["waiting"]
            if len(rows) == 2:
                break
            await asyncio.sleep(.02)
        self.assertCountEqual([row["ranked"] for row in rows], [True, False])
        self.assertNotIn("Ada", str(rows))

    async def test_win_rematch_and_standings(self):
        await self.pair()
        ours, theirs = await self.play()
        self.assertEqual((ours["won"], ours["before"], ours["after"], ours["state"]), (True, 1000, 1016, "ok"))
        self.assertEqual((theirs["won"], theirs["after"], theirs["duels"]), (False, 984, 1))
        ours, theirs = await self.play(1, won=False)
        self.assertEqual(ours["before"], 1016)
        self.assertEqual(ours["after"] + theirs["after"], 2000)
        self.assertGreater(theirs["after"], 1000)
        self.assertEqual(self.rows()[0], (3, 3, 2, 0, 0, "fight", "ok"))
        self.assertEqual(self.rows()[1][4], 1)
        board = await self.ask(op="ranking")
        self.assertEqual(board["players"], [])
        self.assertEqual([(p["name"], p["wins"], p["fighter"]) for p in board["new"]], [("Bob", 1, 3), ("Ada", 1, 3)])
        person = (await self.ask(op="ranked", name="ada"))["player"]
        self.assertEqual([(d["won"], d["rival"], d["score"]) for d in person["duels"]], [(False, "Bob", [0, 2]), (True, "Bob", [2, 0])])
        self.assertIsNone((await self.ask(op="ranked", name="Nobody"))["player"])

    async def test_six_in_a_day(self):
        await self.pair()
        for n in range(6):
            last = await self.play(n)
        self.assertEqual([p["state"] for p in last], ["extra", "extra"])
        self.assertEqual(last[0]["before"], last[0]["after"])
        self.assertEqual(last[0]["duels"], 5)
        # The next day counts again.
        tomorrow = time.time() + 86400
        with patch.object(ranked.time, "time", lambda: tomorrow):
            self.assertEqual((await self.play(6))[0]["state"], "ok")

    async def test_disagreement(self):
        await self.pair()
        ours, _ = await self.play(seen=[2, 0])
        self.assertEqual((ours["state"], ours["before"], ours["after"]), ("disputed", 1000, 1000))
        self.assertEqual(self.rows()[0][-1], "disputed")
        self.assertEqual(await self.ask(op="ranking"), dict(players=[], new=[]))
        # The owner lets it count.
        with closing(sqlite3.connect(self.database)) as db, db:
            db.execute("UPDATE ranked SET state='ok'")
        self.app[rooms.LADDER].at = -100
        self.assertEqual((await self.ask(op="ranking"))["new"][0]["name"], "Ada")

    async def test_made_up_scores(self):
        await self.pair()
        await self.begin()
        await self.show(2, 0)
        await self.show(2, 0, "over")
        await self.guest.send_json(dict(k="result", n=0, score=[0, 2]))
        self.assertEqual((await self.hear(self.host, "ranked"))["state"], "disputed")
        with patch.object(ranked, "SHORTEST", 60):
            self.assertEqual((await self.play(1))[0]["state"], "disputed")

    async def test_silent_guest(self):
        await self.pair()
        await self.begin()
        for score in ((1, 0), (2, 0)):
            await self.show(*score)
        await self.show(2, 0, "over")
        self.assertEqual(self.rows(), [])
        with patch.object(ranked, "ANSWER", 0):
            await self.host.send_json(dict(k="ping", heartbeat=True))
            self.assertEqual((await self.hear(self.host, "ranked"))["state"], "ok")

    async def test_leaving(self):
        for leaver in (0, 1):
            await self.pair()
            await self.begin()
            await self.show(1, 0)
            pair = [self.host, self.guest]
            await pair[leaver].send_json(dict(k="bye"))
            left = await self.hear(pair[1 - leaver], "ranked")
            self.assertEqual((left["won"], left["ended"]), (True, "left"))
            await self.closed(pair[1 - leaver])
            self.assertEqual(self.rows()[-1][2:], (1, 0, 1 - leaver, "left", "ok"))

    async def test_a_room_closed_by_its_operator_blames_nobody(self):
        await self.pair()
        await self.begin()
        await self.show(1, 0)
        room = list(reconnect.tickets.values())[-1][0].room
        await room.close()
        await self.closed(self.host)
        await self.closed(self.guest)
        self.assertEqual(self.rows(), [])

    async def test_breaking_the_rules_is_leaving(self):
        await self.pair()
        await self.begin()
        await self.guest.send_str("{")
        self.assertTrue((await self.hear(self.host, "ranked"))["won"])

    async def test_nothing_before_the_start_or_after_the_end(self):
        await self.pair()
        await self.guest.send_json(dict(k="bye"))
        await self.closed(self.host)
        self.assertEqual(self.rows(), [])
        await self.pair()
        await self.play()
        await self.guest.send_json(dict(k="bye"))
        await self.closed(self.host)
        self.assertEqual(len(self.rows()), 1)

    async def test_lost_connections(self):
        with patch.object(reconnect, "GRACE", .2):
            await self.pair()
            await self.begin()
            await self.host.close()
            self.assertTrue((await self.hear(self.guest, "ranked"))["won"])
            await self.pair()
            await self.begin()
            await asyncio.gather(self.host.close(), self.guest.close())
            await asyncio.sleep(.5)
        self.assertEqual([row[-2] for row in self.rows()], ["left"])

    async def test_nobody_has_to_wait(self):
        await self.pair()
        await self.begin()
        await self.guest.close()
        await self.hear(self.host, "hold")
        await self.host.send_json(dict(k="bye"))
        await self.closed(self.host)
        self.assertEqual(self.rows(), [])

    async def test_pausing_too_long(self):
        await self.pair()
        await self.begin()
        with patch.object(ranked, "PAUSE", .1):
            await self.guest.send_json(dict(k="pause", v=True))
            await asyncio.sleep(.2)
            await self.guest.send_json(dict(k="ping", heartbeat=True))
            self.assertTrue((await self.hear(self.host, "ranked"))["won"])
        await self.pair()
        await self.begin()
        with patch.object(ranked, "SILENCE", .1):
            await asyncio.sleep(.2)
            await self.guest.send_json(dict(k="ping", heartbeat=True))
            self.assertTrue((await self.hear(self.guest, "ranked"))["won"])

    async def test_a_host_cannot_start_alone(self):
        for ready, pair in ((False, [3, 3]), (True, [4, 3])):
            await self.pair()
            if ready:
                await self.guest.send_json(dict(k="ready", n=0, hero=3, format="classic", upgraded=False))
                await self.host.receive_json(timeout=3)
            await self.host.send_json(dict(k="ready", n=0, hero=3, format="classic", upgraded=False))
            await self.host.send_json(dict(k="start", n=0, pair=pair, route=[0]))
            self.assertEqual((await self.hear(self.host, "error"))["reason"], "invalid")
        self.assertEqual(self.rows(), [])

    async def test_restart_and_deleted_account(self):
        await self.pair()
        await self.play()
        self.assertEqual(ranked.Ladder().board()["new"][0]["rating"], 1016)
        with closing(sqlite3.connect(self.database)) as db, db:
            db.execute("DELETE FROM players WHERE name='Bob'")
            db.execute("DELETE FROM sessions")
        ladder = ranked.Ladder()
        self.assertEqual([p["name"] for p in ladder.board()["new"]], ["Ada"])
        self.assertIsNone(ladder.person("Ada")["duels"][0]["rival"])
        # A newcomer must not inherit Bob's results.
        await self.player("Cem")
        self.assertIsNone(ranked.Ladder().person("Cem"))

    def test_rating_steps(self):
        for gap, won in ((200, 24), (0, 16), (-200, 8)):
            self.assertEqual(round(32 * (1 - ranked.expected(1000, 1000 + gap))), won)


if __name__ == "__main__":
    unittest.main()
