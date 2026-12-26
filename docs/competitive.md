# Cups and seasons

This build supports invitation cups and a trial ladder. See the [player guide](player-guide.md#ranked-duels). Use disposable accounts until the pilot is complete.

## A cup by hand

Invite four to eight testers for the first pilot. Use the table alongside the app to check its decisions and timing.

- Four to eight players, one group chat, private invitations, **Full upgrades** off.
- Use the [cup rules](#rules). One person writes down the pairings, who hosted, both fighters and the winner.
- Take turns hosting, since the host picks a fighter first. In a best of three, whoever lost the last duel hosts the next one.

Afterwards ask whether it was too long, whether anyone waited too long and which fighter everyone wanted.

## Cups

A cup is one evening with 4 to 16 players. Anyone who is signed in can create one and share its link.

### Format

1. **Three rounds, one duel each.** The first round pairs the upper half by rating with the lower half. Then winners meet winners and losers meet losers. Nobody meets the same rival twice.
2. **Finals, best of three.** With 8 or more players the best four play semifinals and a final. With 4 to 7 the best two play a final.

Simulated 6,000 times each, with one player usually a bit better than the rest:

| Format | 8 players: the best one wins | 16 players: the best one wins | Out after one rival |
| --- | --- | --- | --- |
| Knockout, single duels | 49% | 41% | Half |
| Knockout, best of three | 60% | 54% | Half |
| **Three rounds, then finals** | **60%** | **50%** | **Nobody** |

At about three minutes per duel, eight players need about 25 minutes.

### Rules

- Ranked rules apply, and cup duels change the rating.
- With an odd number, one player per round sits out and gets the win. Nobody sits out twice.
- Equal wins are decided by the wins of the rivals each player met, then by the duel between them, then by rating.
- Whoever is not ready three minutes after the pairing loses that duel.
- Players may change fighters between duels. The first to check in opens the room. The server runs the fight.

### What players see

Choose **Ranked → Invite cups**, enter a name and an optional earliest start, then copy the link. The organizer starts the draw when at least four players have joined. Each table shows the current opponent, time to check in, standings, previous results, semifinal pairings when applicable and the champion. Return to the table after each fight. If the service restarts, open the same link to resume the draw.

### Implementation

[competition.py](../deploy/competition.py) stores memberships and a draw in SQLite. Each duel in a series gets a new fixture. Only the two assigned accounts can play it. The ranked result and advancement commit together. Duplicate result IDs cannot advance a series twice. If only one person checks in by the deadline, that person advances. A double absence yields no group win. A final with nobody present waits for someone to return. A server interruption never awards a win.

The [competition tests](../test/competition.py) exercise all sizes, byes, no-shows, a persisted eight-person bracket, authorized rooms, duplicate results and season transitions. Validate the flow with people before scheduling a regular cup.

## Seasons

The ladder stays in trial mode until the operator sets `DUEL_SEASON_START` to an epoch second in UTC. Every two calendar months the next ranking operation archives players with at least ten counted duels. The archive marks the first three. Ratings move halfway toward 1000 and placement counts restart. Earlier edits trigger a rebuild. The archive retains empty seasons. Start the first season with a clean competition history, keeping test accounts and match data in a separate state directory.

## Not now

| Idea | Why |
| --- | --- |
| Ranked Team Duel | Needs four people at once and a second rating |
| Matching by rating | With few people online it only makes everyone wait. Beating a weaker player already gives fewer points |
| Coins as a prize | The pilot uses XP-based earnings only. See [step 2 of fair play](fair-play.md#2-progress-and-goods) |
| Banning fighters in cups | Try the same fighter for both first |
| Prizes of real value | The server decides ranked duels since v0.17.0, but it cannot tell a program that presses the buttons from a good player |
