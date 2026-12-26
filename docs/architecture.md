# Architecture

How the engine, the rendering and the network work. The [source map](../AGENTS.md#edit-map) lists the files and tests for each area.

| Topic | Sections |
| --- | --- |
| Rules | [Match formats](#match-formats) · [Follow a hit](#follow-a-hit-through-the-engine) · [Career and saves](#career-and-saves) |
| Presentation | [Arenas](#arenas) · [Motion](#presentation-only-motion) · [Fighter models](#fighter-models) |
| Extending | [Add a fighter](#add-a-fighter) · [Add a move](#add-a-move) · [Tutorial](#tutorial) |
| Online | [Network](#network-ownership) · [Ranked duels](#ranked-duels) · [Latency](#latency-compensation) · [Reconnecting](#reconnecting-during-a-match) |

## Overview

The menu picks a mode and fighters. The engine decides what happens. The renderer turns that state into animation. At the final result the client saves progress and offers a rematch.

[The referee](../deploy/judge.py) runs every online fight with the shared 60 Hz engine. Players send controls and render server snapshots. Locally the browser runs solo fights, training, replays, previews and Quick Fight practice. On a disagreement, compare the referee’s `g.fx` events. A melee `trace` records the move, hit index, committed direction and outcome, including a miss.

These interfaces connect the parts:

| Interface | Role |
| --- | --- |
| `createDuel(pair, builds, watch)` in [engine.js](../src/combat/engine.js), with the computer player in [bot.js](../src/combat/bot.js) | Returns the mutable state `g` and `tick(inputs)`. The optional `watch` hears every hit in `damage()` and the controls of every tick in `moves()` |
| `roster` in [roster.js](../src/combat/roster.js) | Fighters and skills as values, no rules. The place in the list is the fighter's number in saves, statistics and network messages |
| `createFighter(hero, lite, look)` in [fighters.js](../src/fighters/fighters.js) | Returns `root`, `cue`, `celebration` and `pose(player, time, dt, composure = 0)` |
| `sequence()` in [showcase.js](../src/scene/showcase.js) | Records a simulated fight for previews and introductions |

[pack.py](../tools/pack.py) joins the JavaScript files in one shared scope and inserts them into [template.html](../src/template.html), which includes Three.js, artwork and license notices. The [folders](../AGENTS.md#source-and-generated-files) of `src/` are sorted by topic. Edit the source modules and rebuild from the repository root before testing the browser client.

```text
python3 tools/pack.py
```

## Tutorial

The main menu and `#tutorial` open the lesson picker. A fragment such as `#tutorial/breaker` selects a drill by ID and never starts it automatically. During a paused match, **How to play** opens the read-only reference. A fighter's reference text is the `guide` in its block in `roster.js`. `handbook.js` keeps the rest in venue order.

`drillList` defines 12 fundamentals and four drills per fighter. `createDrill(index)` starts a local `createDuel()` and supplies scripted rival inputs. A player must meet the objective in the simulated state or contact events. `drillExample(index, tick)` supplies player inputs for demonstrations and regression tests. Slow playback scales elapsed time by 0.35 in `loop.js`. The engine still advances in 1/60 s steps.

`firstSteps` names the three drills of the first lesson. `offerFirst(go)` asks a player without any progress once, before the first solo or quick match, and `go()` then opens what they had chosen. `dusk.first.v1` remembers that the question was asked. Its last step passes `riposte` to `createDrill()`, which also asks for a strike during the stun after the parry.

Save only completed drill IDs. Keep IDs stable when reordering lessons and ignore unknown IDs on load. Demonstrations, retries and skips grant no credit. Tutorial progress never enters a match snapshot. The guest record uses `dusk.tutorial.done.v1` and signed-in players use the lessons array in their profile.

## Match formats

`setup()` opens the picker for Classic Duel, World Tour or Survival. `teamMenu()` opens Team Duel. `format` identifies the match and `mode` tracks the UI. Classic and Team Duel play to two rounds. Online Tour uses `g.stop` to index five arenas. The first to five wins finishes it. A draw or catch-up keeps the same arena. Each decided encounter has one reward ID.

For solo World Tour and Survival, `soloFormat()` owns progress between fights. `run.begin()` builds a fresh duel with the player in slot 0 and the current rival in slot 1. Its tick wrapper lets the result animation finish, then ends the duel after one round. Early rivals occasionally receive `STILL()` while idle. The pauses shorten with each win and disappear after four wins.

`runResult()` asks `run.resolve()` whether to continue, retry or finish. A draw repeats the same stop. A win increments the run's win count, which selects the next arena and rival. The rival list starts at the chosen opponent, wraps in roster order and skips the player. Tour restores full health and ends at five wins. Survival carries over the winner's HP plus 20, capped at maximum health. It repeats the arenas after five wins and the rivals once everyone has had a turn. The current run lives in memory. `bestWave()` saves the best Survival streak to the active profile.

### Team combat

`createDuel()` accepts two roster indices, or four distinct ones. For teams, seats 0 and 1 form Blue and 2 and 3 form Red. `g.score` and `g.winner` always use side indices 0 and 1, with −1 for a draw. `p.i` is the seat, `p.hero` is the roster index and `p.target` is an opposing seat. A missing input selects a bot. `teamStep()` supplies neutral inputs when an online human stops sending packets.

At spawn each player faces the opponent in the same lane. A one-tick `swap` pulse changes the lock before movement. Selecting a health bar requests a specific living enemy. Ignore allies, eliminated seats and attempts to switch away by tapping the current target again. A committed `attackYaw` survives the switch. Bots prefer another opponent when it is at least 1.25 m closer at their next decision. After damage, `retarget()` replaces a fallen target with the surviving rival. The eliminated player watches their teammate. A body can finish its fall without blocking movement.

Melee tests use the same positions for every opponent. A sweep may generate two contacts or a single miss. Arrows pass through teammates and can hit either opponent. Reflection changes the projectile's owner. `ice` events identify the shooter as `source`, while `i` identifies the victim. Riptide stores the victim in `t.target` when cast, keeping the pull attached if the attacker changes targets. Traps and breakers also filter by team.

A side wins by eliminating both opponents or by having the greater sum of each fighter's remaining HP fraction when the timer expires. Simultaneous team elimination or equal fractions give a draw. The first side to two wins takes the match.

## Career and saves

Guest progress stays on the device in `dusk.career.v1`, `dusk.tutorial.done.v1`, `dusk.duel.survival.v1` and `dusk.looks.v1`. A guest can earn local XP in regular solo and judged online games. Registration keeps completed lessons and starts a separate account with base fighters, zero XP, no purchases and 300 coins. Existing accounts retain their previous progress. Signing out restores the guest slot.

Account changes follow two paths through the same-origin [profile API](../deploy/profiles.py) at `POST /duel?profile=1`. Credentials stay outside match packets.

- **Preferences and purchases** use `save` with the expected revision. The server keeps the authoritative counters, Survival best and inventory. It accepts lessons and equipment choices and checks purchases. If the revision is stale, HTTP 409 returns the server copy. The UI offers **Load server save** and **Keep this tab**. Neither choice can erase receipts or return purchased items. `flushProfile()` serializes saves and retries after 15 seconds or when the browser reconnects. `dusk.pending.v1.<name>` survives a restart.
- **Match rewards** use a separate receipt for each player and server-issued match ID. The unique key in `awards` prevents double credit. `award()` records the receipt and updates matches, wins, XP and skill uses in one transaction without advancing the preferences revision. Ranked results and both awards commit together. A rematch gets a fresh ID. A decided online Tour stop gets its own receipt and counts only new skill uses. The final stop uses the match ID. Draws and forfeits pay nothing.

[receipts.js](../src/menus/receipts.js) stores each pending claim separately as `dusk.award.v1.<name>.<id>` before submitting it to `POST /duel?profile=1&receipt=1`. The server returns the latest counters for that player even on a retry. Reloading the page or reconnecting resumes pending claims. Both preference choices preserve credited results. See [test/receipts.py](../test/receipts.py) for two wins arriving in either order, lost acknowledgements and stale saves.

For solo Classic, Tour, Survival and Team Duel, [solo.py](../deploy/solo.py) issues a ticket during the countdown. It binds the account, fighters, mode, equipment, bot seed and combat rules. Tickets for later stops use a verified predecessor. Survival carries forward the remaining health plus 20, capped at maximum health. The client records its own controls and sends them with the claimed outcome. A time-limited Node process replays the fight from the packed page. The server stores the ticket and outcome, discards the controls and applies the verified uses. A ticket expires after seven days or a rules change. A previously credited receipt remains available. Missing the start ticket means local practice for a signed-in player.

`cast()` increments `p.uses[j]` once per successful skill, including multi-hit skills. Round resets preserve builds and use counters. The guest formula in `earnCareer()` and the server formula in `award()` must stay aligned. See the [player guide](player-guide.md#career) for amounts. See [self-hosting](self-hosting.md) for proxy headers, cookies and storage.

`players.role` is empty or `developer`. Only the admin panel writes it, and the answers to `state`, `login` and `register` carry it if it is set. `isDeveloper()` in [cloud.js](../src/menus/cloud.js) reads it.


### Market

`looks` contains owned IDs and a slot map per fighter. Adding an ID requests a purchase. `settle()` reads the packed catalog, checks the price against 300 plus lifetime XP less the prices of owned goods, and charges for an ID at most once. It drops unaffordable selections and retains older inventory. Changing a price changes every owner's balance. Removing a good returns its cost. **Never reuse a good's ID.**

`careerBuild()` derives local bonuses. The server's `loadout()` independently checks level requirements, skill rank, path, ownership and slot for a verified game. `gearBonus()` grants 1% or 2% per eligible worn piece. Combined bonuses cap at 8% each for power, guard and speed. A missing build produces base stats. Balanced and ranked games use base stats, as do online guests even with Full upgrades. Computer players also use base stats.

`dress()` in `world.js` draws visible equipment. In a casual online match the server sends the approved look. The page filters IDs by slot with `cleanLook()`. A weapon follows the owner's strikes and reach from `roster.js`. Only the numeric build enters combat. Damage rounds after applying power and guard. Speed changes movement while attack timing stays fixed. Use `skillCost()` and `skillCooldown()` in the interface and simulation.

The workshop has shapes for solid things and three for those that move or bend: `sheet()` for skins and cloth, `blaze()` for flames, frost and souls, and `arcs()` for lightning. Flames rise in the world, however the thing is held. A `build()` returns the function of time that moves them. The shop draws in the forge. It has the name `'forge'` instead of a venue number, so nobody can fight there and new arenas keep counting on.

## Arenas

The array index in `venues` is the venue ID used by both clients. Keep this order aligned with the scenery builders, sky palettes and sound selection.

| ID | Arena | Scenery source |
| --- | --- | --- |
| 0 | Bosphorus Fortress | [bosphorus.js](../src/arenas/bosphorus.js) |
| 1 | Frozen Kingdom | [winter.js](../src/arenas/winter.js) |
| 2 | Last Frontier | [frontier.js](../src/arenas/frontier.js) |
| 3 | Dragon’s Passage | [dragon.js](../src/arenas/dragon.js) |
| 4 | Sakura Shrine | [sakura.js](../src/arenas/sakura.js) |
| 5 | Balloon Valley | [cappadocia.js](../src/arenas/cappadocia.js) |
| 6 | Temple of the Sands | [egypt.js](../src/arenas/egypt.js) |
| 7 | Aurora Fjord | [fjord.js](../src/arenas/fjord.js) |
| 8 | Neon Rooftop | [rooftop.js](../src/arenas/rooftop.js) |
| 9 | Sumela Monastery | [sumela.js](../src/arenas/sumela.js) |
| 10 | Science High School, Yomra | [school.js](../src/arenas/school.js) |

Each module from arena 5 on stores its builder in `sceneries` under its ID. The relay refuses a venue outside `VENUES` in `deploy/directory.py`. A solo World Tour takes the first five stops of the route. Survival and online routes use all of them.

`showVenues()` moves the game canvas into the draggable panorama. `stopPan()` cancels its animation frame and returns the canvas. Both `world.panorama()` and `world.draw()` call `arenaManager.select()`. On a change it disposes the old environment's graphics resources and builds the new sky, scenery, deck and particles. Fighter meshes stay in the world.

Use `stageKit` for seeded randomness and geometry, and its `flames()` for fire. Call `batch()` to flush vertices and reset the local coordinate frame. A scenery builder can return an animation function receiving `time`, `dt` and `camera`. Check the scene through the software renderer as well as WebGL. All locations use the engine's 13.5 m movement radius. Keep geometry and weather independent of collisions and hit tests.

`scoreMusic(index)` schedules each arena's melody against the Web Audio clock. Switching locations fades the previous theme. Keep this work outside the combat tick and check pauses, mute and returning to the menu after changing arenas.

[Landmarks](../src/arenas/landmarks.js) adds a static batch in each venue’s local frames. [Materials](../src/arenas/materials.js) bakes a base shadow into the vertex colors and adds joint patterns to broad upright faces in High on WebGL. The painted deck drives its own shallow relief. High on WebGL uses a single noise texture for clouds and ripples on the Bosphorus, the river in Dragon’s Passage and the fjord. Light halves the texture width and height. The choice lives in `dusk.scenery.v1`. A change that alters the resolved detail level rebuilds the environment on its next draw.

[The crowd](../src/arenas/crowd.js) uses four sections of eight front-row spectators. High adds seven people behind each section. Seats light up from the center out, one section at a time in rotation. Each section batches the people, scarves, glow and structure separately. The camera hides any stand that would obstruct a nearby fight. The scenery, landmark and crowd builders use separate seeded generators. Reactions sample the match clock and effect history. The forge skips these additions.

### Check the stands

The [Bosphorus clip](arena-crowd.gif) shows one section at **High** detail using the software renderer. The simulated audience grows from zero to one to five viewers, then returns to zero. Only the first and fifth scarves light up in this section. The other three are in the other stands. A heavy hit triggers the cheer.

1. Start a public Classic duel on a [local server](self-hosting.md#play-locally). Open **Duel lobby → Live stats → Watch** in another tab. Check the count on both fighters’ screens and in the gallery. Switching cameras should leave the count alone.
2. Open a second viewing tab, then close it. Expect the count to rise to two and return to one. Check that **Light** keeps the scarf and that reduced motion stops the cheer. With both tabs closed the crowd stays, with no glowing scarves.
3. Reopen **Watch** before the match ends. Start a rematch and check for a fresh count. Repeat with a private duel and confirm it stays off the public list.

[Arena tests](../test/modes06.cjs) check scarf geometry at several counts up to 32 viewers. [Gallery tests](../test/competition.py) exercise read-only connections and match outcomes with zero, one and ten viewers. Measure [server capacity](roadmap.md#private-pilot) separately under sustained load.

## Follow a hit through the engine

1. `controls.js` converts held controls and one-shot presses into inputs. Each slot receives one input per simulation tick. An omitted or null input invokes the bot. Use `STILL()` for an inactive opponent in tests.
2. `player()` advances each fighter. `queueImpact()` captures the attack direction when a move crosses a contact phase. `physics()` resolves collisions before `resolve()` evaluates queued attacks. Keep melee reactions in `applyContact()` after all melee tests. Otherwise a stun can change the other fighter's pending strike. `test/combat05.cjs` holds the case that shows why. Send every blow that can be defended through `deliver()`. It lands at once on a local fighter and may [wait for a remote one](#latency-compensation).
3. `loop.js` uses `impactPose()` to display the contact even if a render frame skipped the hit tick. A heavy hit can hold the displayed pose while inputs and simulation continue. `world.js` positions the model using `attackYaw ?? yaw`. The local forward axis is −Z. `fighters.js` aligns the active edge to the move's reach and animates recoil from `react`, `reactTime` and `reactSide`. `blows()` in `world.js` reads the rest from the events: `landed` holds a strike at its contact for 50 to 75 ms before the picture catches up, and `struck` lets a body swing for 0.8 s after a blow. Both change the picture only, so the stun may be over while the body still sways. [reactions.js](../src/fighters/reactions.js) holds the ways to dodge, take a hit and fall. The time and side of a blow choose one, so both screens and a paused replay agree without a new network field. The two pairs of first strikes in [moves.js](../src/fighters/moves.js) take turns on each screen by itself.

After a knockout the `result` stage plays out the deciding move, knockback and fall at `knockoutPace()`. Recoil Shot and Frostfall use the same `arc` and `leap()` as in combat so landing stays synchronized with the move. The result timer runs at normal speed. No strike is resolved there.

## Presentation-only motion

Host and guest draw motion from the same state. Poses and effects stay out of the combat simulation and network messages.

Every fighter has a weapon and motions of their own. A motion in [moves.js](../src/fighters/moves.js) is a list of keys: the time, the right hand with its weapon, the body, the left hand and extras such as a hop or a spin. `perform()` in `fighters.js` lays it over the pose, bends arms and legs, turns the edge of the weapon into the cut and keeps it above the deck. **The engine alone decides when a blow lands**, so a strike must point straight ahead at the moment given at the top of the file. `node test/poses05.cjs` measures that.

**Match victories** use the last 2.2 seconds of the existing 3.2-second result. `victoryTime()` checks the score or solo ending and excludes lessons. `victoryFrame()` builds a temporary scene for the winning seats, including an eliminated partner. The first second keeps the original knockout. The game clock controls the sequence, so a pause freezes the pose and a reconnect resumes from the host’s time.

The motion is `win` in `moves.js`. `honours` in [honours.js](../src/scene/honours.js) draws the scenery of the same name, and `cheer()` plays the sounds. After the match `curtainCall()` keeps the winners on stage beside the results. `state.aside` tells the camera which part of the screen the panel leaves free. A new match or the title screen ends the scene. The move viewer samples the same scene at 60 Hz in slot 6. Reduced motion uses one still pose in a match and pauses the preview until the player starts it.

- **Composure** — `world.js` passes a separate fourth argument to `pose()`. Use 1 for an opening stance, 0 for combat and −1 for defeat on time. The engine's `player.rest` only controls stamina recovery.
- **Move viewer** — A seek rebuilds blade trails and resets the cloth, lean and skirt motion. Rotating a paused preview reuses the current pose, including the exact frame where playback stopped.
- **Camera** — The match camera follows the fighter at a steady distance as the angle changes at melee range. Limit double-tap suppression to gameplay. Rapid strikes must still reach the combat engine, and browser zoom must remain available outside the game surface.
- **Cloth** — `drape()` simulates the scarf in arena space. It restarts from a settled shape when `dt` is 0, so scrubbing a preview stays repeatable.
- **Dust** — `pose()` sets `cue.dust` on a landing. `world.js` draws and clears it.

### Introductions

`makeFilm(hero)` in [intro.js](../src/scene/intro.js) builds a list of shots. A shot has the frames of a recorded fight and a `track`: the frame to show at each 1/60 s of the film, so slow motion is only a denser track. The skills, the counter and the finisher come from `sequence()`, as in the move viewer. When a skill changes, its scene changes too, and the slowest moment follows the hardest blow. `entrances` holds the controls with which each fighter walks on.

`film` in [roster.js](../src/combat/roster.js) holds the arena, the rival, two faces for the close-up and three lines. A fighter from the admin panel borrows the film of the fighter they are `like`, with lines of their own.

`filmCamera()` follows the middle of the two fighters and steps back until both fit. `rigs` names the camera moves and `rigFor` picks one per skill. Everything on screen follows from `film.time`, so set it and call `film.draw()` to look at any moment. With reduced motion the camera and the titles stand still.

## Fighter models

The roster index identifies the fighter. `style` selects the timing of the strikes, the kind of finisher and whether the bow or the dodge comes first. Weapon and motions belong to the fighter. Each fighter has independent maximum HP. Merve and Ferit share Yura’s style, Talha, Ahmet Hakan and Arda share Ren’s, and Enes, Haluk and Sanjar share Kaien’s. Use the hero ID for skill lookup, pose, UI, clothing and effects. Combat seats are independent of hero ID.

`createPerson()` in [people.js](../src/fighters/people.js) builds a person from faces ([heads.js](../src/fighters/heads.js)), hair and beards ([hair.js](../src/fighters/hair.js)) and hands and outfits ([clothes.js](../src/fighters/clothes.js)). The guests start from their own proportions, while Kaien and Yura share an averaged face and Ren wears a mask. [fighters.js](../src/fighters/fighters.js) attaches them to the animated skeleton. Armor, limbs and the weapon come from [costume.js](../src/fighters/costume.js), and everything that hangs loose from [cloth.js](../src/fighters/cloth.js). `portraits()` creates the picker images from the same models, or one larger picture for a fighter card.

The built-in fighters have individual head, wrist, glove and boot proportions. These change the visible meshes while the rig keeps its joint positions, ground contacts and weapon grips. In `clothes.js`, the eight guests each have a default fit for the waist, shoulders and sleeves. Purchased outfits and custom fighters keep their own cuts. The scarves and sashes in `cloth.js` update their folds and surface normals as the cloth moves.

`livingMaterial()` in `fighters.js` shades skin, cloth, hair and metal in one draw call. Each vertex carries its shine and material in `aux`. The weave follows local garment coordinates and fades with distance. The [CPU renderer](../src/scene/software.js) uses lighter meshes and interpolates lit colours across larger opaque fighter triangles. [poses05.cjs](../test/poses05.cjs) checks both mesh sizes and validates positions, normals, colours and material attributes on all eleven fighters.

In `world.js`, `follow()` moves one small shadow map along with the fighters and turns it off for the rest of the visit when frames stay above 31 ms. Beyond 2.9 m a head draws about half of its hair. The face layout notice ships in [MEDIAPIPE.txt](../src/fighters/MEDIAPIPE.txt) and in the generated client.

Both renderers build the models and cache their portraits on first use. A direct duel can start without creating the other nine fighters. The first visit to the full picker loads the rest.

On WebGL, `frameBudget()` in [world.js](../src/scene/world.js) samples elapsed time during play. Two slow windows of 24 frames lower the pixel ratio one step. Five fast windows restore one step. A pause clears the sample. This resizes the 3D drawing buffer independently of the HUD, camera aspect, combat clock and network. High and Light keep fixed limits. [Mobile checks](../test/mobile200.cjs) cover slow frames, recovery and manual settings.

### Movement

Each of the eleven built-in fighters has a movement profile in [moves.js](../src/fighters/moves.js). It controls stride length, contact cadence, shorter retreat and side steps, weight transfer, breathing, shoulder and weapon carriage, guard bracing and settling into recovery. Made fighters inherit the profile of `whoseMoves(hero)`. Low stamina subtly lowers the ready stance and hands. These are presentation-only; the engine still owns position, velocity, stamina, and timing. The stance layer is excluded from the authored contact frames, introductions and victory performances. Foot anchoring and pose blending remain shared. [movement.cjs](../test/movement.cjs) checks all eleven styles, fatigue and directional transitions, while [poses05.cjs](../test/poses05.cjs) checks animation contacts and planted feet.

### Faces

![Haluk and Arda angry, furious, hurt, shocked, winning and knocked out](faces.jpg)

Each human face uses 468 connected landmarks. Shallow changes around the brow, cheekbones, jaw and chin preserve the eye and lip anchors used for expressions. Kaien and Yura have fabric veils fitted over that surface. Ren has a separate sculpted mask in `clothes.js`.

`FEELINGS` in [people.js](../src/fighters/people.js) lists the faces a fighter can make as amounts for brows, lids, pupils, jaw, mouth corners, teeth and tongue. `expressive()` in [heads.js](../src/fighters/heads.js) turns the amounts into movement. It finds its way by the numbered points of the face, so it fits any measured face, and hairs follow their roots. Ren's mask moves its paint, and the scarves of Kaien and Yura leave eyes and brows.

`feeling()` in [fighters.js](../src/fighters/fighters.js) picks the face from what the fighter is doing: rage in a strike, gritted teeth in Guard, one eye shut behind a bow, pain or shock after a hit, worry below a quarter of health. Between moves everyone falls back to `mood`, and winners wear `cheer`, both set in [roster.js](../src/combat/roster.js). A celebration can name `faces` of its own in [moves.js](../src/fighters/moves.js). Haluk's mood is `angry`. Faces are display only and never reach the engine or the network.

## Add a fighter

Any number of fighters works. Menus, lessons, Survival, saves and statistics follow `roster`.

1. Append the fighter's block to [roster.js](../src/combat/roster.js), after everyone else. Saves and statistics use the position, so never insert, reorder or remove one. Then run `node test/roster093.cjs` and work through the list it prints: names, colors, texts, icons, the card row in `cards.js`, the finisher lesson and the test sliders.
2. Append the same name to `FIGHTERS` in [reconnect.py](../deploy/reconnect.py). The relay refuses fighters it does not know.
3. Each skill needs its own ID, icon, effects and coaching line. See [Add a move](#add-a-move).
4. Set `look` in the roster entry to borrow another fighter's body. Remove it once `people.js` and `fighters.js` have a body for the new position: a row in `who` in [people.js](../src/fighters/people.js) and in `FACES` in [faces.js](../src/fighters/faces.js), `ownWear` in [clothes.js](../src/fighters/clothes.js) and the lists by fighter in the files next to it, colours and build in [fighters.js](../src/fighters/fighters.js), a weapon in [arms.js](../src/fighters/arms.js), a block in [moves.js](../src/fighters/moves.js) and the scenery of the celebration in `honours` in [world.js](../src/scene/world.js). Choose a `mood` and a `cheer` for the face.
5. Write the fighter's `film` and add an entrance to `entrances` in [intro.js](../src/scene/intro.js). Run `node test/intro105.cjs` and [watch it](#introductions).

A face is 468 points in the layout of MediaPipe Face Mesh and two iris centres, in the frame of the others: chin at y −0.068, 0.2435 wide, the rim at z −0.004. Each point has a tone, as a factor on the skin colour, and a share of beard. A face measured from one photo keeps its expression, so move it 15% to 40% towards the average face. Ask everyone for their consent before their face goes into the game.

A skill that stores something on a fighter must leave the others unchanged, or `node tools/same.cjs --base main` reports every old fight as different. Arda’s `encore` exists only on a fighter who has an Encore.

[cast094.cjs](../test/cast094.cjs) checks the relay's list and plays the game with 9, 12 and 20 fighters. Its `--page` option writes such a page, to look at the menus.

An open tab or an undone release may know fewer fighters than a save holds. Pages and the account service both keep the extra ones.

### Fighters from the admin panel

A server can add fighters that nobody wrote by hand. Each is one line of data in [guests.py](../deploy/guests.py), and the public game has none. `problem()` there is the whole format: name, title, health, colour, `mood`, the fighter whose weapon and body they borrow (`like`), three existing skills of the same style and slot, and a look. The look holds the measured face, colours, and the numbers of the guests whose hair, beard and clothes to use. It may also hold what `EXTRAS` lists: `brows` and `fuzz`, the measured brows and where the beard grows, and `crop`, a plain short cut on the head of swept hair. A studio sends these only to a game that lists them, because an older game refuses a file with more.

[pack.py](../tools/pack.py) refuses a bad file and puts the good ones into the page as `madeFighters`. `madeFighter()` in [roster.js](../src/combat/roster.js) turns each into a roster entry with `made`, which `people.js` and `fighters.js` read. `at` is the fighter's number in saves and messages and never changes, so a hand-written fighter added later goes behind the made ones. Use `roster[hero].like`, not the number, to tell whose victory or body a fighter has, and `whoseMoves(hero)` in [moves.js](../src/fighters/moves.js) for the weapon and the motions. A made fighter shares skill IDs with others, so look a skill up by fighter and ID. Duelists compare `castMark`, so a tab that is older than a new fighter is asked to refresh. The studio in the panel draws its preview with a few files that it cuts out of the page. `helpers` in `pack.py` says which others those need.

[cast094.cjs](../test/cast094.cjs) plays with one made fighter per style, and [guests100.py](../test/guests100.py) covers the format. Other tests must pass with any number of them, because a server runs the full suite with its own.

## Add a move

Use Ren's **Twin Fangs** (`fangs`) as a two-hit example.

1. Define the skill in its fighter's block in [roster.js](../src/combat/roster.js), with `reach`, `cone`, `damage` and `hits` for a blade. Run `node test/roster093.cjs`. It lists what the skill still lacks: icon, lesson, handbook text, pose, and a rule that makes it do something. `moveTable` in `engine.js` builds the moves from the block. `moveSpec(p)` exposes duration in seconds, normalized `hits` (0.30 and 0.65 for Twin Fangs), reach in metres and cone half-angle in degrees. `range` sets the preview's starting distance. Only `reach` sets the melee distance limit.
2. Set commitment in `cast()` and movement in [techniques.js](../src/combat/techniques.js), one function per skill ID. Teach the computer player when to use it in [bot.js](../src/combat/bot.js). Melee skills with `damage` use the shared contact path. Projectiles and traps have separate branches in `resolve()`.
3. Pose the move using the shared hit phases, as `skills` in the fighter's block in [moves.js](../src/fighters/moves.js) or as a function in [poses.js](../src/fighters/poses.js), named by the skill's ID. Add any world effects and sound, then update the glyph and demo inputs in `showcase.js`. A fourth skill slot also needs changes to cooldown arrays, controls, preview slot numbers, career saves, profile migration and network validation.
4. Update the reference, lesson cue, objective and `drillExample()` inputs. Check both a successful attempt and a failed one against the new contact timing.
5. Run `node test/cards087.cjs`. It repeats every move in the engine and prints new rows for `cards.js` when the attributes changed.

## Network ownership

The simulation tracks `dodgeCharges` (0–3), `dodgeRecharge` (0–180 ticks) and `dodgeLockout` (0–27 ticks) per fighter. Advance timers once per fight tick before input, including during hitstun and delayed contacts. Only an executed dash spends a charge. The cooldown `cd` still reports seconds until the next available dodge. Guests validate the three fields together.

Raise the protocol for any message, fighter or venue that an older client cannot handle. The [changelog](../CHANGELOG.md) names the protocol of each version. It is `VERSION` in `deploy/reconnect.py`, and `pack.py` puts it into the page as `networkVersion`. Reject incompatible joins without consuming a waiting seat.

### Public rooms and live stats

The UI defaults to public hosting. The relay lists a room only when the host explicitly sends `public: true`. Guests join by a random public `id` on the matching WebSocket endpoint. Private rooms accept an invitation `key` instead. Keep both separate from reconnect tickets. Public rooms use the relay exclusively and reject WebRTC signaling.

While visible, the lobby sends `{"op":"browse","version":19}` to `POST /duel?matches=1` every five seconds. The same-origin response contains three arrays.

| Array | Contents |
| --- | --- |
| `waiting` | Joinable rooms with a public ID, mode, venue, upgrade rule, whether they are ranked, occupied human seats and capacity. |
| `live` | Public matches, rules, arena, human seats, score, round, pause and delay. The optional `watch` field is a public listing ID. The optional `viewers` field counts open viewing sockets. |
| `days` | Anonymous public starts and completions by UTC date, newest first, for today and the previous six days. |

Only the referee updates public scores. The host supplies latency. `GET /duel?watch=…&version=19` returns a read-only projection for a live public listing. [spectate.py](../deploy/spectate.py) removes match and receipt IDs, drops intermediate states while clients are slow and enforces separate viewer limits. Viewers and empty-lobby practice have no match records, awards or votes. The lobby disconnects when its dialog closes.

A viewer is counted after the read-only WebSocket opens. The count is scoped to the public listing and match serial. It resets on rematch, and a departing viewer from an old match cannot change the new count. The gallery cache includes the count so a change reaches other viewers even during a pause. Fighters get the count on the next referee picture. The value sits beside `g`, outside the simulation and replay. No spectator identities enter the scene or the directory.

### Ranked duels

[ranked.py](../deploy/ranked.py) keeps the results, [judge.py](../deploy/judge.py) runs the fight, [ranked.js](../src/online/ranked.js) shows both. A room is ranked if the host's first message has `ranked: true`. The relay finds the account of each seat from the sign-in cookie that the browser sends with the socket, and refuses guests (`signin`), the same account twice (`self`) and a join without `ranked: true` (`ranked`), so nobody plays for points without having agreed. `paired` then carries both names, ratings and numbers of duels, host first.

A ranked room never uses WebRTC, and no player decides a hit. `decides(link)` in [online.js](../src/online/online.js) is false for both, so the host plays like a guest. `Contest` follows the messages:

1. `ready` must name an allowed fighter, `classic` and base stats. `start` must repeat what both players confirmed. Before that, `confirmPick()` sends fighter 0, so that a rival's choice is not even in the page.
2. With `start` the judge begins the fight. Both players send `ctrl`, which goes to the judge and never to the rival, and both get the same `world`. A room refuses a `world` from a player. The relay itself answers `ping`, so the delay shown is the one to the server.
3. A pause or a lost line stops the fight for both. The last `world` also carries the replay, which the host's page adds to its [match record](#match-records), and the result is written down.
4. Whoever sends `bye`, breaks the protocol, stays away for 15 seconds or pauses for more than 40 loses. If both are away, or a player leaves while the rival is away, there is no result.
5. `{"op":"ranked", …}` tells each player the outcome, before the room closes.

**The judge** is a shared Node worker for ranked and casual play. The server validates inputs, dispatches controls to a single match and confines simulation failures to that match. A worker failure ends affected matches without awarding a result. The worker reads engine modules from the packed page. Keep that page and the server on the same revision.

**Ratings** advance from the last applied row. [ranked.py](../deploy/ranked.py) rebuilds from the database after corrections, deletions and season boundaries. The first five meetings per pair per UTC day affect Elo. Ten rated matches are needed for placement. [competition.py](../deploy/competition.py) advances an eligible private cup pairing inside the same transaction, even when Elo no longer changes. The [rules](competitive.md) cover placement, byes and the trial ladder.

Two players may take the same fighter here, and only here. `double()` in `world.js` builds the second model. Look models up with the seat, as in `world.model(hero, seat)`.

To try it, start [tools/serve.py](../tools/serve.py) with a fresh `STATE_DIRECTORY` and create two accounts in two browser profiles.

### Fighter statistics

Each browser reports its own player once, when a match is decided. [usage.js](../src/reports/usage.js) counts fresh presses in `button()` and results in the event loop of `frame()`. Hosts and guests receive the same events, so both count alike. An arrow's `hit` names its shooter in `source`, and a bow shot's `loose` carries its `charge`. The engine already counts skills in `uses`.

`countMatch()` sends `{"op":"played", …}` to `POST /duel?matches=1`, the lobby's address, so a proxy needs no new rule. It sends no cookies, ignores failures and never retries. Lessons, draws, unfinished matches and offline play send nothing. The first result screen shows the notice instead of sending. `dusk.statistics.v1` keeps the player's choice in the browser.

[usage.py](../deploy/usage.py) accepts only known fields within limits, up to 2 KB, and 240 requests per address and hour. Addresses stay in memory. It adds the numbers to one row per release, fighter, mode, kind of rival and upgrade rule, and keeps 12 releases. `{"op":"totals"}` returns all rows. Reports can be faked, so never use them for rankings or rewards.

### Match records

A total cannot explain one strange death, so [matchlog.js](../src/reports/matchlog.js) also records every single match while the game is in development. `openRecord()` starts one in `start()`, `recordFrame()` runs with every picture and `closeRecord()` ends it in `finish()` or `menu()`. Lessons, training and replays have none.

- **Two sources.** The browser that decides the hits passes `watchFightFor()` to `createDuel()` and learns the name of every move. A guest reads hits from the events it was shown. The host puts a random number into `g.match`, so both records name the same match. Compare them to see what a guest missed.
- **Waits.** When the other browser is silent for more than 0.4 seconds, `waits` keeps the length and the health on this screen before and after.
- **Controls.** The host of a duel and a solo player add `recorder.save()`, the same file the [test tools](balance.md#test-tools) save and play. Touch controls send two decimals, so the file stays small.
- **Sending.** `POST /duel?profile=1&record=1` is the address of the accounts, because a proxy may take the session cookie off every other request. The relay adds the account name. Nothing leaves before the notice was on the screen or while **Count my matches** is off. A record stays under `dusk.records` in the browser until the relay has it, also for the next visit. If the relay refuses one, the page sends it again without hits and controls, and the relay logs the status and the field that was wrong, never the content. A page that is put aside sends an unfinished record, which the finished one replaces.
- **Storage.** [matchlog.py](../deploy/matchlog.py) checks every field and keeps the records in `duel-matches.sqlite3` for 30 days. No request returns them. A browser can send anything, so look for errors in them and never base a reward on them.

### Feedback link

`#tellUs` in the footer opens one text field. [testing.js](../src/reports/testing.js) sends `{"op":"note","release":…,"text":…}` to the same address, without cookies. `Notes` in [usage.py](../deploy/usage.py) accepts 1 to 500 characters, drops invisible ones and allows five notes per address and hour. It keeps the newest 500 in `duel-notes.json` under their release. Nothing on the public address returns them.

### Test tools

`testing` is true on addresses that start with `test-` and on `localhost`. Everywhere else [testing.js](../src/reports/testing.js) stays silent.

- **Values.** `tunables` in [tuning.js](../src/reports/tuning.js) lists every value that may change, with its limits. `tune()` writes the given ones into `roster` and puts all others back to normal. The host adds its changed values to `ready`, and a guest on a test address takes them. The live address ignores them. Skills keep their main number in `amount`, `damage`, `cd` or `cost`, so read it from there and never repeat it in the engine.
- **Replays.** The same start and the same controls give the same fight. `recordFight()` is a `watch` that notes the controls whenever they change, for computer players too. `openReplay()` checks the file, sets its values and returns something that runs like a duel. `studyReplay()` runs the whole fight at once, in about ten milliseconds, and returns samples, a log and the result of every round. [replay.js](../src/reports/replay.js) draws both. To go back, it runs the fight again from the start, because the engine keeps private state that nobody can save. With changed values it passes the rounds of the real fight as `plan`, so each round starts at its own controls. `#replay=` with the deflated file in base64url opens a replay on any address for an account that `isDeveloper()`, and the fight never leaves the browser. Closing it puts all values back to normal.
- **Feedback.** `{"op":"feedback"}` adds one answer to a sum per release and matchup in `duel-feedback.json`. `{"op":"votes"}` returns the sums. The relay answers both with 404 unless its page has a test address.

### Latency compensation

Players measure their connection to the referee with ping and pong. Public listings show the host’s delay estimate. Clients render snapshots at the most recent accepted simulation time. The local transport fixture also exercises the older browser-to-browser probes.

Each `ctrl` message carries `seen`, the simulation time of the last frame that guest was shown. `readInput()` checks it in both modes. The engine turns it into `lag`, the number of ticks that seat is behind, capped by `DEFENSE.patience`. Local players and bots have no lag, so solo play and lessons are unaffected. A client that does not send `seen` plays by the old rules.

`deliver()` keeps a blow in `held` if its target has lag and is free to defend. The target and a sword attacker stand still meanwhile, and `touch` marks the contact on every screen. `settle()` lands the blow when the target starts a defense or when `seen` passes the contact. Guard, Dodge and Jump start `lag` ticks ahead, so parries, perfect dodges and heights are judged from the press. A round cannot end while a blow waits. Send the frame with a new `touch` at once, and let the guest report it at once, to keep the pause short.

This rule replaced two alternatives. The table shows how long after seeing Kaien start a swing a player can still guard it, at 120 ms of round-trip delay. `test/latency082.cjs` checks that equally fast hosts and guests get the same result at 0, 60 and 120 ms.

| Rule | Host | Guest | Price |
| --- | --- | --- | --- |
| None | 250 ms | 117 ms | |
| Stretch the first two swings | 250 ms | 183 ms | Arrows, skills, finishers and dodges stay unfair |
| Delay the host's controls by 133 ms | 117 ms | 117 ms | Everyone reacts late |
| **Let the blow wait for the guest** | 250 ms | 250 ms | An unanswered hit lands about 150 ms later |

### One-on-one rooms

[Pairing](../src/online/pairing.js) handles finding a peer, confirmed picks and the ready barrier. [Main](../src/main.js) owns the dialogs. The relay admits a socket in `duel()` and handles messages in `Connection.forward()`. A private invite never enters the directory.

1. A public Quick Fight leaves practice as soon as a rival connects. An ordered listing ID breaks ties between simultaneous hosts. Cancellation closes the waiting socket.
2. Each side confirms the fighter, arena and rules. The relay checks both choices, reads earned builds and outfits from the active accounts and sends the agreed start. [authority.py](../deploy/authority.py) supplies base stats for guests and Balanced matches.
3. The referee owns cooldowns, hits, score, stop, rollback history and outcome. The server keeps one match ID on reconnect and chooses a fresh one on rematch. The optional direct path is confined to local transport fixtures.

### Team rooms

The team lobby assigns human seats and requires four distinct picks. One human plays locally. For two or four humans the hosted referee handles inputs, bots, targets and damage. An account may claim progress only for its verified seat. The unanimous rematch barrier starts a new fight in the same room. See [authority190.py](../test/authority190.py) for the real relay checks.

## Reconnecting during a match

At match start, the relay gives each connected browser a unique ticket separate from the consumed invitation. Teams get it with the private start message. Classic and Tour receive a separate seat message. `MatchSocket` strips the ticket before delivering game data. It never stores the ticket outside that tab or sends it to another player.

Capacity belongs to seats. A bounded handshake can replace an old socket at capacity, including after a network change. A connection loss freezes the referee and clears held controls. The first lost seat starts a single 15-second deadline. Further losses share that deadline. The original tab retries automatically using its ticket over the same endpoint. The relay checks the role and replaces stale sockets. Once every seat returns, the host resends state and pause flags. The relay clears reservations on timeout, explicit exit or match-session expiry. No reconnect is possible across a page reload or service restart.

Before the match, only the host has a ticket. The invitation link holds its digest, so `invitation()` in `reconnect.py` can reopen the same link without storing anything. `DuelLink.lost()` and `search()` in `team.js` redial until the match begins. A guest who finds nobody behind the link keeps asking for up to 15 minutes. A public host is listed again the same way, under a new public ID. Guests who came from the list return to it.
