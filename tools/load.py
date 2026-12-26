"""Measure local relay and referee traffic in an isolated test server with disposable accounts.
Run from a built checkout: python3 tools/load.py --seconds 8. No remote address is accepted.
"""
import argparse
import asyncio
from contextlib import closing
import json
import os
from pathlib import Path
import resource
import statistics
import sys
import tempfile
import time
from unittest.mock import patch

from aiohttp import ClientSession, TCPConnector, WSMsgType
from aiohttp.test_utils import TestServer

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from deploy import profiles, reconnect, rooms

V = reconnect.VERSION


def p95(samples):
    return round(sorted(samples)[int(.95 * (len(samples) - 1))], 2) if samples else None


async def receive(ws, op):
    while True:
        msg = await ws.receive(timeout=8)
        if msg.type != WSMsgType.TEXT:
            raise RuntimeError(str(msg))
        val = msg.json()
        if val.get("op") == "error":
            raise RuntimeError(str(val))
        if val.get("op") == op or val.get("k") == op:
            return val


async def run(size, seconds, kind, root, viewers=0, exercise=False):
    rooms.joins.clear()
    origin = rooms.ORIGIN
    app = rooms.application()
    measured = {}
    tickets = {}
    duel = TestServer(app)
    with closing(profiles.connect(root)) as db, db:
        blank = json.dumps(dict(career=dict(v=1, fighters=[profiles.blank() for _ in range(11)]), lessons=[], best=0))
        for i in range(size):
            db.execute("INSERT INTO players(id,name,data) VALUES(?,?,?)", (i+1, f"Dummy{i}", blank))
            db.execute("INSERT INTO sessions VALUES(?,?,?)", (profiles.digest(f"local{i}"), i+1, int(time.time())+3600))
        if exercise:
            salt = os.urandom(16)
            db.execute("UPDATE players SET salt=?, verifier=? WHERE id<=2",
                       (salt, profiles.password_hash("lab session", salt)))
    async with duel, ClientSession(connector=TCPConnector(limit=160), headers={"Origin": origin}) as client:
        # As in the browser, keep seats alive during authentication and while other rooms are filling.
        keepalive = set()

        async def pulse(ws):
            try:
                while not ws.closed:
                    await asyncio.sleep(.8)
                    await ws.send_json(dict(k="ping", heartbeat=True))
            except ConnectionError:
                pass

        def protect(ws):
            task = asyncio.create_task(pulse(ws))
            keepalive.add(task)
            task.add_done_callback(keepalive.discard)

        async def seat(i, team, msg):
            ws = await client.ws_connect(duel.make_url("/duel?teams=1" if team else "/duel"),
                                         headers={"Cookie": f"dusk_session=local{i}", "X-Duel-IP": f"lab-{i//8}"})
            await ws.send_json(dict(version=V, **msg))
            return ws

        async def group(i, mode):
            if mode == "team":
                peers = [await seat(i, True, dict(op="host", picks=[0, 1, 2, 3], count=4, venue=0, upgraded=False))]
                key = (await receive(peers[0], "lobby"))["key"]
                for j in range(1, 4):
                    peers.append(await seat(i+j, True, dict(op="join", key=key)))
                    await asyncio.gather(*(receive(p, "lobby") for p in peers))
                for j, ws in enumerate(peers):
                    await ws.send_json(dict(op="ready", seat=j, value=True, hero=j))
                    await asyncio.gather(*(receive(p, "start" if j == 3 else "lobby") for p in peers))
                for peer in peers:
                    protect(peer)
                return [(p, mode) for p in peers]
            points = mode == "ranked"
            public = i == 0
            host = await seat(i, False, dict(op="host", seat=0, ranked=points, public=public, venue=0,
                                            mode="classic", upgraded=False))
            key = (await receive(host, "created"))["key"]
            ref = dict(id=next(iter(app[rooms.BOARD].rooms))) if public else dict(key=key)
            guest = await seat(i+1, False, dict(op="join", ranked=points, **ref))
            for ws in (host, guest):
                await receive(ws, "paired")
            for j, ws in enumerate((host, guest)):
                await ws.send_json(dict(k="ready", n=0, hero=j, venue=j, format="classic", upgraded=False, version=V))
            await receive(host, "ready")
            await receive(guest, "ready")
            await host.send_json(dict(k="start", n=0, pair=[0, 1], route=[0]))
            await receive(guest, "start")
            protect(host)
            protect(guest)
            if exercise:
                tickets[i] = (await receive(host, "seat"))["ticket"]
            return [(host, mode), (guest, mode)]

        jobs = []
        for i in range(0, size, 8):
            jobs.extend([group(i, "ranked"), group(i+2, "classic" if kind == "mixed" else "ranked")])
            if kind == "mixed":
                jobs.append(group(i+4, "team"))
            else:
                jobs.extend([group(i+4, "ranked"), group(i+6, "ranked")])
        players = sum(await asyncio.gather(*jobs), [])
        if exercise:
            async def rejoin(i):
                old, tag = players[i]
                before = (await receive(old, "world"))["g"]["match"]
                new = await seat(i, False, dict(op="resume", ticket=tickets[i]))
                await receive(new, "back")
                protect(new)
                assert before == (await receive(new, "world"))["g"]["match"]
                await old.close()
                players[i] = new, tag

            async def profile(i):
                name = f"Dummy{i}"
                headers = {"X-Duel-IP": "shared"}
                url = duel.make_url("/duel?profile=1")
                async with client.post(url, headers=headers, json=dict(op="login", name=name, password="lab session")) as r:
                    assert r.status == 200
                    data = await r.json()
                    headers["Cookie"] = "dusk_session=" + r.cookies["dusk_session"].value
                t0 = time.monotonic()
                async with client.post(url, headers=headers, json=dict(op="save", **data)) as r:
                    assert r.status == 200
                measured[f"save_{i}_ms"] = round(1000*(time.monotonic()-t0), 1)

            async def browse():
                async with client.post(duel.make_url("/duel?matches=1"), headers={"X-Duel-IP": "shared"},
                                       json=dict(op="browse", version=V)) as r:
                    assert r.status == 200
            await asyncio.gather(profile(0), profile(1), browse(), rejoin(0), rejoin(2))
            measured["successful_rejoins"] = 2
        await asyncio.sleep(.35)
        watchers = []
        if viewers:
            code = next(iter(app[rooms.BOARD].rooms))
            # Wait for a real server frame. A cold referee may still be loading.
            await receive(players[0][0], "world")
            for _ in range(viewers):
                watchers.append(await client.ws_connect(duel.make_url(f"/duel?watch={code}&version={V}")))
        for task in keepalive:
            task.cancel()
        await asyncio.gather(*keepalive, return_exceptions=True)
        intervals, clocks, payload, frames, send_gaps = [], [], 0, 0, []
        active = True
        observed = set()
        begin = time.monotonic()
        last_sent = [0] * size

        async def stream(i, ws):
            nonlocal frames, payload
            seen = None
            initial = final = None
            async for msg in ws:
                if not active:
                    break
                if msg.type != WSMsgType.TEXT:
                    raise RuntimeError(str(msg))
                payload += len(msg.data)
                obj = msg.json()
                obj = obj.get("msg", obj)
                if obj.get("op") == "error":
                    raise RuntimeError(str(obj))
                if "g" not in obj:
                    continue
                if i >= size:
                    observed.add(i)
                    if exercise and i == size:
                        await asyncio.sleep(.15)
                now = time.monotonic()
                if now - begin < .6:
                    continue
                if i < size:
                    frames += 1
                    if last_sent[i]:
                        send_gaps.append((now-last_sent[i])*1e3)
                        last_sent[i] = 0
                    if seen:
                        intervals.append(1000*(now-seen))
                    seen = now
                    initial = initial or (now, obj["g"]["t"])
                    final = (now, obj["g"]["t"])
            if initial and final[0] > initial[0]:
                clocks.append((final[1]-initial[1])/(final[0]-initial[0]))

        tasks = [asyncio.create_task(stream(i, p)) for i, p in enumerate([p for p, _ in players]+watchers)]
        cpu = time.process_time()
        idx = 0
        try:
            while time.monotonic() - begin < seconds:
                idx += 1
                for i, (ws, _kind) in enumerate(players):
                    if not last_sent[i]:
                        last_sent[i] = time.monotonic()
                    await ws.send_json(dict(k="ctrl", a=dict(x=.45 if idx % 36 < 18 else -.45, z=0,
                                                            bow=idx % 60 < 30, skill=-1), matchNo=0, roundId=0, seq=idx))
                await asyncio.sleep(max(.001, begin+idx/30-time.monotonic()))
            elapsed = time.monotonic()-begin
            cpu = time.process_time()-cpu
            active = False
            await asyncio.sleep(.18)
            if len(observed) != viewers:
                raise RuntimeError(f"only {len(observed)} of {viewers} viewers saw a frame")
            if len(clocks) != size:
                raise RuntimeError(f"only {len(clocks)} of {size} clients saw consecutive frames")
            return dict(kind=kind, clients=size, spectators=viewers, seconds=round(elapsed, 2), **measured,
                        inbound_MB_s=round(payload/1e6/elapsed, 2), frames=frames,
                        median_interval_ms=round(statistics.median(intervals), 2), p95_interval_ms=p95(intervals),
                        median_send_to_next_snapshot_ms=round(statistics.median(send_gaps), 2),
                        p95_send_to_next_snapshot_ms=p95(send_gaps), median_simulation_rate=round(statistics.median(clocks), 3),
                        python_process_cpu_pct=round(cpu*100/elapsed, 1),
                        python_peak_MiB=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024, 1))
        finally:
            for task in tasks:
                task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
            await asyncio.gather(*(ws.close() for ws, _ in players), *(ws.close() for ws in watchers))


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seconds", type=int, default=8)
    parser.add_argument("--sizes", type=int, nargs="+", default=[8, 32, 64], choices=[8, 16, 32, 64])
    parser.add_argument("--viewers", type=int, nargs="+", default=[0], choices=[0, 1, 10])
    parser.add_argument("--kind", choices=["ranked", "mixed"], default="ranked")
    parser.add_argument("--exercise", action="store_true", help="Include two logins, saves, lobby read, returns and a slow viewer")
    a = parser.parse_args()
    for n in a.sizes:
        for viewers in a.viewers:
            with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, STATE_DIRECTORY=tmp):
                data = await run(n, a.seconds, a.kind, Path(tmp), viewers, a.exercise)
                data["player_seats_after_shutdown"] = sum(rooms.counts.values())
                print(json.dumps(data), flush=True)
                await asyncio.sleep(.25)


if __name__ == "__main__":
    asyncio.run(main())
