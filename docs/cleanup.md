# Code cleanup

The plan for reducing conflicts between changes and splitting files that hold too much. None of it changes how the game plays. Sizes were measured on v0.12.0. **Nothing on this page is done yet**, except that the guides no longer repeat version numbers and counts of fighters.

## Fewer conflicts

On 25 December 2026, 7 of 26 merges had conflicts, in 36 files. Only 8 of those files were real code. The rest were version, protocol and fighter counts (13), the built page (6) and other text in the guides (9).

| | Change | Size | Waits for |
| --- | --- | --- | --- |
| **1** | Tests read the protocol number from `deploy/reconnect.py`, and `v08/pack.py` puts it into the page. 24 places in the tests repeated it when this was measured | Small | – |
| **2** | A pull request no longer changes the version. Whoever merges sets the number and the [changelog](../CHANGELOG.md) once, in one release commit | Small, a rule | – |
| **3** | Tests stop repeating the number of fighters | Small | – |
| **4** | Stop committing `work/v08/index.html`. `tools/check.py` and the server build it | Medium | The server's merge step has to change first. Otherwise deleting the file blocks the next update |

Until 4 is done, whoever merges second rebuilds the page and never resolves it by hand.

## Smaller files

"Paths" counts the decisions in a function. Above 20 a function is hard to follow.

| Function | Lines | Paths | What is mixed |
| --- | --- | --- | --- |
| `pose()` in `v07/fighters.js` | 706 | 446 | Walking, jumping, guarding, reactions and about 20 skills |
| `bot()` in `v08/engine.js` | 78 | 261 | All decisions of the computer player, in one chain where order matters |
| `tick()` in `v07/drills.js` | 129 | 146 | The success rule of every lesson. Long but flat, so it can stay |
| `createFighter()` in `v07/fighters.js` | 1,270 | 131 | Body, materials, cloth, trails, and `pose()` itself |
| `player()` in `v08/engine.js` | 105 | 107 | Stun, dodge, guard, bow, strikes and movement |
| `draw()` in `v08/world.js` | 129 | 99 | Camera, fighters, effects and light |
| `build()` in `v07/people.js` | 539 | 71 | Face, eyes, brows, beard, crown and expressions |
| `makeWorld()` in `v08/world.js` | 1,569 | 9 | One closure around effects, celebrations, camera and portraits |

Each step is one pull request that only moves code.

| | Split | Into | Proof that nothing changed | After |
| --- | --- | --- | --- | --- |
| **5** | A picture check, before any drawing code moves | A tool like `tools/same.cjs` that compares every joint and vertex of all fighters in all moves with main | It notices one joint moved by a millimetre | – |
| **6** | `v07/people.js` | Head and expressions, hair and beards, clothes | Step 5 | 5 |
| **7** | `v07/fighters.js` | The body, the general pose, and one function per skill, found by its ID | Step 5 | 5 |
| **8** | `v08/engine.js` | The computer player in its own file, then `technique()` as one function per skill | `tools/same.cjs` | – |
| **9** | `v08/main.js` | Sounds, controls, the match loop and the display | `test/hud082.cjs`, `test/defense05.cjs`, `test/tour06.cjs` | – |
| **10** | `v08/world.js` | Celebrations and portraits, then effects | Step 5, and looking at every celebration | 5 |
| **11** | `takeSnapshot()` in `v08/main.js` | One check each for players, arrows, traps and effects | New tests with broken snapshots, written before the split. This guards against a manipulated host | 9 |
| **12** | `profile()` in `deploy/profiles.py`, `duel()` in `deploy/rooms.py` | One function per request, and pairing apart from passing messages on | `test/profile08.py`, `test/directory084.py`, `test/reconnect082.py` | – |

Before you start:

- **Steps 6, 7 and 10** clash with work on new fighters or animations. Do not run them at the same time.
- **Steps 6, 7 and 8** affect the fighter studio, which cuts six files out of the page by name. New files need the mark that `v08/pack.py` gives to `v08/moves.js`. `node test/cast094.cjs` notices when it is missing.
- **Steps 9 and 12** move code around lines that the hosted game adds to `v08/main.js`, `v08/lobby.js`, `v08/online.js`, `v08/team.js`, `v08/reconnect.js`, the relay, `docs/architecture.md` and `docs/player-guide.md`. Try the merge with those additions first, or the next update on the server stops.
- **Cups** build on the files of steps 8, 9 and 12 and are easier afterwards.

## Smaller improvements

- `v08/pack.py` changes the title screen with text replacements on an old template. Write the final HTML into `deploy/template.html` once. The built page must stay the same byte for byte.
- Many browser tests build their own stand-in for a connection and start their own page. Move them to one shared helper whenever a test is touched anyway.

## Not worth doing

- **Renaming `v06/`, `v07/` and `v08/`.** It would clash with all open work and break links.
- **Deleting the old engines** in `v04/`, `v05/` and `v07/`. Tests compare fights with them.
- **Splitting the arenas.** Each is one scene from top to bottom.
- **A framework, TypeScript or a formatter.** The game is one offline page without a build chain, and some tests depend on the exact text of the code.
