# Dusk Duel

[**Play online**](https://duel.021c3e6c.nip.io/) · [Start the tutorial](https://duel.021c3e6c.nip.io/#tutorial) · [Download for offline play](https://github.com/talha252/dusk-duel/blob/main/work/v08/index.html) · [Player guide](docs/v0.8.md) · [Roadmap](docs/roadmap.md)

Pick one of eight fighters and duel in five arenas. Play solo, challenge a friend or team up for 2v2 in this third-person browser game.

[![Ferit, Merve, Talha, Ahmet Hakan and Enes in the arena](docs/guests.jpg)](docs/v0.8.md#fighters)

**New in v0.8.3** · Each fighter has a [signature victory animation](docs/victories.md). Both winners celebrate together in Team Duel. Preview any celebration in **Fighters & moves → Victory**.

## Play

1. Open **Tutorial** to learn movement, strikes and defense. Each of the 44 lessons includes a demonstration.
2. Choose **Practice**, pick a fighter, rival and arena, then press **Fight**. Try Kaien for sword strikes or Yura for archery.
3. Win two rounds. Knock out your rival or lead on health percentage after 75 seconds. Draws award no points.

No account needed. To play solo offline, open [the game file](https://github.com/talha252/dusk-duel/blob/main/work/v08/index.html) on GitHub, choose **Download raw file** and open it in a browser. For cross-device saves, [create an account](docs/v0.8.md#saves-and-devices) online.

| Mode | Solo | With friends |
| --- | --- | --- |
| Classic Duel | Practice against the computer | Duel in one arena |
| [Team Duel](docs/v0.8.md#team-duel) | You and an AI partner against two AI rivals | Two friends against AI or four players in two teams |
| World Tour | Defeat five rivals across five countries | Play at both home arenas, then a neutral arena if tied |
| Survival | Survive on one life and regain up to 20 HP per win | Solo only |

### Invite friends

**1v1** · Choose **Host duel** or **World Tour → With a friend**. Pick your fighter and arena, then select **Create match link**. Your friend opens the link, selects **Join match** and picks a different fighter. In World Tour, choose different home arenas too. Both players press **Ready to fight**.

**2v2** · Choose **Team Duel → Co-op** or **Four players**, then **Create team link**. Send the same link privately to one or three friends. Guests select **Join lobby**. Everyone picks a different fighter and presses **Ready**.

Invitations expire after 15 minutes. You can switch to another app to send the link. Keep the game tab open, and your friend joins as soon as you are back. If the connection drops during a match, keep the tab open. The game pauses for up to [15 seconds to reconnect](docs/v0.8.md#stability-update). Choose **Rematch** together to reuse the room.

## Controls

| Action | Keyboard or mouse | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Left stick |
| Strike | J or left click | Strike |
| Draw and fire | Hold K or the right mouse button, then release | Hold Bow, then release |
| Block | Hold F, L or middle mouse button | Hold Guard |
| Dodge | Shift | Dodge |
| Jump | Space | Jump |
| Use a skill | Q, E, R or 1, 2, 3 | Skill icons from left to right |
| Switch target in 2v2 | T, Tab or click an enemy health bar | Target or tap an enemy health bar |
| Pause | Esc | Pause |
| Toggle sound | M | Pause → Mute sound or Enable sound |

Tap **Strike** again each time the next diamond lights up. The third strike is your finisher. When stunned, press **Guard + Dodge** together at the prompt. See [defense and counters](docs/v0.8.md#defense-and-counters) or open **Pause → How to play** mid-match.

## Start developing

With Python 3.12 and Node.js 24, run `python3 tools/check.py` from the repository root. The [contributor guide](CONTRIBUTING.md) covers building, testing and submitting changes.

| I want to… | Start here |
| --- | --- |
| Understand how the game works | [Architecture](docs/architecture.md) · [Source map for agents](AGENTS.md) |
| Run a private server | [Self-hosting](docs/self-hosting.md) |
| Review combat and testing | [Combat and animation](docs/v0.5.md) · [Current checks](docs/v0.8.md#reproducing-the-combat-checks) |
| Explore the game | [Arenas](docs/v0.6.md) · [Fighters](docs/v0.8.md#fighters) · [Career and equipment](docs/v0.8.md#career) |

## License

The [MIT License](LICENSE) covers original code and documentation text. The creators reserve rights to original artwork and game assets, including artwork embedded in the HTML. Read the [asset terms](ASSETS.md) and [third-party notices](THIRD_PARTY.md) before redistributing a build.
