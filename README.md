# Dusk Duel

[**Play online**](https://duel.021c3e6c.nip.io/) · [Download v0.7 for solo play](https://github.com/talha252/dusk-duel/raw/refs/heads/main/work/v07/index.html) · [What's new](docs/v0.7.md) · [Agent guide](AGENTS.md) · [Self-hosting](docs/self-hosting.md)

A third-person, one-on-one fighting game in the browser. Pick one of eight fighters, duel a friend across five countries or see how long you can last on one life.

[![Ferit, Merve, Talha, Ahmet Hakan and Enes in the arena](docs/guests.jpg)](docs/v0.7.md)

**New in v0.7** · Merve marks the ground and fires four aimed arrows. Talha can rewind his position and recover health. Enes can turn an attack into a counter or vanish behind his opponent. Ferit sets the ground on fire and heals at his campfire. Ahmet Hakan fights with waves and currents and cannot be sunk. See [the guest fighters and their counters](docs/v0.7.md), or explore all 48 previews in **Fighters & moves**.

## Play

**Start with [Tutorial](docs/v0.7.md#tutorial).** Open it from the main menu in the standalone build. Try 12 fundamentals, then practice the three skills and finisher of any fighter. Watch a demonstration and try the move yourself. Progress stays in your browser. During a match, pause and choose **How to play** to look up a move without leaving the duel.

| Mode | Solo | With a friend |
| --- | --- | --- |
| **Classic Duel** | Practice against a computer rival. Win two rounds to take the match. | The host picks one arena. The first player to win two rounds takes the match. |
| **World Tour** | Face a different rival in each country. Recover fully between stops and retry a lost stop. | Play at the host's home arena, then the guest's. A neutral arena settles a 1–1 tie. |
| **Survival** | Cycle through all seven rivals on one life. Recover up to 20 HP per win and beat your local best streak. | Solo only |

**Invite a friend.** Open the [game](https://duel.021c3e6c.nip.io/), choose **Host duel** or **World Tour → With a friend**, and pick an arena and fighter. Select **Create match link** and send the single-use link privately. Keep your tab open. Your friend selects **Join match** and a different fighter. In World Tour they also pick a different home arena. Both players select **Ready to fight**.

**Play offline.** Open the [standalone HTML](https://github.com/talha252/dusk-duel/raw/refs/heads/main/work/v07/index.html) in a browser after saving it. Practice, World Tour and Survival run locally. In **Fighters & moves**, scrub the timeline, change speed or drag to rotate the camera around a skill, finisher, counter or feint.

**Explore the arenas.** Drag the preview to look around Istanbul, Moscow, the American West, a Chinese river valley or the foothills of Mount Fuji. The [arena guide](docs/v0.6.md) explains how tour routes and rematches work.

## Controls

| Action | Keyboard or mouse |
| --- | --- |
| Move and strafe | W A S D or arrow keys |
| Strike and chain attacks | J or left click. Tap again when the next diamond lights up. |
| Aim and fire | Hold K or right click, then release |
| Skills | Q, E, R or 1, 2, 3 |
| Guard and parry | Hold F, L or the middle mouse button. Press just before impact to parry. |
| Dodge and jump | Shift to dodge, Space to jump |
| Feint | J, then a fresh F or L press during the first 200 ms |
| Break a combo | Guard + Dodge while stunned by a hit |
| Toggle sound during a fight | M |
| Pause | Escape |

On touchscreens, use the stick and action buttons. Landscape leaves more room for both hands.

A **feint** costs 14 stamina and leaves you open for 200 ms. You can only feint the first regular strike. A **breaker** costs 50 stamina and recharges in 12 seconds. If it is unavailable, tap Dodge in the final 150 ms of stun to queue a roll. A **perfect dodge** refunds 12 stamina. Press Strike at the glint for your fighter’s counter.

## Start developing

The active client lives in [v07/](v07/). It uses the [v0.6 arenas](v06/) and [v0.5 transport](v05/online.js). Use Python 3.12 and Node.js 24 for the same environment as CI. The build and core checks require no package installation.

```sh
git clone https://github.com/talha252/dusk-duel.git
cd dusk-duel
python3 tools/check.py
```

After editing the client, rebuild it and open `work/v07/index.html` in a browser.

```sh
python3 v07/pack.py deploy/template.html work/v07/index.html
```

| Task | Guide |
| --- | --- |
| Start an agent session and locate the right files | [AGENTS.md](AGENTS.md) |
| Follow an arena selection or a hit through the game | [Architecture](docs/architecture.md) |
| Set up the complete test suite or submit a change | [Contributing](CONTRIBUTING.md) |
| Test two windows or run your own HTTPS relay | [Self-hosting](docs/self-hosting.md) |
| Reproduce the simultaneous-hit fix and compare bot results | [v0.5 results](docs/v0.5.md) |

The host browser runs the simulation. Both clients try a WebRTC data channel and fall back to the WebSocket relay. v0.7 uses protocol 7. If versions differ or a link expires, refresh both tabs and create a fresh invitation.

## License

Original software and documentation text are [MIT licensed](LICENSE). **Original artwork and game assets are reserved**, including material embedded in the HTML. Review [asset terms](ASSETS.md) and [third-party notices](THIRD_PARTY.md) before distributing a build.
