# Code cleanup

The plan for reducing conflicts between changes and splitting files that hold too much. None of it changes how the game plays. Measured on 25 December 2026 on v0.16.0.

**Done:** the source moved from `v06/`, `v07/` and `v08/` into [folders by topic](../AGENTS.md#source-and-generated-files), and tests find a file by its name. `src/main.js` went from 893 to 310 lines.

## What the Git history shows

172 commits in three days, 81 of them merges. 17 merges had conflicts.

**The built page is the largest burden.** It caused 18 file conflicts, more than any other file. Its stored versions take 11 MB of the 17 MB that the history holds.

**Version numbers come next.** The script that holds the number conflicted in 5 merges.

**Four source files keep growing.** The fifth holds the longest function.

| File | Lines, first and now | Changes | Conflicts | What made it grow |
| --- | --- | --- | --- | --- |
| `src/main.js` | 579 → 902 | 33 | 1 | Every feature adds its buttons, messages and sounds here |
| `src/scene/world.js` | 1,122 → 1,695 | 14 | 3 | Effects per skill and celebrations per fighter |
| `src/fighters/people.js` | 688 → 1,056 | 11 | 3 | Hair, beards and faces per fighter. 40% of its 143 KB is face data |
| `src/combat/engine.js` | 777 → 867 | 17 | 1 | Skills and bot rules, even after the fighters got a file of their own |
| `src/fighters/fighters.js` | 1,271 → 1,339 | 15 | 1 | Steady, but `pose()` alone has 709 lines |

`src/fighters/goods.js` (70 KB) and `src/combat/roster.js` also grow, but they are lists. Long lists are easy to follow and can stay.

## Fewer conflicts

| | Change | Size | Waits for |
| --- | --- | --- | --- |
| **1** | Tests read the protocol number from `deploy/reconnect.py`, and `tools/pack.py` puts it into the page. Tests repeat it in many places | Small | – |
| **2** | A pull request no longer changes the version. Whoever merges sets the number and the [changelog](../CHANGELOG.md) once, in one release commit | Small, a rule | – |
| **3** | Tests stop repeating the number of fighters | Small | – |
| **4** | Stop committing `dist/index.html`. `tools/check.py` and the server build it | Medium | An updater that accepts the deletion, and a new place for the offline download that the README links to, such as a GitHub release |

Until 4 is done, whoever merges second rebuilds the page and never resolves it by hand.

## Smaller files

"Paths" counts the decisions in a function. Above 20 a function is hard to follow.

| Function | Lines | Paths | What is mixed |
| --- | --- | --- | --- |
| `pose()` in `src/fighters/fighters.js` | 709 | 480 | Walking, jumping, guarding, reactions and about 20 skills |
| `bot()` in `src/combat/engine.js` | 78 | 277 | All decisions of the computer player, in one chain where order matters |
| `head()` in `src/fighters/people.js` | 557 | 267 | Face, eyes, brows, beard, hair and expressions |
| `emit()` in `src/scene/world.js` | 72 | 113 | What every event of the engine starts on screen |
| `player()` in `src/combat/engine.js` | 105 | 108 | Stun, dodge, guard, bow, strikes and movement |
| `draw()` in `src/scene/world.js` | 130 | 101 | Camera, fighters, effects and light |
| `takeSnapshot()` in `src/match/snapshots.js` | 26 | 97 | Checks of everything a host sends |
| `makeWorld()` in `src/scene/world.js` | 1,693 | – | One closure around effects, celebrations, camera and portraits |

Each step is one pull request that only moves code, smallest risk first.

### Cuts between functions

All files share one scope, and `tools/pack.py` joins them in a fixed order. A file can therefore be cut between two functions without changing a line. **Proof:** the built page stays the same apart from the lines that name the files.

| | Split | Into |
| --- | --- | --- |
| **5** | `src/main.js` | Half done: sounds, controls, snapshots and the match loop have files of their own. 310 lines stay. `joining.js` (`pair()` to `checkReady()`, 190 lines) can follow once the hosted game no longer adds lines there, so its hooks have to move into the public game first |
| **6** | `src/fighters/people.js` | `faces.js` with the data in `FACES` |

### Cuts inside a function

These functions share variables with everything around them, so the new parts have to receive what they use. That needs a stronger check.

| | Split | Into | Proof that nothing changed | After |
| --- | --- | --- | --- | --- |
| **7** | A picture check, before any drawing code moves | A tool like `tools/same.cjs` that compares every joint and vertex of all fighters in all moves with main | It notices one joint moved by a millimetre | – |
| **8** | `makeWorld()` | `honours.js` (celebrations, 280 lines) first, then `effects.js` (contacts, skills, finishers), then `portraits.js`. Camera and `draw()` stay | Step 7, and looking at every celebration | 7 |
| **9** | `createPerson()` | `heads.js` with expressions, `hair.js` with beards, `clothes.js` | Step 7 | 6, 7 |
| **10** | `createFighter()` | The body, the general pose, and one function per skill, found by its ID | Step 7 | 7 |
| **11** | `createDuel()` | `bot.js` first, then `technique()` as one function per skill | `tools/same.cjs` | – |
| **12** | `takeSnapshot()` | One check each for players, arrows, traps and effects | New tests with broken snapshots, written before the split. This guards against a manipulated host | 5 |
| **13** | `profile()` in `deploy/profiles.py`, `duel()` in `deploy/rooms.py` | One function per request, and pairing apart from passing messages on | `test/profile08.py`, `test/directory084.py`, `test/reconnect082.py` | – |

**Suggested order:** 2 first, because the version number touches nearly every change. Then 11, 7 and 8. The rest can wait until someone works on that part anyway.

Before you start:

- **Steps 6 and 8 to 10** clash with work on new fighters or animations. Do not run them at the same time.
- **Steps 6 and 9 to 11** affect the fighter studio, which cuts six files out of the page by name. New files need the mark that `tools/pack.py` gives to `moves`, and must follow the file they came from. `node test/cast094.cjs` notices when one is missing. A test of the admin panel reads `FACES` from `people.js`.
- **Steps 5, 12 and 13** move code around lines that the hosted game adds to `src/main.js`, four files in `src/online/`, the relay, `docs/architecture.md` and `docs/player-guide.md`. Git follows a file that moves, but not lines that move into another file, so leave the lines around those additions where they are. Try the merge first, or the next update on the server stops.
- **Cups** build on the files of steps 5, 11 and 13 and are easier afterwards.

## Smaller improvements

- `tools/pack.py` changes the title screen with text replacements on an old template. Write the final HTML into `src/template.html` once. The built page must stay the same byte for byte.
- Many browser tests build their own stand-in for a connection and start their own page. Move them to one shared helper whenever a test is touched anyway.

## Not worth doing

- **Deleting the old engines** in `test/engines/`. Tests compare fights with them.
- **Splitting the arenas, `src/fighters/goods.js` or `src/combat/roster.js`.** Each arena is one scene from top to bottom, and the other two are lists.
- **A framework, TypeScript or a formatter.** The game is one offline page without a build chain, and some tests depend on the exact text of the code.
