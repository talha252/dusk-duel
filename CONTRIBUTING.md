# Contributing to Dusk Duel

Start with [the source map](AGENTS.md) and [architecture guide](docs/architecture.md). Use a branch for a proposed change and include a small reproduction for bug fixes. A slot number, fighter pair, starting distance and sequence of inputs are usually enough to reproduce a combat issue.

## Fast local loop

Use Python 3.12 and Node.js 24. Run commands from the repository root. The first command assembles the playable game. The second rebuilds the tracked clients in a temporary directory, checks them against the committed pages, checks documentation links and runs the core tests.

```sh
python3 v08/pack.py deploy/template.html work/v08/index.html
python3 tools/check.py
```

Open `work/v08/index.html` to play any solo mode or study a move offline. For multiplayer and profile sync see [self-hosting](docs/self-hosting.md).

The [v0.8 packer](v08/pack.py) uses duel transport from `v08/`, arenas, software renderer and music from `v06/`, and character models, lessons and base styles from `v07/`. Rebuild every client that uses a changed file. A change to `deploy/template.html` needs all five builds. The [source map](AGENTS.md) lists the dependencies.

## Full suite

Use a virtual environment and the locked test dependencies. On macOS and Linux run the following.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm ci --prefix test
.venv/bin/python tools/check.py --full
```

On Windows, use `py -3.12 -m venv .venv` and substitute `.venv\Scripts\python.exe` for `.venv/bin/python`. The full run adds interface tests in jsdom, hosting, profile and multiplayer checks. It binds temporary loopback ports for WebSocket and WebRTC traffic. No public room, GitHub login or certificate is needed.

## Pick a focused test

| Command | Coverage |
| --- | --- |
| `node test/teamcombat08.cjs` | All skills in teams, loadouts, targeting, knockouts, bots and neutral duel parity against v0.7 |
| `node test/progress08.cjs` | Career screens, experience, rank thresholds, paths and gear |
| `.venv/bin/python test/profile08.py` | Account and profile requests against disposable storage |
| `.venv/bin/python test/teamnet08.py` | Team lobby rules, relay and seat ownership |
| `.venv/bin/python test/check05.py teamlobby08.cjs` | Bundled team UI, online play and synchronization |
| `node test/drills07.cjs` | Lesson objectives and demonstration inputs in the core suite |
| `node test/tutorial07.cjs` | Packed tutorial, quick reference, progress, pause and solo modes after rebuilding and installing test dependencies |
| `node test/modes06.cjs` | Solo progression, health carry-over, arena routes and animated geometry |
| `.venv/bin/python test/check05.py tour06.cjs` | Two-client World Tour, arena agreement, draws and rematches |
| `.venv/bin/python test/check05.py --all` | Duel and team suites against loopback relays |
| `node test/engine05.cjs` | Skills, damage, both seats, knockout, timeout and bots |
| `node test/combos05.cjs` | Chaining, stamina and all eight finishers |
| `node test/timing05.cjs` | Dodge buffer, stun, breaker timing, recovery and counters |
| `node test/combat05.cjs` | Slot-order regression, feints, reactions and previews |
| `node test/poses05.cjs --render` | Weapon reach, foot planting and review boards in `tmp/` after npm installation |
| `node test/picks082.cjs` and `node test/hud082.cjs` | Team-to-solo selections, Dodge prompts and combat cues |
| `node test/latency082.cjs` | Timed guest and host defenses with simulated delay and jitter |
| `.venv/bin/python test/reconnect082.py` | Private tickets, multiple missing seats, timeout, replacement and leave |
| `.venv/bin/python test/check05.py direct05.cjs` | WebRTC upgrade, relay fallback, rematch and disconnect |
| `.venv/bin/python test/check05.py defense05.cjs` | Keyboard and touch defense, feints and mirrored outcomes |

Test filenames keep their original version suffixes. Check which source or packed client a test loads before using its results. Multiplayer tests use simulated inputs and a stub renderer. Check presentation in a browser as well.

## Review gameplay changes

- **2v2** — Try each combination of players and AI. Swap seats as guests before starting. Switch targets and let a teammate fall. Check camera, labels, remaining HP, simultaneous attacks and the win screen on each device. Confirm one player pausing stops everyone and that an interrupted game grants no XP.
- **Career** — Finish one match, check XP once, equip an item and compare balanced and upgraded play. Sign in from two test profiles. Check that conflicting edits prompt a choice and signing out restores guest progress. Use disposable accounts and an isolated `STATE_DIRECTORY`.
- **Landscape** — From home and pause, request fullscreen on a phone. Rotate manually with orientation locking unavailable. Check touch controls and target selection on a short display.
- **Tutorial** — Try `#tutorial` in the rebuilt client. Watch a timed drill, complete it at both speeds and check progress after a reload. Check keyboard and touch. Pause a match, open **How to play** and return to the same fight.
- **Arenas** — Drag each panorama, enter a match, then switch arenas. Inspect both spawn directions and the fighting boundary. Check WebGL and the software fallback, desktop and phone landscape, reduced motion and mute.
- **Solo** — Start a World Tour in Japan to exercise the wrap to Türkiye. Retry a loss, finish all five stops and check full health after each win. In Survival, compare the next starting health with the previous ending health plus 20, capped at the fighter's maximum. Check the best streak after a reload.
- **Online** — Try different home arenas, split the first two rounds, then rematch. Check that both players see the same third arena each time and that it rotates on rematch. Also play Classic Duel and verify the host's arena stays fixed.
- **Animation** — Inspect **Fighters & moves** at normal and reduced speed. Check the windup, contact and recovery from both sides. Confirm that a hit, block, parry and miss look different.

## Balance changes

Run all 28 one-on-one pairings in both seat orders. Use the first seed for comparison and the two larger runs to check the result against other match sequences. The [v0.7 notes](docs/v0.7.md) describe the reference build and results. Check neutral duel parity and all 210 team pairings on both sides separately with `node test/teamcombat08.cjs --lineups`. The [v0.8 notes](docs/v0.8.md#reproducing-the-combat-checks) record the test seed and results.

```sh
node test/balance05.cjs --guests --duels=1792 --seed=433667183
node test/balance05.cjs --guests --duels=3584 --seed=71653571
node test/balance05.cjs --guests --duels=3584 --seed=94217129
```

Compare both slot orders, wins by matchup, round time and time stunned. Bot win rates help find regressions. Human matches are still needed to judge timing and readability.

## Submit a change

Describe what a player or contributor will notice, how to reproduce it, and which checks passed. Include a screenshot or short clip for visual changes when useful. Keep invitation fragments, private server information, certificates and local configuration out of reports. Follow the [code license](LICENSE), [asset terms](ASSETS.md) and [third-party notices](THIRD_PARTY.md).

[GitHub Actions](.github/workflows/checks.yml) runs the full suite on pushes to main and pull requests. It has read-only repository access and no deployment step.
