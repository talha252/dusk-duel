# Cups and seasons

The plan for tournaments and seasons. **Nothing on this page is built yet.** Ranked duels, the first step, are in the game since v0.13.0. Their rules are in the [player guide](player-guide.md#ranked-duels) and their design in [Architecture](architecture.md#ranked-duels).

| Step | What players get | Waits for |
| --- | --- | --- |
| [A cup by hand](#a-cup-by-hand) | A first tournament | Nothing, no code |
| [Cups](#cups) | A tournament from one link, with pairings and a table | The first cup by hand |
| [Seasons](#seasons) | A fresh start and a mark for the best players | A few weeks of ranked duels and a fairer Merve |

## A cup by hand

Play one cup before building anything. It shows whether people enjoy the format and what they argue about.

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
- In a best of three, players take turns hosting and may change fighters after every duel.

### What players see

- **Create cup** asks for a name and a start time. The link opens the cup with its list of players. Whoever created it starts it.
- One page shows the current pairing, a **Fight** button that opens the right room, the table and the finals. It updates by itself, and spectators can open it too.
- The winner gets a full-screen victory animation and a small crown next to their name until the next cup.

### Implementation

Two more tables, cups and their players. Pairings and the table follow from the stored ranked results. A cup survives a restart of the server. The rooms are ranked rooms that only the two paired accounts can enter.

Test the pairings for every number from 4 to 16: nobody meets twice, no second free win, a player who leaves, a missing player, and equal wins.

**Done when** eight people finish a cup from one link and nobody has to ask who plays whom.

## Seasons

- A season lasts two months. At the end the first three keep a mark next to their name, and every rating moves halfway back to 1000.
- Until the first season starts, the leaderboard keeps saying **Trial season**. Rules and fighters may still change.
- Bring Merve in line first. Afterwards change fighters only between seasons, except for real mistakes.

## Not now

| Idea | Why |
| --- | --- |
| Ranked Team Duel | Needs four people at once and a second rating |
| Matching by rating | With few people online it only makes everyone wait. Beating a weaker player already gives fewer points |
| Coins as a prize | Coins follow from experience, which the browser reports. A mark given by the server cannot be faked |
| Banning fighters in cups | Try the same fighter for both first |
| Replaying suspicious duels on the server | Possible, since the same controls give the same fight. Do not build it before somebody cheats |
| Prizes of real value | Not while a player's browser decides the hits |
