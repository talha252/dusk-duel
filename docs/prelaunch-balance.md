# Pre-launch combat measurements

26 December 2026 · simulated opponents only · 60 ticks per second

The roster needs further testing. The first seat took 49.8% of decided rounds in the baseline. Merve won 70.0%, Ferit 67.3% and Yura 67.0% across the six styles. Ren won 28.6%. Arda and Talha also fell below the 45–55% target. Their openers have the same initial contact and recovery timing as the rest of the roster.

## Method

The matrices record the v0.18.0 rules used at the start of integration. Each run uses all 11 fighters, 55 pairings, six styles, two training groups and both seat orders. The computer uses the built-in bot. The other five styles use learned behavior. The short training budget makes this a screening test. Individual pairings can fluctuate sharply, and rounds within a match share the same policies. No human playtest data enters these tables.

- The baseline command is `node tools/lab.cjs --jobs 3 --learn 35 --matches 6 --seed 1729 --report tmp/balance-1729.json`.
- For an independent check and a single-variable experiment, run `node tools/lab.cjs --jobs 3 --learn 12 --matches 4 --seed 7013 --try quarters.damage=6 --report tmp/balance-7013.json`.
- To combine seats, run `node tools/matrix.cjs tmp/balance-1729.json tmp/balance-7013.json`. The tables show percentages of decided rounds. Stun and damage cover all rounds. Duration excludes ready and result screens. Every style and pairing has 12 baseline matches across both orders, or eight in the smaller run. Compare the damage experiment only with the control from the same seed.

A fighter faces ten opponents per style. The baseline contains roughly 280 decided rounds per fighter and style. Under an optimistic assumption of independent rounds, a win rate near 50% has a 95% margin of about six percentage points. A single style and pairing has roughly 28 rounds, giving about 19 points. Shared tactics and training may add further uncertainty.

## Tuning decision

Keep the default values for the playtest. Across both controls and the experiment, the lab ran 9,240 matches and 22,107 rounds. Seat 1 took 49.8% and 50.5% of decided rounds in the two controls. The two controls had 23 and 20 of 55 pairings above 65% for at least four of six styles. Of these, 17 showed the same advantage in both runs.

The second run again showed high round wins for Ferit (68.3%), Yura (67.0%) and Merve (62.6%). Ren won 29.7%. With only Quarterly Targets damage changed from seven to six, its contribution fell from 12.3 to 10.2 per round. Merve’s overall round win rate in that trial was 66.4%, and 24 pairings exceeded the threshold. The lab retrains policies for changed rules, so results can move even in pairings without Merve. This experiment showed no reliable improvement.

A future trial should isolate the distance at which regular arrows start losing damage for ranged fighters. All three top ranged fighters dealt more damage with ordinary arrows than with any individual skill. Repeat with larger training budgets and compare human play before changing timing or damage.

## Exchange checks

The replay test in `test/lab091.cjs` keeps both fighters’ inputs fixed. In either seat, Merve’s opening Quarterly Targets hit a stationary Ren on ticks 42, 52, 62 and 73. Four hits dealt 28 damage at seven per arrow and 24 at six. A sustained guard, movement sideways from the eighth input tick or a lateral dodge on the 22nd avoided all four in these trials. In the baseline, Merve’s normal bow contributed 57.9 damage per round and Quarterly Targets 10.9.

The same test measures the first strike from two metres for all 11 fighters. It hit on tick 16. The defender could act six ticks before the attacker. Ren, Talha and Arda each dealt 17 opening damage. Changing the shared timing would affect the full roster.

The optional Training dummy experiment lets Merve drag Quarterly Targets to set a single heading. The normal skill keeps automatic aim in all duels. Testing on physical phones and with human defenders remains open.

## Sword and quick shots

Using `node test/bowplan.cjs 44 4 --quick-only` with seed 20261224, the sword won 435 of 440 rounds against quick shots aimed by the game and 436 of 440 against manually aimed quick shots. These exceed the 75% target. No run reached 30 Survival wins in 44 attempts per aim type, below the 20% limit. Median wins were three and one respectively. The scripts use one specific rushing tactic against one specific shooting tactic.

## Round wins by style

### v0.18.0 · seed 1729 · learn 35 · baseline

3960 matches, 9506 rounds (77 draws). Seat 1 won 49.8% of decided rounds. Mean fight time per round was 44.16 s.

