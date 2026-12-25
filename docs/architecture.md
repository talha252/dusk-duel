# Dusk Duel architecture

[Player guide](v0.8.md) · [Build and test](../CONTRIBUTING.md) · [Roadmap](roadmap.md)

**Start with one match.** The menu picks a mode and fighters. The engine decides what happens. The renderer turns that state into animation. At the final result the client saves progress and offers a rematch.

The host browser runs combat at 60 ticks per second. Guests send inputs and draw snapshots. Solo modes and move previews use the same simulation locally. If two screens disagree on a hit, check the host's `g.fx` events first. A melee `trace` records the move, hit index, committed direction and outcome, including a miss.

## Where to edit

| Change | Start here |
| --- | --- |
| Fighters and their skills as values | [roster.js](../v08/roster.js) · Values only, no rules. Its place in the list is a fighter's number in saves, statistics and network messages, so add new fighters at the end. |
| Damage, timing, movement, defense or bots | [engine.js](../v08/engine.js) · `createDuel(pair, builds, watch)` returns mutable state `g` and `tick(inputs)`. The optional `watch` hears every hit in `damage()` and the controls of every tick in `moves()`. |
| Team setup, lobby and gameplay | [team.js](../v08/team.js), [team.css](../v08/team.css), [squad.js](../v08/squad.js) and [teams.py](../deploy/teams.py) |
| Public rooms and live stats | [lobby.js](../v08/lobby.js), [lobby.css](../v08/lobby.css) and [directory.py](../deploy/directory.py) |
| Ranked duels | [ranked.js](../v08/ranked.js) and [ranked.py](../deploy/ranked.py) |
| Fighter statistics | [usage.js](../v08/usage.js) and [usage.py](../deploy/usage.py) |
| Match records | [matchlog.js](../v08/matchlog.js) and [matchlog.py](../deploy/matchlog.py) |
| Changed values, replays and [test tools](development-mode.md) | [tuning.js](../v08/tuning.js), [testing.js](../v08/testing.js) and [usage.py](../deploy/usage.py) |
| Balance lab | [lab.cjs](../tools/lab.cjs) and [players.cjs](../tools/players.cjs). The game never loads them. |
| Latency compensation | [latency.js](../v08/latency.js), [engine.js](../v08/engine.js), [main.js](../v08/main.js) and [squad.js](../v08/squad.js) |
| Experience, equipment, unlocks and skill paths | [progress.js](../v08/progress.js) and [progress.css](../v08/progress.css) |
| Accounts, local storage and profile sync | [cloud.js](../v08/cloud.js) and [profiles.py](../deploy/profiles.py) |
| Fullscreen, screen rotation and mobile layout | [squad.js](../v08/squad.js) and [edition.css](../v08/edition.css) |
| Arena order, opponents, health recovery or win conditions | [modes.js](../v08/modes.js) |
| Match setup, preview, run results or local best streak | [menu.js](../v08/menu.js) and [journey.css](../v07/journey.css) |
| Controls, HUD, match loop or snapshot validation | [main.js](../v08/main.js) and [extras.css](../v07/extras.css) |
| Arena audio or combat cues | [soundscape.js](../v06/soundscape.js) and [main.js](../v08/main.js) |
| Fighter selection, move previews or skill buttons | [showcase.js](../v08/showcase.js) · `sequence()` records a simulated fight for playback. |
| Introduction films | [intro.js](../v08/intro.js) and [intro.css](../v08/intro.css) · The arena, rival, faces and lines are the `film` in roster.js. |
| Fighter cards and their attributes | [cards.js](../v08/cards.js) and [cards.css](../v08/cards.css) · `measured` holds results from the engine. |
| Lesson goals, demonstrations or reference | [drills.js](../v07/drills.js), [handbook.js](../v08/handbook.js), [tutorial.js](../v07/tutorial.js) and [tutorial.css](../v07/tutorial.css) |
| Character models, poses or blade trails | [fighters.js](../v07/fighters.js) · `createFighter(hero, lite, look)` returns `root`, `cue`, `celebration` and `pose(player, time, dt, composure = 0)`. |
| How a fighter stands, runs, strikes, counters and celebrates | [moves.js](../v08/moves.js) · Values only, one block per fighter. |
| Weapons and other models built from simple shapes | [arms.js](../v08/arms.js) · `workshop()` has the tools, `arms` the weapon of each fighter. |
| What the market sells, and the shop | [goods.js](../v08/goods.js) holds the goods, built with the workshop in [arms.js](../v08/arms.js). [market.js](../v08/market.js) and [market.css](../v08/market.css) hold coins, looks, rarities, the bonus and the screen. [forge.js](../v08/forge.js) is the place behind it. |
| Match winners, poses and replay timing | [victory.js](../v08/victory.js), [victory.css](../v08/victory.css) and [victory guide](victories.md) |
| Camera, effects, scenery or rendering fallback | [world.js](../v08/world.js), [arena.js](../v06/arena.js) and [software.js](../v06/software.js) |
| Pairing, direct transport or relay | [online.js](../v08/online.js), [reconnect.js](../v08/reconnect.js), [reconnect.py](../deploy/reconnect.py) and [rooms.py](../deploy/rooms.py) |

[pack.py](../v08/pack.py) joins the JavaScript files in one shared scope and inserts them into [template.html](../deploy/template.html), which includes Three.js, artwork and license notices. It imports duel transport from `v08/`, arenas, software rasterizer and music from `v06/`, and people, fighter models, lessons, tutorial logic and base styles from `v07/`. It also routes tutorial saves through `saveCareer()`. Edit the source modules and rebuild from the repository root before testing the browser client.

