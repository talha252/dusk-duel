"""Run Dusk Duel's multiplayer tests on a temporary loopback relay.

Use python3 test/check05.py --all or select one file, e.g. direct05.cjs.
"""
import argparse
import asyncio
import os
from pathlib import Path
import socket
import sys

from aiohttp import web

ROOT = Path(__file__).resolve().parents[1]
CASES = ("defense05.cjs", "flow05.cjs", "skills05.cjs", "direct05.cjs", "tour06.cjs", "teamlobby08.cjs", "lobby084.cjs", "usage086.cjs")
sys.dont_write_bytecode = True
os.environ.pop("STATE_DIRECTORY", None)  # Never add test matches to the totals of a real service.
sys.path.insert(0, str(ROOT / "deploy"))
from rooms import application, joins, ORIGIN


async def check(scripts, judged=False):
    runner = web.AppRunner(application(local_practice=not judged), access_log=None)
    await runner.setup()
    listener = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        listener.bind(("127.0.0.1", 0))
        listener.setblocking(False)
        port = listener.getsockname()[1]
        await web.SockSite(runner, listener).start()
        env = dict(os.environ, DUEL_TEST_PORT=str(port), DUEL_TEST_ORIGIN=ORIGIN)
        if judged:
            env["DUEL_JUDGED"] = "1"
        async def run(script):
            proc = await asyncio.create_subprocess_exec(
                "node", str(ROOT / "test" / script), cwd=ROOT, env=env,
                stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT)
            try:
                # A full DOM simulation can run slower than real time on a shared CI worker.
                deadline = int(os.environ.get("DUEL_TEST_TIMEOUT", "180"))
                output, _ = await asyncio.wait_for(proc.communicate(), timeout=deadline)
                print(f"\n[{script}]\n{output.decode(errors='replace')}", flush=True)
                return proc.returncode
            except asyncio.TimeoutError:
                print(f"{script} timed out", file=sys.stderr)
                return 1
            finally:
                if proc.returncode is None:
                    proc.kill()
                    await proc.wait()
        # One relay accepts at most 16 sockets per IP and 96 joins a minute. Run Team Duel
        # on its own, as it opens four seats and replaces disconnected peers. The skills
        # start seven matches, one for each pair of guests.
        results = []
        # Defense drives a simulated clock through a real socket. Keep the guest's narrow
        # two-button window independent of wall-clock delays from other DOM fixtures.
        isolated = ("defense05.cjs", "skills05.cjs", "teamlobby08.cjs", "lobby084.cjs", "usage086.cjs")
        duels = [s for s in scripts if s not in isolated]
        for i in range(0, len(duels), 4):
            # The fixture uses one loopback IP for all players. Give each
            # batch its own fresh connection-rate window.
            joins.clear()
            results.extend(await asyncio.gather(*(run(s) for s in duels[i:i+4])))
        for script in isolated:
            if script not in scripts:
                continue
            joins.clear()
            results.append(await run(script))
        return int(any(results))
    finally:
        await runner.cleanup()
        listener.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--judged", action="store_true", help="Use the full server referee for lobby084.cjs")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--all", action="store_true", help="Run all cases, up to four concurrently")
    group.add_argument("script", nargs="?", choices=CASES, default=CASES[0])
    args = parser.parse_args()
    if args.judged and (args.all or args.script != "lobby084.cjs"):
        parser.error("--judged runs with lobby084.cjs")
    raise SystemExit(asyncio.run(check(CASES if args.all else (args.script,), args.judged)))
