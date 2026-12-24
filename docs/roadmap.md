# Dusk Duel roadmap

[Play](https://duel.021c3e6c.nip.io/) · [Player guide](v0.8.md) · [Contribute](../CONTRIBUTING.md) · [How the game works](architecture.md)

**Current release · v0.8.3**

All eight fighters now have a [victory animation](victories.md). The next proposed priority is making late defenses fairer online. The work below has no fixed release date.

## Next investigation · Online defense

In a [repeatable test](v0.8.md#network-timing-tests), a player presses Guard 150 ms after seeing Kaien start a swing. With 120 ms of round-trip delay, the host parries and the guest takes the hit. At 0 and 60 ms, both parry. This measures a single exchange. Overall host advantage remains unknown.

1. **Measure the difference.** Record when each player sees the swing, when they press Guard and when the host resolves the hit. Swap sides in both 1v1 and 2v2.
2. **Compare fixes.** Try a small host input delay and a limited allowance for delayed defensive inputs in separate experiments. Compare responsiveness and fairness against the current rules.
3. **Decide from the results.** Require equivalent outcomes for equivalent reactions in the agreed delay range. Keep genuinely late blocks punishable. Recheck perfect dodges, breakers, feints and simultaneous hits with steady and variable delay.
4. **Play against a person.** Repeat on two devices, then on four. Record connection delay, missed inputs and whether the result matched what players saw.

Start with `node test/latency082.cjs` after installing the [test dependencies](../CONTRIBUTING.md). Keep the current 80 scenarios as a baseline. No latency compensation or balance change shipped with v0.8.3.

## Improvement backlog

These are candidates for playtesting. A finding needs evidence before it becomes a rule change.

| Area | Why it matters | What to test next |
| --- | --- | --- |
| Escaping combos | Repeated strikes can feel inescapable. | Compare missed and successful escapes. Distinguish a late tap from low stamina, a snare or a cooldown. Verify the cue on a phone. |
| Fighter balance | Bots flagged some uneven [pairings](v0.7.md#balance-results). | Swap players and hosts for Kaien vs Ren, Talha vs Kaien, Ren vs Enes, and Ahmet Hakan vs Ren or Talha. Record wins, time in stun and readable counters. |
| Team Duel | A balanced [bot score](v0.8.md#reproducing-the-combat-checks) can hide problems when two players focus on one target. | Check target switching, escaped chains, spectator clarity and attack overlap with four people. |
| Motion and mobile play | Small screens and slow rendering can obscure cues. | Compare physical phones in both orientations, WebGL and software rendering, reduced motion, camera stability and the shortest victory poses. |
| Connection recovery | Rejoining needs the original tab within 15 seconds. | Test a switch between Wi-Fi and mobile data on real phones. Host on an iPhone and on an Android phone, send the link from another app and return. Verify that the friend joins without a new link. |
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
| v0.8.3 | Match victories, two-person celebrations, replay controls and updated guides | [Winning animations](victories.md) |
| v0.8.2 | Consistent fighter selection, timed Dodge cues, compact phone display, reconnection and delay tests | [Connection rules](v0.8.md#stability-update) |
| v0.8.1 | Same-room rematches, target switching and stable framing during rapid taps | [Rematches](v0.8.md#rematches) |
| v0.8 | Team Duel, career, equipment, skill ranks, account saves and landscape play | [Player guide](v0.8.md) |
| v0.7 | Eight fighters, matchup testing, 44 lessons and a quick reference | [Fighters and lessons](v0.7.md) |
| v0.6 | Five arenas, World Tour and Survival | [World Tour](v0.6.md) |
| v0.5 | Simultaneous hits, feints, counters, recovery and move previews | [Combat and animation](v0.5.md) |
| v0.4 and earlier | Third-person duels, sword and bow combat, combos, defensive escapes and online invitations | [Earlier engine](../v04/engine.js) |

When a change ships, move it into the history, update the player guide and add a regression test. Keep open questions and measured limitations visible until they are resolved.
