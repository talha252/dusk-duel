# Dusk Duel architecture

The host browser runs combat at 60 ticks per second. The guest sends inputs and draws snapshots. Practice and move previews use the same simulation locally. If the two screens disagree, check the host's `g.fx` events first. A melee `trace` records the move, hit index, committed direction and outcome, including a miss.

## Where to edit

| Change | Start here |
| --- | --- |
| Damage, timing, movement, defense or bots | [engine.js](../v05/engine.js) · `createDuel(pair)` returns mutable state `g` and `tick(inputs)`. |
| Controls, menus, sound, match loop or snapshot validation | [main.js](../v05/main.js) and [extras.css](../v05/extras.css) |
| Fighter selection, move previews or skill buttons | [showcase.js](../v05/showcase.js) · `sequence()` records a simulated fight for playback. |
| Character models, poses or blade trails | [fighters.js](../v05/fighters.js) · `createFighter(hero)` returns `root`, `cue` and `pose(player, time, dt, composure = 0)`. |
| Camera, effects, scenery or rendering fallback | [world.js](../v05/world.js), [arena.js](../v05/arena.js) and [software.js](../v05/software.js) |
| Pairing, direct transport or relay | [online.js](../v05/online.js) and [rooms.py](../deploy/rooms.py) |

[pack.py](../v05/pack.py) joins the JavaScript files in one shared scope and inserts them into [template.html](../deploy/template.html), which includes Three.js, artwork and license notices. Edit the source modules and rebuild from the repository root before testing the browser client.

```text
python3 v05/pack.py deploy/template.html work/v05/index.html
```

## Follow a hit through the engine

1. `main.js` converts held controls and one-shot presses into inputs. Each slot receives one input per simulation tick. An omitted or null input invokes the bot. Use `STILL()` for an inactive opponent in tests.
2. `player()` advances each fighter. `queueImpact()` captures the attack direction when a move crosses a contact phase. `physics()` moves both fighters before `resolve()` evaluates queued attacks. Keep melee reactions in `applyContact()` after all melee tests. Otherwise a stun can change the other fighter's pending strike. [The slot-order regression](v0.5.md#1-resolve-simultaneous-attacks-fairly) shows why.
3. `main.js` uses `impactPose()` to display the contact even if a render frame skipped the hit tick. A heavy hit can hold the displayed pose while inputs and simulation continue. `world.js` positions the model using `attackYaw ?? yaw`. The local forward axis is −Z. `fighters.js` aligns the active edge to the move's reach and animates recoil from `react`, `reactTime` and `reactSide`.

After a knockout the `result` stage plays out the deciding move, knockback and fall at `knockoutPace()`. Recoil Shot and Frostfall use the same `arc` and `leap()` as in combat so landing stays synchronized with the move. The result timer runs at normal speed. No strike is resolved there.

## Presentation-only motion

These never enter the simulation or the snapshot. Host and guest each compute them from the same state.

- **Composure** — `world.js` passes a separate fourth argument to `pose()`. Use 1 for a signature pose, 0 for combat and −1 for defeat on time. The engine's `player.rest` only controls stamina recovery.
- **Move viewer** — A seek rebuilds blade trails and resets the cloth, lean and skirt motion. Rotating a paused preview reuses the current pose, including the exact frame where playback stopped.
- **Camera** — During `ready` and `result` it swings round to the fighter or the winner. Guests get a close-up that follows the head. Reduced motion keeps it behind the player.
- **Cloth** — `drape()` simulates scarves, sashes and long hair in arena space. It restarts from a settled shape when `dt` is 0, so scrubbing a preview stays repeatable.
- **Dust** — `pose()` sets `cue.dust` on a landing. `world.js` draws and clears it.

## Add a move

Use Ren's **Twin Fangs** (`fangs`) as a two-hit example.

1. Define the skill in `roster` and its combat data in `moveTable`. `moveSpec(p)` exposes duration in seconds, normalized `hits` (0.30 and 0.65 for Twin Fangs), reach in metres and cone half-angle in degrees. `range` sets the preview's starting distance. Only `reach` sets the melee distance limit.
2. Set commitment in `cast()` and movement in `technique()`. Melee skills with `damage` use the shared contact path. Projectiles and traps have separate branches in `resolve()`. Two pieces of skill state travel in the snapshot: `boost` on a player (Promotion) and `late` on a trap (Deadline). The two second history behind Rollback stays on the host.
3. Pose the move using the shared hit phases. Add any world effects and sound, then update the glyph and demo inputs in `showcase.js`. Bursts that belong to one skill live in `burst()` (`world.js`). A fourth skill slot also needs changes to cooldown arrays, controls, preview slot numbers and network validation.

## Add a fighter

`roster` in `engine.js` holds everyone who can be picked. `style` chooses the weapon, moves, finisher and bot: 0 heavy, 1 ranged, 2 fast. Guests share the numbers of their style and bring their own skills.

1. Add the entry to `roster`, then one color each to `tones` (`showcase.js`), `tint` and `light` (`world.js`), and a palette, frame and trail hue in `fighters.js`.
2. Sculpt the person in `people.js`. `FACES` holds a shared triangle list and 468 leveled surface points per face, `who` the colors and `wear` the clothes. `sheet()` lays a smooth surface, `strand()` draws one hair, `grow()` scatters hairs by a growth map and `clump()` combs long hair. The CPU renderer builds the same person with coarser sheets and fewer hairs.
3. List sashes and ribbons in `strands`, long loose hair in `tresses`.
4. Bump the handshake version. An older client cannot draw a fighter it does not know.

The picker photographs the models itself through `portraits()`. Guests are likenesses of real people. Get their consent before a version with them goes public, and never commit reference photos.

## Network ownership

`rooms.py` pairs two browsers and forwards allowed messages. The WebSocket stays open for signaling, lobby messages and the final match snapshot. `DuelLink` can carry guest `ctrl` and host `world` updates over WebRTC, falling back to the socket. Sequence numbers reject stale updates across both paths. `roundId` identifies the match across rematches, while `g.round` counts rounds within a match.

When changing a message, check both `receive()` and `takeSnapshot()` in `main.js`. For incompatible changes update the version in `sendPick()` and `agree()`. New message kinds also need relay approval in `rooms.py`.

## Choose a regression test

| Change | Checks from the repository root |
| --- | --- |
| Combat or timing | `node test/combat05.cjs` exercises both slots. Add detailed cases to `engine05.cjs`, `timing05.cjs` or `combos05.cjs` under `test/`. Preserve `v04/engine.js` as the comparison baseline. |
| Animation | `node test/poses05.cjs --render` samples 15, 30 and 60 fps and writes review boards under `tmp/`. Check contact at maximum reach and a miss 1 cm beyond it. It also covers jumps, falls, composed poses and scarf length. |
| Input or networking | Rebuild, then run `python3 test/check05.py --all`. This exercises two clients on a loopback relay with a stub renderer. Verify visual changes separately in the browser. |

See the [README](../README.md) for dependencies and seeded balance runs.
