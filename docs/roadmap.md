# Roadmap

What comes next. Released versions are in the [changelog](../CHANGELOG.md).

## Now

| Topic | Goal | Status |
| --- | --- | --- |
| First impressions | A new player starts a fight within 30 seconds of opening the page, and can say after three rounds how to stop a sword strike | Built. Needs a test with a first-time player |
| Aiming the bow | Players who aim hit a sidestepping rival clearly more often, and new players can ignore it | Built. Needs a test on physical phones |
| Fighter balance | Every fighter wins 45% to 55% against people | Waits for enough matches. Start with Merve, then Ren and Talha. See the [measured results](balance.md#fighters) |

## Next

| Topic | What players get | Waits for |
| --- | --- | --- |
| [Fair play](fair-play.md) | XP, coins, purchases and all online matches that nobody can fake | Ranked duels, and the XP, coins and purchases of accounts, built in v0.17.0 and v0.18.0 |
| [Cups](competitive.md#cups) | A tournament for 4 to 16 players from one link | A first cup by hand |
| [Seasons](competitive.md#seasons) | A fresh start for the ratings every two months | A few weeks of ranked duels and a fairer Merve |
| Aimed skills | Fan Volley, Recoil Shot, Firestarter and Quarterly Targets aimed with the same drag as the bow | Players who like aiming the bow. Start with Quarterly Targets, which could also bring Merve in line |
| [Code cleanup](cleanup.md) | Nothing visible. Fewer conflicts between changes, and smaller files | – |

## Questions for play tests

These need people and physical devices. Simulated players and emulated phones cannot answer them.

| Area | What to find out |
| --- | --- |
| Connection | Do hits on a guest feel crisp on two and on four devices, over Wi-Fi and mobile data? How big is the host's advantage? |
| Recovery | Does a match survive a switch between Wi-Fi and mobile data? Does an invitation sent from another app still work on iPhone and Android? |
| Touch | Do players find and hit every button in both orientations? Is 90 pixels of drag right for aiming? |
| Combos | When does an escape fail: a late tap, low stamina, a snare or the cooldown? |
| New fighters | Are Power Nap and Called It fun to fight against? Do Haluk, Arda and Sanjar recognize themselves? |
| Team Duel | Can players follow the fight when two rivals focus on one target? |
| Market | Do strikes and counters stay readable under flames and wings? Does a phone cope with two fighters in legendary gear? Do coins come too fast or too slowly? |
| Arenas | Are fighters and cues readable at night and in the rain? |
| Sound | How do the menu theme, the arena themes, the weapon hits and the outcome sounds come across? Nobody has judged them by ear yet |
| Introductions | Is each skill clear after one viewing? Is half a minute too long? |
| Career | Do new players understand the rank 3 choice, gear and the two options after a save conflict? |

## Decisions

- Combat runs at 60 ticks per second on the host, and on the server in ranked duels. Arenas change scenery and sound only.
- Online rooms use base stats unless the host selects **Full upgrades**. Ranked duels always use base stats, so nothing bought makes a fighter stronger there.
- Solo play works offline. Online play and account saves need the server.
- The server decides ranked duels. Elsewhere the host's browser decides hits, and clients report their progress, so those results are no basis for prizes. The [fair play plan](fair-play.md) changes that step by step.
- A rematch keeps the room and needs the agreement of everyone. A lost connection has 15 seconds to return.

## Not planned

Measured with the rules of v0.8.

| Idea | Why not |
| --- | --- |
| Remove stamina, so that the faster player wins | Fighters' win rates spread from 47–54% to 29–72%, and rounds drop from 16 to 12 seconds |
| Recover stamina faster | It helps the player who runs and shoots. The sword wins 53% against quick shots instead of 58% |
| Give stamina back for every sword hit | It favors Ren and hurts Yura. Win rates spread to 42–61% |
