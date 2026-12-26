"""Fighter statistics on a loopback relay: validation, sums, limits, restarts and what never gets stored."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from teamnet08 import ORIGIN, VERSION, TeamRelay, serve

usage = serve.rooms.usage
BOARD = "/duel?matches=1"
REPORT = dict(op="played", release="v0.8.6", fighter=0, rival=3, mode="classic", person=True, upgraded=False, won=True,
              seconds=61, touch=True, counts=dict(strike=20, cuts=7, quick=3, full=2, skill1=4))


class Statistics(TeamRelay):
    async def get_application(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.file = Path(temp.name) / "duel-usage.json"
        self.state = patch.dict(os.environ, STATE_DIRECTORY=temp.name)
        self.state.start()
        self.addCleanup(self.state.stop)
        app = await super().get_application()
        self.played = app.on_cleanup[-1].__self__
        return app

    async def send(self, body, status=200, **headers):
        raw = body if isinstance(body, (str, bytes)) else json.dumps(body)
        response = await self.client.post(BOARD, data=raw, headers={
            "Origin": ORIGIN, "Content-Type": "application/json", **headers})
        self.assertEqual(response.status, status, raw[:200])
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        return await response.json()

    async def totals(self):
        return (await self.send(dict(op="totals")))["releases"]

    async def test_sums(self):
        self.assertEqual(await self.totals(), {})
        await self.send(REPORT)
        await self.send(dict(REPORT, won=False, seconds=40, touch=False, counts=dict(strike=1, escapes=1)))
        await self.send(dict(REPORT, fighter=3, rival=0, won=False))
        await self.send(dict(REPORT, mode="survival", person=False, upgraded=True, counts={}))
        await self.send(dict(REPORT, mode="team", rival=None))
        rows = (await self.totals())["v0.8.6"]
        self.assertEqual(set(rows), {"0-classic-person-balanced", "3-classic-person-balanced",
                                     "0-survival-computer-upgraded", "0-team-person-balanced"})
        row = rows["0-classic-person-balanced"]
        self.assertEqual({k: n for k, n in row.items() if n and k != "rivals"},
                         dict(matches=2, wins=1, seconds=101, touch=1, strike=21, cuts=7, quick=3, full=2, skill1=4, escapes=1))
        self.assertEqual(set(row), {*usage.FIELDS, "rivals"})
        self.assertEqual(row["rivals"], [[0, 0]] * 3 + [[2, 1]] + [[0, 0]] * (len(usage.FIGHTERS) - 4))
        self.assertEqual(rows["0-team-person-balanced"]["rivals"], [[0, 0]] * len(usage.FIGHTERS))
        self.assertEqual(rows["3-classic-person-balanced"]["rivals"][0], [1, 0])

    async def test_refused(self):
        await self.send(REPORT)
        before = await self.totals()
        for change in (dict(release="0.8.6"), dict(release="v0.8.6<b>"), dict(release="v0.8.6\n"), dict(release=None), dict(fighter=len(usage.FIGHTERS)),
                       dict(fighter=-1), dict(fighter=True), dict(fighter="0"), dict(rival=0), dict(rival=None), dict(rival=len(usage.FIGHTERS)),
                       dict(mode="team"), dict(mode="ranked"), dict(mode=[]), dict(person=1), dict(upgraded=None), dict(won="yes"),
                       dict(seconds=0), dict(seconds=3601), dict(seconds=1.5), dict(touch=0), dict(counts=[]),
                       dict(counts=dict(strike=-1)), dict(counts=dict(strike=5001)), dict(counts=dict(strike=1.5)),
                       dict(counts=dict(matches=5)), dict(counts=dict(name=1)), dict(name="Kaien"), dict(op="save"), dict(op=[])):
            await self.send(dict(REPORT, **change), 400)
        for name in REPORT:
            await self.send({k: v for k, v in REPORT.items() if k != name}, 400)
        for raw in ("", "[]", "null", "{", '"totals"', "[" * 1000, b"\xff\xfe"):
            await self.send(raw, 400)
        await self.send(json.dumps(REPORT) + " " * 2048, 413)
        await self.send(REPORT, 415, **{"Content-Type": "text/plain"})
        await self.send(REPORT, 403, Origin="https://elsewhere.example")
        self.assertEqual(await self.totals(), before)
        await self.send(dict(REPORT, op="totals"))
        self.assertEqual(await self.totals(), before, "Asking for totals never counts a match")
        # The lobby answers on the same address, and its polls do not use up anyone's reports.
        for _ in range(100):
            self.assertIn("waiting", await self.send(dict(op="browse", version=VERSION)))
        self.assertLess(sum(self.played.visits.values()), 100)

    async def test_limit(self):
        for _ in range(240):
            await self.send(REPORT)
        await self.send(REPORT, 429)
        clock = [1000]
        with patch.object(usage, "time", SimpleNamespace(monotonic=lambda: clock[0])):
            totals = usage.Usage()
            self.assertEqual(sum(totals.allowed("a") for _ in range(300)), 240)
            self.assertTrue(totals.allowed("b"))
            self.assertEqual(sum(totals.allowed(str(n)) for n in range(5000)), 4094)
            self.assertTrue(totals.allowed("b"), "Known addresses keep their share when many others arrive")
            clock[0] += 3600
            self.assertTrue(totals.allowed("a"))
            self.assertEqual(set(totals.visits), {"a"}, "Old addresses are forgotten")

    async def test_nothing_personal_is_stored(self):
        await self.send(REPORT, Cookie="dusk_session=secret", **{"User-Agent": "Phone of Someone"})
        await self.app.cleanup()
        text = self.file.read_text()
        self.assertEqual(set(json.loads(text)["v0.8.6"]), {"0-classic-person-balanced"})
        for trace in ("127.0", "secret", "Phone", "202", "http", "session"):
            self.assertNotIn(trace, text)
        self.assertEqual([p.name for p in self.file.parent.iterdir()], ["duel-usage.json"])

    async def test_restart(self):
        await self.send(REPORT)
        await self.app.cleanup()
        self.assertEqual(usage.Usage().rows["v0.8.6"]["0-classic-person-balanced"]["strike"], 20)
        # A later version counts something new. Older rows start it at zero.
        saved = json.loads(self.file.read_text())
        del saved["v0.8.6"]["0-classic-person-balanced"]["escapes"]
        self.file.write_text(json.dumps(saved))
        again = usage.Usage()
        self.assertEqual(again.rows["v0.8.6"]["0-classic-person-balanced"]["escapes"], 0)
        # Totals from before v0.10.1 know eight fighters. The newcomers start at zero.
        saved["v0.8.6"]["0-classic-person-balanced"]["rivals"] = [[n, n] for n in range(8)]
        self.file.write_text(json.dumps(saved))
        again = usage.Usage()
        self.assertEqual(again.rows["v0.8.6"]["0-classic-person-balanced"]["rivals"], [[n, n] for n in range(8)] + [[0, 0]] * (len(usage.FIGHTERS) - 8))
        again.path = None
        again.add(REPORT)
        self.assertEqual(again.rows["v0.8.6"]["0-classic-person-balanced"]["matches"], 2)
        for damaged in ("", "[]", "{", '{"v0.8.6":[]}', '{"v0.8.6":{"0-classic-person-balanced":{"matches":"9"}}}',
                        '{"v0.8.6":{"0-classic-person-balanced":{"rivals":[[1,1]]}}}', "[" * 100_000):
            self.file.write_text(damaged)
            self.assertEqual(usage.Usage().rows, {}, damaged[:60])

    async def test_more_fighters(self):
        await self.send(REPORT)
        new = len(usage.FIGHTERS) + 3  # the last of four more
        await self.send(dict(REPORT, fighter=new, rival=3), 400)
        with patch.object(usage, "FIGHTERS", usage.FIGHTERS + ("A", "B", "C", "D")):
            # An update restarts the relay, which reads the shorter rows back.
            self.played.rows = {v: self.played.restored(rows) for v, rows in self.played.rows.items()}
            await self.send(dict(REPORT, fighter=new, rival=3))
            await self.send(dict(REPORT, rival=new))
            rows = (await self.totals())["v0.8.6"]
            self.assertEqual(rows[f"{new}-classic-person-balanced"]["rivals"][3], [1, 1])
            self.assertEqual(rows["0-classic-person-balanced"]["rivals"], [[0, 0]] * 3 + [[1, 1]] + [[0, 0]] * (new - 4) + [[1, 1]])
            for pair, fits in {"11-3": True, "1-11": True, "11-1": True, "11-11": False, "1-1": False, "100-1": False}.items():
                self.assertEqual(bool(usage.PAIR.fullmatch(pair)), fits, pair)
        # Going back to a version with fewer fighters keeps every row.
        keep = usage.Usage()
        self.assertEqual(keep.restored(rows), rows)
        keep.rows = {"v0.8.6": keep.restored(rows)}
        keep.save = lambda: None
        keep.add({k: v for k, v in REPORT.items() if k != "op"})
        self.assertEqual(keep.rows["v0.8.6"]["0-classic-person-balanced"]["rivals"][3], [2, 2])

    async def test_old_releases_make_room(self):
        for n in range(usage.RELEASES):
            for _ in range(1 if n == 4 else 2):
                await self.send(dict(REPORT, release=f"v0.9.{n}"))
        await self.send(dict(REPORT, release="v1.0.0"))
        self.assertEqual(set(await self.totals()), {"v1.0.0", *(f"v0.9.{n}" for n in range(usage.RELEASES) if n != 4)})


class Feedback(Statistics):
    """What testers tap after a match. Only the test address accepts it."""
    ADDRESS = "https://test-duel.example.org"
    ANSWER = dict(op="feedback", release="v0.9.1", fighter=4, rival=7, answer="unfair")

    async def ask(self, body, status=200, address=ADDRESS):
        with patch.object(serve.rooms, "ORIGIN", address):
            return await self.send(body, status, Origin=address)

    async def test_answers(self):
        self.assertEqual(await self.ask(dict(op="votes")), {"votes": {}})
        for answer in ("unfair", "unfair", "strong-skill1", "fun"):
            await self.ask(dict(self.ANSWER, answer=answer))
        await self.ask(dict(self.ANSWER, fighter=0, answer="fair"))
        expected = {"v0.9.1": {"4-7": {"unfair": 2, "strong-skill1": 1, "fun": 1}, "0-7": {"fair": 1}}}
        self.assertEqual(await self.ask(dict(op="votes")), {"votes": expected})
        for change in (dict(answer="great"), dict(answer=None), dict(answer=["fair"]), dict(fighter=7), dict(rival=len(usage.FIGHTERS)), dict(rival=True),
                       dict(fighter="4"), dict(release="v0.9.1<b>"), dict(name="Talha")):
            await self.ask(dict(self.ANSWER, **change), 400)
        await self.ask({k: v for k, v in self.ANSWER.items() if k != "rival"}, 400)
        self.assertEqual(await self.totals(), {}, "Answers never touch the fighter statistics")
        # A restart keeps the sums and drops anything that does not belong there.
        await self.played.close(None)
        file = self.file.with_name("duel-feedback.json")
        self.assertEqual(json.loads(file.read_text()), expected)
        self.assertEqual(usage.Feedback().rows, expected)
        file.write_text(json.dumps({**expected, "x": {}, "v0.9.2": {"4-4": {"fair": 1}, "1-2": {"fair": -1, "name": 3, "fun": 2}}}))
        self.assertEqual(usage.Feedback().rows, {**expected, "v0.9.2": {"1-2": {"fun": 2}}})
        for damaged in ("", "[]", "{", '{"v0.9.1":[]}', '{"v0.9.1":{"4-7":3}}', "[" * 100_000):
            file.write_text(damaged)
            self.assertEqual(usage.Feedback().rows, {})

    async def test_other_addresses(self):
        for address in ("https://duel.example.org", "https://latest-duel.example.org", "https://duel.test-example.org"):
            for body in (self.ANSWER, dict(op="votes")):
                await self.ask(body, 404, address)
        self.assertEqual(self.played.feedback.rows, {})
        self.assertFalse(self.file.with_name("duel-feedback.json").exists())


class Notes(Statistics):
    """What players write under Feedback on the title screen."""
    NOTE = dict(op="note", release="v0.12.1", text="Sword is fun")

    async def test_notes(self):
        await self.send(dict(self.NOTE, text="  Çok güzel 🎏\n<b>x</b>\u202e\x00 "), Cookie="dusk_session=secret")
        # A browser sends letters as they are, without escapes, so the longest text fits.
        await self.send(json.dumps(dict(self.NOTE, text="ş" * 500), ensure_ascii=False))
        for change in (dict(text=""), dict(text=" \n\u200b"), dict(text="x" * 501), dict(text=5), dict(text=None), dict(release="v0.12"),
                       dict(release=None), dict(name="Talha")):
            await self.send(dict(self.NOTE, **change), 400)
        await self.send(dict(self.NOTE), 403, Origin="https://elsewhere.example")
        expected = {"v0.12.1": ["Çok güzel 🎏\n<b>x</b>", "ş" * 500]}
        self.assertEqual(self.played.notes.rows, expected)
        # No request gives the texts back.
        self.assertEqual(await self.totals(), {})
        await self.send(dict(op="notes"), 400)
        self.assertEqual(await self.send(dict(op="votes")), {"votes": {}})
        await self.played.close(None)
        file = self.file.with_name("duel-notes.json")
        self.assertEqual(json.loads(file.read_text()), expected, "Only the text and the version are stored")
        self.assertEqual(usage.Notes().rows, expected)
        for damaged in ("", "[]", "{", '{"v0.9.1":3}', "[" * 100_000):
            file.write_text(damaged)
            self.assertEqual(usage.Notes().rows, {})
        file.write_text(json.dumps({"x": ["a"], "v0.12.1": ["ok", 5, "", "x" * 501]}))
        self.assertEqual(usage.Notes().rows, {"v0.12.1": ["ok"]})

    async def test_few_per_visitor(self):
        for _ in range(8):
            await self.send(dict(self.NOTE, text=""), 400)
        for _ in range(usage.NOTES_PER_HOUR):
            await self.send(self.NOTE)
        await self.send(self.NOTE, 429)
        await self.send(REPORT)
        # Another visitor is not held up, and an hour later the first one can write again.
        self.assertEqual(list(self.played.writers.values()), [usage.NOTES_PER_HOUR])
        self.played.writers["203.0.113.9"] = self.played.writers.pop(next(iter(self.played.writers)))
        for _ in range(usage.NOTES_PER_HOUR):
            await self.send(self.NOTE)
        await self.send(self.NOTE, 429)
        self.played.since -= 3600
        await self.send(self.NOTE)

    async def test_oldest_make_room(self):
        notes = self.played.notes
        notes.add("v0.12.1", "first")
        for n in range(usage.NOTES):
            notes.add("v0.13.0", str(n))
        self.assertEqual(list(notes.rows), ["v0.13.0"])
        notes.add("v0.13.0", "last")
        self.assertEqual((len(notes.rows["v0.13.0"]), notes.rows["v0.13.0"][0], notes.rows["v0.13.0"][-1]), (usage.NOTES, "1", "last"))


if __name__ == "__main__":
    unittest.main()
