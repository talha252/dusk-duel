"""Anonymous totals of finished matches, one row per release, fighter and kind of match.

Browsers report their own player. The numbers can be faked, so use them for balance, never for rewards.
Never store a single match, a name, an account, an address, a room or a date.
"""
from collections import Counter
import json
import os
from pathlib import Path
import re
import time
from urllib.parse import urlsplit

from aiohttp import web

if __package__:
    from .directory import Totals, number
else:
    from directory import Totals, number

MODES = ("classic", "tour", "survival", "team")
COUNTS = ("strike", "guard", "dodge", "jump", "breaker", "skill1", "skill2", "skill3", "quick", "full",
          "cuts", "arrows", "blocks", "parries", "perfect", "escapes")
FIELDS = ("matches", "wins", "seconds", "touch", *COUNTS)
FIGHTERS = 10  # Keep in step with roster in v08/engine.js.
RELEASES = 12
RELEASE = re.compile(r"v\d{1,3}\.\d{1,3}\.\d{1,3}")
# One tap each after a match on the test address: "Was it fair?", "Was it fun?", "What felt too strong?"
ANSWERS = ("fair", "unfair", "fun", "dull", *("strong-" + move for move in (
    "strike", "finisher", "bow", "dodge", "skill1", "skill2", "skill3")))
PAIR = re.compile(rf"([0-{FIGHTERS - 1}])-(?!\1)[0-{FIGHTERS - 1}]")
KEY = re.compile(rf"[0-{FIGHTERS - 1}]-({'|'.join(MODES)})-(person|computer)-(balanced|upgraded)")


def valid(report):
    """One finished match, as the player's own browser saw it."""
    if not isinstance(report, dict) or set(report) != {
            "release", "fighter", "rival", "mode", "person", "upgraded", "won", "seconds", "touch", "counts"}:
        return False
    rival, counts = report["rival"], report["counts"]
    return (isinstance(report["release"], str) and RELEASE.fullmatch(report["release"]) is not None
            and report["mode"] in MODES and number(report["fighter"], 0, FIGHTERS - 1)
            and (rival is None if report["mode"] == "team"
                 else number(rival, 0, FIGHTERS - 1) and rival != report["fighter"])
            and all(type(report[k]) is bool for k in ("person", "upgraded", "won", "touch"))
            and number(report["seconds"], 1, 3600)
            and isinstance(counts, dict) and all(k in COUNTS and number(n, 0, 5000) for k, n in counts.items()))


def testing(origin):
    host = urlsplit(origin).hostname or ""
    return host.startswith("test-") or host in ("localhost", "127.0.0.1")


class Sums(Totals):
    """Saves like the daily totals, in a file of its own. restored() turns its content back into rows."""

    def __init__(self, name):
        root = os.environ.get("STATE_DIRECTORY")
        self.path = Path(root) / name if root else None
        self.writer = None
        self.dirty = False
        self.rows = {}
        try:
            if self.path:
                self.rows = {release: self.restored(rows) for release, rows in json.loads(self.path.read_bytes()).items()
                             if RELEASE.fullmatch(release)}
        except (OSError, ValueError, TypeError, AttributeError, KeyError, RecursionError):
            # An unreadable file must never prevent players connecting.
            pass


class Feedback(Sums):
    """Sums of the testers' answers, one row per release and matchup. The live address has none."""

    def __init__(self):
        super().__init__("duel-feedback.json")

    @staticmethod
    def restored(rows):
        return {pair: {k: n for k, n in row.items() if k in ANSWERS and number(n, 0, 10**12)}
                for pair, row in rows.items() if PAIR.fullmatch(pair)}

    def add(self, data):
        if (set(data) != {"release", "fighter", "rival", "answer"} or data["answer"] not in ANSWERS
                or not isinstance(data["release"], str) or not RELEASE.fullmatch(data["release"])
                or not all(number(data[k], 0, FIGHTERS - 1) for k in ("fighter", "rival"))
                or data["fighter"] == data["rival"]):
            return False
        if data["release"] not in self.rows and len(self.rows) >= RELEASES:
            del self.rows[next(iter(self.rows))]
        row = self.rows.setdefault(data["release"], {}).setdefault(f"{data['fighter']}-{data['rival']}", {})
        row[data["answer"]] = row.get(data["answer"], 0) + 1
        self.save()
        return True


