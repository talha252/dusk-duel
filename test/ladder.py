"""Regression cases for incremental ratings. No network or live account data."""
from contextlib import closing
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from deploy import profiles, ranked


def fight(i, host=1, guest=2):
    return SimpleNamespace(id=f"{i:020x}", players=[(host, "Ada"), (guest, "Bob")], heroes=[0, 1],
                           score=[2, 1], uses=[[0] * 3, [0] * 3])


class Ratings(unittest.TestCase):
    def setUp(self):
        self.ladder = ranked.Ladder()
        self.ladder.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.db = self.enterContext(closing(profiles.connect(self.ladder.root)))
        with self.db:
            self.db.executemany("INSERT INTO players(id,name) VALUES(?,?)", enumerate(["Ada", "Bob", "Cam", "Dan"], 1))

    def parity(self):
        incremental = (self.ladder.board(), [self.ladder.person(name) for name in ("Ada", "Bob", "Cam", "Dan")])
        self.ladder.rebuild()
        self.assertEqual(incremental, (self.ladder.board(), [self.ladder.person(name) for name in ("Ada", "Bob", "Cam", "Dan")]))

    def test_placement_extra_deleted_correction(self):
        for i in range(30):
            guest = 2 if i < 6 else 3
            row = self.ladder.record(fight(i, 1, guest), 1, "left", "ok")
            self.assertEqual(self.ladder.record(fight(i, 1, guest), 1, "left", "ok"), row)
            if i == 0:
                self.assertEqual(self.ladder.person("Ada")["rating"], 1016)
            if i == 5:
                self.assertEqual(self.ladder.person("Ada")["duels"][0]["state"], "extra")
            if i % 3 == 0:
                self.parity()
        self.assertEqual(len(self.ladder.person("Ada")["duels"]), 20)
        self.assertEqual(self.ladder.board()["players"][0]["wins"], 10)
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM ranked").fetchone()[0], 30)
        with self.db:
            self.db.execute("UPDATE ranked SET state='dropped' WHERE id=1")
            self.db.execute("UPDATE ranked SET at=at+86400 WHERE id=12")
            self.db.execute("DELETE FROM players WHERE id=3")
        self.ladder.at = -100
        self.assertEqual(self.ladder.person("Ada")["wins"], 11)
        self.assertIsNone(self.ladder.person("Ada")["duels"][0]["rival"])
        self.assertIsNone(self.ladder.person("Cam"))
        self.parity()
        other = ranked.Ladder()
        other.root = self.ladder.root
        self.assertEqual(other.board(), self.ladder.board())

    def test_deleted_last_result_keeps_its_id(self):
        old = self.ladder.record(fight(1), 1, "left", "ok")
        with self.db:
            self.db.execute("DELETE FROM ranked WHERE id=?", (old,))
        self.assertEqual(self.ladder.record(fight(1), 1, "left", "ok"), old)
        fresh = self.ladder.record(fight(2), 0, "left", "ok")
        self.assertGreater(fresh, old)
        self.assertEqual(self.ladder.person("Ada")["losses"], 1)
        self.parity()

    def test_reset_ties_and_late_correction(self):
        for i in (1, 3):
            self.ladder.record(fight(i, i, i + 1), 1, "left", "ok")
        self.assertEqual([x["name"] for x in self.ladder.board()["new"]], ["Ada", "Cam", "Bob", "Dan"])
        with self.db:
            self.db.execute("INSERT INTO season_resets VALUES(2)")
        self.ladder.at = -100
        self.assertEqual(self.ladder.card((1, "Ada")), dict(name="Ada", rating=1008, duels=0))
        self.assertFalse(self.ladder.board()["new"])
        self.ladder.record(fight(4), 1, "left", "ok")
        self.parity()
        with self.db:
            self.db.execute("UPDATE ranked SET state='dropped' WHERE id=1")
        self.ladder.at = -100
        self.assertEqual(self.ladder.card((1, "Ada")), dict(name="Ada", rating=1016, duels=1))
        self.parity()


if __name__ == "__main__":
    unittest.main()
