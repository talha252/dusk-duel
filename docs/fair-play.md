# Fair play

The plan for a game in which a changed page wins nothing. The rule behind every step: **a browser sends what its player presses, and the server decides what comes of it.**

| Step | What the server decides | Status |
| --- | --- | --- |
| 1. Ranked duels | The whole fight, the result and the rating | Built in v0.17.0. How it works is in [Architecture](architecture.md#ranked-duels) |
| [2. Progress and goods](#2-progress-and-goods) | XP, coins, unlocks and purchases | Built in v0.18.0. How it works is in [Architecture](architecture.md#career-and-saves) |
| [3. All online matches](#3-all-online-matches) | Every hit in duels, World Tour and Team Duel | Next |
| [4. Solo fights](#4-solo-fights) | Whether a solo win that gives XP really happened | Last |

## 2. Progress and goods

Until v0.18.0 a player could write any XP into a save and own every good. Now [profiles.py](../deploy/profiles.py) decides what a save may change:

- The server adds XP itself after a duel that it decided. The save of the page brings nothing on top.
- **Buy** is a request. The server knows the prices, checks the coins and adds the good.
- Until step 4, solo fights and matches decided by a browser add XP only up to a limit: 60 results per hour, saved up to 200. A changed page can still collect that much without playing, so goods for real money must never depend on XP.
- Everyone kept what they had on that day.
- Guests without an account stay as they are. Their progress lives in their browser and counts for nobody else. Registration brings at most 200 results along.

## 3. All online matches

Step 1 already has the process, the controls and the pictures. What is missing:

- Full upgrades, taken from the account instead of a message by the player. This is why step 2 comes first.
- The outfit that a rival sees. A message by the player still says what they wear.
- World Tour routes and four seats.
- Private duels lose the direct line between two browsers. Players who sit next to each other would notice that, so they may keep it if the match gives no XP.

## 4. Solo fights

The engine gives the same fight for the same controls, so the server can replay one in a fraction of a second. Two things have to change first:

- The computer rival takes its chances from `Math.random()`. The server has to hand out the start value, or a player could invent a rival who stands still.
- Browsers may round `Math.sin()` and similar functions differently in the last digit. The engine then needs its own, or honest wins on another browser could fail the check.

Offline play goes on without XP for the account.

## What no server can stop

- **A program that presses the buttons.** It sends the same controls as a good player. The [match records](architecture.md#match-records) can show reactions that are too fast and too even.
- **A line that pretends to be slow.** A blow waits up to 0.2 seconds for a distant player's screen, see [latency](architecture.md#latency-compensation). Claiming a slow line brings that much time to defend, and no more.
- **Two accounts that lose to each other on purpose.** Five rated duels per pair and day keep the gain small.
- **Reading the page.** The page has to know where the rival stands to draw them. Never send it anything that its player must not know.

## Cost

Measured with v0.16.0 in Node.js 24 on a cloud computer, with computer players in every seat and 30 pictures per second:

| Duels at once | One processor core | Memory |
| --- | --- | --- |
| 1 | 0.3% | 61 MB |
| 8 | 1.5% | 71 MB |
| 32 | 4.4% | 76 MB |

The relay's own work for these pictures comes on top. The process runs only while ranked duels are played.
