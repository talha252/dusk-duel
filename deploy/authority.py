"""Authoritative play outside the ladder. The browser sends choices and inputs only."""
import asyncio
from contextlib import closing
import json
import secrets

if __package__:
    from . import profiles, ranked
    from .directory import VENUES, number
    from .judge import controls
    from .reconnect import FIGHTERS
else:
    import profiles, ranked
    from directory import VENUES, number
    from judge import controls
    from reconnect import FIGHTERS


def route(kind, home, away, n):
    """The same ordered arena rotation as versusRoute in modes.js."""
    if kind == "classic":
        return [home]
    remaining = [(home + i) % VENUES for i in range(1, VENUES) if (home + i) % VENUES != away]
    return [home, away, remaining.pop(n % len(remaining)), *remaining[:2]]


def participant(ladder, req, hello):
    """A guest tab cannot opt a different tab's account into progression.

    Only the session authenticates a player. The displayed name identifies the
    intended save and never appears in another player's casual lobby.
    """
    if hello.get("account") is None:
        return None
    player = ladder.who(req)
    return player if player and player[1] == hello["account"] else False


def equipment(root, accounts, heroes, upgraded):
    builds, looks = [], []
    for i, hero in enumerate(heroes):
        person = accounts[i] if i < len(accounts) else None
        build, look = profiles.equipment(root, person[0] if person else None, hero)
        builds.append(build if upgraded else None)
        looks.append(look)
    return builds, looks


