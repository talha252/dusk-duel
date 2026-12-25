# Next releases

[Roadmap](roadmap.md) · [Contribute](../CONTRIBUTING.md) · [How the game works](architecture.md) · [Edit map](../AGENTS.md)

What comes next, in which order, and how to build it. **Nothing on this page is in the game yet.**

| Version | What players get | Waits for |
| --- | --- | --- |
| [v0.9.4](#v094--fine-tuning) | Fighters adjusted to real matches | Enough matches |

## v0.9.4 · Fine-tuning

v0.9.0 changed the [bow and sword](v0.8.md#bow-and-sword) and introduced [dodge charges](v0.8.md#defense-and-counters). First ask the players who wanted it: is getting close worth the risk now, and is the bow still fun?

Then compare the [fighter statistics](v0.8.md#fighter-statistics) before and after v0.9.0. The combat of v0.8.6 and v0.8.7 is the same. With 100 matches, a fighter who wins half of them can show anything from 40% to 60% by chance. A single pairing needs as many matches for itself, so compare fighters first.

**Where to start.** The [balance lab](development-mode.md#balance-lab) fought 100 matches per matchup and kind of player with the rules of v0.11.0, which added Haluk and Arda. Rounds won in percent:

| | Computer | Beginner | Strong | Rusher | Careful | Archer |
| --- | --- | --- | --- | --- | --- | --- |
| Kaien | 46 | 43 | 58 | 68 | 40 | 43 |
| Yura | 55 | 66 | 57 | 47 | 64 | 66 |
| Ren | 49 | 16 | 18 | 19 | 32 | 36 |
| Merve | 50 | 88 | 87 | 78 | 88 | 80 |
| Talha | 52 | 33 | 25 | 22 | 34 | 37 |
| Enes | 48 | 50 | 66 | 73 | 29 | 24 |
| Ferit | 51 | 57 | 52 | 34 | 83 | 75 |
| Ahmet Hakan | 49 | 58 | 46 | 44 | 32 | 35 |
| Haluk | 44 | 53 | 68 | 68 | 68 | 72 |
| Arda | 57 | 36 | 23 | 48 | 31 | 32 |

The computer inside the game, used for all earlier balance work, finds the first eight even. It reacts faster with Ren, Talha and Ahmet Hakan than with the others. And it makes little of Merve's Quarterly Targets: 19 damage per round against Talha, where players that learned do 29 to 64. So look at **Merve** first, then at **Ren** and **Talha**, and check with real matches whether people see the same.

**The newcomers.** No person has played Haluk or Arda yet. Players that learned win about two rounds in three with Haluk, less than with Merve. With Arda they lose as often as with Ren and Talha, who share his blades. The computer plays them the other way round: Haluk badly against archers (30% against Yura and Ferit), Arda well. A first draft of Haluk had a stronger bow and a longer nap, and won 67% to 85% for players that learned. Ask people first whether Power Nap and Called It are fun to fight against, since Haluk is meant to annoy.

1. Fighters outside 45% to 55% after 100 matches against people. Check whether ranged fighters can repeatedly disengage with the new dodge charges.
2. Controls that nobody uses, or that rarely work.
3. [Escaping combos](roadmap.md#improvement-backlog): how often a breaker succeeds.

**Change one value at a time.** Try it in the [test tools](development-mode.md#test-tools) and in the [balance lab](development-mode.md#balance-lab). The bow rules are the `BOW` table in `v08/engine.js`, next to `strikeCost`. `node test/bowplan.cjs 400 300` measures them against the sword. Keep it only if

- quick shots reach 30 wins in at most 20% of the runs
- every fighter wins 45% to 55%, and no pairing is above 65% of the rounds, for most kinds of players in the lab
- the sword beats quick shots in at least 75% of the rounds

Then run `node test/cards087.cjs`, which prints new [card](v0.8.md#fighter-cards) values if they changed.

## Not planned

Measured with the rules of v0.8.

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
