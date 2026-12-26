"""Exercise the local host without a certificate or public network."""
from pathlib import Path
import sys
import unittest

from aiohttp import WSMsgType, WSServerHandshakeError
from aiohttp.test_utils import AioHTTPTestCase

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import serve

ORIGIN = "https://127.0.0.1:8443"


class LocalPlay(AioHTTPTestCase):
    async def get_application(self):
        return serve.application(ORIGIN, local_practice=True)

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

    async def test_host_returns(self):
        async def send(packet):
            ws = await self.client.ws_connect("/duel", origin=ORIGIN)
            await ws.send_json(packet)
            return ws, await ws.receive_json(timeout=3)
        first, invite = await send({"op": "host", "seat": 1})
        link, ticket = invite["key"], invite["ticket"]
        # A friend knows the link but not the ticket. Hosting with it opens another room.
        friend, other = await send({"op": "host", "seat": 0, "ticket": link})
        self.assertNotEqual(other["key"], link)
        # The previous line still looks open when the host comes back.
        host, invite = await send({"op": "host", "seat": 1, "ticket": ticket})
        self.assertEqual((invite["key"], invite["ticket"]), (link, ticket))
        self.assertEqual((await first.receive(timeout=3)).type, WSMsgType.CLOSE)
        guest, reply = await send({"op": "join", "key": link})
        self.assertEqual(reply, {"op": "paired", "seat": 1})
        self.assertEqual(await host.receive_json(timeout=3), reply)
        # The guest's phone drops the line before the match. The same link works again.
        await guest.close()
        self.assertEqual((await host.receive(timeout=3)).type, WSMsgType.CLOSE)
        early, reply = await send({"op": "join", "key": link})
        self.assertEqual(reply["reason"], "expired")
        host, invite = await send({"op": "host", "seat": 1, "ticket": ticket})
        guest, reply = await send({"op": "join", "key": link})
        self.assertEqual(reply["op"], "paired")
        for player in (friend, early, guest, host):
            await player.close()


if __name__ == "__main__":
    unittest.main()