class Casual(ranked.Contest):
    """One long-lived room. Seats are ordered by host/guest for communication,
    but by combat seat for simulation, cosmetics and awards.
    """
    def __init__(self, ladder, room, team=False):
        self.room, self.ladder, self.judge = room, ladder, ladder.judge
        self.team = team
        self.tasks = set()
        self.choices = [None, None]
        self.running, self.shown = False, None
        self.sending = [False] * len(room.accounts)
        self.n, self.seq, self.id = -1, 0, ""
        self.mode = "team" if team else None
        self.upgraded = room.upgraded if team else False
        self.votes, self.restart = set(), None

    def seat(self, index):
        return index if self.team else super().seat(index)

    def setup(self, heroes):
        self.heroes = heroes
        self.accounts = [self.room.accounts[self.seat(i)] for i in range(len(self.room.accounts))]
        self.builds, self.looks = equipment(self.ladder.root, self.accounts, heroes, self.upgraded)

    def begin(self):
        self.n += 1
        self.running, self.shown = True, None
        self.id = secrets.token_hex(10)
        self.votes.clear()
        self.paid_round, self.stop_id = 0, None
        self.credited = [[0, 0, 0] for _ in self.accounts]
        self.paused, self.since = [0] * len(self.accounts), [None] * len(self.accounts)
        self.later(self.judge.begin(self, self.heroes, self.seat(0)))

    def hear(self, index, data):
        k = data["k"]
        if k == "ready":
            n, hero, home = data.get("n"), data.get("hero"), data.get("venue")
            kind, boosted = data.get("format"), data.get("upgraded")
            if (not number(n, -1, 9999) or not number(hero, 0, len(FIGHTERS)-1) or not number(home, 0, VENUES-1)
                    or kind not in ("classic", "tour") or type(boosted) is not bool):
                return False
            if self.running:
                return n == self.n  # Reconfirming a choice on recovery.
            listing = self.room.listing
            if listing and (kind != listing.mode or boosted != listing.upgraded or (not index and home != listing.venue)):
                return False
            if n >= 0:
                if n != self.n + 1:
                    return False
                self.choices[index] = (n, hero, home, kind, boosted)
            # Never relay claimed cosmetics or give a test tab control over the rules.
            data.pop("values", None)
            data["build"], data["look"] = None, {}
            return True
        if k == "start":
            n = data.get("n")
            if not number(n, 0, 9999):
                return False
            if n == self.n:
                data.clear()
                data.update(self.start_packet)
                return True
            if self.running or n != self.n+1 or any(c is None or c[0] != n for c in self.choices):
                return False
            host, guest = self.choices
            if host[3:] != guest[3:] or host[1] == guest[1] or (host[3] == "tour" and host[2] == guest[2]):
                return False
            pair = [self.choices[self.seat(i)][1] for i in (0, 1)]
            self.mode, self.upgraded = host[3:]
            self.route = route(self.mode, host[2], guest[2], n)
            if pair != data.get("pair") or data.get("route") != self.route:
                return False
            self.setup(pair)
            self.start_packet = dict(k="start", n=n, pair=pair, route=self.route, builds=self.builds, looks=self.looks)
            data.clear()
            data.update(self.start_packet)
            self.begin()
            return True
        return super().hear(index, data)

    def picture(self, data):
        game = data["g"]
        self.seq += 1
        world = dict(k="world", seq=self.seq, g=game, roundId=self.n)
        if self.team:
            world.update(matchNo=self.n, rematchAvailable=True)
        over = game["stage"] == "over"
        if over:
            self.running = False
            if "replay" in data:
                world["replay"] = data["replay"]
        if self.mode == "tour":
            if (game["stage"] in ("result", "over") and game["winner"] in (0, 1)
                    and self.paid_round < game["round"]):
                # Each decided fight pays once. A draw repeats the same arena.
                # The final receipt uses the match ID for the end-of-match UI.
                self.stop_id = self.id if max(game["score"]) == 5 else secrets.token_hex(10)
                self.reward(game, self.stop_id)
                self.paid_round = game["round"]
            if self.paid_round == game["round"]:
                game["receipt"] = self.stop_id
        elif over and game["winner"] in (0, 1):
            self.reward(game, self.id)
        self.report(world)
        self.shown = json.dumps(dict(source="judge", msg=world) if self.team else world, separators=(",", ":"))
        self.show()
        return over

    def reward(self, game, receipt):
        if not any(self.accounts):
            return
        with closing(profiles.connect(self.ladder.root)) as db, db:
            db.execute("BEGIN IMMEDIATE")
            for seat, person in enumerate(self.accounts):
                if person:
                    side = seat // 2 if self.team else seat
                    uses = game["players"][seat]["uses"]
                    delta = [a-b for a, b in zip(uses, self.credited[seat])]
                    profiles.award(db, person[0], receipt, self.heroes[seat], game["winner"] == side, delta, self.mode)
                    self.credited[seat] = list(uses)

    async def left(self, index):
        # A casual forfeit gives neither a rating nor XP.
        self.running = False

    async def watch(self):
        return False  # Casual pauses do not forfeit a match.

    async def broadcast(self, packet):
        peers = self.room.recovery.peers
        frame = json.dumps(dict(source="judge", msg=packet))

        async def deliver(peer):
            try:
                await asyncio.wait_for(peer.send_str(frame), timeout=1)
            except (ConnectionError, asyncio.TimeoutError):
                await self.room.recovery.lost(peer)

        await asyncio.gather(*(deliver(peer) for peer in peers if peer is not None and not peer.closed))

    async def team_input(self, seat, msg):
        """The referee owns votes, pauses and ready barriers, including after a network switch."""
        if msg.get("k") not in ("ctrl", "pause"):
            return False
        if msg.get("matchNo") != self.n:
            if msg.get("rematch") and self.restart and msg.get("matchNo") == self.n - 1:
                await self.broadcast(self.restart)
            return True
        if not self.running:
            if msg.get("rematch") is True and msg["k"] == "ctrl":
                async with self.room.lock:
                    if self.running or msg["matchNo"] != self.n:
                        return True
                    self.votes.add(seat)
                    packet = dict(k="world", rematch=True, ready=sorted(self.votes), matchNo=self.n)
                    all_ready = len(self.votes) == len(self.accounts)
                    if all_ready:
                        self.setup(self.heroes)
                        packet.update(builds=self.builds, looks=self.looks)
                        self.restart = packet
                        if self.room.listing:
                            self.room.listing.observe(packet)
                    await self.broadcast(packet)
                    if all_ready and not self.room.done:
                        self.begin()
            return True
        if msg["k"] == "pause":
            if type(msg.get("v")) is not bool:
                return False
            self.since[seat] = msg["v"]
            self.freeze()
            await self.broadcast(dict(k="pause", matchNo=self.n, seats=[i for i,v in enumerate(self.since) if v]))
        else:
            clean = controls(msg.get("a"))
            if clean is not None:
                self.judge.tell("controls", self, seat=seat, a=clean)
        return True
