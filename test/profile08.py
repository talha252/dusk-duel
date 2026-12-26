"""Check hosted account flows against a disposable SQLite database on loopback."""
import asyncio
from contextlib import closing
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch

from aiohttp import ClientSession, CookieJar
from aiohttp.test_utils import TestServer

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from deploy import profiles, rooms

PROFILE = "/duel?profile=1"
NAME = "Duelist_8"


def save():
    fighters = [dict(xp=0, matches=0, wins=0, uses=[0, 0, 0], paths=[0, 0, 0], gear=[0, 0, 0])
                for _ in range(8)]
    return dict(career=dict(v=1, fighters=fighters), lessons=["move", "finisher-7"], best=0)


class Profiles(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        tmp = self.enterContext(tempfile.TemporaryDirectory())
        self.directory = Path(tmp)
        self.enterContext(patch.dict(os.environ, {"STATE_DIRECTORY": tmp}))
        self.enterContext(patch.object(rooms, "ORIGIN", "https://duel.invalid"))
        self.server = await self.enterAsyncContext(TestServer(rooms.application()))
        self.first = await self.device()
        self.second = await self.device()
        self.user = dict(name=NAME, password=secrets.token_urlsafe(20))

    async def device(self):
        # TestServer uses a loopback IP and HTTP. Accept secure cookies only
        # for its temporary port to exercise the real cookie flags unmodified.
        endpoint = self.server.make_url("/")
        cookies = CookieJar(unsafe=True, treat_as_secure_origin=[endpoint])
        return await self.enterAsyncContext(ClientSession(base_url=endpoint, cookie_jar=cookies))

    async def post(self, device, op, expected=200, **fields):
        async with device.post(PROFILE, headers={"Origin": rooms.ORIGIN},
                               json=dict(op=op, **fields)) as response:
            self.assertEqual(response.status, expected)
            self.assertEqual(response.headers.get("Cache-Control"), "no-store")
            self.cookies = response.cookies
            return await response.json()

    async def test_origin_and_request_format(self):
        for path, headers in [(PROFILE, {}), (PROFILE, {"Origin": "https://elsewhere.invalid"}),
                              ("/duel", {"Origin": rooms.ORIGIN})]:
            async with self.first.post(path, headers=headers, json={"op": "state"}) as response:
                self.assertEqual(response.status, 403)
        headers = {"Origin": rooms.ORIGIN}
        async with self.first.post(PROFILE, headers=headers, data="{}") as response:
            self.assertEqual(response.status, 415)
        headers["Content-Type"] = "application/json"
        async with self.first.post(PROFILE, headers=headers, data="{") as response:
            self.assertEqual(response.status, 400)
        await self.post(self.first, "unknown", 400)
        self.assertEqual(await self.post(self.first, "state"), {"name": None})
        self.assertEqual(list(self.directory.iterdir()), [])

    async def test_registration_and_login(self):
        await self.post(self.first, "register", 400, data=save(), name="!", password=self.user["password"])
        await self.post(self.first, "register", 400, data=save(), name=NAME, password="short")
        registered = await self.post(self.first, "register", data=save(), **self.user)
        self.assertEqual(registered, dict(name=NAME, revision=1, data=save()))
        self.assertTrue((self.directory / "profiles.sqlite3").is_file())
        cookie = self.cookies["dusk_session"]
        self.assertEqual(cookie["path"], "/duel")
        self.assertTrue(cookie["secure"] and cookie["httponly"])
        self.assertEqual(cookie["samesite"], "Strict")
        self.assertGreater(int(cookie["max-age"]), 0)
        alternate = dict(self.user, name=NAME.lower())
        await self.post(self.second, "register", 409, data=save(), **alternate)
        await self.post(self.second, "login", 401, name=NAME, password=secrets.token_urlsafe(20))
        self.assertEqual(await self.post(self.second, "state"), {"name": None})
        self.assertEqual(await self.post(self.second, "login", **alternate), registered)
        self.assertNotEqual(cookie.value, self.cookies["dusk_session"].value)
        self.assertEqual(await self.post(self.first, "state"), registered)

    async def test_a_shared_link_brings_many_players_at_once(self):
        async def join(device, name, expected):
            async with device.post(PROFILE, headers={"Origin": rooms.ORIGIN},
                                   json=dict(op="register", data=save(), name=name,
                                             password=self.user["password"])) as response:
                expected.append(response.status)

        # Seven friends open the link together. Two of them want the same name.
        names = [f"Friend_{i}" for i in range(6)] + ["friend_0"]
        got = []
        devices = [await self.device() for _ in names]
        await asyncio.gather(*(join(d, n, got) for d, n in zip(devices, names)))
        self.assertEqual(sorted(got), [200] * 6 + [409])
        with closing(sqlite3.connect(self.directory/"profiles.sqlite3")) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM players").fetchone()[0], 6)
        for device, name in zip(devices[:2], names):
            self.assertEqual((await self.post(device, "state"))["name"], name)
        # The line has an end, so a flood cannot fill the memory.
        with patch.object(profiles, "QUEUE", 1):
            got = []
            await asyncio.gather(*(join(d, f"Crowd_{i}", got) for i, d in enumerate(devices[:4])))
        self.assertEqual(sorted(got), [200, 503, 503, 503])

    async def test_a_player_changes_their_own_passphrase(self):
        original = await self.post(self.first, "register", data=save(), **self.user)
        await self.post(self.second, "login", **self.user)
        old, fresh = self.user["password"], "a brand new passphrase"
        with closing(sqlite3.connect(self.directory/"profiles.sqlite3")) as db:
            before = db.execute("SELECT name, data, revision FROM players").fetchall()
        third = await self.device()
        await self.post(third, "password", 401, password=old, fresh=fresh)
        await self.post(self.first, "password", 403, password="not the right one", fresh=fresh)
        for bad in (dict(password=old, fresh="short"), dict(password=old, fresh=old), dict(password=old),
                    dict(password=old, fresh=["a"] * 12)):
            await self.post(self.first, "password", 400, **bad)
        self.assertEqual(await self.post(self.second, "state"), original)
        self.assertEqual(await self.post(self.first, "password", password=old, fresh=fresh), {"name": NAME})
        # This device stays signed in, the other one does not, and the save is exactly as it was.
        self.assertEqual(await self.post(self.first, "state"), original)
        self.assertEqual(await self.post(self.second, "state"), {"name": None})
        with closing(sqlite3.connect(self.directory/"profiles.sqlite3")) as db:
            self.assertEqual(db.execute("SELECT name, data, revision FROM players").fetchall(), before)
        self.assertNotIn(fresh.encode(), (self.directory/"profiles.sqlite3").read_bytes())
        await self.post(self.second, "login", 401, **self.user)
        self.assertEqual(await self.post(self.second, "login", name=NAME, password=fresh), original)
        self.assertEqual(await self.post(self.first, "save", name=NAME, revision=1, data=save()), {"revision": 2})

    async def test_the_old_passphrase_fails_while_it_is_being_changed(self):
        await self.post(self.first, "register", data=save(), **self.user)
        fresh = "a brand new passphrase"
        hashing, resume = threading.Event(), threading.Event()
        real = profiles.password_hash

        def held(*args):
            hashing.set()
            resume.wait(5)
            return real(*args)

        # The change is at work when a sign-in with the old passphrase joins the line behind it.
        with patch.object(profiles, "password_hash", held):
            change = asyncio.create_task(self.post(self.first, "password", password=self.user["password"], fresh=fresh))
            self.assertTrue(await asyncio.to_thread(hashing.wait, 5))
            late = asyncio.create_task(self.post(self.second, "login", 401, **self.user))
            await asyncio.sleep(0.2)
            resume.set()
            await change
            await late
        self.assertEqual(await self.post(self.second, "state"), {"name": None})
        await self.post(self.second, "login", name=NAME, password=fresh)

    async def test_invalid_saves_do_not_replace_progress(self):
        await self.post(self.first, "register", 400, data={}, **self.user)
        await self.post(self.first, "save", 401, name=NAME, revision=1, data=save())
        original = await self.post(self.first, "register", data=save(), **self.user)
        await self.post(self.first, "save", 401, name="Other", revision=1, data=save())
        for revision in [0, True, 0.5, "1", None]:
            await self.post(self.first, "save", 400, name=NAME, revision=revision, data=save())
        for field, value in [("xp", -1), ("wins", 5), ("matches", True), ("xp", 10**9),
                             ("gear", [1, 4, 0]), ("paths", [2, 0, 0]), ("uses", [3, 1]),
                             ("uses", [False, 0, 0]), ("other", 0)]:
            data = save()
            data["career"]["fighters"][0][field] = value
            await self.post(self.first, "save", 400, name=NAME, revision=1, data=data)
        for key, value in [("best", -1), ("lessons", ["Invalid lesson"]), ("lessons", ["move"]*513),
                           ("career", dict(save()["career"], v=True)),
                           ("career", dict(v=1, fighters=[])), ("extra", 1)]:
            await self.post(self.first, "save", 400, name=NAME, revision=1, data={**save(), key: value})
        self.assertEqual(await self.post(self.first, "state"), original)

    async def test_new_fighters_outlive_old_pages(self):
        """A page from before a fighter joined saves a shorter list. The rest must stay."""
        def cast(n, **first):
            data = save()
            blank = data["career"]["fighters"][1]
            data["career"]["fighters"] = [dict(blank, **first)] + [dict(blank) for i in range(1, n)]
            return data
        await self.post(self.first, "register", data=cast(8), **self.user)
        await self.post(self.first, "save", name=NAME, revision=1, data=cast(12))
        await self.post(self.first, "save", name=NAME, revision=2, data=cast(8, gear=[1, 0, 0]))
        self.assertEqual((await self.post(self.first, "state"))["data"], cast(12, gear=[1, 0, 0]))
        await self.post(self.first, "save", name=NAME, revision=3, data=cast(13, gear=[1, 0, 0]))
        self.assertEqual((await self.post(self.first, "state"))["data"], cast(13, gear=[1, 0, 0]))
        for n in (7, 100):
            await self.post(self.first, "save", 400, name=NAME, revision=4, data=cast(n))

    async def test_looks_from_the_market(self):
        looks = dict(owned=["kasa", "gi"], worn=[{}, dict(hat="kasa", outfit="gi")])
        dressed = dict(save(), looks=looks)
        await self.post(self.first, "register", data=save(), **self.user)
        await self.post(self.first, "save", name=NAME, revision=1, data=dressed)
        # An old tab sends no looks. What was bought stays.
        await self.post(self.first, "save", name=NAME, revision=2, data=save())
        self.assertEqual((await self.post(self.first, "state"))["data"], dressed)
        for wrong in ([], dict(owned=[]), dict(owned=["<b>"], worn=[]), dict(owned=[1], worn=[]),
                      dict(owned=[], worn=[dict(hat=5)]), dict(owned=[], worn=[{}]*100), dict(looks, coins=9)):
            await self.post(self.first, "save", 400, name=NAME, revision=2, data=dict(save(), looks=wrong))

    def test_the_server_knows_every_price(self):
        root = Path(__file__).resolve().parents[1]
        self.assertEqual(sorted(profiles.prices().values()),
                         sorted(map(int, re.findall(r"price:(\d+)", (root/"src/fighters/goods.js").read_text()))))
        self.assertIn(f"welcomeGift={profiles.WELCOME};", (root/"src/menus/market.js").read_text())

    async def test_a_made_up_save_never_awards_progress(self):
        def rich(**looks):
            data = save()
            for f in data["career"]["fighters"]:
                f.update(xp=10**8, matches=10**6, wins=10**6, uses=[10**6]*3)
            return dict(data, looks=dict(dict(owned=list(profiles.prices()), worn=[]), **looks))

        def total(data, key="xp"):
            return sum(f[key] for f in data["career"]["fighters"])

        clock = [2_000_000_000]
        self.enterContext(patch.object(profiles.time, "time", lambda: clock[0]))
        got = (await self.post(self.first, "register", data=rich(), **self.user))["data"]
        self.assertEqual((total(got, "matches"), total(got)), (0, 0))
        self.assertNotIn("looks", got)
        price = profiles.prices()
        # The page hears what the account really has. Another try at once brings nothing.
        again = await self.post(self.first, "save", name=NAME, revision=1, data=rich())
        self.assertEqual((again["revision"], total(again["data"])), (2, 0))
        self.assertLessEqual(sum(price[g] for g in again["data"]["looks"]["owned"]), profiles.WELCOME)
        clock[0] += 1800
        again = await self.post(self.first, "save", name=NAME, revision=2, data=rich())
        self.assertEqual(total(again["data"], "matches"), 0)
        # XP without a match, unknown goods and giving goods back all change nothing.
        for revision, data in enumerate((again["data"], dict(again["data"], looks=dict(owned=["invented"], worn=[]))), 3):
            data = json.loads(json.dumps(data))
            data["career"]["fighters"][0]["xp"] += 60
            answer = await self.post(self.first, "save", name=NAME, revision=revision, data=data)
            self.assertEqual(total(answer["data"]), 0)
            self.assertEqual(answer["data"]["looks"]["owned"], again["data"]["looks"]["owned"])

    async def test_buying_costs_what_it_costs(self):
        await self.post(self.first, "register", data=save(), **self.user)
        # Four verified wins, one with two casts, and the welcome gift give 670 coins.
        with closing(profiles.connect(self.directory)) as db, db:
            for i in range(4):
                profiles.award(db, 1, f"{i:020x}", 0, True, [2 if i == 0 else 0, 0, 0], "team")
        wanted = dict(save(), looks=dict(owned=["kasa", "nightfall", "simit", "viking"], worn=[]))
        got = await self.post(self.first, "save", name=NAME, revision=1, data=wanted)
        self.assertEqual(got["data"]["looks"]["owned"], ["kasa", "nightfall"])

    async def test_an_account_from_before_keeps_everything(self):
        await self.post(self.first, "register", data=save(), **self.user)
        old = dict(save(), looks=dict(owned=["voideater", "sold-out"], worn=[dict(weapon="voideater")]))
        old["career"]["fighters"][0]["xp"] = 90_000
        with closing(sqlite3.connect(self.directory/"profiles.sqlite3")) as db, db:
            db.execute("UPDATE players SET data=?", (json.dumps(old),))
            db.execute("DROP TABLE awards")
        self.assertEqual((await self.post(self.first, "state"))["data"], old)
        with closing(profiles.connect(self.directory)) as db, db:
            profiles.award(db, 1, "a" * 20, 0, True, [6, 0, 0], "ranked")
        old["career"]["fighters"][0].update(xp=90_120, matches=1, wins=1, uses=[6, 0, 0])
        self.assertEqual(await self.post(self.first, "save", name=NAME, revision=1, data=old), {"revision": 2})

    async def test_only_the_owner_gives_a_role(self):
        # The database is from before roles, and no request may bring one along.
        plain = await self.post(self.first, "register", data=save(), role="developer", **self.user)
        with closing(sqlite3.connect(self.directory/"profiles.sqlite3")) as db, db:
            db.execute("ALTER TABLE players DROP COLUMN role")
        await self.post(self.first, "save", name=NAME, revision=1, data=save(), role="developer")
        self.assertEqual(await self.post(self.first, "state"), dict(plain, revision=2))
        with closing(sqlite3.connect(self.directory/"profiles.sqlite3")) as db, db:
            db.execute("UPDATE players SET role='developer'")
        self.assertEqual(await self.post(self.first, "state"), dict(plain, revision=2, role="developer"))
        self.assertEqual((await self.post(self.second, "login", **self.user))["role"], "developer")

    async def test_conflict_reload_and_logout(self):
        original = await self.post(self.first, "register", data=save(), **self.user)
        self.assertEqual(await self.post(self.second, "login", **self.user), original)
        fresh = save()
        fresh["career"]["fighters"][0].update(gear=[1, 0, 0])
        self.assertEqual(await self.post(self.first, "save", name=NAME, revision=1, data=fresh),
                         {"revision": 2})
        conflict = await self.post(self.second, "save", 409, name=NAME, revision=1, data=save())
        self.assertEqual(conflict, dict(revision=2, data=fresh))
        for device in (self.first, self.second):
            self.assertEqual(await self.post(device, "state"), dict(name=NAME, **conflict))
        fresh["lessons"].append("strike")
        self.assertEqual(await self.post(self.second, "save", name=NAME, revision=2, data=fresh),
                         {"revision": 3})
        updated = dict(name=NAME, revision=3, data=fresh)
        self.assertEqual(await self.post(self.first, "state"), updated)
        self.assertEqual(await self.post(self.first, "logout"), {"name": None})
        self.assertEqual(int(self.cookies["dusk_session"]["max-age"]), 0)
        self.assertEqual(await self.post(self.first, "state"), {"name": None})
        await self.post(self.first, "save", 401, name=NAME, revision=3, data=save())
        self.assertEqual(await self.post(self.second, "state"), updated)
        self.assertEqual(await self.post(self.first, "login", **self.user), updated)


if __name__ == "__main__":
    unittest.main()
