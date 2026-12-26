# Working on Dusk Duel

Rules and a source map for anyone who changes the code, people and coding agents alike.

1. Run `python3 tools/check.py` from the repository root with Python 3.12 and Node.js 24. It needs no extra packages.
2. Find the source in the map below. Read [Architecture](docs/architecture.md) before changing timing, saves or network state.
3. Rebuild the page and run the tests named in the map. [Contributing](CONTRIBUTING.md) covers setup, browser checks and releases.

The game version is in `tools/pack.py`. Only the release commit [changes it](CONTRIBUTING.md#release). The network protocol is `VERSION` in `deploy/reconnect.py`, and `tools/pack.py` puts it into the page as `networkVersion`.

## Edit map

| Goal | Source | Focused verification |
| --- | --- | --- |
| Fighter and skill values: health, speed, damage, reach, cooldown, stamina, colors, names and texts | `src/combat/roster.js`, one block per fighter | `node test/roster093.cjs`, `node test/cards087.cjs`, `node tools/lab.cjs --base main` |
| A new fighter or skill | Steps to [add a fighter](docs/architecture.md#add-a-fighter) or [add a move](docs/architecture.md#add-a-move). Starts at the end of `src/combat/roster.js` | `node test/roster093.cjs` lists what is missing, then `node test/cast094.cjs` |
| Combat, bot decisions or tuning | `src/combat/engine.js`, `src/combat/techniques.js` for movement during a skill, `src/combat/bot.js` for the computer player | `node test/engine05.cjs`, `node test/combos05.cjs`, `node test/teamcombat08.cjs`, `node test/combat05.cjs`, `node test/timing05.cjs`, `node test/delay084.cjs`. For bow and sword also `node test/aim120.cjs` and `node test/bowplan.cjs`. For balance `node tools/lab.cjs --base main` |
| Team lobby, targeting or relay | `src/online/team.js`, `src/online/team.css`, `src/online/squad.js`, `deploy/teams.py` | `python3 test/teamnet08.py`, `python3 test/check05.py teamlobby08.cjs` and a four-seat match |
| Public lobby and live stats | `src/online/lobby.js`, `src/online/lobby.css`, `deploy/directory.py` | `python3 test/directory084.py` and `python3 test/check05.py lobby084.cjs` |
| Ranked duels, ratings and leaderboard | `src/online/ranked.js`, `src/online/ranked.css`, `src/online/referee.js`, `deploy/ranked.py`, `deploy/judge.py` | `node test/referee170.cjs`, `python3 test/ranked130.py`, then [a duel with two accounts](docs/architecture.md#ranked-duels) |
| Fighter statistics | `src/reports/usage.js`, `deploy/usage.py` | `python3 test/usage086.py` and `python3 test/check05.py usage086.cjs` |
| Match records | `src/reports/matchlog.js`, `deploy/matchlog.py` | `python3 test/matchlog160.py` and `python3 test/check05.py usage086.cjs` |
| Latency compensation | `src/online/latency.js`, `src/combat/engine.js`, `src/match/snapshots.js`, `src/match/loop.js`, `src/online/squad.js` | `node test/delay084.cjs`, `node test/latency082.cjs`, `node test/snapshots180.cjs` |
| Career, equipment or accounts | `src/menus/progress.js`, `src/menus/progress.css`, `src/menus/cloud.js`, `deploy/profiles.py` | `node test/progress08.cjs`, `node test/saves083.cjs`, `node test/signup095.cjs`, `python3 test/profile08.py`, then check saves in separate profiles |
| Fighter cards and attributes | `src/menus/cards.js`, `src/menus/cards.css` | `node test/cards087.cjs` after every balance change, `node test/hud082.cjs` |
| Training dummy and damage log | `src/lessons/training.js`, `trainingDuel()` in `src/combat/modes.js` | `node test/training08.cjs`, `node test/lab091.cjs` |
| Changed values, feedback, the feedback link | `src/reports/tuning.js`, `src/reports/testing.js`, `deploy/usage.py` | `node test/lab091.cjs`, `node test/hud082.cjs`, `python3 test/usage086.py` |
| Replays and their player | `openReplay()` and `studyReplay()` in `src/reports/tuning.js`, `src/reports/replay.js`, `src/reports/replay.css` | `node test/lab091.cjs`, `node test/hud082.cjs`, then open a replay at desktop and phone sizes |
| Balance lab and its players | `tools/lab.cjs`, `tools/players.cjs` | `node test/lab091.cjs` |
| Poses, movement or contact | `src/fighters/moves.js` for a fighter's own motions, `src/fighters/poses.js` for other skills, `src/fighters/reactions.js` for dodges, falls and hits taken, `src/fighters/fighters.js` for the rig and everything between skills, `src/scene/effects.js` for effects | `node test/poses05.cjs` and inspect the move viewer |
| Faces, hair, clothes and weapons in the hand | `src/fighters/people.js`, `src/fighters/faces.js`, `src/fighters/heads.js`, `src/fighters/hair.js`, `src/fighters/clothes.js`, `src/fighters/costume.js`, `src/fighters/cloth.js` | `node test/cast094.cjs`, then look at the fighter from all sides |
| Weapons, armor and other goods, coins, the gear bonus and the shop | `src/fighters/arms.js`, `src/fighters/goods.js`, `src/menus/market.js`, `src/menus/market.css`, `src/arenas/forge.js`, `deploy/profiles.py`, `deploy/teams.py` | `node test/market103.cjs`, then [read about looks](docs/architecture.md#market) |
| Victory animations | `win` in `src/fighters/moves.js`, `honours` in `src/scene/honours.js`, `src/fighters/victory.js`, `src/scene/showcase.js` | `node test/victory083.cjs` and [browser checks](CONTRIBUTING.md#check-in-a-browser) |
| Introductions | `src/scene/intro.js`, `src/scene/intro.css`, `film` in `src/combat/roster.js` | `node test/intro105.cjs`, then [watch the film](docs/architecture.md#introductions) |
| Lessons and reference | `src/lessons/drills.js`, `src/lessons/handbook.js`, `src/lessons/tutorial.js`, `src/lessons/tutorial.css`, `src/match/loop.js` | `node test/drills07.cjs`, then `node test/tutorial07.cjs` and `node test/first096.cjs` on the rebuilt page |
| Fighters from the admin panel | [How they work](docs/architecture.md#fighters-from-the-admin-panel), `deploy/guests.py`, `madeFighter()` in `src/combat/roster.js` | `python3 test/guests100.py` and `node test/cast094.cjs` |
| Routes, solo progress or health | `src/combat/modes.js`, `src/menus/menu.js`, `src/match/loop.js` | `node test/modes06.cjs` and `python3 test/check05.py tour06.cjs` |
| Location, camera or CPU rendering | `src/arenas/arena.js`, [scene modules](docs/architecture.md#arenas), `src/scene/world.js`, `src/scene/software.js` | Compare panoramas and fights in WebGL and fallback at desktop and phone sizes |
| Menus, controls and layout | `src/menus/menu.js`, `src/main.js`, `src/match/controls.js`, `src/match/loop.js`, `src/menus/edition.css`, `src/menus/journey.css`, `src/menus/extras.css` | `python3 test/check05.py defense05.cjs`, `node test/hud082.cjs` |
| Sound and move viewer | `src/scene/soundscape.js`, `src/scene/showcase.js` | `node test/picks082.cjs` and browser checks for sound and mute |
| Checks and comparison tools | `tools/check.py`, `tools/source.cjs`, `tools/same.cjs`, `tools/looks.cjs`, `test/lint.cjs`, `ruff.toml` | `python3 tools/check.py --lint`, `node test/same093.cjs` and `node test/looks180.cjs` |
| Duel transport or hosting | `src/main.js`, `src/match/snapshots.js`, `src/online/online.js`, `src/online/reconnect.js`, `deploy/reconnect.py`, `deploy/rooms.py`, `tools/serve.py` | `node test/snapshots180.cjs`, `python3 test/check05.py --all`, then `python3 tools/check.py --full` |

## Source and generated files

- Start with [tools/pack.py](tools/pack.py). It combines JavaScript modules in one shared scope. Keep global names unique. The triangle layout of the faces has an embedded notice in `src/fighters/MEDIAPIPE.txt`.
- Run `python3 tools/pack.py` after every change to `src/`. It writes `dist/index.html`, which Git ignores. Never patch it by hand. A push to `main` puts the page into the [offline release](.github/workflows/offline.yml). The title screen is `src/template.html`.
- `src/` has one folder per topic. A new file goes into the list in `tools/pack.py`, which stops if one is missing. Files run in that order. A file of the fighters that comes after `people` also goes into `helpers` there, or the admin panel's fighter studio misses it.

  | Folder | Holds |
  | --- | --- |
  | `src/combat/` | Fighters as values, the simulation and match formats |
  | `src/fighters/` | Faces, hair, clothes, motions, weapons, goods and celebrations. `fighters.js` puts them together and poses the body |
  | `src/arenas/` | One file per arena, and the stage they share |
  | `src/match/` | One match on this device: shared state, controls, snapshots, the match loop and the display |
  | `src/scene/` | Drawing, effects, scenery of celebrations, portraits, previews, introductions, sounds and music. `world.js` holds the camera and draws each picture |
  | `src/online/` | Connections, lobby, teams and ranked duels |
  | `src/lessons/` | Tutorial, handbook and training dummy |
  | `src/menus/` | Menus, career, market, cards, accounts and base styles |
  | `src/reports/` | Statistics, match records and test tools |
  | `src/main.js` | The title screen, dialogs, joining a match, practice and pause |

- Tests and tools read a file with `gameSource('engine.js')`, which finds it by name. Keep file names unique in `src/`. Moving a file then breaks no test.
- `test/engines/` keeps three old engines. No player loads them. `combat05.cjs` and `teamcombat08.cjs` compare whole fights with these rules, so leave them as they are. Complete older games are in the Git history up to `499abf9`.
- Use `tmp/` for experiments and record test seeds with results.

## Preserve game behavior

- **Combat.** The host simulates 60 ticks per second. In ranked duels the server does, with the engine from the same page, and no browser may decide there. Resolve simultaneous contacts before applying reactions. Test both slot orders. Missing input invokes a bot. Use `STILL()` for an inactive opponent. Limits for plain arrows live in `BOW`. Arrows from skills ignore them. Pass new blows through `deliver()` so [remote players](docs/architecture.md#latency-compensation) can defend by what they see.
- **Visuals.** Use shared moves and events. Choose celebrations by fighter ID or by the one they bought, independent of seat or weapon style. Keep animation from changing combat, saves or network messages. The engine never reads a good: a weapon's `long` and `trail` are looks, reach and damage stay in `roster.js`.
- **Controls.** Only a fresh Guard press during the first ordinary strike can feint. Guard + Dodge during hitstun breaks a combo. Touch buttons fade when `unavailable()` rules a move out, so keep it in step with `player()`. Check keyboard, touch and guest inputs.
- **Aim.** `aim` 0 means the game aims. That shot must stay as good as it is, since new players rely on it.
- **Arenas.** Keep mode rules outside the shared engine. All arenas share bounds and combat rules. Use `stageKit` for scenery randomness. Match sky, scene and music to the `venues` order in `src/combat/modes.js`, and `VENUES` in `deploy/directory.py` to their number. Draw scenery with the vertex-coloured meshes of `stageKit`, since the CPU renderer skips shaders.
- **Routes.** Both clients must agree on mode, homes and route through rematches. Solo starts at the chosen rival and skips the player in roster order. Tour ends after five wins. Survival cycles through all the others.
- **Teams.** Use four distinct fighters. Blue occupies seats 0–1 and Red 2–3. Target living enemies only. Protect allies from damage and control effects. Score by team after elimination or timeout.
- **Market.** Sell gear that fits a dark samurai legend. Only a few hats are jokes, marked `fun`. Never reuse the ID of a good, and leave prices alone once they are out. A good that is removed gives its price back by itself, so remove one only if the owner asks. Gear reaches a fight only through `gearBonus()` in `careerBuild()`, so it counts with Full upgrades, stops at 8% and is nothing in Balanced. Only show goods of other players through `cleanLook()`.
- **Progress.** Use base stats in Balanced, lessons and previews. Validate upgraded builds. Award XP once per decided result. `earnCareer()` in the page and `earn()` in `deploy/profiles.py` give the same XP. Preserve guest saves and check cloud revisions.
- **[Tutorial](docs/architecture.md#tutorial).** Keep drills local at 60 Hz and preserve saved IDs. Update `coaching`, contacts and `drillExample()` in `src/lessons/drills.js` for new skills. Paused matches expose only the reference.
- **[Network](docs/architecture.md#network-ownership).** Update both ends, validation and tests together. Bump protocol for incompatible messages. Test rematches on WebRTC, relay and Team Duel. Preserve the shared 15-second window and keep private seat tickets in memory.
- **[Public matches](docs/architecture.md#public-rooms-and-live-stats).** Use the relay and a separate public ID. Keep private rooms out of listings, live scores and daily counts. Persist only anonymous daily counts and [fighter statistics](docs/architecture.md#fighter-statistics). Texts from the feedback link stay in a file of their own, and no request returns them. Never add names, dates or single matches to them. Those belong in the [match records](docs/architecture.md#match-records), which only the admin panel reads. Respect the player's switch for both, and keep the notice true when a record holds more.
- **Distribution.** Preserve offline solo play, notices and [reserved assets](ASSETS.md). Keep credentials, cookies, account data and SQLite files out of logs, matches and source control. Exclude private links and machine paths from fixtures and reports.

## Before handing off

1. Rebuild the page and run `python3 tools/check.py`. For multiplayer changes run `--full`. GitHub also runs `--lint`, so run it too.
2. After moving or tidying code, run `node tools/same.cjs --base main`, and for drawing code `node tools/looks.cjs --base main`, and report the answer. [Fights and pictures must be the same](CONTRIBUTING.md#move-code-without-changing-play).
3. Inspect visible changes in a browser. For touch or layout changes include a phone check, and say whether it was emulated.
4. Update the documents below and report the effect on players, the tests and the gaps.
5. Leave the version and the changelog alone. List the lines for players in the pull request instead.
6. Merge only with the owner's approval. A merge puts the tested version on the test address, and the owner [publishes](CONTRIBUTING.md#release) it.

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
| [Cups and seasons](docs/competitive.md), [Fair play](docs/fair-play.md) and [Code cleanup](docs/cleanup.md) | Plans for larger work |
| [Self-hosting](docs/self-hosting.md) | Running a server, and what it stores |

Write short, neutral sentences. The hosted game adds a paragraph of its own to `docs/architecture.md` and `docs/player-guide.md`. Renaming these files or rewriting the paragraphs around "Public rooms and live stats" and "Duel lobby and live stats" can stop the server's next update, so try the merge first.