```text
python3 v08/pack.py deploy/template.html work/v08/index.html
```

## Tutorial

The main menu and `#tutorial` open the lesson picker. A fragment such as `#tutorial/breaker` selects a drill by ID and never starts it automatically. During a paused match, **How to play** opens the read-only reference. A fighter's reference text is the `guide` in its block in `roster.js`. `handbook.js` keeps the rest in venue order.

`drillList` defines 12 fundamentals and four drills per fighter. `createDrill(index)` starts a local `createDuel()` and supplies scripted rival inputs. A player must meet the objective in the simulated state or contact events. `drillExample(index, tick)` supplies player inputs for demonstrations and regression tests. Slow playback scales elapsed time by 0.35 in `main.js`. The engine still advances in 1/60 s steps.

`firstSteps` names the three drills of the first lesson. `offerFirst(go)` asks a player without any progress once, before the first solo or quick match, and `go()` then opens what they had chosen. `dusk.first.v1` remembers that the question was asked. Its last step passes `riposte` to `createDrill()`, which also asks for a strike during the stun after the parry.

Save only completed drill IDs. Keep IDs stable when reordering lessons and ignore unknown IDs on load. Demonstrations, retries and skips grant no credit. Tutorial progress never enters a match snapshot. The guest record uses `dusk.tutorial.done.v1` and signed-in players use the lessons array in their profile.

## Match formats

`setup()` opens the picker for Classic Duel, World Tour or Survival. `teamMenu()` opens the Team Duel lobby. `format` identifies the match type and `mode` tracks the UI state. `currentVenue()` reads the solo run's current stop or indexes the agreed route by `g.round - 1`, wrapping as needed. Classic and Team Duel use a single-entry route and the engine's first-to-two rule.

For solo World Tour and Survival, `soloFormat()` owns progress between fights. `run.begin()` builds a fresh duel with the player in slot 0 and the current rival in slot 1. Its tick wrapper lets the result animation finish, then ends the duel after one round. Early rivals occasionally receive `STILL()` while idle. The pauses shorten with each win and disappear after four wins.

`runResult()` asks `run.resolve()` whether to continue, retry or finish. A draw repeats the same stop. A win increments the run's win count, which selects the next arena and rival. The rival list starts at the chosen opponent, wraps in roster order and skips the player. Tour restores full health and ends at five wins. Survival carries over the winner's HP plus 20, capped at maximum health. It repeats the arenas after five wins and the rivals once everyone has had a turn. The current run lives in memory. `bestWave()` saves the best Survival streak to the active profile.

### Team combat

`createDuel()` accepts two roster indices, or four distinct ones. For teams, seats 0 and 1 form Blue and 2 and 3 form Red. `g.score` and `g.winner` always use side indices 0 and 1, with −1 for a draw. `p.i` is the seat, `p.hero` is the roster index and `p.target` is an opposing seat. A missing input selects a bot. `teamStep()` supplies neutral inputs when an online human stops sending packets.

At spawn each player faces the opponent in the same lane. A one-tick `swap` pulse changes the lock before movement. Selecting a health bar requests a specific living enemy. Ignore allies, eliminated seats and attempts to switch away by tapping the current target again. A committed `attackYaw` survives the switch. Bots prefer another opponent when it is at least 1.25 m closer at their next decision. After damage, `retarget()` replaces a fallen target with the surviving rival. The eliminated player watches their teammate. A body can finish its fall without blocking movement.

Melee tests use the same positions for every opponent. A sweep may generate two contacts or a single miss. Arrows pass through teammates and can hit either opponent. Reflection changes the projectile's owner. `ice` events identify the shooter as `source`, while `i` identifies the victim. Riptide stores the victim in `t.target` when cast, keeping the pull attached if the attacker changes targets. Traps and breakers also filter by team.

A side wins by eliminating both opponents or by having the greater sum of each fighter's remaining HP fraction when the timer expires. Simultaneous team elimination or equal fractions give a draw. The first side to two wins takes the match.

## Career and saves

At match setup, `careerBuild(hero)` derives gear bonuses, ranks and paths from that fighter's record. `cleanBuild()` limits power, guard and speed to integer percentages from 0 to 8 and accepts three ranks (1–5) and paths (0 or 1). A missing build gives base stats. Use `skillCost(p,j)` and `skillCooldown(p,j)` in both the interface and simulation. Damage rounds to the nearest integer after multiplying by the attacker's power bonus and the defender's mitigation. Speed changes movement without changing attack timings.

`cast()` increments `p.uses[j]` only after the cooldown, stamina and movement checks pass. It counts one use for a multi-hit skill. Round resets retain the build and use counters. `finish()` awards local progress once for a decided match, or once per decided solo Tour stop or Survival wave. `earnCareer()` updates the character record, and `saveCareer()` writes the active profile. See [the v0.8 tables](v0.8.md) for thresholds and rewards.

Guests use `dusk.career.v1`, `dusk.tutorial.done.v1`, `dusk.duel.survival.v1` and `dusk.looks.v1`. Registration copies the guest profile. Signing in loads the account's data and signing out restores the guest. `bootCareer()` avoids switching profiles during play or after local edits. `flushProfile()` serializes account saves and sends the expected revision. A lost request retries after 15 seconds, on the next save and when the browser is online again. Until the server confirms, `dusk.pending.v1.<name>` holds a copy for the next visit. If only the answer got lost, the client recognizes its own save in the 409 reply. The server updates SQLite only on a matching revision. On HTTP 409 the UI lets the player choose between loading the server save and keeping the current tab. Avoid discarding pending changes without that choice.

