# Dusk Duel

[**Play online**](https://duel.021c3e6c.nip.io/) · [Download v0.6 for solo play](https://github.com/talha252/dusk-duel/raw/refs/heads/main/work/v06/index.html) · [What's new](docs/v0.6.md) · [Agent guide](AGENTS.md) · [Self-hosting](docs/self-hosting.md)

A third-person, one-on-one fighting game in the browser. Duel a friend across five countries or see how many rivals you can beat on one life. Choose **Kaien** for heavy cuts and arrow reflection, **Yura** for ranged pressure and traps, or **Ren** for evasive close combat.

[![World Tour arena picker showing Bosphorus Fortress in Istanbul](docs/world-tour.jpg)](https://duel.021c3e6c.nip.io/)

## Play

| Mode | Solo | With a friend |
| --- | --- | --- |
| **Classic Duel** | Practice against a computer rival. Win two rounds to take the match. | The host picks one arena. The first player to win two rounds takes the match. |
| **World Tour** | Win one round in each country. Recover fully between stops and retry a lost stop. | Play at the host's home arena, then the guest's. A neutral arena settles a 1–1 tie. |
| **Survival** | Face alternating rivals on one life. Recover up to 20 HP per win and beat your local best streak. | Solo only |

**Invite a friend.** Open the [game](https://duel.021c3e6c.nip.io/), choose **Host duel** or **World Tour → With a friend**, and pick an arena and fighter. Select **Create match link** and send the single-use link privately. Keep your tab open. Your friend selects **Join match** and a different fighter. In World Tour they also pick a different home arena. Both players select **Ready to fight**.

**Play offline.** Open the [standalone HTML](https://github.com/talha252/dusk-duel/raw/refs/heads/main/work/v06/index.html) in a browser after saving it. Practice, World Tour and Survival run locally. In **Fighters & moves**, scrub the timeline, change speed or drag to rotate the camera around a skill, finisher, counter or feint.

**Explore the arenas.** Drag the preview to look around Istanbul, Moscow, the American West, a Chinese river valley or the foothills of Mount Fuji. The [arena guide](docs/v0.6.md) explains how tour routes and rematches work.

## Controls

| Action | Keyboard or mouse |
| --- | --- |
| Move and strafe | W A S D |
| Strike and chain attacks | J or left click. Tap again when the next diamond lights up. |
| Aim and fire | Hold K or right click, then release |
| Skills | Q, E, R or 1, 2, 3 |
| Guard and parry | Hold F or L. Press just before impact to parry. |
| Dodge and jump | Shift to dodge, Space to jump |
| Feint | J, then a fresh F or L press during the first 200 ms |
| Break a combo | Guard + Dodge while stunned by a hit |
| Toggle sound during a fight | M |
| Pause | Escape |

On touchscreens, use the stick and action buttons. Landscape leaves more room for both hands.

A **feint** costs 14 stamina and leaves you open for 200 ms. You can only feint the first regular strike. A **breaker** costs 50 stamina and recharges in 12 seconds. If it is unavailable, tap Dodge in the final 150 ms of stun to queue a roll. A **perfect dodge** refunds 12 stamina. Press Strike at the glint for Dawn Cut, Crescent Turn or Shadow Fang.

## Start developing

The active client lives in [v06/](v06/). It shares combat, fighters, the move viewer, transport and base UI styles with [v05/](v05/). Use Python 3.12 and Node.js 24 for the same environment as CI. The build and core checks require no package installation.

```sh
git clone https://github.com/talha252/dusk-duel.git
cd dusk-duel
python3 tools/check.py
```

After editing the client, rebuild it and open `work/v06/index.html` in a browser.

```sh
python3 v06/pack.py deploy/template.html work/v06/index.html
```

| Task | Guide |
| --- | --- |
| Start an agent session and locate the right files | [AGENTS.md](AGENTS.md) |
| Follow an arena selection or a hit through the game | [Architecture](docs/architecture.md) |
| Set up the complete test suite or submit a change | [Contributing](CONTRIBUTING.md) |
| Test two windows or run your own HTTPS relay | [Self-hosting](docs/self-hosting.md) |
| Reproduce the simultaneous-hit fix and compare bot results | [v0.5 results](docs/v0.5.md) |

The host browser runs the simulation. Both clients try a WebRTC data channel and fall back to the WebSocket relay. v0.6 uses protocol 6. If versions differ or a link expires, refresh both tabs and create a fresh invitation.

## License

Original software and documentation text are [MIT licensed](LICENSE). **Original artwork and game assets are reserved**, including material embedded in the HTML. Review [asset terms](ASSETS.md) and [third-party notices](THIRD_PARTY.md) before distributing a build.
