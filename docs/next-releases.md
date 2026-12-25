# Next releases

[Roadmap](roadmap.md) · [Contribute](../CONTRIBUTING.md) · [How the game works](architecture.md) · [Edit map](../AGENTS.md)

What comes next, in which order, and how to build it. **Nothing on this page is in the game yet.**

| Version | What players get | Waits for |
| --- | --- | --- |
| [v0.11.0](#v0110--first-impressions) | A first match that explains itself, one button to play, a livelier title screen | Nothing. Build it first |
| [v0.12.0](#v0120--aim-the-bow-yourself) | Hold **Bow** and drag to aim yourself. A tap still aims for you | Nothing. Try it with a few players before publishing |
| [v0.9.4](#v094--fine-tuning) | Fighters adjusted to real matches | Enough matches |

## v0.11.0 · First impressions

A friend played for the first time in December 2026 and wrote down what he noticed. He liked the game and called it fun. His notes, most important first:

| What he said | What is true today |
| --- | --- |
| Sword and block are hard to understand. Fights felt random. He wanted the tutorial to teach what the game expects. | The [lessons](v0.7.md) cover Guard, parry and counter, but a new player has to find **How to play** first. In a fight, a block, a parry and a guard break differ mostly by the color of their sparks. Until v0.10.4 no word said why an exchange was won or lost. |
| He wanted to press one button and fight someone at once: a person, or the computer if nobody is there. | **Host duel** opens the [lobby](v0.8.md#duel-lobby-and-live-stats). A player has to post a room or pick one. |
| The main menu is crowded. Too many choices for a start. | The title screen offers about ten things to open. |
| Buttons do not react. The menu feels like looking at a picture. He asked for color changes and particles. | Title buttons have few hover and press states. Only the leaves move. |
| He expected music on the title screen. | Music starts with a fight and stops in the menu. |
| A small feedback link, at the bottom or top right of the menu. | [Feedback](development-mode.md#test-tools) is three taps after a match. There is no place for a sentence. |

Build it in this order. Each step ships by itself. Steps 3, 4 and 5 shipped in v0.10.2 and steps 1 and 2 in v0.10.4. Step 6 is open.

### 1. Say why an exchange ended as it did

**Built in v0.10.4.** `outcomes` and `showOutcome()` in `v08/main.js`. Nobody has listened to the two new sounds yet, or watched a new player's replay.

This comes first. A player who cannot read a fight will not stay for the rest.

- Show a short word at the fighter for every outcome: **Blocked**, **Parried**, **Guard broken**, **Dodged**, **Countered**. Give each a color and a sound of its own. Reuse the events the lessons already listen to.
- Keep it visual only. It must not change combat, saves or network messages. Guests must see the same word as the host.
- First check the claim itself. The rules have no dice. Only the computer rival chooses by chance, so "random" means unreadable. Watch a new player's [replay](development-mode.md#test-tools) and note which exchanges surprised them.

Source: `v08/world.js`, `v08/main.js`, `v06/soundscape.js`. Check with `node test/hud082.cjs` and a duel on two devices.

### 2. A first lesson that nobody has to look for

**Built in v0.10.4.** `offerFirst()` in `v07/tutorial.js` asks when a new player first presses **Play**, **Practice**, **World Tour** or **Survival**. The third step is the Parry Drift lesson plus a strike back while the rival is stunned. Not yet tried by a new player or on a physical phone.

- On the first visit, offer **Learn in one minute** before the first match. It can be declined and is never asked twice.
- Use three of the existing drills in a row: strike, hold Guard, parry and counter. The player must do each to continue. Preserve the saved lesson IDs.
- End with one sentence that states the rule: Guard stops a strike, a late Guard parries it, a feint or a skill opens a Guard.

Source: `v07/drills.js`, `v07/tutorial.js`, `v08/main.js`. Check with `node test/drills07.cjs`, `node test/tutorial07.cjs` and `node test/first096.cjs`.

### 3. One button to play

**Built in v0.10.2.** `quickMatch()` in `v08/lobby.js`. Two players who press at the same moment both host. One of them looks again after a few seconds and takes the other's seat.

- **Play** becomes the first button on the title screen. It joins an open public duel if one waits. Otherwise it posts one and waits ten seconds. If nobody comes, the fight starts against the computer and the room closes.
- Use the public rooms that exist. A new queue on the server is not needed while few people play at once.
- Say which it is before the fight: **Rival found** or **Nobody online, playing the computer**. A bot match counts in no public statistics.
- Private rooms stay out of it.

Source: `v08/lobby.js`, `v08/main.js`, `deploy/directory.py`. Check with `python3 test/directory084.py`, `python3 test/check05.py lobby084.cjs` and two browsers that press **Play** at the same time.

### 4. A shorter title screen

**Built in v0.10.2.** `v08/pack.py` groups the six mode buttons. Their IDs did not change. Not yet tried on a physical phone.

- Three choices at first sight: **Play**, **With friends** (host, join, Team Duel) and **Solo** (Practice, World Tour, Survival).
- Career, Fighters, cards and How to play move to the small row at the bottom.
- Invitation links and `#lobby` must open the same pages as before.

Source: `deploy/template.html`, `v08/menu.js`, `v08/main.js`, `v08/edition.css`. Check with `python3 test/check05.py defense05.cjs`, then keyboard, touch and a physical phone in both orientations.

### 5. A title screen that answers

**Built in v0.10.2.** The menu theme is the last row of `phrases` in `v06/soundscape.js`. Nobody has listened to it yet. Judge it by ear before publishing.

- Every button gets a hover, a press and a focus state: a color shift, a slight scale and a click sound. CSS does the first three.
- Add slow embers or a drifting dusk gradient behind the leaves. Stop them under reduced motion and in the CPU renderer if they cost frames.
- Play a quiet menu theme. Browsers allow sound only after a tap, so start it with the first one. The mute button must silence it, and it must stop when a fight begins.

Source: `v08/edition.css`, `v07/journey.css`, `v06/soundscape.js`. Check sound and mute in a browser and with `node test/picks082.cjs`.

### 6. A feedback link

- Small text in the footer of the title screen: **Feedback**. It opens one text field of at most 500 characters and a **Send** button.
- Store the text with the version only. No name, no account, no address. Limit how often one visitor can send, and show the texts in the admin tools only, never in the game.
- This is a new kind of stored data. Describe it next to the [fighter statistics](v0.8.md#fighter-statistics) notice.

Source: `deploy/template.html`, `v08/testing.js`, `deploy/usage.py`. Check with `python3 test/usage086.py`.

**Done when** a first-time player starts a fight within 30 seconds of opening the page, and can say after three rounds how to stop a sword strike. Ask the same friend again.

## v0.12.0 · Aim the bow yourself

A player asked in December 2026 for a bow that depends more on skill. The example was Brawl Stars. A plain tap aims for you. Holding the same button and dragging it sideways lets you aim yourself. Beginners can keep it simple, and experts can shoot where they see the rival running.

| What was said | What is true today |
| --- | --- |
| Shooting should take more skill. | Hold and release is all there is. How long you draw is the only choice. |
| "I see you run left and want to shoot there." | The arrow flies to where the rival stands at the moment of release. Nobody can shoot ahead of a runner, so a rival who keeps walking sideways is rarely hit. |
| One button for beginners and experts. | The **Bow** button knows only pressed and released. It ignores the finger's movement. |

**What a prototype showed.** Rounds with the rules of v0.10.5, where a rival walks sideways and sometimes turns. The shooter fires one arrow. Each value comes from 400 shots.

| Arrows that hit | 4 m | 6 m | 8 m | 10 m |
| --- | --- | --- | --- | --- |
| Quick shot, aimed by the game | 9% | 6% | 8% | 9% |
| Quick shot, aimed ahead by hand, up to 6° off | 84% | 74% | 59% | 44% |
| Full draw, aimed by the game | 67% | 5% | 9% | 8% |
| Full draw, aimed ahead by hand, up to 6° off | 94% | 71% | 59% | 49% |

So aiming adds something real, and the simple shot has to stay useful against a rival who stands, runs in or swings. It did not make the bow too strong for the simple habits of `bowplan.cjs`: the sword still won 97% of the rounds against aimed quick shots and 93% against aimed full draws, compared with 97% and 89% today. In 100 Survival runs each with quick shots and full draws, nobody who aimed reached 30 wins. The computer probably turns and dodges too often for a shot that always leads. People will aim better than that, so these numbers show only that nothing breaks at once.

**The rules**

- **Tap, or hold without dragging:** exactly as today. The game aims.
- **Hold and drag sideways:** the shot turns with the finger, up to 30° to each side. Drag back to the middle and the game aims again. Release to shoot.
- **Mouse:** hold the right button and move sideways. **Keyboard:** **K** keeps the simple shot, since **A** and **D** already move the fighter.
- Damage, drawing time, stamina and stun stay the same. The reward for aiming is that the arrow hits.
- The shooter sees a line on the ground. The rival sees the fighter's body and bow turn, but no line. A shot you can read is a shot you can dodge.
- The simple shot does not get weaker. New players should not pay for this.

Build it in this order. Steps 1 and 2 ship together.

### 1. An angle for the arrow

- Add `aim` to the controls: the angle between the line to the rival and the shot, in radians. 0 is the simple shot. Keep it in `STILL()`, clamp it to ±0.52 in `player()` and pass it with the `bow` strike. `arrow()` already takes a `spread`, which is this angle.
- While drawing and shooting, show the angle through `attackYaw`. Snapshots already carry it and the fighters already turn by it. `set()` clears it, so set it again for `shoot`, and do not add the angle twice in `arrow()`.
- Check the number in `readInput()`. Keep it between packets next to `bow` in `v08/squad.js` and in the duel loop. The release must carry the last angle in the same packet.
- An old host would ignore the angle, so raise `networkVersion`. If a new fighter ships in the same release, one step is enough for both.
- Reflected arrows, finishers and skills stay as they are. In Team Duel the angle counts from the selected rival, and the arrow can hit either one, as today.

Source: `v08/engine.js`, `v08/main.js`, `v08/squad.js`, `v08/reconnect.js`. Check that an angle of 0 changes nothing with `node tools/same.cjs --base main`. Add a test for the angle in both seats, its limits and a rival who walks sideways. Then `node test/delay084.cjs` and `python3 tools/check.py --full`.

### 2. Drag, line and cue

- Follow the pointer that pressed **Bow**. The button already captures it. The first fifth of the button's width does nothing, so a shaky thumb keeps the simple shot. One full width is 30°. Read the angle before `button('bow',false)` clears the press.
- Draw the line in `v08/world.js` for the local player only, from the bow to the edge of the arena. Color it only while aiming by hand. It must work in the CPU renderer.
- Show the angle on the button as well, because the thumb covers the arena on small phones.
- Let `clearControls()` reset the angle.

Source: `v08/main.js`, `v08/world.js`, `v08/edition.css`. Check with `node test/hud082.cjs`, `python3 test/check05.py defense05.cjs` and a phone in both orientations. Steer with the left thumb while the right one aims.

### 3. A place to learn it

- Add **Sidesteps** to the [training dummy](v0.8.md#training-dummy): it walks left and right and turns now and then.
- Add one sentence to the bow lesson: "Drag to the side to shoot ahead of a runner." The lesson still passes with a simple shot, and its saved ID stays.
- Update the touch controls and the bow section in the player guide.

Source: `v08/modes.js`, `v07/drills.js`, `v08/handbook.js`. Check with `node test/training08.cjs` and `node test/drills07.cjs`.

### 4. Measure the balance

- Give the players of the [balance lab](development-mode.md#balance-lab) an aimed shot, and `bowplan.cjs` an archer who aims. The computer rival keeps the simple shot for now.
- Watch **Yura**, **Merve** and **Ferit**, whose arrows hurt most, and pairings where the slower fighter has to run in.
- Keep the [limits for the bow](#v094--fine-tuning). If aimed shots break them, lower the damage of distant arrows in `BOW` before touching the simple shot.
- Compare a host and a guest who both aim. A guest sees the rival a moment late and has to aim further ahead.

### Later: skills that shoot

Fan Volley, Recoil Shot, Firestarter and Quarterly Targets could follow the same drag. Wait until players like it on the bow. Start with **Quarterly Targets**: in the lab, Merve's lead comes mostly from its four arrows, which each aim again by themselves. If the player had to aim them, the skill would take skill and Merve could become fairer in one change.

**Done when** players who aim hit a sidestepping rival clearly more often than players who tap, a new player can ignore all of it and still enjoy the bow, and the limits above hold. Ask the player who suggested it to try it on a phone.

## v0.9.4 · Fine-tuning

v0.9.0 changed the [bow and sword](v0.8.md#bow-and-sword) and introduced [dodge charges](v0.8.md#defense-and-counters). First ask the players who wanted it: is getting close worth the risk now, and is the bow still fun?

Then compare the [fighter statistics](v0.8.md#fighter-statistics) before and after v0.9.0. The combat of v0.8.6 and v0.8.7 is the same. With 100 matches, a fighter who wins half of them can show anything from 40% to 60% by chance. A single pairing needs as many matches for itself, so compare fighters first.

**Where to start.** The [balance lab](development-mode.md#balance-lab) fought 100 matches per matchup and kind of player with the rules of v0.10.1, which added Haluk and Arda. Rounds won in percent:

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
