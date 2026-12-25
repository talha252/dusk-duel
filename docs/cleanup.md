# Cleanup plan

[Roadmap](roadmap.md) · [Contribute](../CONTRIBUTING.md) · [How the game works](architecture.md) · [Edit map](../AGENTS.md)

A look back at 25 December 2026, a check of the code, and a plan for splitting what holds too much. Measured on v0.12.0 (`1e63bd6`). **Nothing on this page is done yet, and none of it changes how the game plays.**

## In short

1. **Fix how changes meet before splitting files.** Just over half of the day's conflicts came from numbers and a generated page, not from code.
2. **Five files are worth splitting:** `v07/fighters.js`, `v07/people.js`, `v08/engine.js`, `v08/world.js` and `v08/main.js`. Most of the rest is fine.
3. **Wait for ranked duels** ([pull request 47](https://github.com/talha252/dusk-duel/pull/47)) before touching the engine, `v08/main.js`, `v08/world.js` or the relay.

## Looking back

Pull requests 33 to 45 all reached main within two and a half hours, from many threads at once.

**What went well.** GitHub's checks passed on every run that day, so nothing that failed a test reached main. `tools/same.cjs` showed that visual work left the fights alone. Merging in a fixed order, with one thread in charge, worked.

**What went wrong.** Replaying the 26 merges since pull request 33 shows 7 with conflicts, in 36 files altogether:

| Conflict in | Files | Cause |
| --- | --- | --- |
| Only a version, a protocol number or a count of fighters | 13 | The same number is written in many places |
| `work/v08/index.html` | 6 | The built page is committed, so any two changes to the game can meet there |
| Other text in the guides | 9 | Every change edits the same tables, above all in the roadmap |
| Real code | 8 | Two threads changed the same lines. Seven of the eight are fighter drawing, lessons and victories |

The worst merge, aimed bow shots with Sanjar, had 15 conflicting files. One test alone conflicted in eleven places that differed only in 14 and 15. It goes on: pull requests 46 and 47 already conflict in seven files, all of them guides, the version and the built page.

**Version numbers.** Each thread picked its own, so they collided:

- Pull request 33 said v0.10.3, but the server had already given that number to another release. It came out inside v0.10.4.
- Sanjar was v0.10.6, then v0.10.7, and came out as v0.10.8, because other work took each number first.
- v0.11.0 never came out. Its steps shipped as v0.10.2 and v0.10.4, while the bow took the planned name v0.12.0.

## First: stop the conflicts

| | Change | Why | Size | When |
| --- | --- | --- | --- | --- |
| **1** | Tests read the protocol number from `deploy/reconnect.py`, and `v08/pack.py` puts it into the page. No test or script repeats it. | 24 places in the tests repeat it today. A new protocol becomes a change of one line. | Small | After 47, which moves to protocol 16 |
| **2** | A pull request no longer changes the version. Whoever merges sets the number, the release history and the "New in" line of the README once, in one release commit. | Removes the collisions, and most conflicts in the guides. | Small, a rule in [AGENTS.md](../AGENTS.md) | After 46 and 47 |
| **3** | Guides stop counting fighters. "Every fighter" instead of "all eleven fighters". | A new fighter changed 38 files, among them 8 guides. | Small | With 2 |
| **4** | Stop committing `work/v08/index.html`. `tools/check.py` builds it first, and the server builds its own already. | Removes the most frequent conflict. | Medium | **The server's merge step has to change first.** A trial showed that deleting the file otherwise blocks the next update |

Until 4 is done, keep today's rule: whoever merges second rebuilds the page and never resolves it by hand.

## Then: split what holds too much

"Paths" counts the decisions in a function: every `if`, loop, `?:`, `&&` and `||`. Above 20 a function is hard to follow. Of 2,453 functions, 65 are above 20 and 20 are above 40. That count includes the scripts of the admin panel.

| Function | Lines | Paths | What is mixed |
| --- | --- | --- | --- |
| `pose()` in `v07/fighters.js` | 706 | 446 | Walking, jumping, guarding, reactions and about 20 skills |
| `bot()` in `v08/engine.js` | 78 | 261 | All decisions of the computer player, in one chain where order matters |
| `tick()` in `v07/drills.js` | 129 | 146 | The success rule of every lesson |
| `createFighter()` in `v07/fighters.js` | 1,270 | 131 | Building the body, materials, cloth, trails, and `pose()` itself |
| `player()` in `v08/engine.js` | 105 | 107 | Stun, dodge, guard, bow, strikes and movement |
| `draw()` in `v08/world.js` | 129 | 99 | Camera, fighters, effects and light |
| `build()` in `v07/people.js` | 539 | 71 | Face, eyes, brows, beard, crown and expressions |
| `makeWorld()` in `v08/world.js` | 1,569 | 9 | One closure around effects, celebrations, camera and portraits |

### The order

Each step is one pull request that only moves code.

| | Split | Into | Proof that nothing changed | Waits for |
| --- | --- | --- | --- | --- |
| **5** | A picture check, before any drawing code moves | A tool like `tools/same.cjs` that compares every joint and every vertex of all fighters in all moves with main. Today `same.cjs` compares fights, not poses | It must notice one joint moved by a millimetre | Nothing |
| **6** | `v07/people.js` | Head and expressions, hair and beards, clothes | Step 5 | 5 |
| **7** | `v07/fighters.js` | The body, the general pose, and one small function per skill, found by the skill's ID instead of a chain of `if` | Step 5 | 5. No new fighter or animation work at the same time |
| **8** | `v08/engine.js` | The computer player in a file of its own. Then `technique()` as one function per skill | `node tools/same.cjs --base origin/main` compares every step of 158 fights and previews | 47 |
| **9** | `v08/main.js` | Sounds, controls, the match loop, and the display. The three copies of the code for rising words in `frame()` become one | `test/hud082.cjs`, `test/defense05.cjs`, `test/tour06.cjs` | 47 |
| **10** | `v08/world.js` | Celebrations and portraits first, since they need little from the rest. Then the effects | Step 5, and looking at every celebration | 5 and 47 |
| **11** | `takeSnapshot()` in `v08/main.js` | One check each for players, arrows, traps and effects. Six lines in the file are longer than 300 characters | New tests with broken snapshots, written **before** the split. This is the guard against a manipulated host | 9 |
| **12** | `profile()` in `deploy/profiles.py`, `duel()` in `deploy/rooms.py` | One function per request, and pairing apart from passing messages on | `test/profile08.py`, `test/directory084.py`, `test/reconnect082.py` | 47 |

**Care with 9 and 12.** The hosted game adds lines of its own to `v08/main.js`, `v08/lobby.js`, `v08/online.js`, `v08/team.js`, `v08/reconnect.js` and the relay. Moving code around those lines blocks the next update on the server. Try the merge with the admin additions before merging such a pull request.

**Care with 6, 7 and 8.** The fighter studio cuts six files out of the page by name. New files need the mark that `v08/pack.py` already gives to `v08/moves.js` and its neighbours. `node test/cast094.cjs` notices when it is missing.

## Smaller smells

| Finding | Worth it? |
| --- | --- |
| `v08/pack.py` changes the title screen with 20 text replacements on an old template. The result is hard to picture. | **Yes**, after 46. Write the final HTML into `deploy/template.html` once. The built page must stay byte for byte the same |
| Nine browser tests each build their own stand-in for a connection, and 19 start their own page. | **Yes, bit by bit.** One shared helper, used whenever a test is touched anyway |
| One skill is spread over many files. `horon` appears in nine. | **Partly.** Steps 7 and 8 gather the drawing and the rules. `node test/roster093.cjs` already lists what a new skill lacks |
| `v08/main.js` keeps about 50 variables that every file can change. | **Partly.** Step 9 moves some along with their code. Do not rewrite the state of a match as a whole |
| The check in `tick()` of the lessons is one long `switch`. | **Later.** It is long but flat, and each case stands alone |

## Not worth doing

- **Renaming `v06/`, `v07/` and `v08/`.** The names confuse, but a rename would clash with all open work and break links. The edit map already explains them.
- **Deleting the old engines** in `v04/`, `v05/` and `v07/`. Tests compare fights with them.
- **Splitting the arenas.** Long, but each is one scene from top to bottom.
- **A framework, TypeScript or a formatter.** The game is one offline page without a build chain, and some tests depend on the exact text of the code.
- **Reaching a number.** Split a function when it stands in the way, not because a table says 21.

## Which work goes first

| Work under way | What should wait for it |
| --- | --- |
| [46, the feedback link](https://github.com/talha252/dusk-duel/pull/46) | 2, 3 and the title screen in `v08/pack.py` |
| [47, ranked duels](https://github.com/talha252/dusk-duel/pull/47) | 1, 2, 3, 8, 9, 10 and 12 |
| New fighters or animations | Not at the same time as 6, 7 or 10 |
| Cups | Better after 8, 9 and 12, because cups build on the same files |

Only step 5, and then 6 and 7, can start now without getting in anyone's way.
