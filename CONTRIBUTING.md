# Contributing

Pick a topic from the [roadmap](docs/roadmap.md) or open an issue. The [source map](AGENTS.md) names the files and tests for each area, and [Architecture](docs/architecture.md) explains how they work together.

## Setup

You need Python 3.12 and Node.js 24. Build the page and run the core checks from the repository root:

```sh
python3 tools/pack.py
python3 tools/check.py
```

Run `python3 tools/pack.py` and open `dist/index.html` in a browser to play solo. For multiplayer and accounts, start the [local HTTPS server](docs/self-hosting.md#play-locally).

The full suite needs a few packages. On Windows, use `py -3.12 -m venv .venv` and `.venv\Scripts\python.exe`.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt ruff
npm ci --prefix test
.venv/bin/python tools/check.py --full --lint
```

## Make a change

1. Work on a branch.
2. Edit the source, never the built page. See [source and generated files](AGENTS.md#source-and-generated-files).
3. Build the page with `python3 tools/pack.py`. Git ignores it.
4. Run the checks below and update the documents that your change affects.
5. Open a pull request. Leave the version in `tools/pack.py` and the [changelog](CHANGELOG.md) alone, because two changes at once would collide there. Whoever merges [sets both](#release).

## Test

| Change | Run |
| --- | --- |
| Any | `python3 tools/check.py` |
| One area of the game | The test named in the [edit map](AGENTS.md#edit-map) |
| Controls, menus, online play or accounts | `.venv/bin/python tools/check.py --full` |
| Moved or tidied code | `node tools/same.cjs --base main`, and for drawing code `node tools/looks.cjs --base main` |
| Balance | `node tools/lab.cjs --base main`, see [Balance and testing](docs/balance.md) |

- Each test explains its purpose at the top of the file. The number in its name is the version it was written for.
- The full suite opens local WebSocket and WebRTC connections. It needs no public server or account.
- `test/bowplan.cjs` and `test/balance05.cjs` print reports and are not part of the suite.
- `--lint` runs ESLint and Ruff. There is no formatter, because some tests depend on the exact text of the code. Mark an intended exception on its line with a short reason.

### Move code without changing play

`node tools/same.cjs --base main` replays every pairing in both seats, eight team fights and every move preview, once with the files of `main` and once with yours. It compares each step and names the first difference.

`node tools/looks.cjs --base main` does the same for pictures. It draws every fighter in all moves, faces, looks and celebrations, every effect, arena and portrait, and compares each corner, colour, position and light. Both need `git fetch` first and `--base origin/main` if your `main` is old. Neither can say whether a change you want looks good, so check that by eye.

### Check in a browser

The multiplayer tests simulate rendering and cannot tell how a fight looks. Use a physical phone for touch, camera and layout changes if you can, and say in the pull request whether the device was emulated.

| Change | What to try |
| --- | --- |
| Animation | Windup, contact and recovery from both sides. Hits, blocks, parries and misses must look different |
| Victories | Every fighter in **Fighters & moves → Victory**, a 2v2 win with one teammate down, a draw and a rematch |
| Introductions | The film on a wide and on a tall screen. Nobody leaves the picture, and every line can be read in time |
| Graphics or sound | Both spawn directions, the edge of the arena, WebGL and software rendering, reduced motion and mute |
| Touch | Both orientations, fullscreen, rapid strikes and target switching with a steady camera |
| Team Duel | All three setups, swapped seats, a fallen teammate, and the score and winner on each device |
| Online | A World Tour that goes to a third round, a rematch, pause, a short dropout, a 15-second timeout and **Leave duel** |
| Lobby | Public 1v1 and 2v2 rooms without a link. Private matches must stay out of the lists and totals |
| Career | Disposable profiles. XP once per result, both upgrade rules, save conflicts and signing out |
| Tutorial | A timed drill at both speeds, a reload, keyboard and touch, and **How to play** during a pause |
| Solo | A lost and repeated World Tour stop, all five stops, and health recovery in Survival |

## Submit a pull request

Describe the effect on players, how to reproduce it, what you checked and what you could not check. For combat, name the lineup, seats, starting distance, upgrade rules and inputs. Add a clip for motion changes. If players will notice the change, write the lines for the changelog into the description. Leave out invitations, credentials, account details and private server settings.

[GitHub Actions](.github/workflows/checks.yml) runs the full suite and both linters on every pull request.

## Release

1. Merge the pull requests of the version. Then set the version in `tools/pack.py` once, add it to the [changelog](CHANGELOG.md) with the lines from their descriptions, both in one release commit. A single pull request can carry that commit as its last one, right before the merge.
2. Run the full suite. Merging does not change the live game.
3. The server tests the new version and puts it on a separate test address. Play a duel and a rematch there on two phones, joining through a private link.
4. The owner publishes it. The server installs it once nobody is playing, after a backup, and returns to the previous version if its checks fail. Changes to documents only need no publishing.
5. Check the version on the live title screen.

## License

Contributions follow the [code license](LICENSE), [asset terms](ASSETS.md) and [third-party notices](THIRD_PARTY.md).
