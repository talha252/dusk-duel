# Dusk Duel architecture

The host browser runs combat at 60 ticks per second. The guest sends inputs and draws snapshots. Solo modes and move previews use the same simulation locally. If the two screens disagree on a hit, check the host's `g.fx` events first. A melee `trace` records the move, hit index, committed direction and outcome, including a miss.

## Where to edit

| Change | Start here |
| --- | --- |
| Damage, timing, movement, defense or bots | [engine.js](../v07/engine.js) · `createDuel(pair)` returns mutable state `g` and `tick(inputs)`. |
| Arena order, opponents, health recovery or win conditions | [modes.js](../v07/modes.js) |
| Match setup, preview, run results or local best streak | [menu.js](../v07/menu.js) and [journey.css](../v07/journey.css) |
| Controls, HUD, match loop or snapshot validation | [main.js](../v07/main.js) and [extras.css](../v07/extras.css) |
| Arena audio or combat cues | [soundscape.js](../v06/soundscape.js) and [main.js](../v07/main.js) |
| Fighter selection, move previews or skill buttons | [showcase.js](../v07/showcase.js) · `sequence()` records a simulated fight for playback. |
| Lesson goals, demonstrations or reference | [drills.js](../v07/drills.js), [handbook.js](../v07/handbook.js), [tutorial.js](../v07/tutorial.js) and [tutorial.css](../v07/tutorial.css) |
| Character models, poses or blade trails | [fighters.js](../v07/fighters.js) · `createFighter(hero)` returns `root`, `cue` and `pose(player, time, dt, composure = 0)`. |
| Camera, effects, scenery or rendering fallback | [world.js](../v07/world.js), [arena.js](../v06/arena.js) and [software.js](../v06/software.js) |
| Pairing, direct transport or relay | [online.js](../v05/online.js) and [rooms.py](../deploy/rooms.py) |

[pack.py](../v07/pack.py) joins the JavaScript files in one shared scope and inserts them into [template.html](../deploy/template.html), which includes Three.js, artwork and license notices. It imports WebSocket and WebRTC transport from `v05/` and all arena modules, the software rasterizer and arena music from `v06/`. Edit the source modules and rebuild from the repository root before testing the browser client.

```text
python3 v07/pack.py deploy/template.html work/v07/index.html
```

## Tutorial

The main menu and `#tutorial` open the lesson picker. A fragment such as `#tutorial/breaker` selects a drill by ID and never starts it automatically. During a paused match, **How to play** opens the read-only reference. `handbook.js` stores reference text in roster, skill and venue order.

`drillList` defines 12 fundamentals and four drills per fighter. `createDrill(index)` starts a local `createDuel()` and supplies scripted rival inputs. A player must meet the objective in the simulated state or contact events. `drillExample(index, tick)` supplies player inputs for demonstrations and regression tests. Slow playback scales elapsed time by 0.35 in `main.js`. The engine still advances in 1/60 s steps.

Save only completed drill IDs in the local JSON array `dusk.tutorial.done.v1`. Keep IDs stable when reordering lessons and ignore unknown IDs on load. Demonstrations, retries and skips grant no credit. Tutorial progress is separate from Survival records and never enters a match snapshot.

## Match formats

`setup()` opens the picker. `format` identifies Classic Duel, World Tour or Survival, while `mode` tracks the UI state. `currentVenue()` reads the solo run's current stop or indexes the agreed route by `g.round - 1`, wrapping as needed. Classic uses a single-entry route and the engine's first-to-two rule.

For solo World Tour and Survival, `soloFormat()` owns progress between fights. `run.begin()` builds a fresh duel with the player in slot 0 and the current rival in slot 1. Its tick wrapper lets the result animation finish, then ends the duel after one round. Early rivals occasionally receive `STILL()` while idle. The pauses shorten with each win and disappear after four wins.

`runResult()` asks `run.resolve()` whether to continue, retry or finish. A draw repeats the same stop. A win increments the run's win count, which selects the next arena and rival. The rival list starts at the chosen opponent, wraps in roster order and skips the player. Survival repeats the list after five wins. Tour restores full health and ends at five wins. Survival carries over the winner's HP plus 20, capped at maximum health, and cycles through arenas until a loss. The current run lives in memory. Only the best Survival streak is saved by `bestWave()` in local storage.

## Arenas

