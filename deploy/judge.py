"""Online matches run here on the server, in one Node.js process beside the relay.

The engine is cut out of the page that players load, so both always follow the same rules. The process starts with the
first online match and ends after the last one. It gets fighters and controls and answers with pictures of the fight.
"""
import asyncio
import json
import math
import os
from pathlib import Path
import shutil
import sys

HERE = Path(__file__).resolve().parent
# The server keeps the page in a folder beside the relay, the repository keeps it in dist.
PAGES = HERE / "page" / "index.html", HERE.parent / "dist" / "index.html"
PARTS = ("src/combat/roster.js", "src/combat/bot.js", "src/combat/techniques.js", "src/combat/engine.js",
         "src/online/latency.js", "src/reports/tuning.js", "src/online/referee.js")
SCRIPT = """
'use strict';
const page = require('node:fs').readFileSync(process.argv[1], 'utf8');
const top = page.match(/^const gameVersion=.*$/m)[0];
const parts = JSON.parse(process.argv[2]).map(name => {
  const from = page.indexOf('\\n// ' + name + '\\n');
  if (from < 0) throw Error('The page lacks ' + name);
  return page.slice(from, page.indexOf('\\n;\\n', from));
});
const send = data => process.stdout.write(JSON.stringify(data) + '\\n');
const referee = Function([top, ...parts, 'return createReferee'].join('\\n;\\n'))()(send);
require('node:readline').createInterface({input: process.stdin}).on('line', line => {
  let m;
  try {
    m = JSON.parse(line);
    if (!m || typeof m.id !== 'string' || !['begin','hold','controls','end'].includes(m.op)) return;
    referee[m.op](m, performance.now());
  } catch {
    if (typeof m?.id === 'string') { referee.end(m); send({id:m.id,failed:true}); }
  }
}).on('close', () => process.exit());
setInterval(() => referee.step(performance.now()), 5);
"""


def controls(data):
    """A narrow input schema at the relay, independent of browser behavior."""
    if not isinstance(data, dict):
        return None
    safe = {key: data[key] for key in ("guard", "bow", "guardTap", "atk", "jump", "dash", "breaker", "swap")
            if type(data.get(key)) is bool}
    for key in ("x", "z", "aim", "seen"):
        value = data.get(key)
        if type(value) in (int, float) and -1e12 <= value <= 1e12 and math.isfinite(value):
            safe[key] = value
    for key, low, high in (("skill", -1, 2), ("aimAt", 0, 3), ("hitToken", 0, 2**53-1)):
        value = data.get(key)
        if type(value) is int and low <= value <= high:
            safe[key] = value
    return safe


def page():
    return next((p for p in PAGES if p.is_file()), None)


class Judge:
    def __init__(self):
        self.duels = {}
        self.process = self.reader = None
        self.starting = asyncio.Lock()

    @staticmethod
    def ready():
        return bool(shutil.which("node") and page())

    async def begin(self, contest, heroes, seat):
        """Start a duel. heroes and seat are in the order of the fight, not host and guest."""
        async with self.starting:
            if not self.process:
                # One thread for the compiler and little memory: the server is small, and a duel is too.
                # The engine needs no secrets, so it does not get the relay's environment.
                self.process = await asyncio.create_subprocess_exec(
                    "node", "--v8-pool-size=1", "--max-old-space-size=64", "--max-semi-space-size=1", "-e", SCRIPT,
                    str(page()), json.dumps(PARTS), env={"PATH": os.environ.get("PATH", os.defpath)},
                    stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE, limit=2**22)
                self.reader = asyncio.create_task(self.read(self.process))
            self.duels[contest.id] = contest
            self.tell("begin", contest, heroes=heroes, seat=seat, builds=getattr(contest, "builds", []),
                      humans=len(contest.room.recovery.peers), tour=getattr(contest, "mode", "") == "tour")
        # Somebody may have paused while the process started.
        contest.freeze()

    def tell(self, op, contest, **data):
        if self.process and contest.id in self.duels:
            if op == "controls":
                data["a"] = controls(data.get("a"))
                if data["a"] is None:
                    return
            frame = json.dumps(dict(data, op=op, id=contest.id), allow_nan=False)
            if not self.process.stdin.is_closing():
                self.process.stdin.write(frame.encode() + b"\n")

    def drop(self, contest):
        self.tell("end", contest)
        self.duels.pop(contest.id, None)
        if not self.duels and self.process:
            self.process.stdin.close()
            self.process = None

    async def read(self, process):
        try:
            async for line in process.stdout:
                try:
                    data = json.loads(line)
                except (ValueError, RecursionError):
                    continue
                if not isinstance(data, dict) or not isinstance(data.get("id"), str):
                    continue
                contest = self.duels.get(data["id"])
                if not contest:
                    continue
                try:
                    if data.get("failed"):
                        raise ValueError("Referee rejected the match")
                    if not contest.running or contest.room.done or contest.picture(data):
                        self.drop(contest)
                except Exception:
                    # Consume game errors here. Never let a single failed
                    # simulation close other rooms or count as a forfeit.
                    contest.running = False
                    self.drop(contest)
                    contest.later(contest.room.close())
        finally:
            if process.returncode is None and self.process is not process:
                await process.wait()
            elif self.process is process:
                # It broke. Nobody loses points for that.
                self.process = None
                process.stdin.close()
                broken, self.duels = list(self.duels.values()), {}
                print("The online referee stopped", file=sys.stderr, flush=True)
                for contest in broken:
                    contest.running = False
                    await contest.room.close()

    async def close(self, app=None):
        for contest in list(self.duels.values()):
            self.drop(contest)
        if self.reader:
            await asyncio.wait([self.reader], timeout=3)
