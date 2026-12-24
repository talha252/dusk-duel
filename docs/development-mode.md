# Development mode

[Roadmap](roadmap.md) · [Next releases](next-releases.md) · [How the game works](architecture.md) · [Balance checks](v0.8.md#reproducing-the-combat-checks)

A plan for testing ideas faster, with people and with simulations. **Only step 1 has code so far.** It waits in pull request #18.

**The goal:** change a value, see within minutes what it does to every matchup, then feel it in a fight.

## Why simulations alone are not enough yet

All computer players follow one set of habits. The results depend on them as much as on the fighters.

| Trial on v0.9.0 | Effect |
| --- | --- |
| Archers no longer roll away from swords | Merve falls from 47% to 37% of rounds |
| Enes uses Still Water as often as Kaien uses Mirror Edge | Enes rises from 47% to 56% |

So a matchup of 70% can be a weak fighter or a computer that plays the fighter badly. Steps 2 and 3 tell these apart.

## Steps

| Step | For | What you get | Needs |
| --- | --- | --- | --- |
| [1. Training room](#1--training-room) | People | A dummy, a damage log and a graph | Fix #18 |
| [2. Balance lab](#2--balance-lab) | Simulation | One command that rates every matchup and compares a change | — |
| [3. Different players](#3--different-players) | AI | Computer players with their own styles, and one that searches for unfair tactics | 2 |
| [4. Tuning panel](#4--tuning-panel) | People | Change values on the test address while you play | 1 |
| [5. Replays](#5--replays) | Both | Save a fight, watch it again, turn it into a test | 2 |
| [6. Playtest feedback](#6--playtest-feedback) | People | Short questions after a test match | 4 |

Do 1 and 2 first. They do not depend on each other.

### 1 · Training room

Pull request #18 adds an untimed fight against a dummy that stands still, with damage per move, damage per second and the last 200 hits.

**Before merging**

- `pauseMenu()` in `v08/main.js` changes a line that the live server also changes. The server would refuse the update. Build the buttons in a variable above that line.
- `tools/check.py` does not run `test/training08.cjs` yet.
- Replace the "Local addition" line in the roadmap with a release entry.

**Next**

- Let the dummy guard, parry, dodge, shoot or repeat one skill.
- Show the frames of a move: windup, hit and recovery, and who can act first afterwards.
- Slow motion and single steps.

### 2 · Balance lab

`balance05.cjs`, `bowplan.cjs` and `teamcombat08.cjs --lineups` each answer one question. Put the shared work into `tools/lab.cjs`:

```text
node tools/lab.cjs                          every matchup of today's version
node tools/lab.cjs --try drift.damage=16    today against a change, side by side
node tools/lab.cjs --only talha,ahmet       one matchup, with damage per move
```

- **Same luck for both sides of a comparison.** Use the same seeds before and after, then confirm with new ones.
- **Show the uncertainty.** 1,000 matches give about ±3 points and 10,000 give ±1. Mark only differences that are larger.
- **Use all processor cores.** One core plays about 200 matches per second. All 28 matchups with 10,000 matches each take about 20 minutes on one core.
- **Explain the result** with the damage report from #18, plus healing, time stunned and unused skills.
- **Report on pull requests.** If `engine.js` changed, GitHub runs a short version and adds the table to the job summary. It informs and never blocks.
- Values stay in `engine.js`. A trial changes them in memory only.

**Done when** the three old scripts give the same answers through the lab and are deleted.

### 3 · Different players

1. **Styles.** Move the chances in `bot()` into one table: attack, guard, dodge, shoot, keep distance, use each skill. Today's habits become the first entry. Its fights must stay identical.
2. **Skill.** Add reaction time and mistakes: beginner, average, strong. A fighter can be fair for experts and unfair for beginners.
3. **Exploiter.** For each matchup, try many random variations, keep the best and repeat. If one tactic wins far more than the rest, players will find it too. Quick shots in Survival were such a case.
4. **Compare with people.** Tune the average style until presses, hits and match length are close to the [fighter statistics](v0.8.md#fighter-statistics).

A matchup counts as unfair when it is uneven **for several styles**, not for one.

**Not now:** training a neural network. The exploiter needs no new tools, is quick to run, and you can read what it found. Think about self-play learning only if it stops finding anything.

### 4 · Tuning panel

Only on addresses that start with `test-`, and in the training room.

- Sliders for damage, cooldown, stamina, health and speed. They take effect at the next round.
- A link with the changed values, so that a friend fights with the same ones. The host's values apply, are limited to safe ranges, and both players see **Changed rules**.
- **Copy for the lab** gives the matching `--try` command.
- Fights with changed values give no XP and stay out of all statistics.

### 5 · Replays

The engine is exact: the same start and the same inputs give the same fight. A replay needs the fighters, version and inputs, not a video.

- Save the last fight from the pause menu or result screen as a small file. It holds no names.
- Watch it with slow motion from both sides.
- Open the best fight of the exploiter to see how it won.
- Turn a strange fight into a test.

A replay belongs to one version of the rules. Computer players use chance, so record their inputs as well.

### 6 · Playtest feedback

After a match at the test address, ask three things: **Was it fair? What felt too strong? Was it fun?** Answers are one tap and optional. Store sums per version and matchup, like the fighter statistics, without names or free text. Test and live numbers stay separate.

## How a balance change goes live

1. **Lab:** no fighter outside 45% to 55%, no matchup above 65%, in several styles.
2. **Exploiter:** no single tactic wins almost everything.
3. **Tuning panel:** try it yourself.
4. **Test address:** ten matches or more with friends, with feedback.
5. **Publish,** then compare the live statistics after a week.

## Rules for all steps

- Players on the live address never see development tools, apart from the training room.
- The shared engine stays free of tool code. An optional callback, as in #18, is enough.
- Offline play, protocol 11 and private admin code stay as they are.