The same-origin JSON API uses `POST /duel?profile=1`. Keep credentials and profile content outside match packets. The server validates the save shape and bounds. XP, unlock history and match results are client-reported. Use [self-hosting](self-hosting.md) for proxy headers, cookies and storage.

### Market

`looks` holds the IDs a player owns and one `{slot: id}` record per fighter. It is a part of the save only once something was bought, so other saves look as before. A page or service from before the market keeps what it does not know. **Never reuse the ID of a good.**

Coins are not stored. `coins()` adds the welcome gift and all XP ever earned, and subtracts the price of everything owned. Two saves can therefore never disagree about money. A changed price changes the balance of everyone who owns that good, so leave prices alone once they are out. A good that is no longer sold costs nothing, so its owners have their coins back. v0.15.0 did that with 68 goods of v0.10.6.

`dress(hero, look)` in `world.js` builds a fighter again when their look changes. In a match everyone wears the look of the player who controls them. It travels as `look` in the `ready` message of a duel and of a team room. `cleanLook()` drops everything this version does not know in that slot, so a newer page can meet an older one without a new protocol. Computer players wear what you chose for that fighter.

A look never reaches the engine. A bought weapon follows the strikes of its new owner, and its light covers the distance to the reach in `roster.js`. What counts is the build: `gearBonus()` adds 1% or 2% for each worn piece of gear by its slot and rarity, and `careerBuild()` adds that to the equipment of the career, up to the engine's 8% for damage, defense and speed. Balanced rooms, ranked duels, lessons and previews send no build. The rarity follows from the price, see `tier()`.

The workshop has shapes for solid things and three for those that move or bend: `sheet()` for skins and cloth, `blaze()` for flames, frost and souls, and `arcs()` for lightning. Flames rise in the world, however the thing is held. A `build()` returns the function of time that moves them. The shop draws in the forge. It has the name `'forge'` instead of a venue number, so nobody can fight there and new arenas keep counting on.

## Arenas

The array index in `venues` is the venue ID used by both clients. Keep this order aligned with the scenery builders, sky palettes and sound selection.

| ID | Arena | Scenery source |
| --- | --- | --- |
| 0 | Bosphorus Fortress | [bosphorus.js](../v06/bosphorus.js) |
| 1 | Frozen Kingdom | [winter.js](../v06/winter.js) |
| 2 | Last Frontier | [frontier.js](../v06/frontier.js) |
| 3 | Dragon’s Passage | [dragon.js](../v06/dragon.js) |
| 4 | Sakura Shrine | [sakura.js](../v06/sakura.js) |
| 5 | Balloon Valley | [cappadocia.js](../v06/cappadocia.js) |
| 6 | Temple of the Sands | [egypt.js](../v06/egypt.js) |
| 7 | Aurora Fjord | [fjord.js](../v06/fjord.js) |
| 8 | Neon Rooftop | [rooftop.js](../v06/rooftop.js) |
| 9 | Sumela Monastery | [sumela.js](../v06/sumela.js) |
| 10 | Science High School, Yomra | [school.js](../v06/school.js) |

Arenas 5 to 8 arrived with v0.10.0, arenas 9 and 10 with v0.14.0. Each of their modules stores its builder in `sceneries` under its ID. The relay refuses a venue outside `VENUES` in `deploy/directory.py`. A solo World Tour takes the first five stops of the route. Survival and online routes use all eleven.

`showVenues()` moves the game canvas into the draggable panorama. `stopPan()` cancels its animation frame and returns the canvas. Both `world.panorama()` and `world.draw()` call `arenaManager.select()`. On a change it disposes the old environment's graphics resources and builds the new sky, scenery, deck and particles. Fighter meshes stay in the world.

Use `stageKit` for seeded randomness and geometry, and its `flames()` for fire. Call `batch()` to flush vertices and reset the local coordinate frame. A scenery builder can return an animation function receiving `time`, `dt` and `camera`. Check the scene through the software renderer as well as WebGL. All locations use the engine's 13.5 m movement radius. Keep geometry and weather independent of collisions and hit tests.

`scoreMusic(index)` schedules each arena's melody against the Web Audio clock. Switching locations fades the previous theme. Keep this work outside the combat tick and check pauses, mute and returning to the menu after changing arenas.

## Follow a hit through the engine

1. `main.js` converts held controls and one-shot presses into inputs. Each slot receives one input per simulation tick. An omitted or null input invokes the bot. Use `STILL()` for an inactive opponent in tests.
2. `player()` advances each fighter. `queueImpact()` captures the attack direction when a move crosses a contact phase. `physics()` resolves collisions before `resolve()` evaluates queued attacks. Keep melee reactions in `applyContact()` after all melee tests. Otherwise a stun can change the other fighter's pending strike. [The slot-order regression](v0.5.md#1-resolve-simultaneous-attacks-fairly) shows why. Send every blow that can be defended through `deliver()`. It lands at once on a local fighter and may [wait for a remote one](#latency-compensation).
3. `main.js` uses `impactPose()` to display the contact even if a render frame skipped the hit tick. A heavy hit can hold the displayed pose while inputs and simulation continue. `world.js` positions the model using `attackYaw ?? yaw`. The local forward axis is −Z. `fighters.js` aligns the active edge to the move's reach and animates recoil from `react`, `reactTime` and `reactSide`. `blows()` in `world.js` reads the rest from the events: `landed` holds a strike at its contact for 50 to 75 ms before the picture catches up, and `struck` lets a body swing for 0.8 s after a blow. Both change the picture only, so the stun may be over while the body still sways.

