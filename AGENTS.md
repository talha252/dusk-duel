# Working on Dusk Duel

Start from the repository root. The active client is **v0.6**, network version **6**. Run `python3 tools/check.py` for a baseline with Python 3.12 and Node.js 24. This command needs no packages, production credentials or access to a live game.

## Edit map

| Goal | Source | Focused verification |
| --- | --- | --- |
| Combat, bot decisions or tuning | `v05/engine.js` | `node test/combat05.cjs`, `node test/timing05.cjs` |
| Poses, movement or contact | `v05/fighters.js`, `v06/world.js` | `node test/poses05.cjs` and inspect the move viewer |
| Routes, solo progress or health | `v06/modes.js`, `v06/menu.js`, `v06/main.js` | `node test/modes06.cjs` and `python3 test/check05.py tour06.cjs` |
| Location, camera or CPU rendering | `v06/arena.js`, [five scene modules](docs/architecture.md#arenas), `v06/world.js`, `v06/software.js` | Compare panoramas and fights in WebGL and fallback at desktop and phone sizes |
| Menus, controls, HUD, sound or move viewer | `v06/menu.js`, `v06/main.js`, `v06/journey.css`, `v06/soundscape.js`, `v05/extras.css`, `v05/showcase.js` | Rebuild and run `python3 test/check05.py defense05.cjs`. Check sound and mute in a browser. |
| Lobby, transport or hosting | `v06/main.js`, `v05/online.js`, `deploy/rooms.py`, `tools/serve.py` | `python3 tools/check.py --full` |

Read [architecture](docs/architecture.md) before changing move timing or network state. The [contributor guide](CONTRIBUTING.md) covers install commands, test selection and review evidence.

## Source and generated files

- Start with [v06/pack.py](v06/pack.py). It combines the active JavaScript modules in one shared scope, including `engine.js`, `fighters.js`, `online.js` and `showcase.js` from `v05/`. It also imports `v05/extras.css`. Keep global names unique.
- Rebuild with `python3 v06/pack.py deploy/template.html work/v06/index.html`. Commit the rebuilt HTML with client changes. Never patch the generated page by hand.
- A change to a shared v0.5 module also needs `python3 v05/pack.py deploy/template.html work/v05/index.html`. The base page, art, fonts, Three.js and notices live in `deploy/template.html`. If that template changes, rebuild all three clients, including `python3 v04/pack.py deploy/template.html work/v04/index.html`.
- Preserve `v04/` as a playable regression baseline. `next/engine.js` is the older v0.3 comparison engine despite its name.
- `work/v05-logs/` contains historical balance runs. Save experiments under `tmp/`. Record seeds and engine versions when a new comparison is part of the task.

## Preserve game behavior

- Keep combat at 60 ticks per second in the host engine. Drive visuals from shared move specs and events. Evaluate simultaneous contacts before applying reactions. Test both slot orders.
- Keep [mode rules](docs/v0.6.md) outside the shared engine. All five arenas have the same boundary and combat rules. Use `stageKit` for seeded scenery, independent of combat randomness.
- Venue IDs follow the order of `venues` in `v06/modes.js`. Keep the sky, scene and sound selection aligned. Verify both clients agree on the format, home picks and complete route, including rematches. Survival runs locally.
- A missing input invokes the bot. Supply `STILL()` for an inactive test opponent. Keep presentation effects independent of the simulation clock.
- A fresh Guard press can feint only the first ordinary strike. Guard + Dodge during hitstun remains the breaker. Check keyboard, touch and guest inputs together.
- If network data changes, update the sender, receiver, validation and tests together. Bump the handshake for incompatible changes. Keep the relay and direct path working, including rematches.
- Keep every solo mode self-contained. Retain embedded notices and respect [reserved assets](ASSETS.md), including procedural artwork. Avoid real invite links, keys, credentials and local machine paths in fixtures, reports or screenshots.

## Before handing off

Run `python3 tools/check.py` after rebuilding, and the full suite for multiplayer changes. The network suite stubs rendering. Check visible changes in a browser as well. Report changed behavior, tests run and any gaps. A repository push runs checks. Live deployment is a separate operation.
