# Dusk Duel

[**Play online**](https://duel.021c3e6c.nip.io/) · [Download v0.8.2 for solo play](https://github.com/talha252/dusk-duel/raw/refs/heads/main/work/v08/index.html) · [What's new](docs/v0.8.md) · [Agent guide](AGENTS.md) · [Self-hosting](docs/self-hosting.md)

A third-person browser fighting game with eight fighters and five arenas. Duel a friend, team up for 2v2, or see how far you can get on one life.

[![Ferit, Merve, Talha, Ahmet Hakan and Enes in the arena](docs/guests.jpg)](docs/v0.7.md)

**New in v0.8.2** · Automatic reconnection, clearer mobile controls and timed Dodge prompts. Your fighter and rival now stay consistent when switching modes. [See the rules and unlocks](docs/v0.8.md).

## Play

**Start with [Tutorial](docs/v0.7.md#tutorial).** Try 12 fundamentals, then practice the three skills and finisher of any fighter. Watch a demonstration and try the move yourself. During a match, pause and choose **How to play** to look up a move without leaving the duel.

| Mode | Solo | Online |
| --- | --- | --- |
| **Classic Duel** | Practice against a computer rival. Win two rounds to take the match. | The host picks one arena. The first player to win two rounds takes the match. |
| **Team Duel** | Pick all four fighters. Fight alongside an AI partner against two AI rivals. | Co-op against two AI rivals, or four players in two teams. First team to win two rounds takes the match. |
| **World Tour** | Face a different rival in each country. Recover fully between stops and retry a lost stop. | Play at the host's home arena, then the guest's. A neutral arena settles a 1–1 tie. |
| **Survival** | Cycle through all seven rivals on one life. Recover up to 20 HP per win and beat your local best streak. | Solo only |

**Invite a friend.** Open the [game](https://duel.021c3e6c.nip.io/), choose **Host duel** or **World Tour → With a friend**, and pick an arena and fighter. Select **Create match link** and send the single-use link privately. Keep your tab open. Your friend selects **Join match** and a different fighter. In World Tour they also pick a different home arena. Both players select **Ready to fight**.

**Start a 2v2.** Choose **Team Duel → Co-op** or **Four players**. Pick an arena and decide whether to allow **Full upgrades**. Select **Create team link** and share the same private link with everyone. Guests can change seats before readying up. Once all human players select **Ready**, the fight starts.

**Play again.** Select **Rematch** on the results screen. Online, the same room starts a fresh match once every human player agrees. In Practice and Team Duel with an AI partner, play resumes immediately with the same fighters.

**Lost your connection?** Keep the game tab open. During a match, the game pauses for up to 15 seconds while players reconnect. Once everyone returns, the same fight continues. Refreshing, closing the tab or choosing Leave duel requires a new invitation.

**Choose your rules.** Solo play uses your equipment and skill levels. Every online mode starts with **Balanced** rules, including Co-op. The host can enable **Full upgrades**. Both settings earn experience.

**Save your progress.** Guests keep their career, completed lessons and best Survival streak in this browser. On the hosted game, choose **Sign in → Create account** to copy your guest progress and play on another device. Keep the passphrase safe. There is no password reset.

**Play offline.** Open the [standalone HTML](https://github.com/talha252/dusk-duel/raw/refs/heads/main/work/v08/index.html) in a browser after saving it. Practice, Team Duel with an AI partner, World Tour and Survival run locally. In **Fighters & moves**, scrub the timeline, change speed or drag to rotate the camera around a skill, finisher, counter or feint.

**Explore the arenas.** Drag the preview to look around Istanbul, Moscow, the American West, a Chinese river valley or the foothills of Mount Fuji. The [arena guide](docs/v0.6.md) explains how tour routes and rematches work.

## Controls

| Action | Keyboard or mouse |
| --- | --- |
| Move and strafe | W A S D or arrow keys |
| Strike and chain attacks | J or left click. Tap again when the next diamond lights up. |
| Aim and fire | Hold K or right click, then release |
| Skills | Q, E, R or 1, 2, 3 |
| Switch target in Team Duel | T, Tab, the Target button or a click on a living enemy’s health bar |
| Guard and parry | Hold F, L or the middle mouse button. Press just before impact to parry. |
| Dodge and jump | Shift to dodge, Space to jump |
| Feint | J, then a fresh F or L press during the first 200 ms |
| Break a combo | Guard + Dodge while stunned by a hit |
| Toggle sound during a fight | M |
| Pause | Escape |

On touchscreens, use the stick and action buttons. Tap an enemy’s health bar to select them. Gold marks your current target. Choose landscape from the home or pause screen for fullscreen play. If your browser cannot lock the screen orientation, rotate the device manually.

A **feint** costs 14 stamina and leaves you open for 200 ms. You can only feint the first regular strike. A **breaker** costs 50 stamina and recharges in 12 seconds. If it is unavailable, release Guard and watch for **Dodge now** during the last 150 ms of stun. Tap Dodge once. **Dodge queued** confirms your roll. A **perfect dodge** refunds 12 stamina. Press Strike at the glint for your fighter’s counter.

## Start developing

The active client lives in [v08/](v08/). It uses the [v0.7 fighter models](v07/fighters.js), [v0.6 arenas](v06/) and [v0.8.2 reconnect logic](v08/reconnect.js). Use Python 3.12 and Node.js 24 for the same environment as CI. The build and core checks require no package installation.

```sh
git clone https://github.com/talha252/dusk-duel.git
cd dusk-duel
python3 tools/check.py
```

After editing the client, rebuild it and open `work/v08/index.html` in a browser.

```sh
python3 v08/pack.py deploy/template.html work/v08/index.html
```

| Task | Guide |
| --- | --- |
| Start an agent session and locate the right files | [AGENTS.md](AGENTS.md) |
| Follow an arena selection or a hit through the game | [Architecture](docs/architecture.md) |
| Set up the complete test suite or submit a change | [Contributing](CONTRIBUTING.md) |
| Test a lobby or run your own HTTPS relay and profile service | [Self-hosting](docs/self-hosting.md) |
| Reproduce the simultaneous-hit fix and compare bot results | [v0.5 results](docs/v0.5.md) |

The host browser runs combat. One-on-one matches try a WebRTC data channel and fall back to the WebSocket relay. Team Duel uses the relay throughout. v0.8.2 uses protocol 10. If versions differ or a link expires, everyone should refresh and use a new invitation.

## License

Original software and documentation text are [MIT licensed](LICENSE). **Original artwork and game assets are reserved**, including material embedded in the HTML. Review [asset terms](ASSETS.md) and [third-party notices](THIRD_PARTY.md) before distributing a build.