After a knockout the `result` stage plays out the deciding move, knockback and fall at `knockoutPace()`. Recoil Shot and Frostfall use the same `arc` and `leap()` as in combat so landing stays synchronized with the move. The result timer runs at normal speed. No strike is resolved there.

## Presentation-only motion

Host and guest draw motion from the same state. Poses and effects stay out of the combat simulation and network messages.

Every fighter has a weapon and motions of their own. A motion in [moves.js](../v08/moves.js) is a list of keys: the time, the right hand with its weapon, the body, the left hand and extras such as a hop or a spin. `perform()` in `fighters.js` lays it over the pose, bends arms and legs, turns the edge of the weapon into the cut and keeps it above the deck. **The engine alone decides when a blow lands**, so a strike must point straight ahead at the moment given at the top of the file. `node test/poses05.cjs` measures that.

**Match victories** use the last 2.2 seconds of the existing 3.2-second result. `victoryTime()` checks the score or solo ending and excludes lessons. `victoryFrame()` builds a temporary scene for the winning seats, including an eliminated partner. The first second keeps the original knockout. The game clock controls the sequence, so a pause freezes the pose and a reconnect resumes from the host’s time.

The motion is `win` in `moves.js`. `honours` in `world.js` draws the scenery of the same name, and `cheer()` plays the sounds. After the match `curtainCall()` keeps the winners on stage beside the results. `state.aside` tells the camera which part of the screen the panel leaves free. A new match or the title screen ends the scene. The [move viewer](victories.md) samples the same scene at 60 Hz in slot 6. Reduced motion uses one still pose in a match and pauses the preview until the player starts it.

- **Composure** — `world.js` passes a separate fourth argument to `pose()`. Use 1 for an opening stance, 0 for combat and −1 for defeat on time. The engine's `player.rest` only controls stamina recovery.
- **Move viewer** — A seek rebuilds blade trails and resets the cloth, lean and skirt motion. Rotating a paused preview reuses the current pose, including the exact frame where playback stopped.
- **Camera** — The match camera follows the fighter at a steady distance as the angle changes at melee range. Limit double-tap suppression to gameplay. Rapid strikes must still reach the combat engine, and browser zoom must remain available outside the game surface.
- **Cloth** — `drape()` simulates the scarf in arena space. It restarts from a settled shape when `dt` is 0, so scrubbing a preview stays repeatable.
- **Dust** — `pose()` sets `cue.dust` on a landing. `world.js` draws and clears it.

### Introductions

`makeFilm(hero)` in [intro.js](../v08/intro.js) builds a list of shots. A shot has the frames of a recorded fight and a `track`: the frame to show at each 1/60 s of the film, so slow motion is only a denser track. The skills, the counter and the finisher come from `sequence()`, as in the move viewer. When a skill changes, its scene changes too, and the slowest moment follows the hardest blow. `entrances` holds the controls with which each fighter walks on.

`film` in [roster.js](../v08/roster.js) holds the arena, the rival, two faces for the close-up and three lines. A fighter from the admin panel borrows the film of the fighter they are `like`, with lines of their own.

`filmCamera()` follows the middle of the two fighters and steps back until both fit. `rigs` names the camera moves and `rigFor` picks one per skill. Everything on screen follows from `film.time`, so set it and call `film.draw()` to look at any moment. With reduced motion the camera and the titles stand still.

## Guest models and moves

The roster index identifies the fighter. `style` selects the timing of the strikes, the kind of finisher and whether the bow or the dodge comes first. Weapon and motions belong to the fighter. Each fighter has independent maximum HP. Merve and Ferit share Yura’s style, Talha, Ahmet Hakan and Arda share Ren’s, and Enes, Haluk and Sanjar share Kaien’s. Use the hero ID for skill lookup, pose, UI, clothing and effects. Combat seats are independent of hero ID.

[people.js](../v07/people.js) builds the faces, hair, hands and outfits. The eight guests start from their own proportions, while Kaien and Yura share an averaged face and Ren wears a mask. [fighters.js](../v07/fighters.js) attaches them to the animated skeleton. `portraits()` creates the picker images from the same models, or one larger picture for a fighter card.

`livingMaterial()` in `fighters.js` shades skin, cloth, hair and metal in one draw call. Each vertex carries its shine and material in `aux`. The CPU renderer keeps plain Lambert and gets lighter meshes. In `world.js`, `follow()` moves one small shadow map along with the fighters and turns it off for the rest of the visit when frames stay above 31 ms. Beyond 2.9 m a head draws about half of its hair. The face layout notice ships in [MEDIAPIPE.txt](../v07/MEDIAPIPE.txt) and in the generated client. See [v0.7](v0.7.md) for the matchups and test seeds.

### Faces

![Haluk and Arda angry, furious, hurt, shocked, winning and knocked out](faces.jpg)

`FEELINGS` in [people.js](../v07/people.js) lists the faces a fighter can make as amounts for brows, lids, pupils, jaw, mouth corners, teeth and tongue. `expressive()` turns the amounts into movement. It finds its way by the numbered points of the face, so it fits any measured face, and hairs follow their roots. Ren's mask moves its paint, and the scarves of Kaien and Yura leave eyes and brows.

