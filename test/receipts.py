"""Loopback XP regression: two independently verified wins, retries, purchases and session boundaries."""
import asyncio
from contextlib import closing
import json
import os
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from aiohttp import ClientSession, CookieJar, web
from aiohttp.test_utils import TestServer

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from deploy import profiles, ranked, solo

ORIGIN, NAME = "https://duel.invalid", "Ada"


def save():
    return dict(career=dict(v=1, fighters=[profiles.blank() for _ in range(8)]), lessons=["move"], best=0)


def fighter(data):
    return data["career"]["fighters"][0]


class Receipts(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        root = self.enterContext(tempfile.TemporaryDirectory())
        self.root = Path(root)
        self.enterContext(patch.dict(os.environ, {"STATE_DIRECTORY": root}))
        self.enterContext(patch.object(profiles, "password_hash", lambda word, salt: word.encode() + salt))
        app = web.Application(client_max_size=32768)
        app.router.add_post("/duel", profiles.handler(lambda: ORIGIN))
        server = await self.enterAsyncContext(TestServer(app))
        base = server.make_url("/")

        async def client():
            cookies = CookieJar(unsafe=True, treat_as_secure_origin=[base])
            return await self.enterAsyncContext(ClientSession(base_url=base, cookie_jar=cookies, headers={"Origin": ORIGIN}))

        self.first, self.second, self.other = await client(), await client(), await client()
        self.ladder = ranked.Ladder()
        self.user = dict(name=NAME, password="a disposable phrase")
        self.initial = await self.send(self.first, "register", data=save(), **self.user)
        await self.send(self.second, "login", **self.user)
        await self.send(self.other, "register", name="Bob", password="a disposable phrase", data=save())

    async def send(self, client, op, status=200, **fields):
        url = "/duel?profile=1" + ("&receipt=1" if op == "claim" else "")
        async with client.post(url, json=dict(op=op, **fields)) as result:
            self.assertEqual(result.status, status, (op, await result.text()))
            return await result.json()

    def ranked_win(self, n=1):
        contest = SimpleNamespace(id=f"{n:020x}", heroes=[0, 3], score=[2, 0], uses=[[0, 0, 0], [0, 0, 0]],
                                  players=[(1, NAME), (2, "Bob")])
        self.ladder.record(contest, 1, "fight", "ok")
        return contest.id

    async def ticket(self, mode="tour", **kwargs):
        with patch.object(solo.secrets, "randbits", return_value=173):
            response = await self.send(self.first, "solo", name=NAME, mode=mode, heroes=[0, 3], **kwargs)
        return response["ticket"]

    async def simulate(self, ticket):
        proc = await asyncio.create_subprocess_exec(
            "node", "test/receipts.cjs", "simulate", cwd=ROOT, stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE)
        body, _ = await proc.communicate(json.dumps(ticket).encode())
        self.assertEqual(proc.returncode, 0)
        return json.loads(body)

    async def two_wins(self, solo_first):
        ticket = await self.ticket()
        proof = await self.simulate(ticket)
        self.assertTrue(proof["won"])
        packet = dict(name=NAME, id=ticket["id"], proof=proof)
        # A second device may save equipment while a verified match is still being checked.
        if not solo_first:
            self.ranked_win()
        first = await self.send(self.first, "claim", **packet)
        self.assertEqual(first["xp"], 90)
        if solo_first:
            self.ranked_win()
        again = await self.send(self.second, "claim", name=NAME, id=self.ranked_win())
        for data in (again["data"], (await self.send(self.first, "claim", **packet))["data"]):
            self.assertEqual(fighter(data), dict(profiles.blank(), xp=180, matches=2, wins=2))
        stale = save()
        fighter(stale).update(xp=90, matches=1, wins=1, gear=[1, 0, 0])
        kept = await self.send(self.first, "save", name=NAME, data=stale, revision=1)
        conflict = await self.send(self.second, "save", 409, **self.initial)
        self.assertEqual(conflict, kept)
        self.assertEqual(fighter(conflict["data"])["xp"], 180)
        self.assertEqual(fighter(conflict["data"])["gear"], [1, 0, 0])
        local = await self.send(self.second, "save", revision=2, name=NAME, data=save())
        self.assertEqual(fighter(local["data"]), dict(profiles.blank(), xp=180, matches=2, wins=2))
        self.ranked_win(2)
        self.assertEqual(fighter((await self.send(self.second, "state"))["data"])["xp"], 270)
        with closing(profiles.connect(self.root)) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM awards WHERE player=1").fetchone()[0], 3)
            self.assertEqual(db.execute("SELECT count(*) FROM ranked").fetchone()[0], 2)

    async def test_solo_then_ranked(self):
        await self.two_wins(True)

    async def test_ranked_then_solo(self):
        await self.two_wins(False)

    async def test_invalid_claim_expiration_and_carry(self):
        ticket = await self.ticket("survival")
        proof = await self.simulate(ticket)
        item = dict(id=ticket["id"], name=NAME)
        await self.send(self.other, "claim", 401, **item, proof=proof)
        await self.send(self.first, "claim", 422, **item, proof=dict(proof, won=not proof["won"]))
        await self.send(self.first, "claim", 422, **item, proof=dict(proof, ticks=0))
        await self.send(self.first, "solo", 409, name=NAME, mode="survival", heroes=[0, 4], previous=ticket["id"])
        self.assertEqual(await self.send(self.first, "state"), self.initial)
        # Responses from concurrent verifiers must describe exactly one award.
        a, b = await asyncio.gather(*(self.send(d, "claim", **item, proof=proof) for d in (self.first, self.second)))
        self.assertEqual(a, b)
        self.assertEqual(fighter(a["data"])["matches"], 1)
        self.assertEqual(a["data"]["best"], 1)
        next_game = await self.send(self.first, "solo", name=NAME, mode="survival", heroes=[0, 4], previous=ticket["id"])
        self.assertEqual(next_game["ticket"]["wins"], 1)
        self.assertGreater(next_game["ticket"]["health"], 0)
        with closing(profiles.connect(self.root)) as db, db:
            db.execute("UPDATE solo_tickets SET at=0")
        await self.send(self.first, "claim", 410, name=NAME, id=next_game["ticket"]["id"], proof=proof)
        self.assertEqual(await self.send(self.first, "claim", **item), a)

    async def test_purchase_from_two_sessions_simultaneously(self):
        data = dict(save(), looks=dict(owned=["kasa"], worn=[dict(hat="kasa")]))

        async def buy(client):
            async with client.post("/duel?profile=1", json=dict(op="save", data=data, name=NAME, revision=1)) as r:
                return r.status

        self.assertEqual(sorted(await asyncio.gather(buy(self.first), buy(self.second))), [200, 409])
        state = await self.send(self.first, "state")
        self.assertEqual(state["revision"], 2)
        self.assertEqual(state["data"]["looks"], data["looks"])
        # One 100-coin purchase leaves 200, enough for a 160-coin outfit on retry from either device.
        data["looks"]["owned"].append("gi")
        await self.send(self.second, "save", name=NAME, data=data, revision=2)
        self.assertEqual((await self.send(self.first, "state"))["data"]["looks"], data["looks"])

    async def test_purchase_retry_gear_and_caps(self):
        self.ranked_win()
        data = save()
        fighter(data).update(gear=[1, 3, 3], paths=[1, 1, 1], uses=[99, 99, 99])
        data["looks"] = dict(owned=["kasa", "kasa", "nightfall"], worn=[dict(hat="kasa", weapon="nightfall")])
        saved = await self.send(self.first, "save", data=data, name=NAME, revision=1)
        self.assertEqual(saved["data"]["looks"], dict(owned=["kasa"], worn=[dict(hat="kasa")]))
        self.assertEqual(await self.send(self.first, "save", 409, data=data, name=NAME, revision=1), saved)
        again = await self.send(self.second, "save", data=data, name=NAME, revision=2)
        self.assertEqual(saved["data"], again["data"])
        expected = dict(power=4, guard=1, speed=0, paths=[0]*3, skills=[1]*3)
        self.assertEqual(profiles.equipment(self.root, 1, 0), (expected, dict(hat="kasa")))
        self.assertEqual(profiles.equipment(self.root, None, 0), (dict(expected, power=0, guard=0), {}))
        fighter(data).update(xp=90000, gear=[3, 2, 3], uses=[3, 8, 36])
        self.assertEqual(profiles.loadout(data, 0)[0], dict(power=8, guard=6, speed=3, skills=[2, 3, 5], paths=[0, 1, 1]))

    async def test_only_receipts_accept_larger_payloads(self):
        # A long fight with analog controls can exceed the standard profile limit.
        body = json.dumps(dict(op="claim", name=NAME, id=self.ranked_win())) + " " * 65536
        headers = {"Content-Type": "application/json"}
        async with self.first.post("/duel?profile=1", data=body, headers=headers) as small:
            self.assertEqual(small.status, 413)
        async with self.first.post("/duel?profile=1&receipt=1", data=body, headers=headers) as large:
            self.assertEqual(large.status, 200)
            self.assertEqual((await large.json())["xp"], 90)
        async with self.first.post("/duel?profile=1&receipt=1", json=dict(op="save")) as other:
            self.assertEqual(other.status, 400)

    async def test_atomic_result(self):
        def fail(*_):
            raise RuntimeError("cup update failed")

        self.ladder.on_result = fail
        with self.assertRaises(RuntimeError):
            self.ranked_win()
        self.assertEqual(await self.send(self.first, "state"), self.initial)
        with closing(profiles.connect(self.root)) as db:
            for table in ("ranked", "rated_matches", "awards"):
                self.assertFalse(db.execute(f"SELECT 1 FROM {table}").fetchone())


if __name__ == "__main__":
    unittest.main()
