# Dusk Duel

[**Play v0.5**](https://duel.021c3e6c.nip.io/) · [Agent guide](AGENTS.md) · [Architecture](docs/architecture.md) · [Host your own match](docs/self-hosting.md) · [Release notes](docs/v0.5.md)

A third-person, one-on-one fighting game in the browser. Choose **Kaien** for heavy cuts and arrow reflection, **Yura** for ranged pressure and traps, or **Ren** for evasive close combat. Three guests bring their own skills: **Merve** controls the range and the clock, **Talha** drifts, rewinds and drops the bass, and **Enes** waits, reads and answers. Win two rounds to take the match.

[![Kaien starting Dawn Cut against Ren in the sunset arena](docs/dawn-cut.jpg)](https://duel.021c3e6c.nip.io/)

![Merve, Talha and Enes in the sunset arena](docs/guests.jpg)

## Play

- **With a friend** — Open the [game](https://duel.021c3e6c.nip.io/), select **Host duel**, choose a fighter and create a match link. Send the single-use link privately. Your friend selects **Join match** and a different fighter. Both players select **Ready to fight**.
- **Solo** — Choose **Practice**. For offline play, download [the standalone HTML](https://github.com/talha252/dusk-duel/raw/refs/heads/main/work/v05/index.html) and open the saved file in a browser. No installation or server is needed for practice.
- **Learn a move** — In **Fighters & moves**, pick a skill, finisher, counter or feint. Scrub the timeline, change speed or drag to rotate the camera. The preview uses the same combat simulation as a match.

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
| Pause | Escape |

On touchscreens, use the stick and action buttons. Landscape leaves more room for both hands.

A **feint** costs 14 stamina and leaves you open for 200 ms. You can only feint the first regular strike. A **breaker** costs 50 stamina and recharges in 12 seconds. If it is unavailable, tap Dodge in the final 150 ms of stun to queue a roll. A **perfect dodge** refunds 12 stamina. Press Strike at the glint for your fighter's counter.

## Start developing

The active client lives in [v05/](v05/). Use Python 3.12 and Node.js 24 for the same environment as CI. The build and core checks require no package installation.

```sh
git clone https://github.com/talha252/dusk-duel.git
cd dusk-duel
python3 tools/check.py
```

After editing the client, rebuild it and open `work/v05/index.html` in a browser.

```sh
python3 v05/pack.py deploy/template.html work/v05/index.html
```

| Task | Guide |
| --- | --- |
| Start an agent session and locate the right files | [AGENTS.md](AGENTS.md) |
| Follow a hit from input to animation | [Architecture](docs/architecture.md) |
| Set up the complete test suite or submit a change | [Contributing](CONTRIBUTING.md) |
| Test two windows or run your own HTTPS relay | [Self-hosting](docs/self-hosting.md) |
| Reproduce the simultaneous-hit fix and compare bot results | [v0.5 results](docs/v0.5.md) |

The browser hosting a match runs the simulation. The two clients try a WebRTC data channel and fall back to the WebSocket relay. Both players need the same protocol version. A fresh invitation usually resolves a reused or expired link.

## License

Original software and documentation text are [MIT licensed](LICENSE). **Original artwork and game assets are reserved**, including material embedded in the HTML. Review [asset terms](ASSETS.md) and [third-party notices](THIRD_PARTY.md) before distributing a build.
