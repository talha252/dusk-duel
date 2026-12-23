"""Exercise the local host without a certificate or public network."""
from pathlib import Path
import sys
import unittest

from aiohttp import WSServerHandshakeError
from aiohttp.test_utils import AioHTTPTestCase

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import serve

ORIGIN = "https://127.0.0.1:8443"


class LocalPlay(AioHTTPTestCase):
    async def get_application(self):
        return serve.application(ORIGIN)

    async def test_only_game_served(self):
        page = await self.client.get("/")
        self.assertEqual(await page.read(), serve.GAME.read_bytes())
        self.assertEqual((await self.client.get("/deploy/rooms.py")).status, 404)

    async def test_room(self):
        with self.assertRaises(WSServerHandshakeError) as refused:
            await self.client.ws_connect("/duel", origin="https://invalid.example")
        self.assertEqual(refused.exception.status, 403)
        host, guest, extra = [await self.client.ws_connect("/duel", origin=ORIGIN)
                              for _ in range(3)]
        await host.send_json({"op": "host", "seat": 0})
        invite = await host.receive_json(timeout=3)
        join = {"op": "join", "key": invite["key"]}
        await guest.send_json(join)
        for player in (host, guest):
            self.assertEqual((await player.receive_json(timeout=3))["op"], "paired")
        await extra.send_json(join)
        self.assertEqual((await extra.receive_json(timeout=3))["reason"], "expired")
        await guest.send_json({"k": "ready", "version": 5})
        self.assertEqual((await host.receive_json(timeout=3))["version"], 5)
        for player in (extra, guest, host):
            await player.close()


if __name__ == "__main__":
    unittest.main()
