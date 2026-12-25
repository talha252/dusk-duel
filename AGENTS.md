# Working on Dusk Duel

Rules and a source map for anyone who changes the code, people and coding agents alike.

1. Run `python3 tools/check.py` from the repository root with Python 3.12 and Node.js 24. It needs no extra packages.
2. Find the source in the map below. Read [Architecture](docs/architecture.md) before changing timing, saves or network state.
3. Rebuild the page and run the tests named in the map. [Contributing](CONTRIBUTING.md) covers setup, browser checks and releases.

The game version is in `v08/pack.py`. The network protocol is `VERSION` in `deploy/reconnect.py` and `networkVersion` in `v08/reconnect.js`.

## Edit map

| Goal | Source | Focused verification |
| --- | --- | --- |
| Fighter and skill values: health, speed, damage, reach, cooldown, stamina, colors, names and texts | `v08/roster.js`, one block per fighter | `node test/roster093.cjs`, `node test/cards087.cjs`, `node tools/lab.cjs --base main` |
| A new fighter or skill | Steps to [add a fighter](docs/architecture.md#add-a-fighter) or [add a move](docs/architecture.md#add-a-move). Starts at the end of `v08/roster.js` | `node test/roster093.cjs` lists what is missing, then `node test/cast094.cjs` |
| Combat, bot decisions or tuning | `v08/engine.js` | `node test/engine05.cjs`, `node test/combos05.cjs`, `node test/teamcombat08.cjs`, `node test/combat05.cjs`, `node test/timing05.cjs`, `node test/delay084.cjs`. For bow and sword also `node test/aim120.cjs` and `node test/bowplan.cjs`. For balance `node tools/lab.cjs --base main` |
| Team lobby, targeting or relay | `v08/team.js`, `v08/team.css`, `v08/squad.js`, `deploy/teams.py` | `python3 test/teamnet08.py`, `python3 test/check05.py teamlobby08.cjs` and a four-seat match |
| Public lobby and live stats | `v08/lobby.js`, `v08/lobby.css`, `deploy/directory.py` | `python3 test/directory084.py` and `python3 test/check05.py lobby084.cjs` |
| Ranked duels, ratings and leaderboard | `v08/ranked.js`, `v08/ranked.css`, `deploy/ranked.py` | `python3 test/ranked130.py`, then [a duel with two accounts](docs/architecture.md#ranked-duels) |
| Fighter statistics | `v08/usage.js`, `deploy/usage.py` | `python3 test/usage086.py` and `python3 test/check05.py usage086.cjs` |
| Match records | `v08/matchlog.js`, `deploy/matchlog.py` | `python3 test/matchlog160.py` and `python3 test/check05.py usage086.cjs` |
| Latency compensation | `v08/latency.js`, `v08/engine.js`, `v08/main.js`, `v08/squad.js` | `node test/delay084.cjs`, `node test/latency082.cjs` |
| Career, equipment or accounts | `v08/progress.js`, `v08/progress.css`, `v08/cloud.js`, `deploy/profiles.py` | `node test/progress08.cjs`, `node test/saves083.cjs`, `node test/signup095.cjs`, `python3 test/profile08.py`, then check saves in separate profiles |
| Fighter cards and attributes | `v08/cards.js`, `v08/cards.css` | `node test/cards087.cjs` after every balance change, `node test/hud082.cjs` |
| Training dummy and damage log | `v08/training.js`, `trainingDuel()` in `v08/modes.js` | `node test/training08.cjs`, `node test/lab091.cjs` |
| Changed values, replays, feedback, the feedback link | `v08/tuning.js`, `v08/testing.js`, `deploy/usage.py` | `node test/lab091.cjs`, `node test/hud082.cjs`, `python3 test/usage086.py` |
| Balance lab and its players | `tools/lab.cjs`, `tools/players.cjs` | `node test/lab091.cjs` |
| Poses, movement or contact | `v08/moves.js` for a fighter's own motions, `v07/fighters.js` for the rig, `v08/world.js` for effects | `node test/poses05.cjs` and inspect the move viewer |
| Weapons, armor and other goods, coins, the gear bonus and the shop | `v08/arms.js`, `v08/goods.js`, `v08/market.js`, `v08/market.css`, `v08/forge.js`, `deploy/profiles.py`, `deploy/teams.py` | `node test/market103.cjs`, then [read about looks](docs/architecture.md#market) |
| Victory animations | `win` in `v08/moves.js`, `honours` in `v08/world.js`, `v08/victory.js`, `v08/showcase.js` | `node test/victory083.cjs` and [browser checks](CONTRIBUTING.md#check-in-a-browser) |
| Introductions | `v08/intro.js`, `v08/intro.css`, `film` in `v08/roster.js` | `node test/intro105.cjs`, then [watch the film](docs/architecture.md#introductions) |
| Lessons and reference | `v07/drills.js`, `v08/handbook.js`, `v07/tutorial.js`, `v07/tutorial.css`, `v08/main.js` | `node test/drills07.cjs`, then `node test/tutorial07.cjs` and `node test/first096.cjs` on the rebuilt page |
| Fighters from the admin panel | [How they work](docs/architecture.md#fighters-from-the-admin-panel), `deploy/guests.py`, `madeFighter()` in `v08/roster.js` | `python3 test/guests100.py` and `node test/cast094.cjs` |
| Routes, solo progress or health | `v08/modes.js`, `v08/menu.js`, `v08/main.js` | `node test/modes06.cjs` and `python3 test/check05.py tour06.cjs` |
| Location, camera or CPU rendering | `v06/arena.js`, [scene modules](docs/architecture.md#arenas), `v08/world.js`, `v06/software.js` | Compare panoramas and fights in WebGL and fallback at desktop and phone sizes |
| Menus, controls and layout | `v08/menu.js`, `v08/main.js`, `v08/edition.css`, `v07/journey.css`, `v07/extras.css` | `python3 test/check05.py defense05.cjs`, `node test/hud082.cjs` |
| Sound and move viewer | `v06/soundscape.js`, `v08/showcase.js` | `node test/picks082.cjs` and browser checks for sound and mute |
| Checks and comparison tools | `tools/check.py`, `tools/source.cjs`, `tools/same.cjs`, `test/lint.cjs`, `ruff.toml` | `python3 tools/check.py --lint` and `node test/same093.cjs` |
| Duel transport or hosting | `v08/main.js`, `v08/online.js`, `v08/reconnect.js`, `deploy/reconnect.py`, `deploy/rooms.py`, `tools/serve.py` | `python3 test/check05.py --all`, then `python3 tools/check.py --full` |

## Source and generated files

- Start with [v08/pack.py](v08/pack.py). It combines JavaScript modules in one shared scope. Keep global names unique. Faces, hair, hands and clothes live in `v07/people.js`. The triangle layout has an embedded notice in `v07/MEDIAPIPE.txt`.
- Run `python3 v08/pack.py deploy/template.html work/v08/index.html`. Do this after every change to `v06/`, `v07/`, `v08/` or `deploy/template.html`. Commit the generated HTML with its source. Never patch the built page by hand. The version name lives in `v08/pack.py` only.
- The folders name the release a file comes from, and today's game uses several of them. `v08/` holds most of it. `v07/` adds the fighters, lessons and base styles. `v06/` adds the arenas, music and software renderer.
- `v04/`, `v05/` and `v07/` also keep their `engine.js`. No player loads them. `combat05.cjs` and `teamcombat08.cjs` compare whole fights with these rules, so leave them as they are. Complete older games are in the Git history up to `499abf9`.
- Use `tmp/` for experiments and record test seeds with results.

## Preserve game behavior

- **Combat.** The host simulates 60 ticks per second. Resolve simultaneous contacts before applying reactions. Test both slot orders. Missing input invokes a bot. Use `STILL()` for an inactive opponent. Limits for plain arrows live in `BOW`. Arrows from skills ignore them. Pass new blows through `deliver()` so [remote players](docs/architecture.md#latency-compensation) can defend by what they see.
- **Visuals.** Use shared moves and events. Choose celebrations by fighter ID or by the one they bought, independent of seat or weapon style. Keep animation from changing combat, saves or network messages. The engine never reads a good: a weapon's `long` and `trail` are looks, reach and damage stay in `roster.js`.
- **Controls.** Only a fresh Guard press during the first ordinary strike can feint. Guard + Dodge during hitstun breaks a combo. Touch buttons fade when `unavailable()` rules a move out, so keep it in step with `player()`. Check keyboard, touch and guest inputs.
- **Aim.** `aim` 0 means the game aims. That shot must stay as good as it is, since new players rely on it.
- **Arenas.** Keep mode rules outside the shared engine. All arenas share bounds and combat rules. Use `stageKit` for scenery randomness. Match sky, scene and music to the `venues` order in `v08/modes.js`, and `VENUES` in `deploy/directory.py` to their number. Draw scenery with the vertex-coloured meshes of `stageKit`, since the CPU renderer skips shaders.
- **Routes.** Both clients must agree on mode, homes and route through rematches. Solo starts at the chosen rival and skips the player in roster order. Tour ends after five wins. Survival cycles through all the others.
- **Teams.** Use four distinct fighters. Blue occupies seats 0–1 and Red 2–3. Target living enemies only. Protect allies from damage and control effects. Score by team after elimination or timeout.
- **Market.** Sell gear that fits a dark samurai legend. Only a few hats are jokes, marked `fun`. Never reuse the ID of a good, and leave prices alone once they are out. A good that is removed gives its price back by itself, so remove one only if the owner asks. Gear reaches a fight only through `gearBonus()` in `careerBuild()`, so it counts with Full upgrades, stops at 8% and is nothing in Balanced. Only show goods of other players through `cleanLook()`.
- **Progress.** Use base stats in Balanced, lessons and previews. Validate upgraded builds. Award XP once per decided result. Preserve guest saves and check cloud revisions.
- **[Tutorial](docs/architecture.md#tutorial).** Keep drills local at 60 Hz and preserve saved IDs. Update `coaching`, contacts and `drillExample()` in `v07/drills.js` for new skills. Paused matches expose only the reference.
- **[Network](docs/architecture.md#network-ownership).** Update both ends, validation and tests together. Bump protocol for incompatible messages. Test rematches on WebRTC, relay and Team Duel. Preserve the shared 15-second window and keep private seat tickets in memory.
- **[Public matches](docs/architecture.md#public-rooms-and-live-stats).** Use the relay and a separate public ID. Keep private rooms out of listings, live scores and daily counts. Persist only anonymous daily counts and [fighter statistics](docs/architecture.md#fighter-statistics). Texts from the feedback link stay in a file of their own, and no request returns them. Never add names, dates or single matches to them. Those belong in the [match records](docs/architecture.md#match-records), which only the admin panel reads. Respect the player's switch for both, and keep the notice true when a record holds more.
- **Distribution.** Preserve offline solo play, notices and [reserved assets](ASSETS.md). Keep credentials, cookies, account data and SQLite files out of logs, matches and source control. Exclude private links and machine paths from fixtures and reports.

## Before handing off

1. Rebuild the page and run `python3 tools/check.py`. For multiplayer changes run `--full`. GitHub also runs `--lint`, so run it too.
2. After moving or tidying code, run `node tools/same.cjs --base main` and report its answer. [Fights must be the same](CONTRIBUTING.md#move-code-without-changing-play).
3. Inspect visible changes in a browser. For touch or layout changes include a phone check, and say whether it was emulated.
4. Update the documents below and report the effect on players, the tests and the gaps.
5. Merge only with the owner's approval. A merge puts the tested version on the test address, and the owner [publishes](CONTRIBUTING.md#release) it.

## Documents

Each fact has one place. Link to it instead of repeating it.

| Document | Holds |
| --- | --- |
| [README](README.md) | What the game is, how to play and where to read more. No release news |
| [Changelog](CHANGELOG.md) | What changed for players, one short list per version |
| [Player guide](docs/player-guide.md) | The rules of today's game, without version history |
| [Roadmap](docs/roadmap.md) | What comes next and open questions. Remove an entry when it ships |
| [Architecture](docs/architecture.md) | How the code works and why |
| [Balance and testing](docs/balance.md) | Test tools, targets and measured results |
| [Cups and seasons](docs/competitive.md) and [Code cleanup](docs/cleanup.md) | Plans for larger work |
| [Self-hosting](docs/self-hosting.md) | Running a server, and what it stores |

Write short, neutral sentences. The hosted game adds a paragraph of its own to `docs/architecture.md` and `docs/player-guide.md`. Renaming these files or rewriting the paragraphs around "Public rooms and live stats" and "Duel lobby and live stats" can stop the server's next update, so try the merge first.
