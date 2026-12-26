"""Optional mobile Chromium smoke. Uses a temporary certificate and state, never the online site."""
import asyncio
import os
from pathlib import Path
import shutil
import ssl
import sys
import tempfile
import time
from unittest.mock import patch

from aiohttp import ClientSession, web
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import serve

VERSION = serve.rooms.reconnect.VERSION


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
    context = await browser.new_context(viewport=dict(width=393, height=851), is_mobile=True, has_touch=True,
                                        device_scale_factor=1, ignore_https_errors=True, reduced_motion="reduce")
    page = await context.new_page()
    page.set_default_timeout(45000)
    page.on("pageerror", lambda e: errors.append(str(e)))

    async def check_fit():
        assert await page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        assert await page.evaluate("document.querySelector('#panel').scrollWidth<=document.querySelector('#panel').clientWidth+1")

    peers = []
    try:
        started = time.monotonic()
        await page.goto(serve.GAME.as_uri())
        await page.tap("#play")
        await page.tap("#firstSkip")
        await page.wait_for_selector("#game:not([hidden]) #arena")
        assert await page.is_hidden("#liveViewers")
        print(f"Offline, first play and skip to active arena in {time.monotonic()-started:.1f}s", flush=True)
        await page.set_viewport_size(dict(width=851, height=393))
        await page.wait_for_selector("#arena:visible")
        await page.goto(origin + "/#signup")
        await page.fill("#playerName", "LabPlayer")
        await page.fill("#passphrase", "only a temporary lab")
        await page.tap("#confirmAuth")
        await page.wait_for_selector("#authForm", state="detached")
        await page.goto(origin + "/#ranked")
        await page.tap("#rankedCups")
        await page.tap("#rankedAgree")
        await page.fill("#cupName", "Night cup")
        await page.tap("#makeCup")
        await page.get_by_text("Night cup", exact=True).first.wait_for()
        await check_fit()
        url = await page.input_value("#cupURL")
        await page.set_viewport_size(dict(width=393, height=851))
        await page.goto(url)
        await page.get_by_text("Night cup", exact=True).first.wait_for()
        await check_fit()
        await page.tap("#closePanel")
        await page.tap("#closePanel")
        await page.tap("#rankedSeasons")
        await page.get_by_text("Trial ladder", exact=False).wait_for()
        print("HTTPS signup, ranked consent, cup create and deep link, trial season, portrait and landscape passed", flush=True)
        async with ClientSession(headers={"Origin": origin}) as client:
            host = await client.ws_connect(origin + "/duel", ssl=False)
            guest = await client.ws_connect(origin + "/duel", ssl=False)
            await host.send_json(dict(op="host", version=VERSION, public=True, seat=0, mode="classic", venue=0, upgraded=False))
            created = await host.receive_json(timeout=8)
            await guest.send_json(dict(op="join", version=VERSION, id=created["publicId"]))
            for i, peer in enumerate([host, guest]):
                assert (await peer.receive_json(timeout=8))["op"] == "paired"
                await peer.send_json(dict(k="ready", n=0, hero=i, venue=i, format="classic", upgraded=False, version=VERSION))
            for peer in (host, guest):
                assert (await peer.receive_json(timeout=8))["k"] == "ready"
            await host.send_json(dict(k="start", n=0, pair=[0, 1], route=[0]))
            # A real tab keeps sending controls or heartbeats and reads every
            # frame while someone else joins. Model that even on slow CI.
            counts = [asyncio.Queue(), asyncio.Queue()]
            for peer, updates in zip((host, guest), counts):
                peers.extend([asyncio.create_task(heartbeat(peer)), asyncio.create_task(observe(peer, updates))])
            await wait_counts(counts, 0)
            await page.goto(origin + "/#live")
            await page.locator(".liveRoom").get_by_text("0 watching", exact=False).wait_for()
            await page.tap(".watchRoom")
            await page.wait_for_selector("#viewSeats button:nth-child(2)")
            await page.locator("#watchScore", has_text="1 watching").wait_for()
            await wait_counts(counts, 1)
            await page.tap("#viewSeats button:nth-child(2)")
            assert await page.get_attribute("#viewSeats button:nth-child(2)", "aria-pressed") == "true"
            await check_fit()
            # In short landscape the gallery canvas extends behind the close button.
            await page.set_viewport_size(dict(width=640, height=360))
            await page.wait_for_selector("#watchStage canvas:visible")
            await page.tap("#closePanel")
            await page.wait_for_selector("#liveDuels")
            await wait_counts(counts, 0)
            await host.close()
            await guest.close()
            print("Public Classic, gallery rendering, camera change and close passed", flush=True)
        assert not errors, errors
    except Exception:
        print("Browser errors", errors)
        print((await page.locator("body").inner_text())[-600:])
        raise
    finally:
        for task in peers:
            task.cancel()
        await asyncio.gather(*peers, return_exceptions=True)
        await context.close()
        await runner.cleanup()


async def heartbeat(ws):
    while not ws.closed:
        await asyncio.sleep(1)
        if not ws.closed:
            await ws.send_json(dict(k="ping", heartbeat=True))


async def observe(ws, updates):
    last = None
    async for message in ws:
        packet = message.json()
        if packet.get("k") == "world" and packet.get("viewers") != last:
            last = packet.get("viewers")
            updates.put_nowait(last)


async def wait_counts(counts, viewers):
    async with asyncio.timeout(10):
        for changes in counts:
            assert await changes.get() == viewers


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
