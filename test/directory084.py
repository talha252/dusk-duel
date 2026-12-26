"""Exercise v11 public match discovery and analytics on a loopback relay."""
import asyncio
from collections import Counter
from datetime import timedelta
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from aiohttp import WSMsgType

from teamnet08 import ORIGIN, PATH, VERSION, TeamRelay, serve

directory = serve.rooms.directory
DUEL = "/duel"
BOARD = "/duel?matches=1"
HOST = dict(op="host", version=VERSION, seat=1, public=True, mode="classic", venue=3, upgraded=False)
STATS = dict(k="stats", matchNo=0, score=[0, 0], venue=3, round=1, latency=None,
             stage="ready", paused=False)
OVER = dict(STATS, stage="over", score=[2, 1], round=3)


class Matches(TeamRelay):
    async def get_application(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.temp = temp.name
        with patch.dict(os.environ, STATE_DIRECTORY=self.temp):
            app = await super().get_application()
        self.board = app[serve.rooms.BOARD]
        return app

    async def read(self):
        response = await self.client.post(BOARD, headers={"Origin": ORIGIN},
                                          json={"op": "browse", "version": VERSION})
        self.assertEqual(response.status, 200)
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        data = await response.json()
        self.assertEqual(set(data), {"waiting", "live", "days"})
        self.assertEqual(len(data["days"]), 7)
        for day in data["days"]:
            self.assertEqual(set(day), {"date", "started", "completed"})
        return data

    async def report(self, ws, *packets):
        for packet in packets:
            await ws.send_json(packet)
        # Same-stream barrier. The relay has processed all preceding reports.
        await ws.send_json(dict(k="ping", heartbeat=True))
        self.assertEqual(await ws.receive_json(timeout=2), {"op": "pulse"})
        return await self.read()

    async def duel(self, **options):
        host = await self.open(dict(HOST, **options), DUEL)
        key = (await host.receive_json(timeout=2))["key"]
        self.path = DUEL
        if options.get("public", True):
            item, = (await self.read())["waiting"]
            self.join = dict(op="join", version=VERSION, id=item["id"])
        else:
            self.join = dict(op="join", version=VERSION, key=key)
        guest = await self.open(self.join, DUEL)
        self.players = [host, guest]
        for ws in self.players:
            self.assertEqual(await ws.receive_json(timeout=2), dict(op="paired", seat=1))
        self.assertEqual((await self.read())["waiting"], [])
        await host.send_json(dict(k="start", n=0, pair=[0, 1], route=[3]))
        self.tickets = [(await ws.receive_json(timeout=2))["ticket"] for ws in self.players]
        self.assertEqual((await guest.receive_json(timeout=2))["k"], "start")
        return host, guest

    async def end(self, sender=0):
        await self.players[sender].send_json(dict(k="bye"))
        for ws in self.players:
            if not ws.closed:
                self.assertEqual((await ws.receive(timeout=2)).type, WSMsgType.CLOSE)
        board = await self.read()
        self.assertEqual(board["live"], [])
        self.assertEqual(board["waiting"], [])
        return board

    async def test_private_never_listed_or_counted(self):
        baseline = await self.read()
        host, guest = await self.duel(public=False)
        self.assertEqual(await self.report(host, STATS, OVER), baseline)
        # Only unlisted duels may use direct transport.
        await host.send_json(dict(k="ice", value="candidate"))
        self.assertEqual((await guest.receive_json(timeout=2))["k"], "ice")
        self.assertEqual(await self.end(), baseline)
        await self.create(count=2)
        self.assertEqual(await self.read(), baseline)
        await self.add(1)
        await self.ready(0)
        await self.ready(1, starts=True)
        self.assertEqual(await self.report(self.players[0], STATS, OVER), baseline)
        self.assertEqual(await self.end(), baseline)
        self.assertFalse(self.board.totals.path.exists())

    async def test_classic_race_and_invalid_joins(self):
        host = await self.open(HOST, DUEL)
        key = (await host.receive_json(timeout=2))["key"]
        listing = (await self.read())["waiting"]
        self.assertEqual(len(listing), 1)
        code = listing[0]["id"]
        self.assertRegex(code, "^[a-zA-Z0-9_-]{22}$")
        self.assertEqual(listing, [dict(id=code, mode="classic", venue=3,
                                        count=2, filled=1, upgraded=False, ranked=False)])
        join = dict(op="join", version=VERSION, id=code)
        await self.reject(dict(op="join", version=VERSION, key=key), "expired", DUEL)
        await self.reject(dict(join, key=key), "expired", DUEL)
        await self.reject(join, "expired", PATH)
        await self.reject(dict(join, version=10), "version", DUEL)
        self.assertEqual((await self.read())["waiting"], listing)
        guests = await asyncio.gather(self.open(join, DUEL), self.open(join, DUEL))
        replies = [await ws.receive_json(timeout=2) for ws in guests]
        self.assertCountEqual(replies, [dict(op="paired", seat=1), dict(op="error", reason="expired")])
        self.assertEqual((await host.receive_json(timeout=2))["op"], "paired")
        self.assertEqual((await self.read())["waiting"], [])
        self.assertEqual((await self.read())["live"], [])
        await host.close()

    async def test_public_host_returns(self):
        host = await self.open(HOST, DUEL)
        ticket = (await host.receive_json(timeout=2))["ticket"]
        stale, = (await self.read())["waiting"]
        # The previous line still looks open when the host comes back.
        again = await self.open(dict(HOST, ticket=ticket), DUEL)
        self.assertEqual((await again.receive_json(timeout=2))["ticket"], ticket)
        self.assertEqual((await host.receive(timeout=2)).type, WSMsgType.CLOSE)
        listing, = (await self.read())["waiting"]
        await self.reject(dict(op="join", version=VERSION, id=stale["id"]), "expired", DUEL)
        guest = await self.open(dict(op="join", version=VERSION, id=listing["id"]), DUEL)
        for ws in (guest, again):
            self.assertEqual((await ws.receive_json(timeout=2))["op"], "paired")
        # A rival who leaves before the match frees the place again.
        await guest.close()
        self.assertEqual((await again.receive(timeout=2)).type, WSMsgType.CLOSE)
        self.assertEqual((await self.read())["waiting"], [])
        await self.open(dict(HOST, ticket=ticket), DUEL)
        await self.create(count=2, public=True)
        await self.create(count=2, public=True, ticket=self.host_ticket)
        self.assertCountEqual([room["mode"] for room in (await self.read())["waiting"]], ["classic", "team"])

    async def test_private_wrong_version_preserves_invite(self):
        host = await self.open(dict(op="host", seat=0, version=10), DUEL)
        key = (await host.receive_json(timeout=2))["key"]
        await self.reject(dict(op="join", key=key, version=VERSION), "version", DUEL)
        guest = await self.open(dict(op="join", key=key, version=10), DUEL)
        for ws in (guest, host):
            self.assertEqual((await ws.receive_json(timeout=2))["op"], "paired")

    async def test_listed_rooms_cannot_negotiate_peer_connections(self):
        for kind in ("sdp", "ice"):
            host, guest = await self.duel()
            await guest.send_json(dict(k=kind, value="unused"))
            self.assertEqual(await guest.receive_json(timeout=2), dict(op="error", reason="invalid"))
            await guest.close()
            self.assertEqual((await host.receive(timeout=2)).type, WSMsgType.CLOSE)

    async def test_tour_score_rematch_disconnect_and_totals(self):
        host, guest = await self.duel(mode="tour")
        data = await self.report(host, STATS)
        expected = dict(mode="tour", venue=3, count=2, upgraded=False, ranked=False, score=[0, 0],
                        round=1, latency=None, paused=False)
        self.assertEqual(data["live"], [expected])
        self.assertEqual(await self.report(guest, OVER), data)
        update = dict(STATS, score=[1, 0], round=2, latency=114, venue=8, stage="fight")
        data = await self.report(host, update, update, STATS)
        expected.update(score=[1, 0], round=2, latency=114, venue=8)
        self.assertEqual(data["live"], [expected])
        self.assertEqual(data["days"][0]["started"], 1)
        await guest.close()
        self.assertEqual((await host.receive_json(timeout=2))["op"], "hold")
        self.assertEqual((await self.read())["live"], [dict(expected, paused=True)])
        await self.reject(self.join, "expired", DUEL)
        guest = self.players[1] = await self.open(dict(op="resume", version=VERSION, ticket=self.tickets[1]), DUEL)
        for ws in (guest, host):
            self.assertEqual((await ws.receive_json(timeout=2))["op"], "back")
        self.assertEqual((await self.read())["live"], [expected])
        done = await self.report(host, OVER, OVER, update)
        self.assertEqual(done["live"], [])
        self.assertEqual(done["days"][0]["completed"], 1)
        self.assertEqual(await self.report(host, dict(OVER, matchNo=1)), done)
        await host.send_json(dict(k="start", n=1, pair=[0, 1], route=[3]))
        self.assertEqual((await guest.receive_json(timeout=2))["k"], "start")
        rematch = await self.report(host, dict(STATS, matchNo=1), OVER)
        self.assertEqual(len(rematch["live"]), 1)
        self.assertEqual(rematch["days"][0]["started"], 2)
        self.assertEqual(rematch["days"][0]["completed"], 1)
        stopped = await self.end()
        self.assertEqual(stopped["days"], rematch["days"])
        await self.board.totals.close(None)
        saved = json.loads(self.board.totals.path.read_text())
        self.assertEqual(saved, {day["date"]: {k: day[k] for k in ("started", "completed")}
                                 for day in rematch["days"]})
        with patch.dict(os.environ, STATE_DIRECTORY=self.temp):
            self.assertEqual(directory.Directory(13).snapshot()["days"], rematch["days"])

    async def test_team_capacity_refill_and_live(self):
        for size in (2, 4):
            await self.create(count=size, public=True, venue=3, upgraded=True)
            await self.reject(self.join, "expired")
            code = (await self.read())["waiting"][0]["id"]

            async def join(seat):
                # The host still receives its own opaque private key in each
                # snapshot. A listed room is entered by directory id alone.
                self.join = dict(op="join", version=VERSION, id=code)  # noqa: B023 (called before the loop moves on)
                await self.add(seat)

            for i in range(1, size):
                self.assertEqual((await self.read())["waiting"], [
                    dict(id=code, mode="team", count=size, filled=i, venue=3, upgraded=True, ranked=False)])
                await join(i)
            self.assertEqual((await self.read())["waiting"], [])
            await self.players.pop().close()
            self.seats.pop()
            await self.snapshot()
            self.assertEqual((await self.read())["waiting"][0]["filled"], size-1)
            await join(size-1)
            for seat in range(size):
                await self.ready(seat, starts=seat == size-1)
            await self.reject(dict(op="join", version=VERSION, id=code), "expired")
            host = self.players[0]
            data = await self.report(host, dict(STATS, latency=75, paused=True))
            self.assertEqual(data["live"], [dict(mode="team", venue=3, count=size, upgraded=True, ranked=False,
                                                 score=[0, 0], round=1, latency=75, paused=True)])
            self.assertEqual(await self.report(self.players[-1], OVER), data)
            done = await self.report(host, OVER, OVER)
            self.assertEqual(done["live"], [])
            self.assertEqual(done["days"][0]["completed"], size // 2)
            await self.end()

    async def test_terminal_world_and_team_rematch_deduplication(self):
        await self.create(count=2, public=True, venue=3)
        code = (await self.read())["waiting"][0]["id"]
        self.join = dict(op="join", version=VERSION, id=code)
        await self.add(1)
        await self.ready(0)
        await self.ready(1, starts=True)
        host, guest = self.players
        terminal = dict(k="world", matchNo=0, g=dict(stage="over", score=[2, 0], round=2))
        data = await self.report(host, STATS, terminal, terminal, dict(STATS, matchNo=1))
        self.assertEqual(data["live"], [])
        self.assertEqual(data["days"][0]["completed"], 1)
        for _ in range(2):
            self.assertEqual((await guest.receive_json(timeout=2))["msg"], terminal)
        launch = dict(k="world", rematch=True, matchNo=0, ready=[0, 1])
        again = await self.report(host, launch, dict(STATS, matchNo=1), terminal, OVER)
        self.assertEqual(len(again["live"]), 1)
        self.assertEqual(again["days"][0]["started"], 2)
        self.assertEqual(again["days"][0]["completed"], 1)
        for packet in (launch, terminal):
            self.assertEqual((await guest.receive_json(timeout=2))["msg"], packet)
        await self.end()

    async def test_validation_and_telemetry_isolation(self):
        await self.reject(dict(HOST, public=1), path=DUEL)
        await self.reject(dict(HOST, venue=True), path=DUEL)
        await self.reject(dict(HOST, venue=11), path=DUEL)
        await self.reject(dict(HOST, version=10), "version", DUEL)
        await self.reject(dict(HOST, mode="unknown"), path=DUEL)
        host, guest = await self.duel()
        bad = [dict(STATS, **field) for field in (
            dict(latency="not a number"), dict(round=0), dict(paused=[]),
            dict(score=[3, 2]), dict(venue=1), dict(stage="over"), dict(matchNo=-1),
            dict(latency=False), dict(stage={}), dict(score=[0, True]))]
        self.assertEqual((await self.report(host, *bad))["live"], [])
        await self.report(host, dict(STATS, player="ignored", ticket="never persisted"))
        snap = await self.read()
        self.assertNotIn("player", str(snap))
        self.assertNotIn("ticket", str(snap))
        await host.send_json(dict(k="world", g={"clock": 34}))
        self.assertEqual(await guest.receive_json(timeout=2), dict(k="world", g={"clock": 34}))
        await self.end()

    async def test_expiry_and_polling_limits(self):
        with patch.object(serve.rooms, "ROOM_TTL", 15):
            host = await self.open(HOST, DUEL)
            await host.receive_json(timeout=2)
            row, = (await self.read())["waiting"]
            self.board.rooms[row["id"]].expires = 0
            self.assertEqual((await self.read())["waiting"], [])
            await self.reject(dict(op="join", version=VERSION, id=row["id"]), "expired", DUEL)
            await host.close()
        for origin, op, version, status in (("https://else.invalid", "browse", VERSION, 403),
                                              (ORIGIN, "browse", VERSION - 1, 409), (ORIGIN, "bogus", VERSION, 400)):
            res = await self.client.post(BOARD, headers={"Origin": origin},
                                         json=dict(op=op, version=version))
            self.assertEqual(res.status, status)
        self.board.polls.clear()
        with patch.object(self.board, "allowed", return_value=False):
            res = await self.client.post(BOARD, headers={"Origin": ORIGIN},
                                         json=dict(op="browse", version=VERSION))
            self.assertEqual(res.status, 429)
        self.assertTrue(all(self.board.allowed("local") for _ in range(480)))
        self.assertFalse(self.board.allowed("local"))
        # The web socket join quota is separate.
        host = await self.open(HOST, DUEL)
        self.assertEqual((await host.receive_json(timeout=2))["op"], "created")

    async def test_daily_rollover_and_failed_storage(self):
        start = directory.today() - timedelta(days=20)
        for i in range(10):
            with patch.object(directory, "today", return_value=start+timedelta(days=i)):
                self.board.totals.record("started")
                self.board.totals.record("completed")
                rows = self.board.snapshot()["days"]
                self.assertEqual(rows[0]["date"], (start+timedelta(days=i)).isoformat())
                self.assertEqual(sum(d["started"] for d in rows), min(7, i+1))
        await self.board.totals.close(None)
        self.assertEqual(len(json.loads(self.board.totals.path.read_text())), 7)
        self.board.totals.path = Path(self.temp) / "duel-totals.json" / "cannot-write.json"
        self.board.totals.record("started")
        await self.board.totals.close(None)
        self.assertEqual(self.board.snapshot()["days"][0]["started"], 1)


class Admission(unittest.TestCase):
    def test_places_for_all_and_for_one_address(self):
        rooms = serve.rooms
        with patch.object(rooms, "PLAYERS", 40), patch.object(rooms, "counts", Counter()), patch.object(rooms, "joins", {}):
            def enter(ip):
                ok = rooms.allowed(ip)
                rooms.counts[ip] += ok
                return ok
            self.assertEqual(sum(enter("school") for _ in range(20)), 10)
            self.assertEqual(sum(enter(str(n)) for n in range(50)), 30)
            rooms.counts.clear()
            self.assertTrue(enter("school"), "A place that is free again can be taken")
            self.assertEqual(sum(rooms.allowed("busy") for _ in range(200)), 96)


class Address(unittest.TestCase):
    def test_a_second_copy_sets_its_own_address(self):
        script = "import sys; sys.path.insert(0, sys.argv[1]); import rooms; print(rooms.ORIGIN)"
        for value, expected in ((None, "https://duel.021c3e6c.nip.io"), ("", "https://duel.021c3e6c.nip.io"),
                                ("https://test.example.org", "https://test.example.org")):
            env = {k: v for k, v in os.environ.items() if k != "DUEL_ORIGIN"}
            if value is not None:
                env["DUEL_ORIGIN"] = value
            found = subprocess.run([sys.executable, "-c", script, str(Path(serve.rooms.__file__).parent)], env=env,
                                   capture_output=True, text=True, check=True, timeout=30).stdout.strip()
            self.assertEqual(found, expected)


if __name__ == "__main__":
    unittest.main()
