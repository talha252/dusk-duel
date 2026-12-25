# Dusk Duel

A third-person sword and bow dueling game that runs in the browser. Eleven fighters, eleven arenas, solo or online.

[**Play online**](https://duel.021c3e6c.nip.io/) · [Player guide](docs/player-guide.md) · [Changelog](CHANGELOG.md) · [Roadmap](docs/roadmap.md) · [Contributing](CONTRIBUTING.md)

[![Ten of the fighters with their own weapons at Bosphorus Fortress](docs/fighters.jpg)](docs/player-guide.md#fighters)

## Features

- **Fighters** with their own weapon, three skills, a counter and a finisher
- **Duels** against the computer or a friend, and 2v2 **Team Duel** alone, in co-op or with four players
- **World Tour** and **Survival** for solo runs
- **Ranked duels** with a rating and a leaderboard
- **Career** with skill ranks, equipment and a market for coins earned by playing
- **Tutorial** with a lesson for every move
- Keyboard, mouse and touch controls. Solo play works offline

## Play

Open the [online game](https://duel.021c3e6c.nip.io/) and press **Play**. It finds a rival, or starts a fight against the computer if nobody is waiting. Win two rounds to win the match. You need no account, except for ranked duels and for [saving across devices](docs/player-guide.md#saves-and-devices).

To play solo offline, open [the game file](https://github.com/talha252/dusk-duel/blob/main/work/v08/index.html), choose **Download raw file** and open it in a browser.

### Controls

| Action | Keyboard or mouse | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Left stick |
| Strike | J or left click | Strike |
| Draw and fire | Hold K or the right mouse button, then release | Hold Bow, then release |
| Block | Hold F, L or the middle mouse button | Hold Guard |
| Dodge | Shift | Dodge |
| Jump | Space | Jump |
| Use a skill | Q, E, R or 1, 2, 3 | Skill icons from left to right |
| Switch target in 2v2 | T, Tab or click an enemy health bar | Target or tap an enemy health bar |
| Pause | Esc | Pause |
| Toggle sound | M | Pause → Mute sound or Enable sound |

## Development

You need Python 3.12 and Node.js 24. The core checks need no packages.

```sh
python3 v08/pack.py deploy/template.html work/v08/index.html   # build the page
python3 tools/check.py                                         # run the core checks
```

| Document | Content |
| --- | --- |
| [Contributing](CONTRIBUTING.md) | Setup, tests and pull requests |
| [Source map](AGENTS.md) | Which file to edit and which test to run |
| [Architecture](docs/architecture.md) | How the engine, rendering and network work |
| [Balance and testing](docs/balance.md) | Test tools, balance lab and measured results |
| [Self-hosting](docs/self-hosting.md) | Running your own server |

## License

Code and documentation text are under the [MIT License](LICENSE). Artwork and game assets are reserved, including those embedded in the HTML. Read the [asset terms](ASSETS.md) and [third-party notices](THIRD_PARTY.md) before redistributing a build.
