"""Measure cold, post-insert full replay and incremental Elo using a temporary, synthetic history."""
import argparse
import asyncio
from contextlib import closing
import json
from pathlib import Path
import statistics
import sys
import tempfile
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from deploy import profiles, ranked


def result(i):
    # Distinct hero ids, alternating seats, 256 players, several UTC days.
    player = i % 256
    return (1_800_000_000 + 30 * i, 18, player + 1, (player + 1 + (i // 256) % 255) % 256 + 1,
            i % 11, (i + 1) % 11, 2 if i % 3 else 1, 1 if i % 3 else 2, int(i % 3 == 0), "fight", "ok")


async def measure(action):
    loop = asyncio.get_running_loop()
    tick = loop.create_future()
    start = time.perf_counter()
    loop.call_soon(lambda: tick.set_result(time.perf_counter() - start))
    action()
    elapsed = time.perf_counter() - start
    delay = await tick
    return [round(1000 * t, 3) for t in (elapsed, delay)]


async def bench(count, repeats):
    with tempfile.TemporaryDirectory() as tmp:
        ladder, full = ranked.Ladder(), ranked.Ladder()
        ladder.root = full.root = Path(tmp)
        sql = "INSERT INTO ranked(at,version,host,guest,host_fighter,guest_fighter,host_score,guest_score,winner,ended,state) VALUES(?,?,?,?,?,?,?,?,?,?,?)"
        with closing(profiles.connect(ladder.root)) as db:
            with db:
                db.executemany("INSERT INTO players(id,name) VALUES(?,?)", ((i, f"Player{i}") for i in range(1, 257)))
                db.executemany(sql, (result(i) for i in range(count)))
            cold = await measure(ladder.standings)
            incremental, baseline = [], []
            for i in range(count, count + repeats):
                with db:
                    db.execute(sql, result(i))
                ladder.at = -100
                incremental.append(await measure(ladder.standings))
                baseline.append(await measure(full.rebuild))
                assert ladder.cached["table"] == full.cached["table"]
                assert ladder.board() == full.board()
            def median(tests):
                return [statistics.median(col) for col in zip(*tests)]
            return dict(results=count, repeats=repeats, columns=["work_ms", "event_loop_delay_ms"], cold=cold,
                        forced_replay=median(baseline), incremental=median(incremental), identical=True)


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sizes", type=int, nargs="+", default=[1000, 10000, 100000])
    parser.add_argument("--repeats", type=int, default=3)
    args = parser.parse_args()
    for size in args.sizes:
        print(json.dumps(await bench(size, args.repeats)), flush=True)


if __name__ == "__main__":
    asyncio.run(main())
