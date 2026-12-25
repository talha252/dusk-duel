# Testing a change

[Roadmap](roadmap.md) · [Next releases](next-releases.md) · [How the game works](architecture.md) · [Contribute](../CONTRIBUTING.md)

Change a value, see what it does to every matchup, then feel it in a fight.

| I want to | Use | Where |
| --- | --- | --- |
| practice a move against a certain reaction | [Training dummy](v0.8.md#training-dummy) | In the game, for everyone |
| play with other values | [Test tools](#test-tools) | Test address |
| know what a change does to all 28 matchups | [Balance lab](#balance-lab) | A computer with Node.js |
| find out whether a tactic is unfair | [Search for tactics](#search-for-tactics) | A computer with Node.js |

## Test tools

Select **TEST** on the title screen. The button only exists on addresses that start with `test-` and on `localhost`. Players on the live address never see any of this.

**Values.** Sliders set the health, speed, first strike and bow of every fighter, and the damage, cooldown and stamina of every skill. They go from half to one and a half times the normal value and count from the next fight. A friend you host gets the same values, and both of you see **Changed rules**. These fights give no XP and stay out of the statistics and the feedback. Team Duels with more than one person use the normal values. **Copy for the lab** gives the command that tries the same values in the lab.

**Replays.** Watch the last fight again, right after a duel or later in the test tools, from both sides and in slow motion. Save it as a small file to show it to somebody or to keep a strange fight. The file holds the version, fighters, values and controls, but no names. It can only end the same way in the version it comes from.

**Feedback.** After each match with normal values the game asks whether it was fair, whether it was fun and what felt too strong. One tap each, and nobody has to answer. **Feedback** shows the sums for every version and matchup.

## Balance lab

```text
node tools/lab.cjs                          today's rules
node tools/lab.cjs --try drift.damage=16    today's rules against a change
node tools/lab.cjs --base main              your files against another commit
node tools/lab.cjs --only talha,ahmet       one matchup, with the damage of every move
node tools/lab.cjs --help                   everything else
```

**Why several kinds of players?** The computer inside the game follows fixed habits and reacts faster with Ren, Talha and Ahmet Hakan than with the others. A matchup can look fair for it and be unfair for people. So the lab adds players that learned to fight:

- They press the same controls as you, and notice things after about 0.2 seconds.
- Nobody tells them what is good. They fight thousands of matches and remember how much health each action won or lost in each situation.
- **Strong** picks what worked best. **Beginner** reacts late and often picks badly. **Rusher**, **careful** and **archer** prefer their style, but do not forget what works.
- Two groups learn separately. The lab calls a matchup uneven only if both agree.

**Time.** On two processor cores the first run takes about 15 minutes, because everyone has to learn. The next one takes about 5. With `--players computer` nobody has to learn, and all matchups take 15 seconds. Eight cores are about four times as fast.

**What it cannot tell.** These players see distances exactly, never get nervous and do not know tricks that take more than a few seconds to prepare. The lab finds suspects. People decide.

### Search for tactics

`node tools/lab.cjs --exploit talha,ahmet` lets one player do nothing but learn to beat a strong rival who does not change. Then the rival learns an answer. A tactic without a good answer is unfair, and players will find it too. Add `--replay fight.json` to watch it in the test tools.

## From an idea to the live game

1. **Lab.** Aim for 45% to 55% for every fighter and at most 65% in a matchup, for most kinds of players. Change one value at a time.
2. **Test tools.** Play it yourself with the same values.
3. **Release.** Put the value into `v08/roster.js`, or into `v08/engine.js` for a rule such as `BOW`, and follow [the steps for every release](next-releases.md#every-release).
4. **Test address.** Play ten matches or more with friends and read their feedback.
5. **Publish.** Compare the [fighter statistics](v0.8.md#fighter-statistics) after a week.
