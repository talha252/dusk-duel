# Ranked duels and cups

[Roadmap](roadmap.md) · [Next releases](next-releases.md) · [How the game works](architecture.md)

The plan for making Dusk Duel competitive: a rating, a leaderboard and small tournaments. **Step 1 is built in v0.13.0.** The [player guide](v0.8.md#ranked-duels) has its rules and the [architecture guide](architecture.md#ranked-duels) explains it. Nothing else on this page is in the game yet.

| Step | What players get | Waits for | Size |
| --- | --- | --- | --- |
| [0. A cup by hand](#0--a-cup-by-hand) | A first tournament this week | Nothing, no code | – |
| [1. Ranked duels](#1--ranked-duels) | A rating, a leaderboard and a **Ranked** button | Built in v0.13.0 | Large |
| [2. Cups](#2--cups) | A tournament from one link, with pairings and a table | Step 1 | Large |
| [3. Seasons](#3--seasons) | A fresh start and a crown for the winner | A few weeks of ranked duels and a fairer Merve | Small |

## What was missing before v0.13.0

| Needed | True before |
| --- | --- |
| Know who plays | Accounts exist, but a match never learns which account sits where. The browser already sends the sign-in cookie to `/duel`, the address of the match, so the relay can look it up. Nobody has to sign in again. |
| Know who won | The host's browser decides every hit and reports the score. Career wins are reported by each player's own browser and can be faked. Neither may feed a rating. |
| Equal rules | **Full upgrades** gives longer-serving players better numbers. |
| Equal choice of fighter | In a duel both players need different fighters. If both want the same one, the host keeps it and the guest is moved to another. |
| Fair fighters | In the [balance lab](next-releases.md#v094--fine-tuning) Merve wins 78% to 88% of the rounds for players who learned. Those are simulated players. Nobody has checked it with people. |
| Equal connection | The host has no delay. Nobody has measured how much that helps. |

## 0 · A cup by hand

Play one cup before building anything. It shows whether people enjoy the format, and what they argue about.

- Four to eight players, one group chat, private invitations, **Full upgrades** off.
- Use the [cup rules](#2--cups) below. One person writes down pairings and results.
- The host picks a fighter first, so take turns hosting. In a best of three, whoever lost the last duel hosts the next one.
- Write down who hosted, both fighters and the winner. That is the first real evidence about Merve and about the host's advantage.

Afterwards ask: Was it too long? Did anyone wait too long? Which fighter did everyone want?

## 1 · Ranked duels

**Built in v0.13.0.** Two things differ from the plan below. A private ranked room starts with **Ranked → Invite a friend** instead of a tick box. And a player whose rival has lost the connection may leave without a result, so nobody is punished for not waiting. Nobody has played it on two physical phones yet.

### The rules

- **Who.** Two signed-in players. The computer never plays ranked.
- **What.** One Classic Duel, first to two rounds, with base stats. Team Duel, World Tour and Survival stay unranked.
- **How to start.** **Ranked** on the title screen joins an open ranked duel, or posts one and waits. It works like **Play**, but no computer steps in. The host of a private room can also tick **Ranked**, so two friends can play for points through a link. The guest sees it before choosing a fighter.
- **Fighters.** Both players may take the same fighter. They choose at the same time and see the other's choice only when both are ready. Fighters made in the admin panel stay out, because nobody has measured them.
- **Leaving.** Whoever leaves a duel that has begun loses it. A lost connection has the usual 15 seconds to return, then it counts as leaving. If both are gone, or the server restarts, the duel does not count.
- **Pausing.** Each player has 30 seconds of pause per duel. After that the fight goes on.

### The rating

Plain Elo, as in chess. Everyone starts at **1000**. The winner takes points from the loser:

| You beat someone who is | You win | They lose |
| --- | --- | --- |
| 200 points above you | 24 | 24 |
| Equal | 16 | 16 |
| 200 points below you | 8 | 8 |

- **One rating per player**, not one per fighter. With few players, ten ratings each would never settle.
- **New** stands next to a rating until ten duels are played, and the player is not on the leaderboard yet. In a simulation with 16 players, ten duels each put 80% of all pairs in the right order, 20 duels 85% and 40 duels 90%. Bigger or smaller steps (16, 32 or 64 points) hardly changed that, so the usual 32 is fine.
- **Five rated duels a day** against the same rival. More can be played, but they do not count. Otherwise a second account could be beaten again and again for points.
- **Rank names** make a number easier to talk about. A first guess, from how 16 simulated players spread after 20 duels:

| Rank | From | Share of players |
| --- | --- | --- |
| Ember | 0 | 17% |
| Flame | 900 | 33% |
| Blaze | 1000 | 34% |
| Dusk | 1100 | 15% |
| Legend | 1200 | 1% |

### What players see

- After a duel: the new rating, the change and the rank.
- **Leaderboard** in the lobby: place, name, rank, rating, wins and losses, most played fighter.
- A player's page: the last 20 ranked duels.
- Both names and ratings before a ranked duel.

**Names become public.** Account names are private today. The first press on **Ranked** has to say that the name, the rating and ranked results will be visible to everyone, and ask. Whoever declines keeps playing everything else.

### Who decides the result

The relay writes it down, never a browser alone.

1. A ranked duel always runs over the relay, also in a private room. The relay sees the round scores as they happen and knows who left.
2. At the end both browsers send the result they saw. If both agree, it counts.
3. If they disagree, nothing changes. The duel appears in the admin panel, where the owner can let it count or drop it.

**What this does not stop.** The host's browser still calculates every hit, so someone who rewrites the game could cheat as host, and a sore loser could deny a result. Among people who know each other that is visible and rare. If it becomes a problem, the next step is known: the same controls always give the same fight, so the server could record both players' controls and [replay](architecture.md#test-tools) a suspicious duel. Do not build that before somebody cheats.

### How to build it

- **Keep only results.** One new table in `profiles.sqlite3`: time, release, both players, both fighters, score, who hosted, how it ended, and whether it counts. Ratings are calculated from this list when the relay starts and after each duel. Dropping a wrong result then corrects everyone at once, and a season is just a date. The nightly backup already copies this file.
- Never put a rating into the save. The browser writes the save.
- **Ranked** is one more rule of a room, next to `upgraded`. The relay refuses it unless both seats have an account, and refuses the same account twice.
- **Same fighter twice.** The engine turns such a pair into Kaien against Yura today. Without that rule, 60 matches of each of the ten fighters against itself ran without errors. The second player needs another color to tell them apart. The lobby, `agree()` and the snapshot checks need the change too.
- When an account is deleted, its results stay without a name, so other ratings do not move.
- New network protocol, the next free number after 15.
- **Admin panel**, as its own pull request in dusk-admin: the list of ranked duels, disputed ones first, with **Count** and **Drop**, and a way to hide an offensive name.

Source: `deploy/rooms.py`, `deploy/profiles.py`, a new relay module for rankings, `v08/lobby.js`, `v08/main.js`, `v08/engine.js`. Test with a disposable database: a normal win, both orders of the final reports, a disagreement, leaving, a lost connection on each side, a restart, the sixth duel of the day, the same account twice, and a request without a sign-in.

**What it gives the balance work.** Ranked duels are the first matches with a known fighter, rival, host and winner. After 100 duels, compare the fighters and the hosts' share of wins. That is what [Fine-tuning](next-releases.md#v094--fine-tuning) waits for.

**Done when** two people on their own phones play a ranked duel, both see the same change, one of them leaves the next duel and loses it, and the leaderboard is right after a restart of the server.

## 2 · Cups

A cup is one evening with 4 to 16 players. Anyone who is signed in can create one and share its link.

### The format

1. **Three rounds, one duel each.** The first round is drawn by rating, the upper half against the lower half. Then winners meet winners and losers meet losers. In these rounds nobody meets the same rival twice. This is called a Swiss system.
2. **Finals, best of three.** With 8 or more players the best four play semifinals and a final. With 4 to 7 the best two play a final.

Why not a plain knockout? Half the players would go home after one rival. Simulated 6000 times each, with one player usually a bit better than the rest:

| Format | 8 players: the best one wins | 16 players: the best one wins | Out after one rival |
| --- | --- | --- | --- |
| Knockout, single duels | 49% | 41% | Half |
| Knockout, best of three | 60% | 54% | Half |
| **Three rounds, then finals** | **60%** | **50%** | **Nobody** |

So everyone plays at least three duels, or two and a free win, and the winner is about as deserved as in the longer knockout.

**How long?** Between computer players a duel takes about one minute. With choosing and waiting, count three minutes per duel. Eight players then need about 25 minutes. The first cup by hand will show the real time.

### The rules

- Ranked rules apply, and cup duels change the rating.
- With an odd number, one player per round sits out and gets the win. Nobody sits out twice.
- Equal wins are decided by the wins of the rivals each player met, then by the duel between them, then by rating.
- Whoever is not ready three minutes after the pairing loses that duel.
- In a best of three, players take turns hosting and may change fighters after every duel.

### What players see

- **Create cup**: a name and a start time. The link opens the cup with its list of players. Whoever created it starts it.
- One page with the current pairing, a **Fight** button that opens the right room, the table and the finals. It updates by itself, and spectators can open it too.
- The winner gets the victory animation full screen, and a small crown next to their name until the next cup.

Watching other people's duels live is not part of this step. The lobby already shows their scores.

### How to build it

Two more tables, cups and their players. Pairings and the table follow from the results of step 1. A cup survives a restart of the server. The rooms are ranked rooms that only the two paired accounts can enter.

Source: new modules for cups in the relay and the page, `v08/lobby.js`. Test pairings for every number from 4 to 16: nobody twice, no second free win, a player who leaves the cup, a missing player, and equal wins.

**Done when** eight people finish a cup from one link and nobody has to ask who plays whom.

## 3 · Seasons

- A season lasts two months. At the end the first three keep a mark next to their name, and every rating moves halfway back to 1000.
- Until the first season starts, the leaderboard says **Trial season**. Rules and fighters may still change.
- **Bring Merve in line first.** Otherwise the first champion is a fighter, not a player. The idea with the most promise is in pull request 41: let players aim her Quarterly Targets themselves. Afterwards change fighters only between seasons, except for real mistakes.

## Later, or not at all

| Idea | Why not now |
| --- | --- |
| Ranked Team Duel | Needs four people at once, and a second rating |
| Matching by rating | With few people online it only makes everyone wait. The rating already gives less for beating a weaker player |
| Coins as a prize | Coins are calculated from experience, and the browser reports that. A mark given by the server cannot be faked |
| Banning fighters in cups | Try the same fighter for both first |
| Prizes with real value | Not while a player's browser decides the hits |