`feeling()` in [fighters.js](../v07/fighters.js) picks the face from what the fighter is doing: rage in a strike, gritted teeth in Guard, one eye shut behind a bow, pain or shock after a hit, worry below a quarter of health. Between moves everyone falls back to `mood`, and winners wear `cheer`, both set in [roster.js](../v08/roster.js). A celebration can name `faces` of its own in [moves.js](../v08/moves.js). Haluk's mood is `angry`. Faces are display only and never reach the engine or the network.

## Add a fighter

Any number of fighters works. Menus, lessons, Survival, saves and statistics follow `roster`.

1. Append the fighter's block to [roster.js](../v08/roster.js), after everyone else. Saves and statistics use the position, so never insert, reorder or remove one. Then run `node test/roster093.cjs` and work through the list it prints: names, colors, texts, icons, the card row in `cards.js`, the finisher lesson and the test sliders.
2. Append the same name to `FIGHTERS` in [reconnect.py](../deploy/reconnect.py). The relay refuses fighters it does not know.
3. Each skill needs its own ID, icon, effects and coaching line. See [Add a move](#add-a-move).
4. Set `look` in the roster entry to borrow another fighter's body. Remove it once `people.js` and `fighters.js` have a body for the new position: a row in `who`, `FACES`, `ownWear` and the lists by fighter in [people.js](../v07/people.js), colours and build in [fighters.js](../v07/fighters.js), a weapon in [arms.js](../v08/arms.js), a block in [moves.js](../v08/moves.js) and the scenery of the celebration in `honours` in [world.js](../v08/world.js). Haluk, Arda and Sanjar have theirs. Choose a `mood` and a `cheer` for the face.
5. Write the fighter's `film` and add an entrance to `entrances` in [intro.js](../v08/intro.js). Run `node test/intro105.cjs` and [watch it](#introductions).

A face is 468 points in the layout of MediaPipe Face Mesh and two iris centres, in the frame of the others: chin at y −0.068, 0.2435 wide, the rim at z −0.004. Each point has a tone, as a factor on the skin colour, and a share of beard. The two faces of v0.10.1 were measured from one photo each and moved 15% to 40% towards the average face, to take the expression out. Ask everyone for their consent before their face goes into the game.

A skill that stores something on a fighter must leave the others unchanged, or `node tools/same.cjs --base main` reports every old fight as different. Arda’s `encore` exists only on a fighter who has an Encore.

[cast094.cjs](../test/cast094.cjs) checks the relay's list and plays the game with 9, 12 and 20 fighters. Its `--page` option writes such a page, to look at the menus.

An open tab or an undone release may know fewer fighters than a save holds. Pages and the account service both keep the extra ones.

### Fighters from the admin panel

A server can add fighters that nobody wrote by hand. Each is one line of data in [guests.py](../deploy/guests.py), and the public game has none. `problem()` there is the whole format: name, title, health, colour, `mood`, the fighter whose weapon and body they borrow (`like`), three existing skills of the same style and slot, and a look. The look holds the measured face, colours, and the numbers of the guests whose hair, beard and clothes to use.

[pack.py](../v08/pack.py) refuses a bad file and puts the good ones into the page as `madeFighters`. `madeFighter()` in [roster.js](../v08/roster.js) turns each into a roster entry with `made`, which `people.js` and `fighters.js` read. `at` is the fighter's number in saves and messages and never changes, so a hand-written fighter added later goes behind the made ones. Use `roster[hero].like`, not the number, to tell whose victory or body a fighter has, and `whoseMoves(hero)` in [moves.js](../v08/moves.js) for the weapon and the motions. A made fighter shares skill IDs with others, so look a skill up by fighter and ID. Duelists compare `castMark`, so a tab that is older than a new fighter is asked to refresh. The studio in the panel draws its preview with a few files that it cuts out of the page. `helpers` in `pack.py` says which others those need.

[cast094.cjs](../test/cast094.cjs) plays with one made fighter per style, and [guests100.py](../test/guests100.py) covers the format. Other tests must pass with any number of them, because a server runs the full suite with its own.

## Add a move

Use Ren's **Twin Fangs** (`fangs`) as a two-hit example.

1. Define the skill in its fighter's block in [roster.js](../v08/roster.js), with `reach`, `cone`, `damage` and `hits` for a blade. Run `node test/roster093.cjs`. It lists what the skill still lacks: icon, lesson, handbook text, pose, and a rule that makes it do something. `moveTable` in `engine.js` builds the moves from the block. `moveSpec(p)` exposes duration in seconds, normalized `hits` (0.30 and 0.65 for Twin Fangs), reach in metres and cone half-angle in degrees. `range` sets the preview's starting distance. Only `reach` sets the melee distance limit.
2. Set commitment in `cast()` and movement in `technique()`. Melee skills with `damage` use the shared contact path. Projectiles and traps have separate branches in `resolve()`.
3. Pose the move using the shared hit phases, as `skills` in the fighter's block in [moves.js](../v08/moves.js) or in `fighters.js`. Add any world effects and sound, then update the glyph and demo inputs in `showcase.js`. A fourth skill slot also needs changes to cooldown arrays, controls, preview slot numbers, career saves, profile migration and network validation.
4. Update the reference, lesson cue, objective and `drillExample()` inputs. Check both a successful attempt and a failed one against the new contact timing.
5. Run `node test/cards087.cjs`. It repeats every move in the engine and prints new rows for `cards.js` when the attributes changed.

## Network ownership

The host tracks `dodgeCharges` (0–3), `dodgeRecharge` (0–180 ticks) and `dodgeLockout` (0–27 ticks) per fighter. Advance timers once per fight tick before input, including during hitstun and delayed contacts. Only an executed dash spends a charge. The cooldown `cd` still reports seconds until the next available dodge. Protocol 11 guests validate the three fields together. If all players omit them, hide the charge indicators and use the older host’s stamina rule.

Protocol **11** added public rooms, host reports and latency probes. Protocol **12** added venues 5 to 8 and protocol **13** fighters 8 and 9. Protocol **16** added ranked rooms and protocol **17** venues 9 and 10. Protocol **14** added fighter 10. Older clients reject them. Keep `networkVersion` in `v08/reconnect.js` aligned with `VERSION` in `deploy/reconnect.py`. Reject incompatible joins without consuming a waiting seat.

### Public rooms and live stats

The UI defaults to public hosting. The relay lists a room only when the host explicitly sends `public: true`. Guests join by a random public `id` on the matching WebSocket endpoint. Private rooms accept an invitation `key` instead. Keep both separate from reconnect tickets. Public rooms use the relay exclusively and reject WebRTC signaling.

While visible, the lobby sends `{"op":"browse","version":17}` to `POST /duel?matches=1` every five seconds. The same-origin response contains three arrays.

| Array | Contents |
| --- | --- |
| `waiting` | Joinable rooms with a public ID, mode, venue, upgrade rule, whether they are ranked, occupied human seats and capacity. |
| `live` | Public matches with mode, venue, upgrade rule, human seat count, score, round, pause state and median round-trip time in milliseconds or `null`. No identifiers. |
| `days` | Anonymous public starts and completions by UTC date, newest first, for today and the previous six days. |

Only the host reports `k: "stats"` over the existing socket on stage changes and about every two seconds. The relay validates fields, consumes reports locally and marks the match as paused during recovery. A final ordered snapshot can also close a match. Count each rematch once and ignore duplicate results. Private and solo games never enter these arrays. Only daily counts persist under [configured storage](self-hosting.md#keep-saves-across-releases).

### Ranked duels

[ranked.py](../deploy/ranked.py) decides, [ranked.js](../v08/ranked.js) shows. A room is ranked if the host's first message has `ranked: true`. The relay finds the account of each seat from the sign-in cookie that the browser sends with the socket, and refuses guests (`signin`), the same account twice (`self`) and a join without `ranked: true` (`ranked`), so nobody plays for points without having agreed. `paired` then carries both names, ratings and numbers of duels, host first.

A ranked room never uses WebRTC. `Contest` follows its messages:

1. `ready` must name an allowed fighter, `classic` and base stats. `start` must repeat what both players confirmed. Before that, `confirmPick()` sends fighter 0, so that a rival's choice is not even in the page.
2. Each `world` carries the score. A score that jumps or falls, or a duel shorter than eight seconds, makes it `disputed`.
3. After the last point the guest sends `{"k":"result", n, score}`. The relay keeps this message. A different score makes the duel `disputed`. No answer within five seconds counts as agreement.
4. Whoever sends `bye`, breaks the protocol, stays away for 15 seconds, pauses for more than 40 or hosts without sending pictures for 35 loses. If both are away, or a player leaves while the rival is away, there is no result.
5. `{"op":"ranked", …}` tells each player the outcome, before the room closes.

**Only results are stored.** `Ladder.standings()` plays the whole list through Elo again, so a duel that is dropped or counted later corrects everyone. The table lives in `profiles.sqlite3`. Registration never reuses the number of a deleted account that has ranked results. `{"op":"ranking"}` and `{"op":"ranked","name":…}` at the lobby's address return the leaderboard and one player.

Two players may take the same fighter here, and only here. `double()` in `world.js` builds the second model. Look models up with the seat, as in `world.model(hero, seat)`.

To try it, start [tools/serve.py](../tools/serve.py) with a fresh `STATE_DIRECTORY` and create two accounts in two browser profiles.

### Fighter statistics

Each browser reports its own player once, when a match is decided. [usage.js](../v08/usage.js) counts fresh presses in `button()` and results in the event loop of `frame()`. Hosts and guests receive the same events, so both count alike. An arrow's `hit` names its shooter in `source`, and a bow shot's `loose` carries its `charge`. The engine already counts skills in `uses`.

`countMatch()` sends `{"op":"played", …}` to `POST /duel?matches=1`, the lobby's address, so a proxy needs no new rule. It sends no cookies, ignores failures and never retries. Lessons, draws, unfinished matches and offline play send nothing. The first result screen shows the notice instead of sending. `dusk.statistics.v1` keeps the player's choice in the browser.

[usage.py](../deploy/usage.py) accepts only known fields within limits, up to 2 KB, and 240 requests per address and hour. Addresses stay in memory. It adds the numbers to one row per release, fighter, mode, kind of rival and upgrade rule, and keeps 12 releases. `{"op":"totals"}` returns all rows. Reports can be faked, so never use them for rankings or rewards.

### Match records

A total cannot explain one strange death, so [matchlog.js](../v08/matchlog.js) also records every single match while the game is in development. `openRecord()` starts one in `start()`, `recordFrame()` runs with every picture and `closeRecord()` ends it in `finish()` or `menu()`. Lessons, training and replays have none.

- **Two sources.** The browser that decides the hits passes `watchFightFor()` to `createDuel()` and learns the name of every move. A guest reads hits from the events it was shown. The host puts a random number into `g.match`, so both records name the same match. Compare them to see what a guest missed.
- **Waits.** When the other browser is silent for more than 0.4 seconds, `waits` keeps the length and the health on this screen before and after.
- **Controls.** The host of a duel and a solo player add `recorder.save()`, the same file the [test tools](development-mode.md#test-tools) save and play. Touch controls send two decimals, so the file stays small.
- **Sending.** `POST /duel?matches=1&record=1` carries the session cookie, and the relay adds the account name. Nothing leaves before the notice was on the screen or while **Count my matches** is off. A failed record waits in memory for the next match. A page that is put aside sends an unfinished record, which the finished one replaces.
- **Storage.** [matchlog.py](../deploy/matchlog.py) checks every field and keeps the records in `duel-matches.sqlite3` for 30 days. No request returns them. A browser can send anything, so look for errors in them and never base a reward on them.

### Feedback link

`#tellUs` in the footer opens one text field. [testing.js](../v08/testing.js) sends `{"op":"note","release":…,"text":…}` to the same address, without cookies. `Notes` in [usage.py](../deploy/usage.py) accepts 1 to 500 characters, drops invisible ones and allows five notes per address and hour. It keeps the newest 500 in `duel-notes.json` under their release. Nothing on the public address returns them.

### Test tools

`testing` is true on addresses that start with `test-` and on `localhost`. Everywhere else [testing.js](../v08/testing.js) stays silent.

- **Values.** `tunables` in [tuning.js](../v08/tuning.js) lists every value that may change, with its limits. `tune()` writes the given ones into `roster` and puts all others back to normal. The host adds its changed values to `ready`, and a guest on a test address takes them. The live address ignores them. Skills keep their main number in `amount`, `damage`, `cd` or `cost`, so read it from there and never repeat it in the engine.
- **Replays.** The same start and the same controls give the same fight. `recordFight()` is a `watch` that notes the controls whenever they change, for computer players too. `openReplay()` checks the file, sets its values and returns something that runs like a duel.
- **Feedback.** `{"op":"feedback"}` adds one answer to a sum per release and matchup in `duel-feedback.json`. `{"op":"votes"}` returns the sums. The relay answers both with 404 unless its page has a test address.

### Latency compensation

The host sends a numbered `probe` in a `world` snapshot about once a second. Guests echo it in `ctrl`. The host measures round-trip time on its own clock, keeps a median per guest over five seconds and reports the median of those medians. Stale or duplicate echoes give no new sample. Only the live stats use this number.

Each guest `ctrl` message carries `seen`, the host time of the last frame that guest was shown. `readInput()` checks it in both modes. The engine turns it into `lag`, the number of ticks that seat is behind, capped by `DEFENSE.patience`. Local players and bots have no lag, so solo play and lessons are unaffected. A client that does not send `seen` plays by the old rules.

`deliver()` keeps a blow in `held` if its target has lag and is free to defend. The target and a sword attacker stand still meanwhile, and `touch` marks the contact on every screen. `settle()` lands the blow when the target starts a defense or when `seen` passes the contact. Guard, Dodge and Jump start `lag` ticks ahead, so parries, perfect dodges and heights are judged from the press. A round cannot end while a blow waits. Send the frame with a new `touch` at once, and let the guest report it at once, to keep the pause short.

### One-on-one rooms

`rooms.py` pairs two browsers and forwards allowed messages. The WebSocket stays open for lobby messages and the final match snapshot. In private rooms `DuelLink` can carry guest `ctrl` and host `world` updates over WebRTC, falling back to the socket. Sequence numbers reject stale updates across both paths. `roundId` identifies the match across rematches, while `g.round` counts rounds within a match.

The host keeps the two-second Rollback history private. Send the resulting position and HP, Promotion timer (`boost`), Unsinkable timer (`afloat`), effect owner (`fx[].hero`) and everything on the deck (`traps`) with the normal snapshot. A trap without a flag is a snare. The flags are `late` for Deadline, `wave` with its direction `dx` and `dz`, `tide` with `held` for Riptide, `fire` for burning ground and `camp` for Campfire. Burning arrows carry `fire`. Arrows from the bow carry `near`, the metres before their damage fades. Arrows from skills have no such limit.

1. `sendPick()` sends a `ready` message with the protocol version, fighter, format, venue ID, upgrade rule, build and the mastery level for the fighter card. `n = -1` announces a selection. A later message with `n = nextGame` confirms readiness for that match. `agree()` checks both picks. The host sets the room rules. The one-on-one path supports Classic and World Tour. Tour requires different home arenas.
2. `versusRoute()` builds the route in host–guest order regardless of simulation slot. Classic uses the host's arena. Tour starts at the host's home, then the guest's. The neutral third pick rotates through the remaining venues using the match number. Extra stops cover draws.
3. After both players confirm, the host sends `start` with the fighter pair and route. The guest checks the pair and calls `isRoute()` to compare every venue against the expected sequence before starting. Both clients derive the current arena from their agreed route and the host's round number.

### Team rooms

1. The host selects four distinct fighters, a venue, upgrade rules and a human player count. With one human, `team.js` launches locally. With two or four, it opens `/duel?teams=1`. Guests join through the public lobby or a private link with a `#team=` fragment.
2. `TeamRoom` in `teams.py` owns seat assignment. The host stays in seat 0 and can edit AI picks. A guest can move to a vacant guest seat or request a swap with another guest. Seat changes reset readiness. Each human confirms their seat, fighter and optional build. The relay removes the waiting key and sends `start` when everyone is ready.
3. `beginTeam()` in `squad.js` initializes local state. The relay stamps messages with the sender's assigned seat. Only the host runs ticks and sends `world` snapshots. Guests send `ctrl` inputs. The host keeps a set of paused seats and broadcasts changes. A disconnected player has 15 seconds to recover their seat.
4. The results screen keeps the socket open. Guests request a rematch through `ctrl`. The host counts each human seat once and sends the ready count and restart through `world`. These messages use the ordered relay. The match number distinguishes fresh play from delayed packets for the previous match.
5. Once every human agrees, the host starts a fresh simulation with the same seats, fighters, venue and rules. Refresh the human builds for Full upgrades and keep bots at base stats. Leaving while waiting ends the rematch offer and preserves the finished match’s XP.

`takeSnapshot()` in `main.js` checks seat count, picks, targets, uses, scores and effects in both modes. Guests restore builds from the agreed settings. When changing messages, update `receive()`, `receiveTeam()`, validators and relay permissions together.

## Reconnecting during a match

At match start, the relay gives each connected browser a unique ticket separate from the consumed invitation. Teams get it with the private start message. Classic and Tour receive a separate seat message. `MatchSocket` strips the ticket before delivering game data. It never stores the ticket outside that tab or sends it to another player.

A connection loss freezes the host simulation and clears held controls. The first lost seat starts a single 15-second deadline. Further losses share that deadline. The original tab retries automatically using its ticket over the same endpoint. The relay checks the role and replaces stale sockets. Once every seat returns, the host resends state and pause flags. The relay clears reservations on timeout, explicit exit or match-session expiry. No reconnect is possible across a page reload or service restart.

Before the match, only the host has a ticket. The invitation link holds its digest, so `invitation()` in `reconnect.py` can reopen the same link without storing anything. `DuelLink.lost()` and `search()` in `team.js` redial until the match begins. A guest who finds nobody behind the link keeps asking for up to 15 minutes. A public host is listed again the same way, under a new public ID. Guests who came from the list return to it.

## Choose a regression test

| Change | Checks from the repository root |
| --- | --- |
| Team combat | `node test/teamcombat08.cjs` checks casts, friendly fire, target locks, team scoring and parity with v0.7. |
| Career or cloud | `node test/progress08.cjs` and `python3 test/profile08.py` cover progression and disposable account storage. |
| Team sessions | `python3 test/teamnet08.py` and `python3 test/check05.py teamlobby08.cjs` exercise the relay and bundled client. |
| Lobby and stats | `python3 test/directory084.py` checks privacy and counts. `python3 test/check05.py lobby084.cjs` covers the packed client. |
| Changed values, replays, training dummy and balance lab | `node test/lab091.cjs`. `node test/hud082.cjs` checks the test tools in the page and that the live address ignores changed values. `python3 test/usage086.py` checks the feedback. |
| Match records | `python3 test/matchlog160.py` checks the relay. `python3 test/check05.py usage086.cjs` compares the records of host and guest, also after a silent line |
| Fighter statistics | `python3 test/usage086.py` checks the relay. `python3 test/check05.py usage086.cjs` compares every report with the pressed keys and the host's combat events. |
| Modes or routes | `node test/modes06.cjs` for solo rules and routes. Rebuild and run `python3 test/check05.py tour06.cjs` for online World Tour. |
| Tutorial | `node test/drills07.cjs` exercises lesson goals. Rebuild, then run `node test/tutorial07.cjs` for the interface and saved progress. |
| Defense with delay | `node test/delay084.cjs` compares each delayed defense with the same press at the host. `node test/latency082.cjs` repeats this with the packed client. |
| Combat or timing | `node test/combat05.cjs` exercises both slots. It and `teamcombat08.cjs` compare whole fights with older engines. `test/oldrules.cjs` takes back the bow, sword and dodge rules of v0.9.0 for that, so any other difference fails. Add detailed cases to `engine05.cjs`, `timing05.cjs` or `combos05.cjs` under `test/`. Preserve `v04/engine.js` as the comparison baseline. |
| Introductions | `node test/intro105.cjs` checks the shots of every fighter and the player in the packed page. |
| Match victories | `node test/victory083.cjs` checks final results, winning sides, joint motion, the repetition and preview rewind. |
| Market, looks or weapons | `node test/market103.cjs` puts every one of the goods on two fighters and checks coins, saves and what other players see. `python3 test/profile08.py` and `python3 test/teamnet08.py` cover the service. |
| Animation | `node test/poses05.cjs --render` samples 15, 30 and 60 fps and writes review boards under `tmp/`. Check contact at maximum reach and a miss 1 cm beyond it. It also covers jumps, falls, composed poses and scarf length. |
| Moving or tidying code | `node tools/same.cjs --base main` replays every pairing, eight team fights and every move preview with your files and with those of `main`, and names the first step that differs. `node test/same093.cjs` checks the tool itself. |
| Input or networking | Rebuild, then run `python3 test/check05.py --all`. This exercises online matches on a loopback relay with a stub renderer. Verify visual changes separately in the browser. |

See [Contributing](../CONTRIBUTING.md) for dependencies, browser checks and seeded balance runs.
