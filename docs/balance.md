# Balance and testing

How to change a value, measure what it does to every matchup, and feel it in a fight.

| I want to | Use | Where |
| --- | --- | --- |
| Practice against a certain reaction | [Training dummy](player-guide.md#training-dummy) | In the game, for everyone |
| Play with other values | [Test tools](#test-tools) | Test address or `localhost` |
| See what a change does to all matchups | [Balance lab](#balance-lab) | A computer with Node.js |
| Find out whether a tactic is unfair | [Search for tactics](#search-for-tactics) | A computer with Node.js |

## Change a value

1. **Lab.** Try the change with `node tools/lab.cjs --try`. Change one value at a time.
2. **Test tools.** Play it yourself with the same values.
3. **Release.** Put the value into `src/combat/roster.js`, or into `src/combat/engine.js` for a rule such as `BOW` or `strikeCost`. Run `node test/cards087.cjs`, which prints new card values if they changed. Then follow the [release steps](../CONTRIBUTING.md#release).
4. **Test address.** Play ten matches or more with friends and read their feedback.
5. **Publish.** Compare the [fighter statistics](player-guide.md#fighter-statistics) after a week.

### Targets

- Every fighter wins 45% to 55%, and no matchup is above 65% of the rounds, for most kinds of players in the lab.
- The sword beats quick shots in at least 75% of the rounds.
- Quick shots alone reach 30 wins in Survival in at most 20% of the runs.

With 100 matches, a fighter who wins half of them can show anything from 40% to 60% by chance. A single matchup needs as many matches for itself, so compare fighters first.

## Test tools

Select **TEST** on the title screen. The button only exists on addresses that start with `test-` and on `localhost`.

- **Values.** Sliders set the health, speed, first strike and bow of every fighter, and the damage, cooldown and stamina of every skill, from half to one and a half times the normal value. They count from the next fight. A friend you host gets the same values, and both of you see **Changed rules**. These fights give no XP and stay out of the statistics and the feedback. Team Duels with more than one person use the normal values. **Copy for the lab** gives the command that tries the same values in the lab.
- **Replays.** Only for [developer accounts](self-hosting.md#developer-accounts) and on `localhost`. [Watch the last fight again](#watch-a-replay), save it as a small file or open a saved one. The file holds the version, fighters, values and controls, but no names.
- **Feedback.** After a match with normal values the game asks whether it was fair, whether it was fun and what felt too strong. **Feedback** shows the sums for every version and matchup.

### Watch a replay

The player shows both fighters' health, stamina, dodges, cooldowns, current move and pressed controls in every tick. The chart below has health as thick lines, stamina as thin ones and a stroke at the bottom for every hit. Drag on it to go anywhere.

| Control | What it does |
| --- | --- |
| **−1**, **+1** and the speed | One tick (1/60 s) back or forward, and playing at 0.1 to 4 times the speed. Space plays and pauses. The arrow keys go one second back or forward, with Shift one tick |
| **Moves** | Every hit, block, parry and dodge with its time. Choose a line to go there |
| **Damage** | What each move did in the whole fight |
| **What if** | Sliders for the values of both fighters. The fight runs again at once, and a table compares every round with the real one |

**What if** keeps the controls: both fighters press the same buttons at the same moments of each round. Real players would react to the change, so use it to understand one fight and the [balance lab](#balance-lab) to judge a value. If a round lasts longer than it did, its recorded controls run out, and more health wins.

A replay plays correctly only in the version it comes from. In another one the player says that the fight comes out differently. The admin panel of the hosted game opens [match records](architecture.md#match-records) here with a link that also works on the live address. Sign in there with a developer account first.

## Balance lab

```text
node tools/lab.cjs                          today's rules
node tools/lab.cjs --try drift.damage=16    today's rules against a change
node tools/lab.cjs --base main              your files against another commit
node tools/lab.cjs --only talha,ahmet       one matchup, with the damage of every move
node tools/lab.cjs --players computer       a first answer in seconds
node tools/lab.cjs --help                   everything else
```

The computer player inside the game follows fixed habits and reacts faster with some fighters than with others. The lab therefore adds players that learned to fight. They press the same controls as a person, notice things after about 0.2 seconds, and learn from thousands of matches which action pays off in which situation. **Strong** picks what worked best, **beginner** reacts late and often picks badly, and **rusher**, **careful** and **archer** prefer their style. Two groups learn separately, and a matchup counts as uneven only if both agree.

For a pre-launch check, use `--report tmp/balance.json`. It repeats each matchup with swapped seats and writes one row per rule set, style, pairing, training group and order. Each row contains match and round totals, both fighters’ round wins, active ticks, ticks stunned and damage by move. Divide ticks by 60 to get seconds. Wins exclude drawn rounds. Draws still contribute to duration and damage.

`node tools/matrix.cjs tmp/balance.json` combines both seat orders and prints a Markdown table. Its percentages pool decided rounds, so they can differ from the original-order table in the lab. Use an even match count to divide it equally between the two groups. `--jobs 3` caps parallel workers on a shared computer. `--seed` chooses the training and combat random streams.

See [the pre-launch measurements](prelaunch-balance.md) for sample sizes, the all-fighter table and the Quarterly Targets trial.

These players see distances exactly, never get nervous and do not know tricks that take more than a few seconds to prepare. The lab finds suspects. People decide.

### Search for tactics

`node tools/lab.cjs --exploit talha,ahmet` lets one player learn only to beat a strong rival who does not change. Then the rival learns an answer. A tactic without a good answer is unfair, and players will find it too. Add `--replay fight.json` to watch it in the test tools.

## Other reports

| Command | What it measures |
| --- | --- |
| `node test/bowplan.cjs 44 4 --quick-only` | Just the two quick-shot targets, with auto aim and manual aim |
| `node test/bowplan.cjs 400 300` | The bow against the sword, under the rules of v0.8 and today |
| `node test/teamcombat08.cjs --lineups` | 210 team pairings on both sides |
| `node test/balance05.cjs --guests --duels=1792 --seed=433667183` | The first eight fighters in 28 pairings, both seat orders, played by the computer |

For a release, repeat the last command with `--duels=3584` and the seeds `71653571` and `94217129`. Run it on `main` and on your branch, and compare wins by matchup, both seats, round time and time stunned.

## Measured results

All numbers come from simulated players. They help to find problems and cannot predict how people will do.

### Fighters

Rounds won in percent under the rules of v0.10.1, with 100 matches per matchup and kind of player. Sanjar joined later and is not included.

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

- **Merve was too strong** for players that learned, because Quarterly Targets aimed each arrow again by itself. Since it aims only once, she wins 65% instead of 88% as Strong, 68% instead of 89% as Careful and 66% instead of 89% as Beginner, measured on the rules of v0.17.0 with 50 matches per matchup. Damage 5 with a cooldown of 8 seconds left her at 88%, 80% and 81%.
- **Ren, Talha and Arda are too weak** for the same players. All three share one timing of strikes.
- The computer finds most fighters even, because it makes little use of Quarterly Targets and reacts faster with Ren, Talha and Ahmet Hakan.

### Bow and sword

From `bowplan.cjs`: 400 Survival runs per row, stopped at 30 wins, and 16,800 rounds between computer players. "Sword beats quick shots" pits a simple player who runs in against one who backs away and shoots.

| Rules | Quick shots, median wins | Runs to 30 | Sword beats quick shots | Fighters win | Round |
| --- | --- | --- | --- | --- | --- |
| v0.8 | 30 | 85% | 58% | 47–54% | 16.2 s |
| v0.9, weaker arrows and dodge charges | 3 | 1% | 96% | 46–54% | 14.9 s |

### Aiming by hand

How often one arrow hits a rival who walks sideways and sometimes turns, with 400 shots per value. Shots aimed by hand are up to 6° off.

| Shot | 4 m | 6 m | 8 m | 10 m |
| --- | --- | --- | --- | --- |
| Quick, aimed by the game | 9% | 6% | 8% | 9% |
| Quick, aimed ahead by hand | 84% | 74% | 59% | 44% |
| Full draw, aimed by the game | 67% | 5% | 9% | 8% |
| Full draw, aimed ahead by hand | 94% | 71% | 59% | 49% |

The sword still beats quick shots aimed by hand in 97% of the rounds, and full draws in 93%. In a smaller lab run, most fighters moved by no more than luck allows. If archers win too often against people, lower the damage of distant arrows in `BOW` first and leave the simple shot alone, because new players rely on it.
