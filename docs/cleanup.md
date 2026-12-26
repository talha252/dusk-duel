# Code cleanup

The plan for reducing conflicts between changes and splitting files that hold too much. None of it changes how the game plays. The numbers were measured on 25 December 2026 on v0.16.0.

## Done

- The source moved from `v06/`, `v07/` and `v08/` into [folders by topic](../AGENTS.md#source-and-generated-files), and tests find a file by its name.
- A pull request no longer changes the version or the changelog. The [release commit](../CONTRIBUTING.md#release) does.
- The protocol number has one place, and tests no longer repeat it or the number of fighters.
- The title screen is finished HTML in `src/template.html`. `tools/pack.py` used to change an old one with 20 text replacements.
- `tools/looks.cjs` compares every picture of the game with another commit. It proves that a move of drawing code changed nothing.
- These files were split:

| File | Lines, before and after | Moved into |
| --- | --- | --- |
| `src/main.js` | 893 → 310 | Four files in `src/match/`, `src/scene/sounds.js` |
| `src/combat/engine.js` | 867 → 730 | `src/combat/bot.js`, and `src/combat/techniques.js` with one function per skill |
| `src/scene/world.js` | 1,695 → 271 | `src/scene/shapes.js`, `src/scene/effects.js`, `src/scene/honours.js`, `src/scene/portraits.js` |
| `src/fighters/people.js` | 1,118 → 173 | `src/fighters/heads.js`, `src/fighters/hair.js`, `src/fighters/clothes.js` |
| `src/fighters/fighters.js` | 1,339 → 837 | `src/fighters/poses.js` with one function per skill, `src/fighters/costume.js`, `src/fighters/cloth.js`, `src/fighters/trails.js` |

`takeSnapshot()` in `src/match/snapshots.js` now has one check each for players, arrows, traps and effects. `test/snapshots180.cjs` feeds them broken snapshots, which guards against a manipulated host.

## Waits for the server

The hosted game adds lines of its own to some files. Git follows a file that moves, but not lines that move into another file. These steps would stop the next update on the server, so its side has to change first.

| | Change | Waits for |
| --- | --- | --- |
| **4** | Stop committing `dist/index.html`. It caused 18 file conflicts, more than any other file, and takes 11 MB of the 17 MB of history. `tools/check.py` and the server build it | The server's backup, which would otherwise store the whole page as an addition of its own. Also a new place for the offline download that the README links to, such as a GitHub release |
| **5** | `joining.js` with `pair()` to `checkReady()`, 190 lines of `src/main.js` | The hosted game's additions there, which move into the public game first |
| **6** | `faces.js` with the data in `FACES` from `src/fighters/people.js` | A test of the admin panel, which reads `FACES` from `people.js` |
| **13** | `profile()` in `deploy/profiles.py` and `duel()` in `deploy/rooms.py`: one function per request, and pairing apart from passing messages on. `test/profile08.py`, `test/directory084.py` and `test/reconnect082.py` prove it | The hosted game's additions in `duel()`, and the pull request that lets the server keep XP and purchases |

Until 4 is done, whoever merges second rebuilds the page and never resolves it by hand.

## When you split a file

- All files share one scope, and `tools/pack.py` joins them in a fixed order. A file can be cut between two functions without changing a line. A cut inside a function hands the new part what it uses, as `makeCloth()` in `src/fighters/cloth.js` shows.
- Check it with `node tools/same.cjs --base main` and `node tools/looks.cjs --base main`.
- The fighter studio in the admin panel cuts six files out of the page by name. A new file of the fighters goes into `helpers` in `tools/pack.py` and follows the file it came from. `node test/cast094.cjs` notices when one is missing.
- The server decides ranked duels with the engine's files, which `deploy/judge.py` names. Add a new one to `PARTS` there. `python3 test/ranked130.py` notices when one is missing.
- Many browser tests build their own stand-in for a connection and start their own page. Move them to one shared helper whenever a test is touched anyway.

## Not worth doing

- **Deleting the old engines** in `test/engines/`. Tests compare fights with them.
- **Splitting the arenas, `src/fighters/goods.js` or `src/combat/roster.js`.** Each arena is one scene from top to bottom, and the other two are lists.
- **Splitting the general part of `pose()`** in `src/fighters/fighters.js` further. Walking, jumping, guarding and reactions add to each other in a fixed order.
- **A framework, TypeScript or a formatter.** The game is one offline page without a build chain, and some tests depend on the exact text of the code.
