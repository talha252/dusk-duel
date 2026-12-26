"""Optional Playwright check of the packed browser recorder against the Node verifier on loopback HTTPS."""
import argparse
import asyncio
import os
from pathlib import Path
import shutil
import ssl
import sys
import tempfile
from unittest.mock import patch

from aiohttp import web
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import serve

# The packed game exposes its top-level JS bindings. Accelerate ticks without rendering 3D frames.
# Leave ticket requests, bot decisions, recording, claims, the UI and the server unchanged.
FIGHT = """async kind=>{
  format=kind;mode='match';me=0;
  teamMatch=kind==='team'?{upgraded:true}:null;
  picks=teamMatch?[0,3,2,1]:[0,3];
  solo=['tour','survival'].includes(kind)?soloFormat(kind,0,...picks):null;
  const builds=[careerBuild(0)],watch=watchFightFor(null);
  openSoloProof(watch,builds);
  const game=solo?solo.begin(builds[0],watch):createDuel(picks,builds,watch);
  state=game.g;
  const start=performance.now();
  while(!soloProof?.ticket&&performance.now()-start<15000)await new Promise(done=>setTimeout(done,25));
  if(!soloProof?.ticket)throw Error('No ticket for '+kind);
  for(let t=0;t<60000&&state.stage!=='over';t++){
    game.tick([{...STILL(),z:1,x:Math.sin(t/73)*0.05,skill:t%121===0?0:-1,atk:t%3===0}]);
  }
  if(state.stage!=='over'||state.winner<0)throw Error('No decided fight');
  const before=readCareer().fighters[0],won=state.winner===0,uses=state.players[0].uses;
  mode='over';modal('Result',matchReward(won));await receiptSending;
  const after=readCareer().fighters[0],message=$('panel').textContent;
  mode='home';teamMatch=solo=null;hideModal();
  return {message,won,uses,before,after,pending:pendingReceipts.size};
}"""

CONFLICT = """async index=>{
  const remote=profileData();
  remote.lessons=['remote-'+index];
  await accountRequest('save',{...playerAccount,data:remote});
  otherLessons=['tab-'+index];
  saveCareer();await cloudBusy;
  openAccount();
  return accountStatus()
}"""


async def check(browser, origin):
    context = await browser.new_context(ignore_https_errors=True, reduced_motion="reduce")
    page = await context.new_page()
    page.set_default_timeout(45000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    await page.goto(origin + "/#signup")
    await page.fill("#playerName", "ReceiptPlayer")
    await page.fill("#passphrase", "test passphrase on loopback")
    await page.click("#confirmAuth")
    await page.wait_for_selector("#authForm", state="detached")
    for kind in ("classic", "tour", "survival", "team"):
        result = await page.evaluate(FIGHT, kind)
        gain = 60 + 30 * result["won"] + 5 * min(6, sum(result["uses"]))
        before, after = result["before"], result["after"]
        assert result["pending"] == 0 and f"+{gain} XP" in result["message"], result
        assert after["xp"] == before["xp"] + gain and after["matches"] == before["matches"] + 1, result
        assert after["uses"] == [x + y for x, y in zip(before["uses"], result["uses"])], result
        print(f"PASS {browser.version} {kind} +{gain} XP, skill uses and result card", flush=True)
    for index, (choice, kept) in enumerate((("loadLatest", "remote-0"), ("keepLocal", "tab-1"))):
        assert "Check save" in await page.evaluate(CONFLICT, index)
        await page.click("#" + choice)
        await page.wait_for_function("!cloudBusy && !conflict && !unsaved")
        state = await page.evaluate("accountRequest('state')")
        assert state["data"]["lessons"] == [kept], state
        assert state["data"]["career"]["fighters"][0] == after
        print(f"PASS {choice} keeps all four awards and the selected lesson", flush=True)
        if choice == "keepLocal":
            await page.click("#accountBack")
    assert not errors, errors
    await context.close()


async def run(engine, tmp):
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
    try:
        async with async_playwright() as pw:
            path = os.getenv("DUEL_" + engine.upper()) or shutil.which(engine)
            args = ["--disable-webgl", "--disable-dev-shm-usage"] if engine == "chromium" else []
            browser = await getattr(pw, engine).launch(executable_path=path, args=args)
            try:
                await check(browser, origin)
            finally:
                await browser.close()
    finally:
        await runner.cleanup()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "firefox", "webkit"), default="chromium")
    with tempfile.TemporaryDirectory() as temp, patch.dict(os.environ, STATE_DIRECTORY=temp, DUEL_SEASON_START="0"):
        asyncio.run(run(parser.parse_args().browser, Path(temp)))