| Fighter | computer | beginner | strong | rusher | careful | archer | All | Stun s/round | Damage per round from leading moves |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Kaien | 47.1 | 43.5 | 51.5 | 59.2 | 35.7 | 43.6 | 46.9 | 1.07 | swing 24.4, bow 22.3, mirror 6.1 |
| Yura | 54.6 | 69.3 | 79.9 | 45.1 | 77.4 | 78.8 | 67.0 | 0.72 | bow 42.1, fan 17.2, recoil 12.2 |
| Ren | 48.0 | 17.3 | 14.2 | 29.9 | 32.7 | 26.3 | 28.6 | 0.97 | bow 16.2, swing 13.3, fangs 9.1 |
| Merve | 45.8 | 75.8 | 91.8 | 54.6 | 74.8 | 82.3 | 70.0 | 0.72 | bow 57.9, swing 12.1, quarters 10.9 |
| Talha | 57.7 | 38.9 | 37.0 | 45.2 | 39.6 | 37.8 | 42.9 | 1.00 | bow 19.6, swing 16.9, drift 14.4 |
| Enes | 44.9 | 47.1 | 36.3 | 61.6 | 28.9 | 31.0 | 41.8 | 1.08 | swing 28.4, bow 18.7, follow 6.6 |
| Ferit | 59.1 | 61.6 | 73.0 | 48.5 | 88.3 | 77.6 | 67.3 | 0.81 | bow 43.5, ember 15.4, swing 13.6 |
| Ahmet Hakan | 46.7 | 51.3 | 47.8 | 42.2 | 36.1 | 36.0 | 43.4 | 0.90 | bow 17.9, swing 17.9, wave 15.6 |
| Haluk | 42.8 | 53.4 | 53.9 | 58.9 | 74.3 | 71.4 | 58.7 | 1.05 | swing 28.3, bow 20.1, follow 5.4 |
| Arda | 57.0 | 39.9 | 22.5 | 40.5 | 30.1 | 30.1 | 37.1 | 0.97 | bow 16.7, swing 14.9, crescendo 12.9 |
| Sanjar | 46.4 | 49.5 | 45.0 | 64.7 | 36.8 | 38.6 | 46.9 | 1.02 | swing 21.4, bow 17.5, deal 14.3 |

Pairings above 65% for a majority of styles, pooling seat orders and training groups (23)

Kaien over Arda (4/6), Yura over Ren (5/6), Yura over Talha (4/6), Yura over Enes (4/6), Yura over Ahmet Hakan (4/6), Yura over Haluk (4/6), Yura over Arda (4/6), Yura over Sanjar (5/6), Merve over Kaien (4/6), Merve over Ren (5/6), Merve over Talha (4/6), Merve over Enes (5/6), Merve over Ahmet Hakan (4/6), Merve over Arda (5/6), Merve over Sanjar (4/6), Talha over Ren (4/6), Ferit over Ren (5/6), Ferit over Talha (4/6), Ferit over Enes (4/6), Ferit over Arda (4/6), Ferit over Sanjar (4/6), Haluk over Ren (5/6), Sanjar over Ren (4/6)

### v0.18.0 · seed 7013 · learn 12 · baseline

2640 matches, 6293 rounds (33 draws). Seat 1 won 50.5% of decided rounds. Mean fight time per round was 44.63 s.

| Fighter | computer | beginner | strong | rusher | careful | archer | All | Stun s/round | Damage per round from leading moves |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Kaien | 44.1 | 38.5 | 41.1 | 42.6 | 42.2 | 44.6 | 42.2 | 1.09 | swing 21.7, bow 21.1, follow 5.4 |
| Yura | 56.8 | 70.4 | 84.8 | 44.3 | 73.7 | 75.7 | 67.0 | 0.73 | bow 43.6, fan 14.5, swing 11.9 |
| Ren | 50.8 | 14.9 | 15.1 | 24.2 | 33.0 | 37.3 | 29.7 | 0.94 | bow 18.0, swing 13.9, fangs 8.2 |
| Merve | 43.1 | 59.6 | 81.1 | 45.9 | 72.1 | 78.2 | 62.6 | 0.78 | bow 48.0, swing 13.9, quarters 12.3 |
| Talha | 49.8 | 41.8 | 44.7 | 51.0 | 38.0 | 33.7 | 43.2 | 1.05 | bow 19.1, swing 18.3, drift 13.9 |
| Enes | 46.2 | 45.7 | 30.8 | 64.5 | 32.8 | 40.1 | 43.6 | 1.08 | swing 29.0, bow 19.1, follow 6.4 |
| Ferit | 55.8 | 68.6 | 78.5 | 44.4 | 88.8 | 78.7 | 68.3 | 0.87 | bow 43.4, ember 14.9, swing 14.2 |
| Ahmet Hakan | 51.8 | 52.3 | 44.9 | 54.7 | 39.8 | 41.8 | 47.7 | 0.94 | bow 19.1, swing 17.8, wave 14.3 |
| Haluk | 41.3 | 58.7 | 50.8 | 53.3 | 76.9 | 66.5 | 57.6 | 1.13 | swing 29.3, bow 19.5, follow 7.0 |
| Arda | 62.1 | 48.1 | 41.9 | 51.3 | 25.3 | 33.7 | 43.8 | 1.00 | bow 20.0, swing 17.2, crescendo 13.1 |
| Sanjar | 48.1 | 49.5 | 40.5 | 74.1 | 35.4 | 23.0 | 45.3 | 1.06 | swing 24.4, bow 18.0, deal 10.3 |

