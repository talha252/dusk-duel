"""Draws, rollovers, ranked room admission and the public gallery. Uses disposable match history."""
from contextlib import closing
from datetime import UTC, datetime
import json
import random
from types import SimpleNamespace
import unittest

from aiohttp import WSServerHandshakeError, WSMsgType

from ranked130 import HOST, VERSION, Room
from deploy import competition as cups, profiles, ranked, rooms, spectate


class Draws(unittest.TestCase):
    def test_all_sizes_repeated_opponents_byes_and_finals(self):
        for count in range(4, 17):
            for seed in range(24):
                rand = random.Random(seed)
                c = cups.create("Test", (1, "A"), 1100)
                for i in range(2, count + 1):
                    c["members"].append(dict(pid=i, name=f"P{i}", rating=rand.randrange(920, 1080)))
                cups.draw(c, 0)
                row = 0
                while c["series"]:
                    s = c["series"][0]
                    row += 1
                    self.assertLess(row, 40)
                    winner = rand.choice(s["pair"]) if s["phase"].startswith("Round") else s["pair"][len(s["games"]) % 2]
                    self.assertTrue(cups.settle(c, s, winner, row, "fight", row))
                    self.assertFalse(cups.settle(c, s, winner, row, "fight", row))
                    c = json.loads(json.dumps(c))
                groups = [m for m in c["past"] if m["phase"].startswith("Round")]
                self.assertEqual(len({frozenset(m["pair"]) for m in groups}), len(groups))
                self.assertEqual(len(groups), 3 * ((count + 1) // 2))
                self.assertEqual(len(c["past"]) - len(groups), 3 if count >= 8 else 1)
                self.assertTrue(c["champion"])
                self.assertEqual(c["past"][-1]["score"], [2, 1])

    def test_no_show_deadline(self):
        c = cups.create("Clock", (1, "A"), 1000)
        c["members"].extend(dict(pid=i, name=f"P{i}", rating=1000) for i in range(2, 5))
        cups.draw(c, 1000)
        first = c["series"][0]
        first["checked"].append(first["pair"][0])
        self.assertFalse(cups.expire(c, 1179))
        self.assertTrue(cups.expire(c, 1180))
        self.assertEqual(first["won"], first["pair"][0])
        self.assertIsNone(c["past"][1]["won"])
        self.assertEqual(c["phase"], "Round 2")


class Competition(Room):
    async def call(self, client, op, status=200, **fields):
        async with client.post("/duel?competition=1", json=dict(op=op, **fields)) as resp:
            self.assertEqual(resp.status, status)
            return await resp.json()

    async def test_invite_play_restart_and_daily_limit(self):
        people = {"Ada": self.ada, "Bob": self.bob}
        for name in ("Cyd", "Dee", "Eli", "Flo", "Gus", "Hai"):
            people[name] = await self.player(name)
        key = await self.call(self.ada, "create", title="Eight")
        await self.call(self.ada, "start", 409, **key)
        for client in list(people.values())[1:]:
            await self.call(client, "join", **key)
        await self.call(self.bob, "start", 409, **key)
        info = await self.call(self.ada, "start", **key)
        fixture = next(g for g in info["games"] if g["fixture"])
        ref = fixture["fixture"]
        challenger = people[next(n for n in fixture["names"] if n != "Ada")]
        outsider = next(v for k, v in people.items() if k not in fixture["names"])
        await self.call(outsider, "fight", 409, fixture=ref, **key)
        await self.call(self.ada, "fight", fixture=ref, **key)
        self.host = await self.open(self.ada, **HOST, fixture=ref)
        address = (await self.hear(self.host, "created"))["key"]
        reply = await self.call(challenger, "fight", fixture=ref, **key)
        self.assertEqual(reply["key"], address)
        request = dict(op="join", key=address, ranked=True, fixture=ref, version=VERSION)
        self.assertEqual((await self.hear(await self.open(outsider, **request), "error"))["reason"], "fixture")
        self.guest = await self.open(challenger, **request)
        for peer in (self.host, self.guest):
            await self.hear(peer, "paired")
        self.assertFalse(self.app[rooms.BOARD].snapshot()["waiting"])
        await self.play()
        self.assertEqual(self.app[rooms.LADDER].record(self.judge.contest, 1, "fight", "ok"), 1)
        self.assertEqual(len(self.rows()), 1)
        # A new service can finish the entire 8-person bracket using persisted rounds alone.
        ladder = ranked.Ladder()
        events = cups.Competition(ladder, {})
        i = 0
        while True:
            with closing(profiles.connect(ladder.root)) as db:
                cup = cups.read(db, key["code"])
            if not cup["series"]:
                break
            match = cup["series"][0]
            pair = [(p, next(m["name"] for m in cup["members"] if m["pid"] == p)) for p in match["pair"]]
            contest = SimpleNamespace(room=SimpleNamespace(fixture=match["fixture"]), players=pair,
                                      id=f"cup-{i}", heroes=[1, 0], score=[2, 0], uses=[[1, 1, 1]]*2)
            row = ladder.record(contest, 1, "fight", "ok")
            self.assertEqual(row, ladder.record(contest, 1, "fight", "ok"))
            self.assertFalse(events.authorize(match["fixture"], pair[0][0]))
            i += 1
            self.assertLess(i, 30)
        self.assertEqual(len(self.rows()), 18)
        self.assertTrue((await self.call(self.ada, "view", **key))["champion"])

    async def test_archive_placement_restart_and_correction(self):
        ladder = self.app[rooms.LADDER]
        events = cups.Competition(ladder, {})
        start = events.start = int(datetime(2026, 1, 1, tzinfo=UTC).timestamp())
        end = cups.after_two_months(start)
        self.assertEqual(datetime.fromtimestamp(end, UTC).month, 3)
        with closing(profiles.connect(ladder.root)) as db, db:
            for i in range(13):
                db.execute("""INSERT INTO ranked(at,version,host,guest,host_fighter,guest_fighter,
                            host_score,guest_score,winner,ended,state) VALUES(?,?,1,2,0,1,2,0,0,'fight','ok')""",
                           (start + (i//7)*86400, VERSION))
        before = ladder.standings()["table"][1]
        self.assertEqual(before["wins"], 10)
        self.assertEqual(events.seasons(end-1)["archives"], [])
        archive = events.seasons(end)["archives"][0]
        self.assertEqual([p["name"] for p in archive["players"]], ["Ada", "Bob"])
        self.assertEqual(events.seasons(end)["archives"], [archive])
        self.assertEqual(ranked.Ladder().standings()["table"][1]["rating"], (before["rating"]+1000)/2)
        self.assertFalse(ladder.board()["players"])
        events = cups.Competition(ranked.Ladder(), {})
        events.start = start
        self.assertEqual(events.seasons(cups.after_two_months(end))["archives"][0]["players"], [])
        with closing(profiles.connect(ladder.root)) as db, db:
            db.execute("UPDATE ranked SET winner=1 WHERE id<=4")
        revised = events.seasons(cups.after_two_months(end))["archives"][1]
        self.assertNotEqual(archive, revised)
        self.assertEqual(sum(p["wins"] for p in revised["players"]), 10)

    async def test_fixture_after_five_meetings(self):
        ladder = self.app[rooms.LADDER]
        players = [(1, "Ada"), (2, "Bob")]
        duel = SimpleNamespace(room=SimpleNamespace(fixture=None), players=players,
                               heroes=[1, 0], score=[2, 0], uses=[[0]*3]*2)
        for i in range(5):
            duel.id = f"earlier-{i}"
            ladder.record(duel, 1, "fight", "ok")
        before = ladder.card(players[0])
        cup = cups.create("Final", players[0], before["rating"])
        cup["members"].append(dict(pid=2, name="Bob", rating=950))
        cup["groups"] = 3
        cups.draw(cup, 1000)
        with closing(profiles.connect(ladder.root)) as db, db:
            cups.schema(db)
            cups.persist(db, cup)
        for i in range(2):
            duel.id = f"final-{i}"
            duel.room.fixture = cup["series"][0]["fixture"]
            ladder.record(duel, 1, "fight", "ok")
            with closing(profiles.connect(ladder.root)) as db:
                cup = cups.read(db, cup["code"])
        self.assertEqual(cup["champion"], 1)
        self.assertEqual(ladder.card(players[0]), before)

    async def test_read_only_gallery(self):
        self.host = await self.open(self.ada, **HOST, public=True, mode="classic", venue=0, upgraded=False)
        created = await self.hear(self.host, "created")
        code = created["publicId"]
        self.guest = await self.open(self.bob, op="join", version=VERSION, id=code, ranked=True)
        for ws in (self.host, self.guest):
            await self.hear(ws, "paired")
        await self.begin()
        game = dict(score=[0, 0], stage="fight", players=[dict(uses=[0]*3)]*2, round=1)
        self.judge.contest.picture(dict(g=dict(game, match="private", receipt="private", verified=True)))
        board = self.app[rooms.BOARD]
        self.assertEqual(board.snapshot()["live"][0]["watch"], code)
        self.assertEqual(board.snapshot()["live"][0]["viewers"], 0)
        for ws in (self.host, self.guest):
            self.assertEqual((await self.world(ws))["viewers"], 0)
        viewer = await self.device()
        path = "/duel?watch={}&version=" + str(VERSION)
        with self.assertRaises(WSServerHandshakeError):
            await viewer.ws_connect(path.format(created["key"]))
        async with viewer.ws_connect(path.format(code)) as feed:
            frame = await feed.receive_json(timeout=3)
            self.assertEqual(frame, dict(g=game, paused=False, venue=0, viewers=1))
            self.assertEqual(len(self.judge.contest.room.recovery.peers), 2)
            self.assertIs(spectate.Spectators.project(self.judge.contest.room),
                          spectate.Spectators.project(self.judge.contest.room))
            # With no new referee picture, audience changes still reach viewers.
            async with viewer.ws_connect(path.format(code)) as other:
                for ws in (feed, other):
                    self.assertEqual((await ws.receive_json(timeout=3))["viewers"], 2)
                self.assertEqual(board.snapshot()["live"][0]["viewers"], 2)
                self.judge.contest.picture(dict(g=game))
                for ws in (self.host, self.guest):
                    world = await self.world(ws)
                    self.assertEqual(world["viewers"], 2)
                    self.assertNotIn("viewers", world["g"])
            while (await feed.receive_json(timeout=3))["viewers"] != 1:
                pass
            await feed.send_json(dict(k="ready"))
            self.assertNotEqual((await feed.receive(timeout=3)).type, WSMsgType.TEXT)
        self.assertEqual(board.snapshot()["live"][0]["viewers"], 0)
        await self.show(2, 0, "over")
        self.assertTrue((await self.hear(self.host, "ranked"))["won"])
        self.assertEqual(len(self.rows()), 1)

    async def test_same_outcome_with_zero_one_and_ten_viewers(self):
        self.host = await self.open(self.ada, **HOST, public=True, mode="classic", venue=0, upgraded=False)
        code = (await self.hear(self.host, "created"))["publicId"]
        self.guest = await self.open(self.bob, op="join", version=VERSION, id=code, ranked=True)
        for ws in (self.host, self.guest):
            await self.hear(ws, "paired")
        viewer = await self.device()
        for n, count in enumerate((0, 1, 10)):
            await self.begin(n)
            game = dict(score=[0, 0], stage="fight", players=[dict(uses=[0]*3)]*2, round=1)
            self.judge.contest.picture(dict(g=game))
            for ws in (self.host, self.guest):
                self.assertEqual((await self.world(ws))["viewers"], 0)
            feeds = [await viewer.ws_connect(f"/duel?watch={code}&version={VERSION}") for _ in range(count)]
            for feed in feeds:
                self.assertEqual((await feed.receive_json(timeout=3))["g"], game)
            self.assertEqual(sum(rooms.counts.values()), 2)
            self.assertEqual(self.app[rooms.BOARD].snapshot()["live"][0]["viewers"], count)
            self.judge.contest.picture(dict(g=dict(game, stage="over", score=[0, 2], round=2), replay={}))
            self.assertTrue((await self.hear(self.host, "ranked"))["won"])
            self.assertEqual(len(self.rows()), n+1)
            for feed in feeds:
                while (frame := await feed.receive_json(timeout=3))["g"]["stage"] != "over":
                    self.assertEqual(frame["g"], game)
                self.assertEqual(frame["g"]["score"], [0, 2])
                await feed.close()


if __name__ == "__main__":
    unittest.main()
