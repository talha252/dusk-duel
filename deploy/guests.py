"""Fighters made in the admin panel. The public game has none: the server adds them to its own copy.

The updater replaces the list below as text and never runs this file as root. One fighter per line:
at is its number in saves, statistics and network messages, so it never changes.
"""
from base64 import b64decode
import binascii
import json
import re

GUESTS = json.loads(r'''[
]''')

NAME = re.compile(r"[^\W_](?:[^\W_]|[ .'-](?=[^\W_])|\.$){0,%d}")
MOODS = ("calm", "stern", "angry", "smug", "proud", "grin")
COLOURS = ("skin", "hairTone", "beardTone", "brow", "iris", "lip", "cloth")
# What a look may also hold. A studio asks before it sends them, because an older game refuses a file with more.
# brows: 7 steps of centre, half width and density. fuzz: how much beard grows at each of the 468 points.
# crop: a plain short cut in place of swept hair.
EXTRAS = ("brows", "crop", "fuzz")
# The numbers of the hand-written fighters by weapon style, and what each brings to its three places for a skill.
STYLES = ((0, 5, 8), (1, 3, 6), (2, 4, 7, 9))
SKILLS = ((("mirror", "calm", "called"), ("flash", "ahead", "nap"), ("cleave", "ideas", "sauce")),
          (("fan", "quarters", "ember"), ("recoil", "promotion", "camp"), ("snare", "deadline", "zip")),
          (("fangs", "drift", "wave", "crescendo"), ("veil", "rollback", "afloat", "note"),
           ("dance", "bass", "riptide", "encore")))


def text(value, size):
    return isinstance(value, str) and re.fullmatch(NAME.pattern % (size - 1), value) is not None


def whole(value, low, high):
    return type(value) is int and low <= value <= high


def packed(value, size):
    """A list of numbers as base64, of exactly this many bytes."""
    try:
        return isinstance(value, str) and len(value) <= size * 4 // 3 + 4 and len(b64decode(value, validate=True)) == size
    except (binascii.Error, ValueError):
        return False


def problem(c, placed=True):
    """What is wrong with a character file, or None. Its names go into the page as they are."""
    want = {"id", "name", "title", "life", "tone", "mood", "like", "skills", "look"} | ({"at"} if placed else set())
    if not isinstance(c, dict) or set(c) != want:
        return "fields"
    if not isinstance(c["id"], str) or not re.fullmatch("[0-9a-f]{12}", c["id"]) or placed and not whole(c["at"], 10, 98):
        return "id"
    if not text(c["name"], 16) or not text(c["title"], 24):
        return "name"
    if not whole(c["life"], 90, 120) or not isinstance(c["tone"], str) or not re.fullmatch("#[0-9a-f]{6}", c["tone"]):
        return "health or colour"
    if c["mood"] not in MOODS:
        return "mood"
    style = next((i for i, s in enumerate(STYLES) if whole(c["like"], 0, 9) and c["like"] in s), None)
    skills = c["skills"]
    if (style is None or not isinstance(skills, list) or len(skills) != 3
            or any(not isinstance(k, str) or k not in SKILLS[style][j] for j, k in enumerate(skills))
            # An Encore plays one of the two skills before it, and only these two know how.
            or skills[2] == "encore" and skills[:2] != ["crescendo", "note"]):
        return "skills"
    look = c["look"]
    if (not isinstance(look, dict)
            or set(look) - {"points", "tones", *EXTRAS} != {"hair", "beard", "wear", "lashes", "glasses", "phones", *COLOURS}
            or ("points" in look) != ("tones" in look)
            # Brows and beard are measured on the face, so they need its points.
            or "points" not in look and ("brows" in look or "fuzz" in look)
            or "brows" in look and not packed(look["brows"], 21) or "fuzz" in look and not packed(look["fuzz"], 468)
            # The short cut is drawn on the head of a swept cut. Other heads have no hairline for it.
            or "crop" in look and (look["crop"] is not True or look["hair"] not in (7, 8))
            or not all(whole(look[k], 0, 0xffffff) for k in COLOURS)
            or not all(type(look[k]) is bool for k in ("lashes", "glasses", "phones"))
            or not whole(look["hair"], 3, 9) or not whole(look["wear"], 3, 9)
            or not (look["beard"] == 0 and type(look["beard"]) is int or whole(look["beard"], 4, 9))):
        return "look"
    # 468 points and two iris centres in tenths of a millimetre, then red, green and blue of each point.
    if "points" in look:
        if not packed(look["points"], 2820) or not packed(look["tones"], 1404):
            return "face"
        raw = b64decode(look["points"])
        if any(abs(int.from_bytes(raw[i:i + 2], "little", signed=True)) > 3000 for i in range(0, 2820, 2)):
            return "face"
    return None


def joined(written, guests=None):
    """Everyone's name by number. Hand-written fighters added after a guest come behind it, as in src/combat/roster.js."""
    names = list(written)
    for c in GUESTS if guests is None else guests:
        names.insert(c["at"], c["name"])
    return tuple(names)
