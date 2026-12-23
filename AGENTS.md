# Working on Dusk Duel

Start from the repository root. The active client is **v0.7**, network version **8**. Run `python3 tools/check.py` for a baseline with Python 3.12 and Node.js 24. This command needs no packages, production credentials or access to a live game.

## Edit map

| Goal | Source | Focused verification |
| --- | --- | --- |
| Combat, bot decisions or tuning | `v07/engine.js` | `node test/combat05.cjs`, `node test/timing05.cjs` |
| Poses, movement or contact | `v07/fighters.js`, `v07/world.js` | `node test/poses05.cjs` and inspect the move viewer |
| Tutorial, lesson checks or quick reference | `v07/drills.js`, `v07/handbook.js`, `v07/tutorial.js`, `v07/tutorial.css`, `v07/main.js` | `node test/drills07.cjs`. Rebuild and run `node test/tutorial07.cjs` after installing test dependencies. |
| Routes, solo progress or health | `v07/modes.js`, `v07/menu.js`, `v07/main.js` | `node test/modes06.cjs` and `python3 test/check05.py tour06.cjs` |
| Location, camera or CPU rendering | `v06/arena.js`, [five scene modules](docs/architecture.md#arenas), `v07/world.js`, `v06/software.js` | Compare panoramas and fights in WebGL and fallback at desktop and phone sizes |
| Menus, controls, HUD, sound or move viewer | `v07/menu.js`, `v07/main.js`, `v07/journey.css`, `v06/soundscape.js`, `v07/extras.css`, `v07/showcase.js` | Rebuild and run `python3 test/check05.py defense05.cjs`. Check sound and mute in a browser. |
| Lobby, transport or hosting | `v07/main.js`, `v05/online.js`, `deploy/rooms.py`, `tools/serve.py` | `python3 tools/check.py --full` |

Read [architecture](docs/architecture.md) before changing move timing or network state. The [contributor guide](CONTRIBUTING.md) covers install commands, test selection and review evidence.

## Source and generated files

- Start with [v07/pack.py](v07/pack.py). It combines JavaScript modules in one shared scope. Keep global names unique. Faces, hair, hands and clothes live in `v07/people.js`. The triangle layout has an embedded notice in `v07/MEDIAPIPE.txt`.
- Rebuild with `python3 v07/pack.py deploy/template.html work/v07/index.html`. Commit the rebuilt HTML with client changes. Never patch the generated page by hand.
- Arena scenes, kit, software rendering and music are shared with v0.6. Changes to those files need v0.6 and v0.7 builds. Transport changes in `v05/online.js` need v0.5 through v0.7. Changes to `deploy/template.html` need all four builds. Use the same pack command with each release directory.
- Keep older releases as playable regression baselines. Preserve the v0.5 combat engine for parity checks. Use `tmp/` for experiments and record test seeds with results.

## Preserve game behavior

- Keep combat at 60 ticks per second in the host engine. Drive visuals from shared move specs and events. Evaluate simultaneous contacts before applying reactions. Test both slot orders.
- Keep [mode rules](docs/v0.6.md) outside the shared engine. All five arenas have the same boundary and combat rules. Use `stageKit` for seeded scenery, independent of combat randomness.
- Venue IDs follow the order of `venues` in `v07/modes.js`. Keep the sky, scene and sound selection aligned. Verify both clients agree on the format, home picks and complete route, including rematches. Solo starts with the chosen rival and follows roster order, skipping the player. World Tour stops after five rivals. Survival cycles through all seven.
- A missing input invokes the bot. Supply `STILL()` for an inactive test opponent. Keep presentation effects independent of the simulation clock.
- A fresh Guard press can feint only the first ordinary strike. Guard + Dodge during hitstun remains the breaker. Check keyboard, touch and guest inputs together.
- Keep drills local and use the same 60 Hz engine as a match. Preserve saved drill IDs. When adding a skill, update its `coaching` entry, contact checks and `drillExample()` replay in `v07/drills.js`. Paused matches expose only the reference. See [tutorial architecture](docs/architecture.md#tutorial).
- If network data changes, update the sender, receiver, validation and tests together. Bump the handshake for incompatible changes. Keep the relay and direct path working, including rematches.
- Keep every solo mode self-contained. Retain embedded notices and respect [reserved assets](ASSETS.md), including procedural artwork. Avoid real invite links, keys, credentials and local machine paths in fixtures, reports or screenshots.

See [v0.7](docs/v0.7.md) for guest counters, network compatibility and eight-fighter balance results.

## Before handing off

Run `python3 tools/check.py` after rebuilding, and the full suite for multiplayer changes. The network suite stubs rendering. Check visible changes in a browser as well. Report changed behavior, tests run and any gaps. A repository push runs checks. Live deployment is a separate operation.
