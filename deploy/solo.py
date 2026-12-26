"""Server-issued solo tickets and deterministic replay. Controls are verified in memory and never persisted here."""
import asyncio
from contextlib import closing
import functools
import json
import os
import re
import secrets
import time

if __package__:
    from . import profiles, judge, reconnect
else:
    import profiles, judge, reconnect

LIFETIME = 7 * 86400
ID = re.compile(r"[0-9a-f]{20}")
PARTS = ("src/combat/roster.js", "src/combat/bot.js", "src/combat/techniques.js",
         "src/combat/engine.js", "src/combat/modes.js", "src/menus/receipts.js")
SCRIPT = r"""
'use strict';
const fs=require('node:fs'), html=fs.readFileSync(process.argv[1], 'utf8');
const parts=JSON.parse(process.argv[2]).map(name=>{
  const start=html.indexOf('\n// '+name+'\n'),end=html.indexOf('\n;\n',start);
  if(start<0||end<0)throw Error('Missing solo module');
  return html.slice(start,end)
});
const verify=Function([html.match(/^const gameVersion=.*$/m)[0],...parts,'return verifySoloFight'].join('\n;\n'))();
let body='';
process.stdin.setEncoding('utf8');
process.stdin.on('data',line=>body+=line);
process.stdin.on('end',()=>{
  const {ticket,proof}=JSON.parse(body);
  process.stdout.write(JSON.stringify(verify(ticket,proof)));
});
"""


@functools.lru_cache(maxsize=1)
def rules(path, modified):
    import hashlib
    # A menu edit must not invalidate a saved game awaiting submission.
    html = path.read_text(encoding="utf-8")
    digest = hashlib.sha256()
    for module in PARTS:
        part = html.partition("\n// " + module + "\n")[2].partition("\n;\n")[0]
        digest.update(part.partition("/* exported verifySoloFight */")[0].encode())
    return digest.hexdigest()[:24]


def issue(db, user, data):
    """Snapshot the exact build before the first tick. Survival may continue only its own verified run."""
    mode, heroes = data.get("mode"), data.get("heroes")
    if mode not in ("classic", "tour", "survival", "team") or not isinstance(heroes, list):
        return profiles.reply(400)
    if (len(heroes) != (4 if mode == "team" else 2)
            or any(type(h) is not int or not 0 <= h < len(reconnect.FIGHTERS) for h in heroes)
            or (mode != "classic" and len(set(heroes)) != len(heroes))
            or type(data.get("upgraded", True)) is not bool):
        return profiles.reply(400)
    path = judge.page()
    if not judge.Judge.ready() or not path:
        return profiles.reply(503)
    now = int(time.time())
    build = profiles.loadout(json.loads(user["data"]), heroes[0])[0] if data.get("upgraded", True) else None
    ticket = dict(id=secrets.token_hex(10), seed=secrets.randbits(32), mode=mode, heroes=heroes, wins=0,
                  health=None, build=build, version=reconnect.VERSION, rules=rules(path, path.stat().st_mtime_ns))
    previous = data.get("previous")
    if previous is not None:
        if mode not in ("tour", "survival") or not isinstance(previous, str) or not ID.fullmatch(previous):
            return profiles.reply(400)
        row = db.execute("SELECT ticket, outcome FROM solo_tickets WHERE player=? AND id=? AND at>=?",
                         (user["id"], previous, now - LIFETIME)).fetchone()
        if not row or not row["outcome"]:
            return profiles.reply(409)
        old, outcome = json.loads(row["ticket"]), json.loads(row["outcome"])
        if (old["mode"] != mode or not outcome["won"] or old["heroes"][0] != heroes[0]
                or old["rules"] != ticket["rules"] or (mode == "tour" and old["wins"] >= 4)):
            return profiles.reply(400)
        rival = (old["heroes"][1] + 1) % len(reconnect.FIGHTERS)
        if rival == heroes[0]:
            rival = (rival + 1) % len(reconnect.FIGHTERS)
        if heroes[1] != rival:
            return profiles.reply(400)
        ticket.update(wins=old["wins"] + 1, health=outcome["carry"] if mode == "survival" else None)
    db.execute("DELETE FROM solo_tickets WHERE at<?", (now - LIFETIME,))
    db.execute("INSERT INTO solo_tickets(id,player,at,ticket) VALUES(?,?,?,?)",
               (ticket["id"], user["id"], now, json.dumps(ticket)))
    return profiles.reply(ticket=ticket)


