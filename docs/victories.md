# Winning animations

**Watch one now.** Open [Dusk Duel](https://duel.021c3e6c.nip.io/), select **Fighters & moves**, choose a fighter and press **Victory**. Switch fighters to compare their celebrations. Drag the scene to rotate, drag the timeline to rewind or change the playback speed.

![Kaien bows and Yura raises a frost star after Blue wins 2–1 at Bosphorus Fortress.](team-victory.png)

## The ten celebrations

| Fighter | Victory | What to watch for |
| --- | --- | --- |
| Kaien | Sunset Oath | Sweeps his sword aside and bows as a golden sun rises. |
| Yura | North Star | Lifts a rotating frost crystal above her palm. |
| Ren | Violet Eclipse | Spins in the air, then lands low with crossed blades. |
| Merve | Coronation | Raises a crown and spreads her arms beneath an arc of jewels. |
| Talha | Encore | Marks two beats and raises both blades over a pulsing sound wave. |
| Enes | Last Move | Touches his temple and sets down a glowing game piece. |
| Ferit | Beacon | Gathers fire in his hands and tosses a burst of sparks into the sky. |
| Ahmet Hakan | High Tide | Draws in a wave and parts it with both blades. |
| Haluk | Slow Clap | Yawns behind his hand, then claps three slow times for the loser. |
| Arda | Curtain Call | Plays a last bar on an air guitar and takes a small bow. |

## When a match ends

The final hit and fall play first. The winning side then takes the stage for **2.2 seconds** within the usual result time. The score and fighter names identify the winners from either player's view. Rematch controls appear at the usual time.

- Classic Duel, online World Tour and Team Duel require two round wins. In 2v2, both winners appear together, including a teammate who fell. Their match health stays unchanged.
- A solo World Tour celebrates the champion at the fifth win. Survival shows the rival who ended the run. Intermediate stops, retries, waves, draws and tutorial drills skip the scene.
- With reduced motion enabled on your device, the match shows the final pose. The preview starts paused, so you can still play it manually.

## For contributors

The game uses the same character models and joint controls for combat and celebrations. Each motion belongs to a fighter, even when two fighters share weapons.

| Change | File |
| --- | --- |
| Timing, names, poses and winner selection | [victory.js](../v08/victory.js) |
| Hands, feet, weapon alignment and torso rotation | [fighters.js](../v07/fighters.js) |
| Effects and fixed camera | [world.js](../v08/world.js) |
| Stage captions and layout | [victory.css](../v08/victory.css) |
| Match playback and preview controls | [main.js](../v08/main.js) and [showcase.js](../v08/showcase.js) |

Follow the [build instructions](../CONTRIBUTING.md), then run `node test/victory083.cjs`. It checks both sides, a fallen partner, solo endings, preview rewind and motion at 15, 30 and 60 frames per second. For an online change, run the full suite too.

Inspect both renderers in portrait and landscape. Check the start, peak and final pose, including the highest jump. Confirm the names line up, the score stays visible, pausing freezes the stage and the next match starts with a clean screen.

[Player guide](v0.8.md) · [Animation architecture](architecture.md#presentation-only-motion) · [Roadmap](roadmap.md)