The array index in `venues` is the venue ID used by both clients. Keep this order aligned with the scenery builders, sky palettes and sound selection.

| ID | Arena | Scenery source |
| --- | --- | --- |
| 0 | Bosphorus Fortress | [bosphorus.js](../v06/bosphorus.js) |
| 1 | Frozen Kingdom | [winter.js](../v06/winter.js) |
| 2 | Last Frontier | [frontier.js](../v06/frontier.js) |
| 3 | Dragon’s Passage | [dragon.js](../v06/dragon.js) |
| 4 | Sakura Shrine | [sakura.js](../v06/sakura.js) |

`showVenues()` moves the game canvas into the draggable panorama. `stopPan()` cancels its animation frame and returns the canvas. Both `world.panorama()` and `world.draw()` call `arenaManager.select()`. On a change it disposes the old environment's graphics resources and builds the new sky, scenery, deck and particles. Fighter meshes stay in the world.

Use `stageKit` for seeded randomness and geometry. Call `batch()` to flush vertices and reset the local coordinate frame. A scenery builder can return an animation function receiving `time`, `dt` and `camera`. Check the scene through the software renderer as well as WebGL. All locations use the engine's 13.5 m movement radius. Keep geometry and weather independent of collisions and hit tests.

`scoreMusic(index)` schedules each arena's melody against the Web Audio clock. Switching locations fades the previous theme. Keep this work outside the combat tick and check pauses, mute and returning to the menu after changing arenas.

## Follow a hit through the engine

1. `main.js` converts held controls and one-shot presses into inputs. Each slot receives one input per simulation tick. An omitted or null input invokes the bot. Use `STILL()` for an inactive opponent in tests.
2. `player()` advances each fighter. `queueImpact()` captures the attack direction when a move crosses a contact phase. `physics()` moves both fighters before `resolve()` evaluates queued attacks. Keep melee reactions in `applyContact()` after all melee tests. Otherwise a stun can change the other fighter's pending strike. [The slot-order regression](v0.5.md#1-resolve-simultaneous-attacks-fairly) shows why.
3. `main.js` uses `impactPose()` to display the contact even if a render frame skipped the hit tick. A heavy hit can hold the displayed pose while inputs and simulation continue. `world.js` positions the model using `attackYaw ?? yaw`. The local forward axis is −Z. `fighters.js` aligns the active edge to the move's reach and animates recoil from `react`, `reactTime` and `reactSide`.

After a knockout the `result` stage plays out the deciding move, knockback and fall at `knockoutPace()`. Recoil Shot and Frostfall use the same `arc` and `leap()` as in combat so landing stays synchronized with the move. The result timer runs at normal speed. No strike is resolved there.

## Presentation-only motion

These never enter the simulation or the snapshot. Host and guest each compute them from the same state.

- **Composure** — `world.js` passes a separate fourth argument to `pose()`. Use 1 for a signature pose, 0 for combat and −1 for defeat on time. The engine's `player.rest` only controls stamina recovery.
- **Move viewer** — A seek rebuilds blade trails and resets the cloth, lean and skirt motion. Rotating a paused preview reuses the current pose, including the exact frame where playback stopped.
- **Camera** — During `ready` and `result` it swings round to the fighter or the winner. Reduced motion keeps it behind the player.
- **Cloth** — `drape()` simulates the scarf in arena space. It restarts from a settled shape when `dt` is 0, so scrubbing a preview stays repeatable.
- **Dust** — `pose()` sets `cue.dust` on a landing. `world.js` draws and clears it.

## Guest models and moves

The roster index identifies the fighter. `style` selects the inherited strike chain, movement and weapons. Each fighter has independent maximum HP. Merve and Ferit share Yura’s style, Talha and Ahmet Hakan share Ren’s, and Enes shares Kaien’s. Use the hero ID for skill lookup, pose, UI, clothing and effects. The two combat slots are independent of hero ID.

[people.js](../v07/people.js) builds the faces, hair, hands and outfits. The five guests start from their own proportions, while Kaien and Yura share an averaged face and Ren wears a mask. [fighters.js](../v07/fighters.js) attaches them to the animated skeleton. `portraits()` creates eight picker images from the same models.