Pairings above 65% for a majority of styles, pooling seat orders and training groups (20)

Yura over Kaien (4/6), Yura over Ren (5/6), Yura over Talha (4/6), Yura over Enes (4/6), Yura over Ahmet Hakan (4/6), Yura over Sanjar (5/6), Merve over Ren (5/6), Merve over Talha (4/6), Merve over Enes (4/6), Merve over Ahmet Hakan (4/6), Merve over Sanjar (4/6), Enes over Ren (5/6), Ferit over Ren (5/6), Ferit over Talha (4/6), Ferit over Enes (5/6), Ferit over Haluk (4/6), Ferit over Arda (4/6), Ferit over Sanjar (5/6), Haluk over Ren (5/6), Sanjar over Ren (4/6)

### v0.18.0 · seed 7013 · learn 12 · quarters.damage 6

2640 matches, 6308 rounds (51 draws). Seat 1 won 50.4% of decided rounds. Mean fight time per round was 44.98 s.

| Fighter | computer | beginner | strong | rusher | careful | archer | All | Stun s/round | Damage per round from leading moves |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Kaien | 45.0 | 41.6 | 42.5 | 55.2 | 37.1 | 44.4 | 44.3 | 1.05 | swing 22.7, bow 19.8, flash 5.6 |
| Yura | 56.8 | 72.1 | 86.1 | 55.1 | 75.3 | 73.8 | 69.4 | 0.70 | bow 44.9, fan 15.8, swing 10.5 |
| Ren | 50.8 | 16.1 | 15.1 | 25.1 | 36.2 | 33.0 | 29.8 | 0.91 | bow 17.5, swing 12.2, fangs 7.9 |
| Merve | 41.7 | 64.3 | 88.9 | 50.5 | 79.8 | 79.9 | 66.4 | 0.74 | bow 54.1, swing 13.7, quarters 10.2 |
| Talha | 50.2 | 44.7 | 39.6 | 55.8 | 40.0 | 34.0 | 44.2 | 1.00 | bow 18.0, swing 16.9, drift 15.7 |
| Enes | 46.2 | 42.0 | 29.3 | 50.8 | 37.0 | 27.0 | 38.7 | 1.05 | swing 25.8, bow 18.5, ahead 5.6 |
| Ferit | 55.8 | 72.6 | 79.3 | 44.3 | 90.1 | 76.7 | 68.9 | 0.81 | bow 44.7, ember 14.7, swing 14.4 |
| Ahmet Hakan | 51.3 | 58.6 | 48.9 | 43.1 | 34.6 | 38.6 | 45.9 | 0.92 | bow 19.0, swing 16.6, wave 15.7 |
| Haluk | 40.0 | 54.9 | 48.1 | 57.9 | 69.5 | 69.4 | 56.4 | 1.06 | swing 26.8, bow 19.4, follow 6.6 |
| Arda | 62.1 | 35.4 | 30.1 | 49.7 | 25.8 | 42.8 | 41.1 | 0.97 | bow 19.9, swing 15.4, crescendo 12.1 |
| Sanjar | 50.0 | 46.2 | 48.4 | 62.4 | 33.7 | 34.0 | 45.9 | 1.04 | swing 23.1, bow 19.5, deal 11.5 |

Pairings above 65% for a majority of styles, pooling seat orders and training groups (24)

Yura over Ren (5/6), Yura over Talha (4/6), Yura over Enes (5/6), Yura over Ahmet Hakan (4/6), Yura over Haluk (4/6), Yura over Arda (4/6), Yura over Sanjar (5/6), Merve over Ren (5/6), Merve over Talha (4/6), Merve over Enes (4/6), Merve over Ahmet Hakan (4/6), Merve over Arda (4/6), Enes over Ren (4/6), Ferit over Kaien (4/6), Ferit over Ren (4/6), Ferit over Talha (4/6), Ferit over Enes (5/6), Ferit over Ahmet Hakan (4/6), Ferit over Haluk (4/6), Ferit over Arda (4/6), Ferit over Sanjar (5/6), Haluk over Ren (5/6), Haluk over Talha (4/6), Sanjar over Ren (4/6)

