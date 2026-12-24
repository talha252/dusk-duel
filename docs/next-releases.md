# Next releases

[Roadmap](roadmap.md) · [Contribute](../CONTRIBUTING.md) · [How the game works](architecture.md) · [Edit map](../AGENTS.md)

What comes next, in which order, and how to build it. **Nothing on this page is in the game yet.**

| Version | What players get | Server restart | Waits for |
| --- | --- | --- | --- |
| [v0.8.5](#v085--clear-controls) | Buttons that are easy to see and to hit | No | Nothing |
| [v0.8.6](#v086--match-statistics) | Anonymous numbers on how people play | Yes | A decision on solo and private matches |
| [v0.9.0](#v090--bow-and-close-combat) | Arrows no longer win alone, swords are worth the risk | No | The players' agreement and one week of v0.8.6 |
| [v0.9.1](#v091--fine-tuning) | Fighters adjusted to real matches | No | Enough matches |

The protocol stays at 11. The host decides every hit, so players with an older page can still join. The host's rules then apply to both.

## v0.8.5 · Clear controls

Players find the buttons hard to make out on a phone held sideways. Everything except Strike has the same dark color, and some buttons are only 2 pixels apart.

| Step | Where | What to do |
| --- | --- | --- |
| 1. Size | `v08/edition.css` | In landscape, make buttons 13.5% of the screen height, between 50 and 76 pixels. Keep Strike 1.2 times as big. Make skill buttons 12.5%, at least 48 pixels, 9 pixels apart. |
| 2. Color | `v08/edition.css` | Give each button a 2-pixel edge and an icon in its own color: Guard blue, Dodge violet, Jump gold, Bow green. Strike stays red. Keep mint for "press now". Portrait keeps its sizes and gets the colors. |
| 3. Press | `v08/edition.css` | Fill a held button with its color and shrink it slightly. |
| 4. Unavailable | `v08/showcase.js` | Fade a button when stamina, a cooldown or a snare blocks the move. Use the same conditions as `player()` in the engine. |
| 5. Wrong message | `v08/online.js`, `dial()` | A host who cannot reach the server reads that the invitation is no longer active. Say that the connection failed. |
| 6. Version name | `v08/pack.py`, `main.js`, `online.js`, `team.js`, `squad.js` | The number is written in six places. Keep it in one. |

Steps 1 to 3 were tried on the running game, in duels and in Team Duel. Nothing overlapped.

| Emulated screen | Buttons | Strike | Skills | Smallest gap |
| --- | --- | --- | --- | --- |
| 844 × 390 | 44 → 53 px | 51 → 64 px | 44 → 49 px | 2.1 → 4.8 px |
| 640 × 360 | 44 → 50 px | 51 → 61 px | 44 → 48 px | 2.1 → 4.5 px |

**Test.** Add the faded states for both seats to `test/hud082.cjs`. Check the layout in a browser at both sizes and at 390 × 844, in a duel and in Team Duel.

**Done when** players confirm it on their own phones.

## v0.8.6 · Match statistics

Computer rivals suggest that the fighters are balanced. This shows whether that holds for people, and which controls they use.

**What is counted.** Each browser reports its own player once, when a match ends.

| Group | Numbers |
| --- | --- |
| Match | Mode, person or computer as the rival, both fighters in a duel, result, length, touch or keyboard |
| Controls | Presses of Strike, Guard, Dodge, Jump, Breaker and each skill, quick and full bow shots |
| Results | Sword hits, arrow hits, blocks, parries, perfect dodges and escaped combos |

**What is stored.** One file with totals per release and fighter. No dates, names, accounts, addresses, room links or single matches. Totals per release also show directly what v0.9.0 changed.

| Step | Where | What to do |
| --- | --- | --- |
| 1. Count presses | New `v08/usage.js`, `button()` in `v08/main.js`, `setupSpecials()` in `v08/showcase.js` | Count each fresh press once. Remember whether touch was used. |
| 2. Count results | The event loop in `frame()`, `v08/main.js` | Read the combat events that every player already receives. Add the shooter to `hit` and the draw strength to `loose`. |
| 3. Report | `finish()` in `v08/main.js` | Send one `POST /duel?played=1` without cookies. Ignore failures and never retry. Lessons, previews, draws and unfinished matches send nothing. |
| 4. Check and add | New `deploy/usage.py`, one line in `post()` of `deploy/rooms.py` | Accept known fields within limits, at most 2 KB and 30 reports per address and hour. Keep the address in memory only. Save like `Totals` in `deploy/directory.py`. |
| 5. Show | **Live stats** in `v08/lobby.js` | Show win rates and controls per fighter, with people and computer rivals apart. Hide a fighter with fewer than 20 matches. |
| 6. Tell players | `v08/handbook.js` and the pause menu | Say what is counted and offer a switch that stops it. |
| 7. Update the rules | [AGENTS.md](../AGENTS.md), [self-hosting](self-hosting.md), [architecture](architecture.md) | Allow anonymous totals per release next to the daily counts. |

New files keep the changes to existing code small. The numbers come from browsers and can be faked, so never use them for rankings or rewards.

> **Decision needed.** Solo and private matches stay out of all statistics today. Counting them too is recommended, with the notice and the switch from step 6. Public matches alone may be too few.

**Test.** New `test/usage086.py` covers limits, unknown fields, totals and a restart. New `test/usage086.cjs` plays scripted matches as host and guest and checks every number, the switch and that lessons send nothing. Repeat `test/latency082.cjs`.

**Done when** ten scripted matches give exactly the expected totals.

**Reading the numbers.** With 100 matches, a fighter who wins half of them can show anything from 40% to 60% by chance. A single pairing needs as many matches for itself, so compare fighters first.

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
| 3. Switch | `v08/engine.js` | Set the new values, the strike costs and Yura's bow. |
| 4. Update tests | `test/` | Eight files name exact values: `engine05`, `combat05`, `combos05`, `teamcombat08`, `drills07`, `defense05`, `flow05` and `direct05`. |
| 5. Show it | `hud()` in `v08/main.js` | While drawing, show **Full power** or **Far · less damage**. The "Recovering stamina" text uses a fixed 14. Read the real strike cost instead. |
| 6. Teach it | `v07/drills.js`, `v08/handbook.js`, [player guide](v0.8.md) | Update the bow lesson and every text that names strike costs. |
| 7. Check rivals | `bot()` in `v08/engine.js` | Make sure they still choose sensible distances. |
| 8. Play it | Two to four phones | Ten duels per person, then Survival. |

**Done when**

- quick shots reach 30 wins in at most 20% of the runs
- every fighter wins 45% to 55%, and no pairing is above 65%
- the sword beats quick shots in at least 75% of the rounds
- the players who asked for the change prefer it

## v0.9.1 · Fine-tuning

Compare the statistics of v0.8.6 and v0.9.0. Change one value at a time.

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
3. **Tag.** Merge, then tag the commit, for example `v0.8.5`. The live page was last updated from commit `e053bbc`, which has no tag yet.
4. **Go live.** The live server can have changes of its own, so never copy files over them. Merge the difference between the live tag and the new one, after a [backup](self-hosting.md#keep-saves-across-releases):

   ```sh
   git show v0.8.5:work/v08/index.html > base.html
   git show v0.8.6:work/v08/index.html > new.html
   git merge-file live-copy.html base.html new.html
   ```

   Install the merged copy. Only changed relay files need a restart, which closes all rooms.
5. **Try it on two phones.** Send a private link through a messenger, return to the game, play a duel and a rematch.
