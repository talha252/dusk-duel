# Winning animations

**Watch one now.** Open [Dusk Duel](https://duel.021c3e6c.nip.io/), select **Fighters & moves**, choose a fighter and press **Victory**. Switch fighters to compare their celebrations. Drag the scene to rotate, drag the timeline to rewind or change the playback speed.

![Ten of the celebrations, from Kaien in front of a rising sun to Arda playing a solo on his knees.](victories.jpg)

## The eleven celebrations

| Fighter | Victory | What to watch for |
| --- | --- | --- |
| Kaien | Sunset Oath | Slides his sword home. Behind him the sun rises, and falls in two at the click. |
| Yura | North Star | Whirls her bow overhead and lights a star of frost in the sky. |
| Ren | Violet Eclipse | Somersaults twice, crosses his sickles and turns the moon dark. |
| Merve | Coronation | Salutes, crowns herself and waves to her people. |
| Talha | Encore | Counts in with both hammers, drops the bass and dances on the beat. |
| Enes | Last Move | Opens his fan, ticks off three thoughts and sets down the last piece. The other king falls. |
| Ferit | Beacon | Throws a spark into the sky, then rests his axe by the fire and watches the fireworks. |
| Ahmet Hakan | High Tide | Strikes the deck with his trident, and the sea stands up behind him. |
| Haluk | Slow Clap | Yawns, claps three slow times for the loser and falls asleep on his ladle. |
| Arda | Curtain Call | Leaps into a solo on his knees and takes a small bow. |
| Sanjar | Clean Hands | Dusts off his hands, bows with one on his heart and dances the horon in front of the green hills of Trabzon. |

## For sale in the market

Any fighter can use these instead of their own. Buy them in the [market](v0.8.md#market).

| Victory | What to watch for |
| --- | --- |
| Honor Bow | A deep bow, while one stroke of a brush closes the circle behind it. |
| Blade Oath | Drives the weapon into the deck and kneels. The swords of the fallen rise around it. |
| Backflip | Gone in smoke, back with a landing. |
| War Cry | A roar that splits the deck, then fists on the chest. |
| Never Look Back | Weapon on the shoulder, and something explodes behind it. |
| Dragon Kata | Three punches, two kicks, and a dragon of light coils up around the winner. |
| Fire Seal | Four signs of the hands, both palms on the ground, and a ring of fire. |
| Floating Mind | Sits down, closes the eyes and rises over an opening lotus. |
| Storm Caller | Holds the weapon into a dark cloud. The lightning takes the shortest way. |

## When a match ends

The final hit and fall play first. The winning side then takes the stage for **2.2 seconds** within the usual result time, with a moving camera, sounds and the names of the winners. The results open at the usual time, below the winners on an upright screen and beside them on a wide one. The celebration goes on there for as long as the results are open.

- Classic Duel, online World Tour and Team Duel require two round wins. In 2v2, both winners appear together, including a teammate who fell. Their match health stays unchanged.
- A solo World Tour celebrates the champion at the fifth win. Survival shows the rival who ended the run. Intermediate stops, retries, waves, draws and tutorial drills skip the scene.
- After winning a single round, a fighter makes the small gesture they also make while waiting.
- With reduced motion enabled on your device, the match shows one still pose. The preview starts paused, so you can still play it manually.

## For contributors

A celebration has a motion, faces, sounds and scenery. All of them count from the start of the scene and belong to the fighter.

| Change | File |
| --- | --- |
| Motion, the part that repeats, the [faces](architecture.md#faces) and the moments of the sounds | `win` in [moves.js](../v08/moves.js) |
| Scenery and effects, by the name of the celebration, and the camera | `honours` in [world.js](../v08/world.js) |
| Names and texts | [roster.js](../v08/roster.js) |
| Who has won, and the scene beside the results | [victory.js](../v08/victory.js) |
| Stage captions, the place of the results and their layout | [victory.css](../v08/victory.css) |
| Match playback and preview controls | [main.js](../v08/main.js) and [showcase.js](../v08/showcase.js) |

Follow the [build instructions](../CONTRIBUTING.md), then run `node test/victory083.cjs`. It checks both sides, a fallen partner, solo endings, preview rewind, the repetition and motion at 15, 30 and 60 frames per second. For an online change, run the full suite too.

Inspect both renderers in portrait and landscape. Check the start, the peak and the scene beside the results, including the highest jump. Confirm the names line up, the score stays visible, pausing freezes the stage and the next match starts with a clean screen.

[Player guide](v0.8.md) · [Animation architecture](architecture.md#presentation-only-motion) · [Roadmap](roadmap.md)
