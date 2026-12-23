import asyncio, sys
from aiohttp import web
sys.path.insert(0,'deploy')
from rooms import application
async def check():
    runner=web.AppRunner(application())
    await runner.setup()
    try:
        site=web.TCPSite(runner,'127.0.0.1',18191)
        await site.start()
        proc=await asyncio.create_subprocess_exec('node','test/'+sys.argv[1])
        return await proc.wait()
    finally: await runner.cleanup()
sys.exit(asyncio.run(check()))
