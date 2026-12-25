# Contributing to Dusk Duel

Start with the [roadmap](docs/roadmap.md) to pick an improvement. Use the [source map](AGENTS.md) to locate the files and the [architecture guide](docs/architecture.md) to follow a move through the game. Work on a branch.

## Fast local loop

Use Python 3.12 and Node.js 24 from the repository root. No extra packages are needed for the core checks.

1. Run `python3 tools/check.py` before editing. It verifies local documentation paths, packed pages, license notices and core gameplay.
2. Edit the source. [Source and generated files](AGENTS.md#source-and-generated-files) explains the folders.
3. Build the page and repeat the checks.

```sh
python3 v08/pack.py deploy/template.html work/v08/index.html
python3 tools/check.py
```

Open `work/v08/index.html` in a browser to play solo or study a move offline. Use the [local HTTPS guide](docs/self-hosting.md#play-locally) to test multiplayer or profile sync by hand.

## Full suite

Run the full suite for controls, menus, online play and account changes, and before release. On macOS and Linux, the first three commands create an isolated Python environment and install test dependencies. Repeat the last command after each change.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm ci --prefix test
.venv/bin/python tools/check.py --full
```

On Windows, use `py -3.12 -m venv .venv` and replace `.venv/bin/python` with `.venv\Scripts\python.exe`. Tests simulate browser controls and open local WebSocket and WebRTC connections. They need no public room, GitHub login or certificate.

**Lint.** Add `--lint` to look for mistakes with ESLint and Ruff, such as a name that nobody declared or code that nothing uses. ESLint comes with the test dependencies. Ruff needs `.venv/bin/python -m pip install ruff`. There are no style rules and no formatter, because the older engines and `test/oldrules.cjs` depend on the exact text of the code. Mark an intended exception on its line with a short reason.

## Pick a focused test

| Command | Coverage |
| --- | --- |
| `node test/victory083.cjs` | [Victory animations](docs/victories.md) for all eleven fighters |
| `node test/market103.cjs` | [Market](docs/architecture.md#market): every one of the goods on two fighters, coins, saves and looks sent between players. Needs the test dependencies |
| `node test/teamcombat08.cjs` | All skills in teams, loadouts, targeting, knockouts, bots and neutral duel parity against v0.7 |
| `node test/cards087.cjs` | Card attributes against every move in the engine. Prints new rows after a balance change. |
| `node test/training08.cjs` | Training dummy: damage per move, combos, burns, graph and log limits |
| `node test/roster093.cjs` | Every fighter and skill is complete: fields, icon, lesson, handbook text, pose, test sliders, a skill that does something, and the fighter count of the relay |
| `python3 test/ranked130.py` | [Ranked duels](docs/architecture.md#ranked-duels): who may play, what counts, leaving, disputes, ratings and deleted accounts |
| `python3 test/guests100.py` | What a character file from the admin panel may contain, and the number its fighter gets |
| `node test/same093.cjs` | The [comparison tool](#move-code-without-changing-play) notices one point of health, one point of damage and a changed name |
| `node test/lint.cjs` | ESLint on the built v0.8 page as one script, and on every test and tool, after npm installation |
| `node test/lab091.cjs` | Changed values and their limits, exact replays, what the dummy does, and the balance lab with a player that learns |
| `node test/progress08.cjs` | Career screens, experience, rank thresholds, paths and gear |
| `node test/saves083.cjs` | Account saves through lost requests, lost answers, closed tabs and conflicts |
| `.venv/bin/python test/profile08.py` | Account and profile requests against disposable storage |
| `.venv/bin/python test/teamnet08.py` | Team lobby rules, relay and seat ownership |
| `.venv/bin/python test/check05.py teamlobby08.cjs` | Bundled team UI, online play and synchronization |
| `.venv/bin/python test/directory084.py` | Public and private rooms, simultaneous joins, reconnects, rematches and seven-day totals |
| `.venv/bin/python test/check05.py lobby084.cjs` | Public lobby, live stats and hosting without a connection, with the bundled client and a local relay |
| `.venv/bin/python test/usage086.py` | Fighter statistics on the relay: validation, sums, limits, restarts and what is never stored |
| `.venv/bin/python test/matchlog160.py` | Match records on the relay: shapes, limits, accounts, replacement and age |
| `.venv/bin/python test/check05.py usage086.cjs` | Reports from hosts, guests and solo players against the pressed keys and the combat log, the notice, the switch and Live stats |
| `node test/drills07.cjs` | Lesson objectives and demonstration inputs in the core suite |
| `node test/tutorial07.cjs` | Packed tutorial, quick reference, progress, pause and solo modes after rebuilding and installing test dependencies |
| `node test/first096.cjs` | The first lesson as a new player meets it: the offer, three steps with key presses, skipping, leaving and returning players |
| `node test/modes06.cjs` | Solo progression, health carry-over, arena routes and animated geometry |
| `.venv/bin/python test/check05.py tour06.cjs` | Two-client World Tour, arena agreement, draws and rematches |
| `.venv/bin/python test/check05.py --all` | Duel and team suites against loopback relays |
| `node test/engine05.cjs` | Skills, damage, arrows by distance, both seats, knockout, timeout and bots |
| `node test/combos05.cjs` | Chaining, stamina and all eleven finishers |
| `node test/bowplan.cjs` | Report on [bow against sword](docs/v0.8.md#bow-against-sword) under the rules of v0.8 and today: arrows in Survival, sword against quick shots and fighter balance. Compares each weapon set with stamina dodges and charge dodges, and shots aimed by the game with shots aimed by hand. Use `400 300` for the full comparison. Not part of the suite. |
| `node test/aim120.cjs` | Shots aimed by hand: angle, limits and both seats in the engine, then the drag by finger and mouse on the packed page. Needs the test dependencies |
| `node test/timing05.cjs` | Dodge buffer, stun, breaker timing, recovery and counters |
| `node test/combat05.cjs` | Slot-order regression, feints, reactions and previews |
| `node test/poses05.cjs --render` | Weapon reach, foot planting and review boards in `tmp/` after npm installation |
| `node test/intro105.cjs` | Every [introduction](docs/architecture.md#introductions) shows all skills, the counter, the finisher and the victory, and its player starts, pauses, ends and closes |
| `node test/picks082.cjs` and `node test/hud082.cjs` | Team-to-solo selections, Dodge prompts, faded buttons, combat cues, fighter cards and the test tools |
| `node test/delay084.cjs` | Delayed guests get the result they pressed for, across swords, arrows, traps and both seats |
| `node test/latency082.cjs` | Equal results for equally fast hosts and guests in the packed game with simulated delay and jitter |
| `.venv/bin/python test/reconnect082.py` | Private tickets, multiple missing seats, stalled lines, floods, timeout, replacement and leave |
| `.venv/bin/python test/check05.py direct05.cjs` | WebRTC upgrade, relay fallback, rematch and disconnect |
| `.venv/bin/python test/check05.py defense05.cjs` | Keyboard and touch defense, feints and mirrored outcomes |

Test filenames keep their original version suffixes. Check the imports to identify the client under test. Multiplayer tests simulate rendering, so they cannot verify how a fight looks.

## Review gameplay changes

Check the affected rows in a browser. For touch, camera or layout changes, include a physical phone when available. Record the browser, screen size and whether the device was emulated.

| Change | What to try |
| --- | --- |
| Animation | Watch windup, contact and recovery from both sides. Distinguish hits, blocks, parries and misses. |
| [Victories](docs/victories.md) | Preview all eleven in **Fighters & moves → Victory**. Win a 2v2 match with one teammate down. Check both winners appear. Try a draw, an intermediate round and a rematch. |
| Introductions | Watch the film of the fighter you changed, on a wide and on a tall screen. Check that nobody leaves the picture and that every line can be read in time. |
| Graphics or sound | Rotate all eleven previews. Check both spawn directions and the edge of the arena. Compare WebGL and software rendering. Try reduced motion and mute. |
| Touch | Rotate between portrait and landscape. Try fullscreen from home and pause. Tap Strike rapidly, switch targets and check that the camera stays steady. |
| Team Duel | Test all three setups. Swap seats, switch targets, lose a teammate and check the score, camera and winner on each device. |
| Online | Split two World Tour rounds and rematch. Verify the neutral venue rotates and Classic stays fixed. Test pause, a brief dropout, a 15-second timeout and **Leave duel**. |
| Duel lobby | Join public 1v1 and 2v2 rooms without links. Watch **Live stats** from another tab through a pause, finish and rematch. Verify private matches stay out of both lists and daily totals. |
| Career | Use disposable profiles and isolated storage. Check XP once per result, none on interruption, owned gear, both upgrade rules, save conflicts and guest restoration after sign-out. |
| Tutorial | Complete a timed drill at both speeds. Reload to check progress. Try keyboard and touch. Open **How to play** during pause and resume. |
| Solo | Tour from Japan on to Cappadocia and from Yomra to Türkiye, retry a loss and finish all five stops at full starting health. In Survival check recovery of up to 20 HP and the saved best streak. |

## Move code without changing play

When you move or tidy code, prove that every fight stayed the same.

```sh
node tools/same.cjs --base main
```

It replays all 45 pairings in both seats, eight team fights and every move preview, once with the files of `main` and once with yours. All use fixed random numbers. It compares the whole match after each step and what the menus show, and names the first difference. Tests and tools read the game's files through `tools/source.cjs`, so a file that moves needs one change there.

The [cleanup plan](docs/cleanup.md) lists what to split, in which order, and what to leave alone.

## Balance changes

Start with the [balance lab](docs/development-mode.md#balance-lab). `node tools/lab.cjs --base main` compares your branch with main in every matchup and for several kinds of players. `--players computer` gives a first answer in seconds.

For a release, also run all 28 one-on-one pairings in both seat orders. Compare the first seed with the [v0.7 reference](docs/v0.7.md#balance-results). The larger runs check other match sequences. For all 210 team pairings on both sides, run `node test/teamcombat08.cjs --lineups` and compare with the [team results](docs/v0.8.md#reproducing-the-combat-checks).

```sh
node test/balance05.cjs --guests --duels=1792 --seed=433667183
node test/balance05.cjs --guests --duels=3584 --seed=71653571
node test/balance05.cjs --guests --duels=3584 --seed=94217129
```

Compare both slot orders, wins by matchup, round time and time stunned. Bot win rates help find regressions. Human matches are still needed to judge timing and readability.

## Submit a change

Describe the impact, reproduction steps, checks and gaps. For combat, include the lineup, seats, starting distance, rules and inputs. Include a clip for motion changes when useful. Keep invitations, credentials, private server details and local configuration out of reports. Follow the [code license](LICENSE), [asset terms](ASSETS.md) and [third-party notices](THIRD_PARTY.md).

[GitHub Actions](.github/workflows/checks.yml) runs the full suite and both linters on pushes to main and pull requests. It has read-only repository access and no deployment step.
