# Roadmap

The pre-launch build combines all three review branches. The [candidate notes](../CHANGELOG.md) describe local changes. Publishing and the first competitive season remain separate decisions.

## Now

| Topic | Goal | Status |
| --- | --- | --- |
| First impressions | A new player starts a fight within 30 seconds of opening the page, and can say after three rounds how to stop a sword strike | Built. Needs a test with a first-time player |
| Aiming the bow | Players who aim hit a sidestepping rival clearly more often, and new players can ignore it | Built. Needs a test on physical phones |
| Fighter balance | Every fighter wins 45% to 55% against people | Waits for enough matches. Start with Merve, then Ren and Talha. See the [measured results](balance.md#fighters) |

## Next

| Topic | What players get | Waits for |
| --- | --- | --- |
| [Fair play](fair-play.md) | Verified solo and server-run multiplayer awards | Cross-engine and device checks for the private pilot |
| [Cups](competitive.md#cups) | Invite 4–16 players and advance from ranked results | Built for testing. Run one 4–8 person pilot |
| [Seasons](competitive.md#seasons) | Two calendar months, top three and a soft rating reset | Simulated. Leave the trial ladder on until balance and participation justify placements |
| Aimed skills | Try Quarterly Targets in Training. Evaluate Fan Volley, Recoil Shot and Firestarter after the first session | Touch feedback |
| [Code cleanup](cleanup.md) | Pairing and screen setup are separate, as are relay admission and forwarding | Check private host integrations on a test host |
| Gallery | Watch public duels from each fighter’s camera | Verify mobile readability and capacity on the target server |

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

- The shared combat engine runs at 60 ticks per second in solo play and on the server for online matches. Arenas change scenery and sound only.
- Online rooms use base stats unless the host selects **Full upgrades**. Ranked duels always use base stats, so nothing bought makes a fighter stronger there.
- Solo play works offline. Online play and account saves need the server.
- Account XP requires a verified result. Offline guest saves stay local. See [fair play](fair-play.md).
- A rematch keeps the room and needs the agreement of everyone. A lost connection has 15 seconds to return.

## Not planned

Measured with the rules of v0.8.

| Idea | Why not |
| --- | --- |
| Remove stamina, so that the faster player wins | Fighters' win rates spread from 47–54% to 29–72%, and rounds drop from 16 to 12 seconds |
| Recover stamina faster | It helps the player who runs and shoots. The sword wins 53% against quick shots instead of 58% |
| Give stamina back for every sword hit | It favors Ren and hurts Yura. Win rates spread to 42–61% |