`livingMaterial()` in `fighters.js` shades skin, cloth, hair and metal in one draw call. Each vertex carries its shine and material in `aux`. The CPU renderer keeps plain Lambert and gets lighter meshes. In `world.js`, `follow()` moves one small shadow map along with the fighters and turns it off for the rest of the visit when frames stay above 31 ms. Beyond 2.9 m a head draws about half of its hair. The face layout notice ships in [MEDIAPIPE.txt](../v07/MEDIAPIPE.txt) and in the generated client. See [v0.7](v0.7.md) for the matchups and test seeds.

## Add a move

Use Ren's **Twin Fangs** (`fangs`) as a two-hit example.

1. Define the skill in `roster` and its combat data in `moveTable`. `moveSpec(p)` exposes duration in seconds, normalized `hits` (0.30 and 0.65 for Twin Fangs), reach in metres and cone half-angle in degrees. `range` sets the preview's starting distance. Only `reach` sets the melee distance limit.
2. Set commitment in `cast()` and movement in `technique()`. Melee skills with `damage` use the shared contact path. Projectiles and traps have separate branches in `resolve()`.
3. Pose the move using the shared hit phases. Add any world effects and sound, then update the glyph and demo inputs in `showcase.js`. A fourth skill slot also needs changes to cooldown arrays, controls, preview slot numbers and network validation.
4. Update the reference, lesson cue, objective and `drillExample()` inputs. Check both a successful attempt and a failed one against the new contact timing.

## Network ownership

`rooms.py` pairs two browsers and forwards allowed messages. The WebSocket stays open for signaling, lobby messages and the final match snapshot. `DuelLink` can carry guest `ctrl` and host `world` updates over WebRTC, falling back to the socket. Sequence numbers reject stale updates across both paths. `roundId` identifies the match across rematches, while `g.round` counts rounds within a match.

Protocol **8** adds heroes 6 and 7. Version 7 added heroes 3–5 with match format and arena agreement. Reject older versions during selection and ask both players to reload. The host keeps the two-second Rollback history private. Send the resulting position and HP, Promotion timer (`boost`), Unsinkable timer (`afloat`), effect owner (`fx[].hero`) and everything on the deck (`traps`) with the normal snapshot. A trap without a flag is a snare. The flags are `late` for Deadline, `wave` with its direction `dx` and `dz`, `tide` with `held` for Riptide, `fire` for burning ground and `camp` for Campfire. Burning arrows carry `fire`.

1. `sendPick()` sends a `ready` message with the protocol version, fighter, format and venue ID. `n = -1` announces a selection. A later message with `n = nextGame` confirms readiness for that match. `agree()` checks both picks. Only Classic and World Tour can go online, and Tour requires different home arenas.
2. `versusRoute()` builds the route in host–guest order regardless of simulation slot. Classic uses the host's arena. Tour starts at the host's home, then the guest's. The neutral third pick rotates through the remaining venues using the match number. Extra stops cover draws.
3. After both players confirm, the host sends `start` with the fighter pair and route. The guest checks the pair and calls `isRoute()` to compare every venue against the expected sequence before starting. Both clients derive the current arena from their agreed route and the host's round number.

When changing a message, check both `receive()` and `takeSnapshot()` in `main.js`. For incompatible changes update the version in `sendPick()` and `agree()`. New message kinds also need relay approval in `rooms.py`.

## Choose a regression test

| Change | Checks from the repository root |
| --- | --- |
| Modes or routes | `node test/modes06.cjs` for solo rules and routes. Rebuild and run `python3 test/check05.py tour06.cjs` for online World Tour. |
| Tutorial | `node test/drills07.cjs` exercises lesson goals. Rebuild, then run `node test/tutorial07.cjs` for the interface and saved progress. |
| Combat or timing | `node test/combat05.cjs` exercises both slots. Add detailed cases to `engine05.cjs`, `timing05.cjs` or `combos05.cjs` under `test/`. Preserve `v04/engine.js` as the comparison baseline. |
| Animation | `node test/poses05.cjs --render` samples 15, 30 and 60 fps and writes review boards under `tmp/`. Check contact at maximum reach and a miss 1 cm beyond it. It also covers jumps, falls, composed poses and scarf length. |
| Input or networking | Rebuild, then run `python3 test/check05.py --all`. This exercises two clients on a loopback relay with a stub renderer. Verify visual changes separately in the browser. |

See [Contributing](../CONTRIBUTING.md) for dependencies, browser checks and seeded balance runs.
