# Next releases

[Roadmap](roadmap.md) · [Contribute](../CONTRIBUTING.md) · [How the game works](architecture.md) · [Edit map](../AGENTS.md)

What comes next, in which order, and how to build it. **Nothing on this page is in the game yet.**

| Version | What players get | Waits for |
| --- | --- | --- |
| [v0.9.0](#v090--bow-and-close-combat) | Arrows no longer win alone, swords are worth the risk | The players' agreement and one week of [fighter statistics](v0.8.md#fighter-statistics) |
| [v0.9.1](#v091--fine-tuning) | Fighters adjusted to real matches | Enough matches |

The protocol stays at 11. The host decides every hit, so players with an older page can still join. The host's rules then apply to both.

## v0.9.0 · Bow and close combat

Players report that arrows alone can carry a Survival run and that sword range is not worth the risk. Simulations agree: a player who only backs away and fires quick shots reaches 30 wins in 85% of the runs.

| Rule | v0.8.4 | v0.9.0 |
| --- | --- | --- |
| Quick shot | 40% of the full damage | 15% |
| Damage from afar | Full at any distance | Full up to 4 m, half from 11 m. For Yura, Merve and Ferit full up to 8 m, half from 15 m. |
| Arrow stun | 150 ms, then 100, 67 and 50 | 83 ms, then 50, 33 and 33 |
| Skills | An arrow interrupts 21 of 24 | A plain arrow hurts but interrupts none |
| Sword combo | 14, 11 and 19 stamina | 11, 9 and 15 |
| Yura's bow | 31 damage | 33, because the new rules cost her the most |

Arrows from skills keep their damage, stun and interruption.

### What the simulation says

`node test/bowplan.cjs 400 300` repeats this table. It takes about half an hour. Survival has 400 runs per row and stops at 30 wins. "Sword beats quick shots" pits a simple player who runs in against one who backs away and shoots. The fighters' win rates come from 16,800 rounds between computer players.

| Rules | Quick shots, median wins | Runs to 30 | Full draws, median wins | Sword beats quick shots | Fighters win | Most uneven pairing | Round |
| --- | --- | --- | --- | --- | --- | --- | --- |
| v0.8.4 | 30 | 85% | 5 | 58% | 47–54% | 65% | 16.2 s |
| Weaker quick shots | 22 | 41% | 5 | 88% | 47–54% | 63% | 16.3 s |
| Less damage from afar | 30 | 57% | 4 | 63% | 47–54% | 60% | 16.8 s |
| Shorter arrow stun | 30 | 76% | 4 | 61% | 47–54% | 64% | 16.1 s |
| Skills survive plain arrows | 30 | 63% | 4 | 58% | 44–55% | 64% | 15.9 s |
| All four | 5 | 11% | 3 | 87% | 46–54% | 63% | 16.5 s |
| + sword strikes cost 20% less | 5 | 11% | 3 | 95% | 45–55% | 63% | 16.0 s |
| + Yura 33 bow damage = v0.9.0 | 5 | 15% | 3 | 90% | 47–53% | 61% | 15.8 s |
| v0.8.4, recovery 32 instead of 25 | 30 | 86% | 5 | 53% | 43–56% | 64% | 15.2 s |
| All four, sword hit returns 5 | 5 | 8% | 3 | 94% | 42–61% | 66% | 15.6 s |
| v0.9.0 for skill arrows too | 5 | 18% | 3 | 90% | 43–53% | 68% | 15.9 s |
| v0.8.4 without stamina | 25 | 45% | 3 | 52% | 29–72% | 88% | 12.0 s |

- **Quick shots matter most.** The other changes help little without them.
- **Cheaper strikes reward close combat** without upsetting the balance.
- **Skill arrows stay as they are.** With the same rules for them, one pairing becomes 68% to 32%.
- Computer players confirm trends, not fun. People have the last word.

### How to build it

| Step | Where | What to do |
| --- | --- | --- |
| 1. One table | `v08/engine.js` | Put the bow values in a `BOW` table next to `DEFENSE`. Use it in `resolve()` for the shot, `pierce()` for the distance and `damage()` for stun and interruption. |
| 2. Prove it | `test/` | With the old values in the table, the existing tests must still pass. A trial showed this works. `combat05` and `teamcombat08` only need to ignore one new arrow field. |
| 3. Switch | `v08/engine.js` | Set the new values, `strikeCost` and Yura's bow. The buttons and the stamina text follow by themselves. |
| 4. Update tests | `test/` | Eight files name exact values: `engine05`, `combat05`, `combos05`, `teamcombat08`, `drills07`, `defense05`, `flow05` and `direct05`. |
| 5. Show it | `hud()` in `v08/main.js` | While drawing, show **Full power** or **Far · less damage**. |
| 6. Teach it | `v07/drills.js`, `v08/handbook.js`, [player guide](v0.8.md) | Update the bow lesson and every text that names strike costs. |
| 7. Check rivals | `bot()` in `v08/engine.js` | Make sure they still choose sensible distances. |
| 8. Play it | Two to four phones | Ten duels per person, then Survival. |

**Done when**

- quick shots reach 30 wins in at most 20% of the runs
- every fighter wins 45% to 55%, and no pairing is above 65%
- the sword beats quick shots in at least 75% of the rounds
- the players who asked for the change prefer it

## v0.9.1 · Fine-tuning

Compare the [fighter statistics](v0.8.md#fighter-statistics) before and after v0.9.0. The combat of v0.8.6 and v0.8.7 is the same. Change one value at a time. With 100 matches, a fighter who wins half of them can show anything from 40% to 60% by chance. A single pairing needs as many matches for itself, so compare fighters first.

1. Fighters outside 45% to 55% after 100 matches against people.
2. Controls that nobody uses, or that rarely work.
3. [Escaping combos](roadmap.md#improvement-backlog): how often a breaker succeeds.

## Not planned

| Idea | Why not |
| --- | --- |
| Remove stamina, so that the faster player wins | Fighters' win rates spread from 47–54% to 29–72%. Rounds drop from 16 to 12 seconds. |
| Recover stamina faster | It helps the player who runs and shoots. The sword wins 53% against quick shots instead of 58%. |
| Give stamina back for every sword hit | It favors Ren and hurts Yura. Win rates spread to 42–61%. |

## Every release

1. **Build.** Work on a branch, rebuild the page and run `python3 tools/check.py --full`.
2. **Document.** Update the version name, the README, the player guide and the [release history](roadmap.md#release-history).
3. **Merge.** This does not change the live game yet. The live server tests the new version together with its own changes and puts it on a separate test address.
4. **Try it on two phones** at the test address. Send a private link through a messenger, return to the game, play a duel and a rematch.
5. **Go live.** The tested version waits until the owner publishes it. It is installed once nobody is playing, after a backup. If the checks afterwards fail, the previous version returns. Commits that leave the game unchanged, such as documentation, need no publishing. Never change live files by hand.
6. **Check** the version name on the live title screen.
