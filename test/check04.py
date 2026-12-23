"""Exercise the v0.4 game clients against a loopback instance of the real relay."""
import asyncio
import sys
from pathlib import Path

from aiohttp import web

ROOT = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / 'deploy'))
from rooms import application


async def check():
    runner = web.AppRunner(application(), access_log=None)
    await runner.setup()
    proc = None
    try:
        site = web.TCPSite(runner, '127.0.0.1', 18194)
        await site.start()
        script = sys.argv[1] if len(sys.argv) > 1 else 'defense04.cjs'
        proc = await asyncio.create_subprocess_exec('node', str(ROOT / 'test' / script), cwd=ROOT)
        return await asyncio.wait_for(proc.wait(), timeout=90)
    finally:
        if proc is not None and proc.returncode is None:
            proc.kill()
            await proc.wait()
        await runner.cleanup()


if __name__ == '__main__':
    raise SystemExit(asyncio.run(check()))