class Usage(Sums):
    """Fighter statistics, and the testers' answers next to them."""

    def __init__(self):
        super().__init__("duel-usage.json")
        self.feedback = Feedback()
        self.since, self.visits = time.monotonic(), Counter()

    def restored(self, rows):
        return {key: self.row(saved) for key, saved in rows.items() if KEY.fullmatch(key)}

    @staticmethod
    def row(saved=None):
        """A row from an older version gets a zero for every newer number."""
        saved = saved or {}
        row = {k: saved.get(k, 0) for k in FIELDS}
        rivals = [[int(n) for n in pair] for pair in saved.get("rivals", [])]
        # Totals from before v0.11 know eight fighters. Nobody has met the newcomers yet.
        row["rivals"] = rivals + [[0, 0] for _ in range(FIGHTERS - len(rivals))] if len(rivals) in (0, 8) else rivals
        if not all(number(n, 0, 10**12) for n in row.values() if not isinstance(n, list)) or len(row["rivals"]) != FIGHTERS:
            raise ValueError("Damaged totals")
        return row

    def add(self, r):
        if r["release"] not in self.rows:
            if len(self.rows) >= RELEASES:
                played = {v: sum(row["matches"] for row in rows.values()) for v, rows in self.rows.items()}
                del self.rows[min(played, key=played.get)]
            self.rows[r["release"]] = {}
        key = "-".join((str(r["fighter"]), r["mode"], "person" if r["person"] else "computer",
                        "upgraded" if r["upgraded"] else "balanced"))
        row = self.rows[r["release"]].setdefault(key, self.row())
        for name, n in dict(r["counts"], matches=1, wins=r["won"], seconds=r["seconds"], touch=r["touch"]).items():
            row[name] += int(n)
        if r["rival"] is not None:
            row["rivals"][r["rival"]][0] += 1
            row["rivals"][r["rival"]][1] += int(r["won"])
        self.save()

    def allowed(self, ip):
        # Friends often share one address, and a Survival run is a match every half minute.
        now = time.monotonic()
        if now - self.since >= 3600:
            self.since, self.visits = now, Counter()
        if self.visits[ip] >= 240 or (ip not in self.visits and len(self.visits) >= 4096):
            return False
        self.visits[ip] += 1
        return True

    async def handle(self, req, origin):
        """Share the lobby's address, so a proxy needs no new rule. Leave every other request to the lobby."""
        def reply(status, data=None):
            return web.json_response(data or {}, status=status, headers={"Cache-Control": "no-store"})

        raw = await req.read()
        try:
            data = json.loads(raw)
        except (ValueError, RecursionError):
            return None
        if not isinstance(data, dict) or data.get("op") not in ("played", "totals", "feedback", "votes"):
            return None
        if req.headers.get("Origin") != origin:
            return reply(403)
        if not self.allowed(req.headers.get("X-Duel-IP", "local")):
            return reply(429)
        if req.content_type != "application/json":
            return reply(415)
        if len(raw) > 2048:
            return reply(413)
        op = data.pop("op")
        if op == "totals":
            return reply(200, {"releases": self.rows})
        if op in ("feedback", "votes"):
            if not testing(origin):
                return reply(404)
            return reply(200, {"votes": self.feedback.rows}) if op == "votes" else reply(200 if self.feedback.add(data) else 400)
        if not valid(data):
            return reply(400)
        self.add(data)
        return reply(200)

    async def close(self, app):
        await super().close(app)
        await self.feedback.close(app)
