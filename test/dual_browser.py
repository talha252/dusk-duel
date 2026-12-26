"""Two isolated mobile Chromium players on loopback HTTPS, with disposable state.

Run python3 test/dual_browser.py after packing. Set DUEL_CHROMIUM to select a browser.
"""
import asyncio
import json
import os
from pathlib import Path
import shutil
import ssl
import sys
import tempfile
from unittest.mock import patch

from aiohttp import ClientSession, web
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import serve


async def run(browser, tmp):
    key, cert = tmp / "key.pem", tmp / "cert.pem"
    openssl = await asyncio.create_subprocess_exec("openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes",
                                                   "-days", "1", "-subj", "/CN=localhost",
                                                   "-keyout", key, "-out", cert, stderr=asyncio.subprocess.DEVNULL)
    assert await openssl.wait() == 0
    tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    tls.load_cert_chain(cert, key)
    app = serve.application("https://127.0.0.1")
    runner = web.AppRunner(app, access_log=None)
    await runner.setup()
    await web.TCPSite(runner, "127.0.0.1", 0, ssl_context=tls).start()
    origin = serve.rooms.ORIGIN = f"https://127.0.0.1:{runner.addresses[0][1]}"
    errors = []
    context = await browser.new_context(viewport=dict(width=640, height=360), is_mobile=True, has_touch=True,
                                        device_scale_factor=1, ignore_https_errors=True, reduced_motion="reduce")
    page = await context.new_page()
    page.set_default_timeout(45000)
    page.on("pageerror", lambda e: errors.append(str(e)))

    guest_context = None

    def first_world(tab):
        observed = asyncio.Event()

        def frame(raw):
            if not observed.is_set() and json.loads(raw).get("g", {}).get("verified"):
                observed.set()

        tab.on("websocket", lambda socket: socket.on("framereceived", frame))
        return observed

    try:
        guest_context = await browser.new_context(viewport=dict(width=640, height=360), is_mobile=True, has_touch=True,
                                                  device_scale_factor=1, ignore_https_errors=True, reduced_motion="reduce")
        guest = await guest_context.new_page()
        guest.set_default_timeout(45000)
        guest.on("pageerror", lambda e: errors.append(str(e)))
        worlds = [first_world(tab) for tab in (page, guest)]
        for tab in (page, guest):
            await tab.add_init_script("localStorage.setItem('dusk.first.v1','1')")
        await asyncio.gather(*(tab.goto(origin) for tab in (page, guest)))
        await page.tap("#friends")
        await page.tap("#host")
        await page.tap("#site5")
        assert await page.get_attribute("#site5", "aria-pressed") == "true"
        assert not await page.is_checked("#duelUpgrades")
        assert await page.locator("#countries").evaluate("grid => grid.scrollWidth <= grid.clientWidth + 1")
        await page.tap("#site3")
        await page.tap("#makeInvite")
        await page.wait_for_selector("#waiting")
        print("Public host ready", flush=True)
        await guest.tap("#friends")
        await guest.tap("#browse")
        await guest.tap("#openDuels .joinRoom")
        await guest.wait_for_selector("#ready")
        await page.wait_for_selector("#ready")
        print("Two guest clients paired", flush=True)
        await asyncio.gather(*(tab.tap("#ready") for tab in (page, guest)))
        await asyncio.gather(*(tab.wait_for_selector("#game:not([hidden]) #arena") for tab in (page, guest)))
        room = next(iter(app[serve.rooms.BOARD].rooms.values()))
        async with asyncio.timeout(10):
            await asyncio.gather(*(event.wait() for event in worlds))
        assert room.contest.shown and room.contest.running
        assert room.judged and all(person is None for person in room.accounts)
        print("Rendered both arenas, server match active", flush=True)
        async with ClientSession(headers={"Origin": origin}) as viewer:
            path = f"/duel?watch={room.listing.id}&version={serve.rooms.reconnect.VERSION}"
            async with viewer.ws_connect(origin + path, ssl=False) as feed:
                assert (await feed.receive_json(timeout=8))["viewers"] == 1
                for tab in (page, guest):
                    await tab.wait_for_selector('#liveViewers[aria-label="1 watching"]')
            for tab in (page, guest):
                await tab.wait_for_selector('#liveViewers[aria-label="0 watching"]')
        print("Both players see the viewer join and leave", flush=True)
        await page.tap("#pauseGame")
        await guest.wait_for_selector("#quit")
        assert any(room.contest.since)
        await page.tap("#resume")
        await guest.wait_for_selector("#quit", state="detached")
        assert not any(room.contest.since)
        print("Server pause/resume reflected on both clients", flush=True)
        await guest.tap("#pauseGame")
        await guest.tap("#quit")
        await page.wait_for_selector("#ending")
        assert room.done
        print("Opponent notified of guest exit, room closed", flush=True)
        assert not errors, errors
    except Exception:
        print("Browser errors", errors)
        print((await page.locator("body").inner_text())[-600:])
        raise
    finally:
        if guest_context:
            await guest_context.close()
        await context.close()
        await runner.cleanup()


async def main():
    with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, STATE_DIRECTORY=tmp, DUEL_SEASON_START="0"):
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(executable_path=os.getenv("DUEL_CHROMIUM") or shutil.which("chromium"),
                                                       args=["--disable-webgl", "--disable-dev-shm-usage"])
            try:
                await run(browser, Path(tmp))
            finally:
                await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