async def replay(ticket, proof):
    """A bounded child, independent of the online referee. Discard output on timeout or failure."""
    proc = await asyncio.create_subprocess_exec(
        "node", "--v8-pool-size=1", "--max-old-space-size=64", "-e", SCRIPT, str(judge.page()), json.dumps(PARTS),
        env={"PATH": os.environ.get("PATH", os.defpath)}, stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.DEVNULL)
    try:
        packet = json.dumps(dict(ticket=ticket, proof=proof), allow_nan=False).encode()
        out, _ = await asyncio.wait_for(proc.communicate(packet), timeout=8)
        if proc.returncode:
            raise OSError("Solo verifier unavailable")
        return json.loads(out)
    finally:
        if proc.returncode is None:
            proc.kill()
            await proc.wait()


def receipt(db, user, match_id):
    row = db.execute("SELECT xp,hero FROM awards WHERE player=? AND match_id=?", (user["id"], match_id)).fetchone()
    if row:
        return profiles.reply(id=match_id, xp=row[0], hero=row[1], data=json.loads(user["data"]), revision=user["revision"])


async def handle(directory, token_id, data, worker):
    """An award lookup is separate from the player's choice of which preferences to keep."""
    with closing(profiles.connect(directory)) as db, db:
        user = db.execute(profiles.OWNER, (token_id, int(time.time()))).fetchone()
        if not user or user["name"] != data.get("name"):
            return profiles.reply(401)
        if data["op"] == "solo":
            return issue(db, user, data)
        match_id = data.get("id")
        if not isinstance(match_id, str) or not ID.fullmatch(match_id):
            return profiles.reply(400)
        known = receipt(db, user, match_id)
        if known is not None:
            return known
        proof = data.get("proof")
        if proof is None:
            # The final picture can arrive before the server's transaction.
            return profiles.reply(409)
        row = db.execute("SELECT ticket,at FROM solo_tickets WHERE player=? AND id=?", (user["id"], match_id)).fetchone()
        if not row or row["at"] < time.time() - LIFETIME:
            return profiles.reply(410)
        config = json.loads(row["ticket"])
        path = judge.page()
        if not path or config["version"] != reconnect.VERSION or config["rules"] != rules(path, path.stat().st_mtime_ns):
            return profiles.reply(410)
        if not isinstance(proof, dict) or set(proof) != {"ticks", "rows", "won"} or type(proof["won"]) is not bool:
            return profiles.reply(400)
    try:
        async with asyncio.timeout(10), worker:
            result = await replay(config, proof)
    except (OSError, TimeoutError):
        return profiles.reply(503)
    except ValueError:
        return profiles.reply(400)
    if not result or result["won"] != proof["won"]:
        return profiles.reply(422)
    with closing(profiles.connect(directory)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        current = db.execute(profiles.OWNER, (token_id, int(time.time()))).fetchone()
        if not current or current["id"] != user["id"]:
            return profiles.reply(401)
        if profiles.award(db, current["id"], match_id, config["heroes"][0], result["won"], result["uses"], config["mode"]):
            db.execute("UPDATE solo_tickets SET outcome=? WHERE id=?", (json.dumps(result), match_id))
            if result["won"] and config["mode"] == "survival":
                db.execute("""UPDATE players SET data=json_set(data,'$.best',max(json_extract(data,'$.best'),?))
                              WHERE id=?""", (config["wins"] + 1, current["id"]))
        current = db.execute("SELECT * FROM players WHERE id=?", (current["id"],)).fetchone()
        return receipt(db, current, match_id)
