# Dusk Duel roadmap

[Play](https://duel.021c3e6c.nip.io/) · [Player guide](v0.8.md) · [Contribute](../CONTRIBUTING.md) · [How the game works](architecture.md)

**Current release · v0.16.0**

Find and host public games in the [Duel lobby](https://duel.021c3e6c.nip.io/#lobby). Follow scores in [Live stats](v0.8.md#duel-lobby-and-live-stats) or select **Private match** for invite-only play.

## Next versions

v0.9.0 separated dodging from stamina, weakened arrows and made sword strikes cheaper, as players asked. [Next releases](next-releases.md) describes how to fine-tune it.

| Version | What players get | Status |
| --- | --- | --- |
| [v0.11.0](next-releases.md#v0110--first-impressions) | First impressions: all six steps are built | **Play**, the shorter title screen and its music shipped in v0.10.2, the words that explain an exchange and the one-minute first lesson in v0.10.4. The feedback link followed in v0.12.1. A new player still has to try it all |
| [v0.12.0](next-releases.md#v0120--aim-the-bow-yourself) | Arrow skills that you aim yourself | Aiming the bow is built. The skills wait until players have tried it |
| [v0.9.4](next-releases.md#v094--fine-tuning) | Fighters adjusted to real matches and the [balance lab](development-mode.md#balance-lab) | Needs enough [fighter statistics](v0.8.md#fighter-statistics) |

[Testing a change](development-mode.md) shows the tools for that: values to change while you play, replays, feedback and simulations.

Removing stamina is [not planned](next-releases.md#not-planned). It would upset the balance between the fighters.

[Ranked duels and cups](competitive.md): ranked duels shipped in v0.13.0. Cups and seasons come next.

## Checks that need people and devices

1. **Play on separate devices.** Swap hosts on two devices, then four. Compare Wi-Fi and mobile data. Record missed inputs and whether the outcome matched what players saw. Ask whether hits on a guest still feel crisp.
2. **Check the limits.** Reproduce the 220 scenarios with `node test/latency082.cjs` after installing the [test dependencies](../CONTRIBUTING.md). Test asymmetric delay, packet loss and slow rendering.
3. **Look at offense.** Guests still attack late, with less time to counter after a parry or a perfect dodge. Overall host advantage remains unknown. Measure it before changing the rules again.
4. **Observe lobby use.** Try joining the last seat at the same time. Check whether players understand the public default and private invitations. Compare anonymous starts and finishes over several days. A gap alone cannot explain why players left.
5. **Try the new buttons.** Ask players whether they find and hit each [touch button](v0.8.md#touch-controls) on their own phone, in both orientations and in a bright room. Emulated phones cannot answer that.

## Improvement backlog

These are candidates for playtesting. A finding needs evidence before it becomes a rule change.

| Area | Why it matters | What to test next |
| --- | --- | --- |
| Escaping combos | Repeated strikes can feel inescapable. | Compare missed and successful escapes. Distinguish a late tap from low stamina, a snare or a cooldown. Verify the cue on a phone. |
| Fighter balance | Bots flagged some uneven [pairings](v0.7.md#balance-results). | Read the [fighter statistics](v0.8.md#fighter-statistics) first. Swap players and hosts for Kaien vs Ren, Talha vs Kaien, Ren vs Enes, and Ahmet Hakan vs Ren or Talha. Record wins, time in stun and readable counters. |
| Team Duel | A balanced [bot score](v0.8.md#reproducing-the-combat-checks) can hide problems when two players focus on one target. | Check target switching, escaped chains, spectator clarity and attack overlap with four people. |
| New fighters | Haluk, Arda and Sanjar were measured with computer players only. Their faces come from one photo each, with hair, beards and clothes redrawn to stand apart. Nobody has heard their sounds. | Play both against people and compare with the [lab numbers](next-releases.md#v094--fine-tuning). Ask all three whether they recognise themselves. Check the nap, the slow clap, the glasses and the [changing faces](architecture.md#faces) on a physical phone. |
| Aiming the bow | Simulated players and phone emulation cannot tell whether dragging feels right. | Ask players on their own phones whether 90 pixels of drag is too much or too little, whether they see the line past their own fighter, and whether archers win too often now. Compare a host and a guest. |
| Weapons and market | The motions and sounds of v0.10.6 and the gear of v0.15.0 were checked in desktop Chrome, in phone emulation and in the CPU renderer only. Nobody has heard the hits of the new weapons. Prices are a guess: about 100 coins per match against 55,720 for everything, and 10,500 for one legendary set. | Ask players whether they still read a strike, a counter and a finisher at once under flames, wings and armor. Watch how a phone copes with two fighters in legendary gear, and how long the forge takes to open. After a week, ask what they bought first and whether coins come too fast or too slowly. Compare wins with and without gear in rooms with Full upgrades. |
| Introductions | The films were checked frame by frame in desktop Chrome and in phone emulation. | Watch them on a physical phone with sound. Ask whether each skill is clear after one viewing and whether half a minute is too long. |
| New arenas | The four arenas of v0.10.0 were checked in desktop Chrome, in phone emulation and in the CPU renderer only. Nobody has heard their music yet. | Play each on a physical phone. Check that fighters and cues stay readable at night and in the rain, and listen to each theme. |
| Motion and mobile play | Small screens and slow rendering can obscure cues. | Compare physical phones in both orientations, WebGL and software rendering, reduced motion, camera stability and the shortest victory poses. |
| Connection recovery | Rejoining needs the original tab within 15 seconds. | Test a switch between Wi-Fi and mobile data on real phones. Host on an iPhone and on an Android phone, send the link from another app and return. Verify that the preview picture appears and that the friend joins without a new link. Repeat from the home screen icon. |
| Progression and saves | Guest progress belongs to one browser. Accounts have no passphrase reset or automatic conflict merge, and a rating depends on the account. | Check whether new players understand rank 3 choices, gear effects, guest import and the two save-conflict options. |
| Lessons and discovery | Players need to find controls without interrupting a match. | Ask a first-time player to queue a dodge, invite a friend, target a rival and replay a victory without help. |
| First match | A first-time player found sword against block random and the title screen crowded and still. | [v0.11.0](next-releases.md#v0110--first-impressions) plans the answer. Afterwards time a new player from opening the page to the first strike, and ask how to stop a sword strike. |

## Decisions to preserve

- Combat runs at 60 ticks per second on the host. Arenas change scenery and sound only. Keep the combat camera steady and prevent tap-to-zoom during a fight.
- Online rooms use base stats unless the host selects **Full upgrades**. Both sides play by the same rules. Career progress, lessons and equipment stay with the player.
- A rematch keeps the room and requires every human player to agree. Leaving ends the room. A disconnect gets one shared 15-second window.
- Solo play works offline. Account saves and online play need the service. The host decides hits and clients report progress, so results are suitable for casual play.
- Keep original artwork and game assets under the [asset terms](../ASSETS.md). Original code and documentation text use the [MIT license](../LICENSE).

## Release history

| Release | Main changes | Reference |
| --- | --- | --- |
| v0.16.0 | A record of every match for the developers, with health, hits, connection gaps, errors and the controls, a new notice about it and the same switch as before | [Match records](v0.8.md#match-records) |
| v0.15.0 | A new market in a dark forge: 66 goods for a samurai legend instead of the funny ones, with rarities, moving flames and lightning, nine warrior celebrations, and up to 2% bonus per piece with Full upgrades | [Market](v0.8.md#market), [Winning animations](victories.md#for-sale-in-the-market) |
| v0.14.0 | Two more arenas: Sumela Monastery and Science High School in Yomra. Protocol 17 | [Arenas](v0.8.md#arenas) |
| v0.13.0 | Ranked duels with an Elo rating, a leaderboard and the same fighter for both players. Protocol 16 | [Ranked duels](v0.8.md#ranked-duels) |
| v0.12.1 | A **Feedback** link on the title screen, the last step of First impressions | [Feedback](v0.8.md#feedback) |
| v0.12.0 | Hold **Bow** and drag to aim yourself, an aim line and a dummy that sidesteps. Protocol 15 | [Aim the bow yourself](v0.8.md#aim-the-bow-yourself) |
| v0.10.8 | One more fighter: Sanjar with Fair Trade, Horon and Done Properly. Protocol 14 | [Fighters](v0.8.md#fighters) |
| v0.10.7 | Heavier strikes and stronger hit reactions for all fighters, with timing and damage unchanged | [Poses](architecture.md) |
| v0.10.6 | A weapon, stance, strikes and counter of their own for all ten fighters, new winning animations beside the results, and a market with 85 looks for coins | [Fighters](v0.8.md#fighters), [Winning animations](victories.md), [Market](v0.8.md#market) |
| v0.10.5 | An introduction film for every fighter | [Introductions](v0.8.md#introductions) |
| v0.10.4 | A word, a color and a sound for every outcome of an exchange, a one-minute first lesson, new looks for Haluk and Arda, and faces that react to the fight | [Why an exchange ended](v0.8.md#why-an-exchange-ended), [Faces](architecture.md#faces) |
| v0.10.3 | A `#signup` link for new accounts, a line for many sign-ins at once, and **Change passphrase** | [Saves and devices](v0.8.md#saves-and-devices) |
| v0.10.2 | One **Play** button with a computer fallback, a title screen with three choices, menu music, embers and button feedback | [Next releases](next-releases.md#3-one-button-to-play) |
| v0.10.1 | Two more fighters: Haluk with Called It, Power Nap and Secret Sauce, and Arda with Crescendo, False Note and Encore. Protocol 13 | [Fighters](v0.8.md#fighters) |
| v0.10.0 | Four more arenas: Balloon Valley, Temple of the Sands, Aurora Fjord and Neon Rooftop. Protocol 12 | [Arenas](v0.8.md#arenas) |
| v0.9.3 | Repairs for the test tools and the damage log, and simpler code behind them | [Testing a change](development-mode.md) |
| v0.9.2 | A training dummy that guards, shoots, dodges or fights back, slow motion, and who acts first after a hit. For testers: values to change, replays, feedback and the balance lab | [Training dummy](v0.8.md#training-dummy), [Testing a change](development-mode.md) |
| v0.9.1 | A training dummy with a damage log and a graph of the last 20 seconds | [Training dummy](v0.8.md#training-dummy) |
| v0.9.0 | Three dodge charges with one restored every three seconds, weaker quick and distant arrows, skills that survive plain arrows, cheaper sword strikes and a distance hint while drawing | [Bow and sword](v0.8.md#bow-and-sword) |
| v0.8.7 | A card for every fighter with six measured attributes and your own mastery, shown in an album and before each duel | [Fighter cards](v0.8.md#fighter-cards) |
| v0.8.6 | Anonymous fighter statistics from finished matches, with a notice and a switch | [Fighter statistics](v0.8.md#fighter-statistics) |
| v0.8.5 | Bigger, colored touch buttons that fade when a move is unavailable, clearer connection messages, invitations that survive an app switch, saves that retry and fair defense for remote players | [Touch controls](v0.8.md#touch-controls) |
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
