"""Ranked duels. The relay writes results down, and every rating is calculated from that list.

A browser sends the choice of a fighter and the controls, nothing else. judge.py runs the fight.
"""
import asyncio
from collections import Counter, defaultdict
from contextlib import closing
import json
import secrets
import time

if __package__:
    from . import guests, profiles
    from .directory import number
    from .judge import Judge
    from .reconnect import FIGHTERS, VERSION
else:
    import guests
    import profiles
    from directory import number
    from judge import Judge
    from reconnect import FIGHTERS, VERSION

START, STEP = 1000, 32
SETTLED = 10  # Duels before a player gets a place on the leaderboard.
DAILY = 5  # Rated duels of the same two players per UTC day.
PAUSE = 40  # Seconds. The page resumes by itself after 30.
MADE = {c["at"] for c in guests.GUESTS}  # Nobody has measured the fighters from the admin panel.


def expected(mine, theirs):
    return 1 / (1 + 10 ** ((theirs - mine) / 400))


class Ladder:
    def __init__(self):
        self.root = profiles.folder()
        self.cached, self.at = None, 0
        self.judge = Judge()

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
            if ended == "fight":
                for i, player in enumerate(contest.players):
                    profiles.earn(db, player[0], contest.heroes[i], loser != i, contest.uses[i])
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
    """The ranked duels of one room. Everything here is in the order host, guest, unless it says seat."""

    def __init__(self, ladder, room, guest):
        self.ladder, self.room, self.judge = ladder, room, ladder.judge
        self.players = [room.ranked, guest]
        self.ready = [None, None]
        self.heroes, self.score, self.uses = [0, 0], [0, 0], [[0] * 3] * 2
        self.n, self.seq, self.id = -1, 0, ""
        self.running = False
        self.shown, self.sending = None, [False, False]  # The newest picture, and who is just getting one.
        self.tasks = set()

    def seat(self, index):
        return self.room.seat if index == 0 else 1 - self.room.seat

    def later(self, work):
        # Python holds running tasks only weakly.
        task = asyncio.create_task(work)
        self.tasks.add(task)
        task.add_done_callback(self.tasks.discard)

    def hear(self, index, data):
        """Follow one message. False for one that breaks the rules, None for one that the rival does not get."""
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
            pair = [self.ready[int(slot != self.room.seat)] for slot in (0, 1)]
            if self.running or n != self.n + 1 or None in pair or any(r[0] != n for r in pair) or data.get("pair") != [r[1] for r in pair]:
                return False
            self.heroes = [r[1] for r in self.ready]
            self.n, self.score, self.running, self.shown = n, [0, 0], True, None
            self.paused, self.since = [0, 0], [None, None]
            self.id = secrets.token_hex(10)  # Also the number of the match in both players' records.
            self.later(self.judge.begin(self, [r[1] for r in pair], self.room.seat))
        elif k == "ctrl":
            if self.running and data.get("roundId") == self.n:
                self.judge.tell("controls", self, seat=self.seat(index), a=data.get("a"))
            return None
        elif k == "pause" and self.running and type(data.get("v")) is bool:
            if data["v"]:
                self.since[index] = self.since[index] or now
            elif self.since[index]:
                self.paused[index] += now - self.since[index]
                self.since[index] = None
            self.freeze()
        return True

    def freeze(self):
        """Stop the fight while somebody pauses or is away, or let it go on. Shows the current picture again."""
        if self.running:
            self.judge.tell("hold", self, on=any(self.since) or bool(self.room.recovery.deadline))
        elif self.shown:
            self.show()

    def picture(self, data):
        """The judge shows the fight. True after the last picture."""
        game = data.pop("g")
        self.score = [game["score"][self.seat(i)] for i in (0, 1)]
        self.seq += 1
        world = dict(k="world", roundId=self.n, seq=self.seq, g=game)
        if self.room.listing:
            self.room.listing.observe(world)
        over = game["stage"] == "over"
        if over:
            world["replay"] = data["replay"]
            self.running = False
            self.uses = [game["players"][self.seat(i)]["uses"] for i in (0, 1)]
            self.later(self.write(self.score.index(min(self.score)), "fight"))
        self.shown = json.dumps(world)
        self.show()
        return over

    def show(self):
        for i in (0, 1):
            if not self.sending[i]:
                self.sending[i] = True
                self.later(self.send(i))

    async def send(self, i):
        """A slow line skips pictures, but always gets the newest."""
        sent = None
        try:
            while sent is not self.shown:
                sent, ws = self.shown, self.room.recovery.peers[i]
                if ws is None or ws.closed:
                    return
                try:
                    await asyncio.wait_for(ws.send_str(sent), timeout=3)
                except (ConnectionError, asyncio.TimeoutError):
                    self.later(self.room.recovery.lost(ws))
                    return
        finally:
            self.sending[i] = False

    async def watch(self):
        """Runs with every message. True once a duel ended because somebody paused for too long."""
        if not self.running or self.room.recovery.deadline:
            return False
        now = time.monotonic()
        held = [total + (now - since if since else 0) for total, since in zip(self.paused, self.since)]
        if max(held) <= PAUSE:
            return False
        await self.left(held.index(max(held)))
        return True

    async def left(self, index):
        """Whoever leaves a running duel loses it. Nobody has to wait for a rival who is away, so that ends without a result."""
        recovery = self.room.recovery
        if recovery and recovery.deadline and recovery.peers[1 - index] is None:
            self.running = False
        if self.running:
            self.running = False
            await self.write(index, "left")

    async def expired(self, missing):
        if len(missing) == 1:
            await self.left(missing[0])
        self.running = False

    async def write(self, loser, ended):
        row = self.ladder.record(self, loser, ended, "ok")
        shifts = self.ladder.standings()["changes"].get(row)
        packets = []
        for i, player in enumerate(self.players):
            card = self.ladder.card(player)
            before, after = shifts[i] if shifts else (card["rating"],) * 2
            packets.append(dict(op="ranked", n=self.n, won=loser != i, ended=ended, before=before, after=after,
                                duels=card["duels"], state="ok" if shifts else "extra"))
        await asyncio.gather(*(asyncio.wait_for(ws.send_str(json.dumps(packet)), timeout=1)
                               for ws, packet in zip(self.room.recovery.peers, packets) if ws is not None and not ws.closed),
                             return_exceptions=True)
