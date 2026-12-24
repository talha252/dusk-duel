# Dusk Duel roadmap

[Play](https://duel.021c3e6c.nip.io/) · [Player guide](v0.8.md) · [Contribute](../CONTRIBUTING.md) · [How the game works](architecture.md)

**Current release · v0.8.4**

Find and host public games in the [Duel lobby](https://duel.021c3e6c.nip.io/#lobby). Follow scores in [Live stats](v0.8.md#duel-lobby-and-live-stats) or select **Private match** for invite-only play. Remote players now defend by what they see on their own screen.

## Next balance pass · Bow and close combat

**Planned. The game has not changed yet.** Players report that the bow wins too easily and that stepping into sword range is not worth the risk. In Survival, arrows alone can carry a run.

The bow in v0.8.4 supports this. An arrow does the same damage at any distance and stuns for 150 ms. It interrupted 21 of the 24 skills in a check. A quick tap still does 40% of the full damage.

| Requested change | First version to try | Done when |
| --- | --- | --- |
| Less damage from afar | Full damage up to 4 m, falling to half at 11 m | A distant hit clearly hurts less and players can tell why |
| Shorter arrow stun | 83 ms instead of 150 ms, with shorter follow-ups | A hit is still visible, but does not hold a rival in place |
| Skills survive plain arrows | The arrow does damage and the skill continues. Decide separately for skill arrows and Frostfall. | Every fighter can close the distance with a skill |
| Reward close combat | Open. Candidates are stamina back for sword hits and more from a counter. | Swords and bows both have a reason to be used |
| Weaker quick shots, added after testing | A tap does 15% of the full damage instead of 40% | Drawing the bow fully is worth the wait |

A simulated player backed away and only fired arrows, in 400 Survival runs per row that stopped at 30 wins. Run it with `node test/bowplan.cjs 400`.

| Rules | Full draws, median wins | Quick shots, median wins | Quick shots, runs that reached 30 |
| --- | --- | --- | --- |
| v0.8.4 | 5 | 30 | 85% |
| Less damage from afar | 4 | 30 | 73% |
| Shorter arrow stun | 4 | 30 | 72% |
| Arrows do not interrupt skills | 4 | 30 | 63% |
| Weaker quick shots | 5 | 22 | 41% |
| The three requested bow changes | 3 | 16 | 31% |
| All four | 3 | 6 | 3% |

**Quick shots are the main problem.** The requested changes help, but they need the fifth one. These runs use computer rivals, so people have to confirm the result.

1. Agree on the changes with the players who gave the feedback.
2. Build the four bow changes together. Check Yura and Merve first, since they depend most on arrows. Repeat the [matchup tests](v0.7.md#balance-results).
3. Pick one reward for close combat and test it separately.
4. Play it with friends, in Survival and in duels. Then update the lessons, the player guide and the tests.

### Remove stamina?

A player suggested dropping stamina, so that the faster player wins. **Not planned as it stands.** In 1,120 simulated rounds per row, refilling stamina every tick had this effect:

| Rules | Average round | Time stunned | Win rate, weakest to strongest fighter |
| --- | --- | --- | --- |
| v0.8.4 | 16.2 s | 8% | 44–54% |
| No stamina | 12.1 s | 12% | 27–70% |

Dodge, arrows and the combo breaker also use stamina, so nearly everything would need new limits. The computer rivals were tuned with stamina, so the gap between people may differ. A faster game may not need its removal. Try quicker recovery first (25 points a second today), or cheaper sword strikes, which would reward close combat too.

## Clearer buttons in landscape

**Planned.** Players find the controls hard to make out on a phone held sideways. On an emulated 844 × 390 screen the buttons are 44 pixels wide, Strike is 51, and labels use 11-pixel text. Everything except Strike is the same dark color.

1. Try 52 pixels for the buttons and 62 for Strike, with more space between them and 12-pixel labels.
2. Give Guard, Dodge, Jump and Bow a brighter edge and a color of their own. Keep the icons, so that color is never the only cue.
3. Make a press easy to see. Show when a button cannot be used.
4. Keep the fighters, health bars and phone cutouts clear at 640 × 360 and 844 × 390. Then ask players on real phones.

## Statistics from real matches

**Planned.** Computer rivals suggest that the fighters are balanced. Matches between people have to confirm it. Collect these at the end of a match:

| Question | What to count |
| --- | --- |
| Which controls do people use? | Strike, quick and full bow shots, Guard, Dodge, Jump, Breaker and each skill |
| How well do they work? | Hits, parries, perfect dodges and damage from swords, arrows and skills |
| Are the fighters balanced? | Matches and wins per fighter and per pairing |
| Does it differ by situation? | Mode, touch or keyboard, and whether the rival was a person |

- **Anonymous.** Store only daily totals. No names, accounts, addresses, room links or single matches. Do not show totals from fewer than 20 matches.
- **People only.** Never count the computer's controls. Keep matches against computer rivals apart from matches between people.
- **Private and solo matches.** They stay out of all statistics today. Including them needs a decision, a short notice in the game and a switch to turn it off.
- **Reliable enough.** Browsers report the numbers, so check limits on the server and accept that they can be faked.
- **Patience.** Compare fighters after about 100 matches each. Even then a 50% win rate can appear as anything from 40% to 60% by chance.

Collect a baseline before the bow changes, so their effect becomes visible.

## Next investigation · Real-world play

Guests see a swing late, and the host hears of their answer later still. The table shows how long after seeing Kaien start a swing a player can still guard it, at 120 ms of round-trip delay.

| Rules | Host | Guest | Price |
| --- | --- | --- | --- |
| v0.8.3 | 250 ms | 117 ms | |
| Released v0.8.4, stretching the first two swings | 250 ms | 183 ms | Arrows, skills, finishers, dodges and delays below 75 ms stay as they were |
| Delay the host's controls by 133 ms | 117 ms | 117 ms | Everyone reacts late |
| [Let the blow wait for the guest](v0.8.md#network-timing-tests) | 250 ms | 250 ms | An unanswered hit lands about 150 ms later |

The last rule is in place for swords, arrows and traps. Late blocks still fail. What remains needs people and devices.

1. **Play on separate devices.** Swap hosts on two devices, then four. Compare Wi-Fi and mobile data. Record missed inputs and whether the outcome matched what players saw. Ask whether hits on a guest still feel crisp.
2. **Check the limits.** Reproduce the 220 scenarios with `node test/latency082.cjs` after installing the [test dependencies](../CONTRIBUTING.md). Test asymmetric delay, packet loss and slow rendering.
3. **Look at offense.** Guests still attack late, with less time to counter after a parry or a perfect dodge. Overall host advantage remains unknown. Measure it before changing the rules again.
4. **Observe lobby use.** Try joining the last seat at the same time. Check whether players understand the public default and private invitations. Compare anonymous starts and finishes over several days. A gap alone cannot explain why players left.

## Improvement backlog

These are candidates for playtesting. A finding needs evidence before it becomes a rule change.

| Area | Why it matters | What to test next |
| --- | --- | --- |
| Escaping combos | Repeated strikes can feel inescapable. | Compare missed and successful escapes. Distinguish a late tap from low stamina, a snare or a cooldown. Verify the cue on a phone. |
| Fighter balance | Bots flagged some uneven [pairings](v0.7.md#balance-results). | Swap players and hosts for Kaien vs Ren, Talha vs Kaien, Ren vs Enes, and Ahmet Hakan vs Ren or Talha. Record wins, time in stun and readable counters. |
| Team Duel | A balanced [bot score](v0.8.md#reproducing-the-combat-checks) can hide problems when two players focus on one target. | Check target switching, escaped chains, spectator clarity and attack overlap with four people. |
| Motion and mobile play | Small screens and slow rendering can obscure cues. | Compare physical phones in both orientations, WebGL and software rendering, reduced motion, camera stability and the shortest victory poses. |
| Connection recovery | Rejoining needs the original tab within 15 seconds. | Test a switch between Wi-Fi and mobile data on real phones. Host on an iPhone and on an Android phone, send the link from another app and return. Verify that the preview picture appears and that the friend joins without a new link. Repeat from the home screen icon. |
| Progression and saves | Guest progress belongs to one browser. Accounts have no passphrase reset or automatic conflict merge. | Check whether new players understand rank 3 choices, gear effects, guest import and the two save-conflict options. |
| Lessons and discovery | Players need to find controls without interrupting a match. | Ask a first-time player to queue a dodge, invite a friend, target a rival and replay a victory without help. |

## Decisions to preserve

- Combat runs at 60 ticks per second on the host. Arenas change scenery and sound only. Keep the combat camera steady and prevent tap-to-zoom during a fight.
- Online rooms use base stats unless the host selects **Full upgrades**. Both sides play by the same rules. Career progress, lessons and equipment stay with the player.
- A rematch keeps the room and requires every human player to agree. Leaving ends the room. A disconnect gets one shared 15-second window.
- Solo play works offline. Account saves and online play need the service. The host decides hits and clients report progress, so results are suitable for casual play.
- Keep original artwork and game assets under the [asset terms](../ASSETS.md). Original code and documentation text use the [MIT license](../LICENSE).

## Release history

| Release | Main changes | Reference |
| --- | --- | --- |
| v0.8.4 | Public lobby, private invitations, live scores, daily totals and melee latency compensation | [Duel lobby](v0.8.md#duel-lobby-and-live-stats) |
| v0.8.3 | Match victories, two-person celebrations, replay controls and updated guides | [Winning animations](victories.md) |
| v0.8.2 | Consistent fighter selection, timed Dodge cues, compact phone display, reconnection and delay tests | [Connection rules](v0.8.md#stability-update) |
| v0.8.1 | Same-room rematches, target switching and stable framing during rapid taps | [Rematches](v0.8.md#rematches) |
| v0.8 | Team Duel, career, equipment, skill ranks, account saves and landscape play | [Player guide](v0.8.md) |
| v0.7 | Eight fighters, matchup testing, 44 lessons and a quick reference | [Fighters and lessons](v0.7.md) |
| v0.6 | Five arenas, World Tour and Survival | [World Tour](v0.6.md) |
| v0.5 | Simultaneous hits, feints, counters, recovery and move previews | [Combat and animation](v0.5.md) |
| v0.4 and earlier | Third-person duels, sword and bow combat, combos, defensive escapes and online invitations | [Earlier engine](../v04/engine.js) |

When a change ships, move it into the history, update the player guide and add a regression test. Keep open questions and measured limitations visible until they are resolved.
