"""What a character file from the admin panel may contain, and where its fighter goes."""
from base64 import b64encode
import copy
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "deploy"))
import guests

LOOK = dict(dict.fromkeys(guests.COLOURS, 0x808080), hair=7, beard=0, wear=9, lashes=False, glasses=False, phones=False)
MIA = dict(id="a" * 12, at=10, name="Mia", title="The Tester", life=100, tone="#12ab9f", mood="grin", like=4,
           skills=["drift", "rollback", "bass"], look=LOOK)
FACE = dict(points=b64encode(bytes(2820)).decode(), tones=b64encode(bytes(1404)).decode())


class Guests(unittest.TestCase):
    def test_good_files(self):
        for change in ({}, dict(name="Çınar"), dict(name="Mary-Jane O'Neil"), dict(name="Ali B."), dict(look=dict(LOOK, **FACE)),
                       dict(like=9, skills=["crescendo", "note", "encore"]), dict(like=0, skills=["called", "ahead", "cleave"])):
            self.assertIsNone(guests.problem(dict(MIA, **change)), change)
        self.assertIsNone(guests.problem({k: v for k, v in MIA.items() if k != "at"}, placed=False))

    def test_bad_files(self):
        """Names and colours go into the page as they are, so nothing that could be markup gets through."""
        far = b64encode(b"\xff\x7f" + bytes(2818)).decode()
        for change in (dict(name="<b>"), dict(name="</script>"), dict(name=""), dict(name=" Mia"), dict(name="a" * 17), dict(name="Mia\n"),
                       dict(name=5), dict(title='x"y'), dict(id="A" * 12), dict(id="a" * 12 + "\n"), dict(at=9), dict(at=99), dict(at=True),
                       dict(life=121), dict(life=100.0), dict(tone="red"), dict(tone="#12ab9f;"), dict(mood="rage"), dict(mood=[]),
                       dict(like=10), dict(like=True), dict(skills=["drift", "bass", "rollback"]), dict(skills=["drift"]),
                       dict(skills=["drift", "rollback", "encore"]), dict(skills=[[], [], []]), dict(like=0), dict(extra=1), dict(look=None),
                       dict(look=dict(LOOK, hair=2)), dict(look=dict(LOOK, beard=3)), dict(look=dict(LOOK, beard=False)), dict(look=dict(LOOK, wear="9")),
                       dict(look=dict(LOOK, skin=-1)), dict(look=dict(LOOK, glasses=1)), dict(look=dict(LOOK, x=1)),
                       dict(look=dict(LOOK, points=FACE["points"])), dict(look=dict(LOOK, **dict(FACE, tones="AA=="))),
                       dict(look=dict(LOOK, **dict(FACE, points="<" * 3760))), dict(look=dict(LOOK, **dict(FACE, points=far)))):
            self.assertIsNotNone(guests.problem(dict(MIA, **change)), change)
        for c in ([], None, "x", {}, {k: v for k, v in MIA.items() if k != "at"}):
            self.assertIsNotNone(guests.problem(copy.deepcopy(c)))

    def test_places(self):
        """A number in a save never moves: a hand-written fighter who comes later goes behind the made ones."""
        cast = [dict(at=2, name="C"), dict(at=3, name="D")]
        self.assertEqual(guests.joined(("A", "B"), cast), ("A", "B", "C", "D"))
        self.assertEqual(guests.joined(("A", "B", "E"), cast), ("A", "B", "C", "D", "E"))


if __name__ == "__main__":
    unittest.main()
