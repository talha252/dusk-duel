"""Ranked duels. The relay writes results down, and every rating is calculated from that list.

A browser never sends a rating. The host's browser still decides the hits, so results suit people who know each other.
"""
import asyncio
from collections import Counter, defaultdict
from contextlib import closing
import json
import time


if __package__:
    from . import guests, profiles
    from .directory import number
    from .reconnect import FIGHTERS, VERSION
else:
    import guests
    import profiles
    from directory import number
    from reconnect import FIGHTERS, VERSION

START, STEP = 1000, 32
SETTLED = 10  # Duels before a player gets a place on the leaderboard.
DAILY = 5  # Rated duels of the same two players per UTC day.
PAUSE = 40  # Seconds. The page resumes by itself after 30.
SILENCE = 35  # Seconds without a picture from a host who has not paused.
SHORTEST = 8  # Two rounds take longer than this, with their countdowns.
ANSWER = 5  # Seconds the guest's page has to contradict the final score.
MADE = {c["at"] for c in guests.GUESTS}  # Nobody has measured the fighters from the admin panel.


def expected(mine, theirs):
    return 1 / (1 + 10 ** ((theirs - mine) / 400))


class Ladder:
    def __init__(self):
        self.root = profiles.folder()
        self.cached, self.at = None, 0

    def who(self, req):
        """The account behind a request, as (id, name), or None."""
        return profiles.signed_in(self.root, req.cookies.get("dusk_session", ""))

    def record(self, contest, loser, ended, state):
        host, guest = contest.players
        with closing(profiles.connect(self.root)) as db, db:
            row = db.execute("""INSERT INTO ranked(at,version,host,guest,host_fighter,guest_fighter,host_score,
                                guest_score,winner,ended,state) VALUES(?,?,?,?,?,?,?,?,?,?,?)""",
                             (int(time.time()), VERSION, host[0], guest[0], *contest.heroes, *contest.score,
                              1 - loser, ended, state)).lastrowid
        self.cached = None
        return row

    def standings(self):
        """Play the whole list through Elo. ponytail: a full pass, keep a running table beyond some 100,000 duels."""
        # The admin panel can settle a disputed duel at any time, so look again after a few seconds.
        if self.cached and time.monotonic() - self.at < 5:
            return self.cached
        with closing(profiles.connect(self.root)) as db:
            names = dict(db.execute("SELECT id,name FROM players").fetchall())
            rows = db.execute("SELECT * FROM ranked ORDER BY id").fetchall()
        table = defaultdict(lambda: dict(rating=float(START), wins=0, losses=0, fighters=Counter(), duels=[]))
        met, changes = Counter(), {}
        for r in rows:
            sides = r["host"], r["guest"]
            change = 0
            if r["state"] == "ok":
                key = (*sorted(sides), r["at"] // 86400)
                met[key] += 1
                if met[key] <= DAILY:
                    won, lost = table[sides[r["winner"]]], table[sides[1 - r["winner"]]]
                    change = STEP * (1 - expected(won["rating"], lost["rating"]))
                    before = [table[p]["rating"] for p in sides]
                    won["rating"] += change
                    lost["rating"] -= change
                    won["wins"] += 1
                    lost["losses"] += 1
                    changes[r["id"]] = [(round(a), round(table[p]["rating"])) for a, p in zip(before, sides)]
            for i, player in enumerate(sides):
                me = table[player]
                shift = changes[r["id"]][i] if r["id"] in changes else (0, 0)
                if change:
                    me["fighters"][r[("host_fighter", "guest_fighter")[i]]] += 1
                me["duels"].append(dict(
                    at=r["at"], rival=names.get(sides[1 - i]), won=r["winner"] == i, ended=r["ended"],
                    state=r["state"] if change or r["state"] != "ok" else "extra", change=shift[1] - shift[0],
                    score=[r["host_score"], r["guest_score"]][::-1 if i else 1],
                    fighters=[r["host_fighter"], r["guest_fighter"]][::-1 if i else 1]))
        self.cached, self.at = dict(names=names, table=dict(table), changes=changes), time.monotonic()
        return self.cached

    def card(self, player):
        """What a rival may see before the duel."""
        row = self.standings()["table"].get(player[0])
        return dict(name=player[1], rating=round(row["rating"]) if row else START,
                    duels=row["wins"] + row["losses"] if row else 0)

    def board(self):
        data = self.standings()
        rows = [dict(name=data["names"][p], rating=round(r["rating"]), wins=r["wins"], losses=r["losses"],
                     fighter=max(r["fighters"], key=r["fighters"].get))
                for p, r in data["table"].items() if p in data["names"] and r["fighters"]]
        rows.sort(key=lambda r: (-r["rating"], r["name"].lower()))
        placed = [r for r in rows if r["wins"] + r["losses"] >= SETTLED]
        return dict(players=placed[:100], new=[r for r in rows if r not in placed][:100])

    def person(self, name):
        data = self.standings()
        for player, row in data["table"].items():
            known = data["names"].get(player)
            if known and known.lower() == name.lower():
                return dict(name=known, rating=round(row["rating"]), wins=row["wins"], losses=row["losses"],
                            duels=row["duels"][:-21:-1])
        return None

    async def handle(self, req, origin, board):
        """Share the lobby's address and its limits. Leave every other request to the lobby."""
        if req.headers.get("Origin") != origin or req.content_type != "application/json":
            return None
        try:
            data = await req.json()
        except (ValueError, LookupError, RecursionError):
            return None
        if not isinstance(data, dict) or data.get("op") not in ("ranking", "ranked"):
            return None
        if not board.allowed(req.headers.get("X-Duel-IP", "local")):
            return profiles.reply(429)
        if data["op"] == "ranking":
            return profiles.reply(**self.board())
        name = data.get("name")
        if not isinstance(name, str) or not profiles.HANDLE.fullmatch(name):
            return profiles.reply(400)
        return profiles.reply(player=self.person(name))


class Contest:
    """The ranked duels of one room. Everything here is in the order host, guest."""

    def __init__(self, ladder, room, guest):
        self.ladder, self.room = ladder, room
        self.players = [room.ranked, guest]
        self.ready = [None, None]
        self.heroes, self.score = [0, 0], [0, 0]
        self.n = -1
        self.running = self.odd = False
        self.final = None  # When the host reported the last point, until the duel is written down.

    def hear(self, index, data):
        """Follow one relayed message. False for one that breaks the rules of a ranked duel."""
        now, k = time.monotonic(), data["k"]
        if k == "ready":
            hero = data.get("hero")
            if (data.get("upgraded") is not False or data.get("format") != "classic"
                    or not number(hero, 0, len(FIGHTERS) - 1) or hero in MADE):
                return False
            if number(data.get("n"), 0, 9999):
                self.ready[index] = (data["n"], hero)
        elif k == "start":
            n = data.get("n")
            if n == self.n:
                return True  # Repeated after a lost connection.
            seat = self.room.seat
            if (self.running or n != self.n + 1 or None in self.ready or any(r[0] != n for r in self.ready)
                    or data.get("pair") != [self.ready[int(slot != seat)][1] for slot in (0, 1)]):
                return False
            self.heroes = [r[1] for r in self.ready]
            self.n, self.score, self.running, self.odd = n, [0, 0], True, False
            self.began = self.seen = now
            self.paused, self.since = [0, 0], [None, None]
        elif k == "world" and self.running and data.get("roundId") == self.n:
            self.seen = now
            game = data.get("g")
            score = game.get("score") if isinstance(game, dict) else None
            if not isinstance(score, list) or len(score) != 2 or not all(number(p, 0, 2) for p in score):
                return False
            score = [score[self.room.seat], score[1 - self.room.seat]]
            gained = [a - b for a, b in zip(score, self.score)]
            # Every point is shown for seconds. A score that jumps or falls was made up.
            self.odd = self.odd or min(gained) < 0 or sum(gained) > 1
            self.score = score
            if game.get("stage") == "over":
                self.odd = self.odd or sorted(score)[1] != 2 or min(score) == 2 or now - self.began < SHORTEST
                self.running, self.final = False, now
        elif k == "pause" and self.running and type(data.get("v")) is bool:
            if data["v"]:
                self.since[index] = self.since[index] or now
            elif self.since[index]:
                self.paused[index] += now - self.since[index]
                self.since[index] = None
                self.seen = now
        return True

    async def confirm(self, data):
        """The guest's page says which score it saw. Silence counts as agreement."""
        if self.final and data.get("n") == self.n:
            if data.get("score") != [self.score[int(slot != self.room.seat)] for slot in (0, 1)]:
                self.odd = True
            await self.settle()

    async def watch(self):
        """Runs with every message. True once a duel ended because somebody held it up."""
        now = time.monotonic()
        if self.final and now - self.final > ANSWER:
            await self.settle()
        if not self.running or self.room.recovery.deadline:
            self.seen = now
            return False
        held = [total + (now - since if since else 0) for total, since in zip(self.paused, self.since)]
        blame = held.index(max(held)) if max(held) > PAUSE else 0 if now - self.seen > SILENCE and not any(self.since) else None
        if blame is None:
            return False
        await self.left(blame)
        return True

    async def settle(self):
        if self.final:
            self.final = None
            await self.write(self.score.index(min(self.score)), "fight", "disputed" if self.odd else "ok")

    async def left(self, index):
        """Whoever leaves a running duel loses it. Nobody has to wait for a rival who is away, so that ends without a result."""
        await self.settle()
        recovery = self.room.recovery
        if recovery and recovery.deadline and recovery.peers[1 - index] is None:
            self.running = False
        if self.running:
            self.running = False
            await self.write(index, "left", "ok")

    async def expired(self, missing):
        if len(missing) == 1:
            await self.left(missing[0])
        self.running = False
        await self.settle()

    async def write(self, loser, ended, state):
        row = self.ladder.record(self, loser, ended, state)
        shifts = self.ladder.standings()["changes"].get(row)
        room = self.room
        peers = room.recovery.peers if room.recovery else [room.host, room.guest]
        packets = []
        for i, player in enumerate(self.players):
            card = self.ladder.card(player)
            before, after = shifts[i] if shifts else (card["rating"],) * 2
            packets.append(dict(op="ranked", n=self.n, won=loser != i, ended=ended, before=before, after=after,
                                duels=card["duels"], state=state if shifts or state != "ok" else "extra"))
        await asyncio.gather(*(asyncio.wait_for(ws.send_str(json.dumps(packet)), timeout=1)
                               for ws, packet in zip(peers, packets) if ws is not None and not ws.closed),
                             return_exceptions=True)
