"""Match records on a loopback relay: shapes, limits, accounts, replacement, age and that no request returns one."""
from contextlib import closing
import json
import os
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import zlib

from teamnet08 import ORIGIN, TeamRelay, serve

matchlog, profiles = serve.rooms.matchlog, serve.rooms.profiles
URL = "/duel?profile=1&record=1"
RECORD = dict(id="a" * 20, match="b" * 20, release="v0.16.0", mode="survival", venue=3, role="solo", ranked=False, upgraded=True, seat=0,
              heroes=[8, 2], builds=[None], wave=2, score=[0, 1], result="lost", ended="done", seconds=31, frames=1800,
              rounds=[[1, 2.75, [40, 95], [0, 80], 1]], hits=[[1, 5, 0, "fangs", 13, 27], [1, 5.5, 1, "swing", 15, 80], [1, 6.25, 0, "dance", 27, 0]],
              waits=[[1, 4, 2800.5, [40, 95], [20, 95]]], slow=[[1, 3, 400]], errors=["Broken <b>"], replay=dict(rows=[]))


class Records(TeamRelay):
    async def get_application(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.file = Path(temp.name) / "duel-matches.sqlite3"
        self.state = patch.dict(os.environ, STATE_DIRECTORY=temp.name)
        self.state.start()
        self.addCleanup(self.state.stop)
        return await super().get_application()

    async def send(self, status=200, body=None, headers=None, **change):
        raw = json.dumps(dict(RECORD, **change)) if body is None else body
        response = await self.client.post(URL, data=raw, headers={"Origin": ORIGIN, "Content-Type": "application/json", **(headers or {})})
        self.assertEqual(response.status, status, raw[:200])
        self.assertEqual(await response.json(), {})

    def rows(self, what="*"):
        with closing(sqlite3.connect(self.file)) as db:
            return db.execute(f"SELECT {what} FROM matches ORDER BY at, id").fetchall()

    async def test_record_and_account(self):
        await self.send()
        self.assertEqual(self.rows("player,mode,heroes,result,wave,wait,slow,fall,errors"),
                         [("", "survival", "[8, 2]", "lost", 2, 2800, 400, 1.25, 1)])
        self.assertEqual(json.loads(zlib.decompress(self.rows("detail")[0][0])), RECORD)
        with closing(profiles.connect(self.file.parent)) as db, db:
            db.execute("INSERT INTO players(id,name) VALUES(1,'Haluk')")
            db.execute("INSERT INTO sessions VALUES(?,1,?)", (profiles.digest("key"), 2**40))
        await self.send(id="c" * 20, headers={"Cookie": "dusk_session=key"})
        self.assertEqual(sorted(self.rows("player")), [("",), ("Haluk",)])

    async def test_finished_record_stays(self):
        await self.send(ended="hidden", result="open")
        await self.send()
        await self.send(ended="hidden", result="open")
        self.assertEqual(self.rows("ended,result"), [("done", "lost")])

    async def test_refuses_other_shapes(self):
        for change in (dict(id="x"), dict(match="<b>"), dict(mode="other"), dict(heroes=[1]), dict(heroes=[1, 99]), dict(seat=2), dict(seat=True),
                       dict(rounds=[[1, 2, [1], None, 0]]), dict(hits=[[1, 2, 0, "<b>", 3, 4]]), dict(hits=[[1, 2, 5, "a", 3, 4]]),
                       dict(hits=RECORD["hits"] * 201), dict(waits=[[1, 2, "3", [1, 1], [1, 1]]]), dict(errors=["x" * 301]), dict(errors=[1]),
                       dict(replay=[]), dict(seconds=-1), dict(more=1), dict(release="v1")):
            await self.send(400, **change)
        for body in ("", "[]", "3", '{"id":1}', "[" * 100000, json.dumps(RECORD).replace("31", "NaN")):
            await self.send(400, body)
        await self.send(413, "x" * (matchlog.LARGEST + 1))
        await self.send(403, headers={"Origin": "https://example.com"})
        await self.send(415, headers={"Content-Type": "text/plain"})
        self.assertFalse(self.file.exists())

    async def test_every_refusal_says_why(self):
        with self.assertLogs(matchlog.log, "WARNING") as seen:
            await self.send(400, hits=[[1, 2, 5, "secret", 3, 4]])
            await self.send(403, headers={"Origin": "https://example.com"})
        self.assertEqual([line.getMessage().strip() for line in seen.records], ["Match record not saved: 400 hits", "Match record not saved: 403"])

    async def test_body_that_was_read_before(self):
        # The live server looks at small account requests before the game does.
        from aiohttp.test_utils import TestClient, TestServer
        from aiohttp import web

        @web.middleware
        async def reader(req, handler):
            if req.content_length <= 32768:
                await req.read()
            return await handler(req)
        relay = serve.rooms.application()
        relay.middlewares.append(reader)
        async with TestClient(TestServer(relay)) as client:
            for size, key in ((10, "a"), (12000, "c")):
                body = dict(RECORD, id=key * 20, replay=dict(rows=[[n, 0, 5, 0.31] for n in range(size)]))
                response = await client.post(URL, json=body, headers={"Origin": ORIGIN})
                self.assertEqual(response.status, 200)
        self.assertEqual(len(self.rows("id")), 2)

    async def test_large_record(self):
        # Far more than any other request may hold.
        await self.send(replay=dict(rows=[[n, 0, 5, 0.31, -0.95, -1, 0, 0, 0] for n in range(12000)]))
        self.assertLess(len(self.rows("detail")[0][0]), 100_000)

    async def test_limits_and_age(self):
        with patch.object(matchlog, "PER_HOUR", 2):
            await self.send()
            await self.send(id="c" * 20)
            await self.send(429, id="d" * 20)
        with closing(sqlite3.connect(self.file)) as db, db:
            db.execute("UPDATE matches SET at=at-? WHERE id=?", (matchlog.KEEP + 5, "a" * 20))
        await self.send(id="e" * 20)
        self.assertEqual(sorted(self.rows("id")), [("c" * 20,), ("e" * 20,)])
        with patch.object(matchlog, "MOST", 0):
            await self.send(id="f" * 20)
        self.assertEqual(self.rows("id"), [])

    async def test_storage_trouble_asks_for_another_try(self):
        self.file.mkdir()
        await self.send(503)


if __name__ == "__main__":
    unittest.main()
