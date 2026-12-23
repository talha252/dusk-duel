# Contributing to Dusk Duel

Start with [the source map](AGENTS.md) and [architecture guide](docs/architecture.md). Use a branch for a proposed change and include a small reproduction for bug fixes. A slot number, fighter pair, starting distance and sequence of inputs are usually enough to reproduce a combat issue.

## Fast local loop

Use Python 3.12 and Node.js 24. Run commands from the repository root. The first command assembles the playable game. The second rebuilds the tracked clients in a temporary directory, checks them against the committed pages, checks documentation links and runs the core tests.

```sh
python3 v06/pack.py deploy/template.html work/v06/index.html
python3 tools/check.py
```

Open `work/v06/index.html` to play any solo mode or study a move offline. For a two-player match see [self-hosting](docs/self-hosting.md).

The [v0.6 packer](v06/pack.py) imports `engine.js`, `fighters.js`, `showcase.js`, `online.js` and `extras.css` from `v05/`. If you edit one, also rebuild `work/v05/index.html` with `python3 v05/pack.py deploy/template.html work/v05/index.html`. A change to `deploy/template.html` needs both builds plus `python3 v04/pack.py deploy/template.html work/v04/index.html`. Include every affected generated page with your change.

## Full suite

Use a virtual environment and the locked test dependencies. On macOS and Linux run the following.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm ci --prefix test
.venv/bin/python tools/check.py --full
```

On Windows, use `py -3.12 -m venv .venv` and substitute `.venv\Scripts\python.exe` for `.venv/bin/python`. The full run adds local hosting checks and two-client suites. It binds temporary loopback ports for WebSocket and WebRTC traffic. No public room, GitHub login or certificate is needed.

## Pick a focused test

| Command | Coverage |
| --- | --- |
| `node test/modes06.cjs` | Solo progression, health carry-over, arena routes and animated geometry |
| `.venv/bin/python test/check05.py tour06.cjs` | Two-client World Tour, arena agreement, draws and rematches |
| `.venv/bin/python test/check05.py --all` | All two-client cases against the packed v0.6 page |
| `node test/engine05.cjs` | Skills, damage, both seats, knockout, timeout and bots |
| `node test/combos05.cjs` | Chaining, stamina and all three finishers |
| `node test/timing05.cjs` | Dodge buffer, stun, breaker timing, recovery and counters |
| `node test/combat05.cjs` | Slot-order regression, feints, reactions and previews |
| `node test/poses05.cjs --render` | Weapon reach, foot planting and review boards in `tmp/` after npm installation |
| `.venv/bin/python test/check05.py direct05.cjs` | WebRTC upgrade, relay fallback, rematch and disconnect |
| `.venv/bin/python test/check05.py defense05.cjs` | Keyboard and touch defense, feints and mirrored outcomes |

The shared combat and pose tests keep their `05` filenames. Two-client tests use simulated inputs and a stub renderer. Check presentation in a browser as well.

## Review gameplay changes

- **Arenas** — Drag each panorama, enter a match, then switch arenas. Inspect both spawn directions and the fighting boundary. Check WebGL and the software fallback, desktop and phone landscape, reduced motion and mute.
- **Solo** — Start a World Tour in Japan to exercise the wrap to Türkiye. Retry a loss, finish all five stops and check full health after each win. In Survival, compare the next starting health with the previous ending health plus 20, capped at the fighter's maximum. Check the best streak after a reload.
- **Online** — Try different home arenas, split the first two rounds, then rematch. Check that both players see the same third arena each time and that it rotates on rematch. Also play Classic Duel and verify the host's arena stays fixed.
- **Animation** — Inspect **Fighters & moves** at normal and reduced speed. Check the windup, contact and recovery from both sides. Confirm that a hit, block, parry and miss look different.

## Balance changes

Start with `node test/balance05.cjs --quick`. Reproduce the two [v0.5 comparisons](docs/v0.5.md) with the commands below. The script compares the active engine against v0.4. To compare a new change against v0.5, preserve the starting revision and run the same seeds on both revisions.

```sh
node test/balance05.cjs --duels=600 --seed=433667183
node test/balance05.cjs --duels=1200 --seed=63052
```

Compare both slot orders, wins by matchup, round time and time stunned. Bot win rates help find regressions. Human matches are still needed to judge timing and readability.

## Submit a change

Describe what a player or contributor will notice, how to reproduce it, and which checks passed. Include a screenshot or short clip for visual changes when useful. Keep invitation fragments, private server information, certificates and local configuration out of reports. Follow the [code license](LICENSE), [asset terms](ASSETS.md) and [third-party notices](THIRD_PARTY.md).

[GitHub Actions](.github/workflows/checks.yml) runs the full suite on pushes to main and pull requests. It has read-only repository access and no deployment step.
