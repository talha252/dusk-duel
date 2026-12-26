# Roadmap

**Start with one private duel on two phones.** Use the [v0.19.0 candidate](../CHANGELOG.md). Finish a match, reconnect during a rematch and check both accounts. Increase the group to four, then at most eight players if the server keeps up.

Updated 26 December 2026 · [Pilot](#private-pilot) · [Balance](#combat-and-balance) · [Visuals](#fighter-and-arena-previews) · [Competition](#competition) · [Kurye Ligi](#kurye-ligi) · [Economy](#free-play-and-store-experiments) · [Playtests](#questions-for-play-tests)

The candidate is on `main`. Publishing the game, opening a season and accepting payments are separate decisions. Previews still need integration. Proposals have no release date.

## Private pilot

The [integrated build](https://github.com/talha252/dusk-duel/pull/67) is ready for a small test. Keep the ladder in trial mode.

- [ ] Resolve [integration conflicts](cleanup.md#integration-checks) on an isolated test server. Use separate storage and protocol 19 on both ends. Check the old-tab reload prompt and the offline download. Block [publishing](../CONTRIBUTING.md#release) until the test match and backup checks pass.
- [ ] Start practice in an empty lobby. Cancel search, try again and have a friend join. Both phones should reach Ready once. Test private invites, reconnection within 15 seconds and leaving on purpose.
- [ ] Check [rewards](fair-play.md) on a second device. Two wins without skill uses should total 180 XP even after a retry or save conflict. Test pending XP, large solo recordings across browsers and purchases. Finish an online World Tour and verify each decided stop pays once.
- [ ] Try co-op, then four human seats. Test a contested last seat, two dropouts at capacity, target switching and unanimous rematches.
- [ ] Repeat mixed matches with 0, 1 and 10 viewers on the target host. Measure time from input to display, missed ticks, memory, database delays and reconnects. Set capacity only after sustained 60 Hz runs with correct results.

## Combat and balance

**Keep the current values for the pilot.** In [two simulation runs](prelaunch-balance.md#tuning-decision), the same fighter won over 65% of rounds in 17 of 55 matchups across at least four of six bot styles. Cutting Quarterly Targets damage did not improve the overall result.

- Test where ordinary arrows start losing damage with distance. Change one variable, repeat both seats with more training and review the decisive exchanges. Cover the full roster, especially Merve, Ferit and Yura against Ren, Talha and Arda.
- Compare human results separately with [lab targets](balance.md#targets). Aim for 45–55% round wins per fighter. Recheck sword pressure, quick shots, feints, breakers and escape windows under two attackers.
- Compare manual and automatic bow aim against a sidestepping opponent on phones. Keep automatic aim easy for beginners. Try Merve’s **Quarterly Targets** in Training first. Use feedback before extending drag aim to Fan Volley, Recoil Shot or Firestarter.

## Fighter and arena previews

Review the two previews together against the candidate.

| Preview | What to check |
| --- | --- |
| All 11 fighters | Keep each face, weapon and silhouette recognizable with more realistic proportions, hair, outfits and cloth. Check Yura’s belt seam, grips, foot placement, custom looks and market items. |
| Movement | Compare each fighter’s stance, stride, retreat, guard, fatigue and recovery from both sides at low frame rates. Replay identical inputs to verify timing, reach, damage and outcomes. |
| All 11 arenas | Try richer architecture, materials, skies and water. Compare draggable previews and fights at Auto, High and Light detail on phones, in WebGL and in software. Keep arena boundaries identical. |
| Audience | Separate the reacting crowd from real viewers. Give each public viewing connection an anonymous glowing scarf. Check the live count on join, exit and rematch, reduced motion and a score view when full. Exclude private rooms. |

For [photo-based fighters](architecture.md#fighters-from-the-admin-panel), confirm consent for each replacement photo and inspect the new face before use. Test drafts against the roster in both seats and across bot styles. Show sample sizes and the hardest matchups. Repeat after combat edits.

## Competition

| Stage | What would justify the next step |
| --- | --- |
| [Watch](player-guide.md#duel-lobby-and-live-stats) | Switch cameras on a phone. Confirm slow viewers cannot affect a result, occupy a player seat, vote or earn rewards. |
| [Invite cups](competitive.md#cups) | Run a 4–8 person pilot with the existing 4–16 player format. Check byes, no-shows and restart recovery. Can everyone find their next opponent and finish without help? |
| [Seasons](competitive.md#seasons) | Keep the trial ladder until balance and participation support meaningful placements. Before activation, separate test results and verify the two-month archive, top three and soft reset. |
| Later | Revisit matching by rating when queues can support it. Ranked Team Duel also needs four concurrent players and a separate rating. See [deferred prizes and bans](competitive.md#not-now). |

## Kurye Ligi

The proposed weekly courier league would sit beside Play, Ranked and Solo. Use Balanced rules and keep crew results out of personal ratings. Players could choose a district and a fictional faction without sharing employer details or location.

1. **Rehearse Boğaz Derbisi.** Invite four off-duty riders each from Beykoz and Beşiktaş. Schedule two private 1v1s and a 2v2, or four singles if shifts do not overlap. Give everyone a turn. Try a second week if both crews finish. Aim for six of eight riders returning.
2. **Build Sokak Kralları crews.** Add crests, revocable invites, reserves, scheduling and check-in. Count each scheduled, server-confirmed win once, even after a restart. Cross-shore wins light the Anadolu or Avrupa side of the bridge. District winners fly a pennant for seven days. Friendly rematches score zero.
3. **Add Vardiya Savaşları outfits.** Fit jackets, patches and bags to Talha, Merve and Yura before expanding to all 11. Test shore scarves and bridge lights at Bosphorus Fortress. Open public finals only with every participant’s consent and enough viewer capacity.
4. **Run a city championship** once two crews per shore can commit. Try three weeks of district play and an Istanbul Championship in week four. Later options include separate faction nights, organizer-run 2v2 cups for four or eight pairs and a **Son Vapur** ferry arena with a fixed fighting floor.

## Free play and store experiments

The proposal keeps all fighters, arenas, modes, cups and progression free. Players would still earn coins only through play because gear affects Full upgrades.

- **Test a preview** in a separate free eight-player [invite cup](competitive.md#cups) on the web. Offer both shores free colors and crests, a banner after three verified wins or losses, and a winner-only title. Preview **Night Ferry** frames, a results banner and a victory salute with checkout disabled. Keep Rematch first. Avoid offers after defeats, on first launch or while matching.
- **Invite the same players back.** A proposed signal of interest is four returning and three independently trying the preview again. If anyone expects stronger attacks, revise the offer. Measure repeat play before trying more outfits, celebrations or a cosmetic pass with catch-up rewards.
- **Before any charge**, add account recovery, explain guest saves, review likeness and asset rights, privacy and replay retention. Keep paid ownership separate from coins. Test cancellation, pending and duplicate orders, restoration on a second phone and refunds. Require identical combat with the pack on and off.
- **For distribution**, try a signed Android build in a closed Google Play test. Verify a one-time purchase on the server and grant it only once. Later evaluate a free Steam build with optional supporter DLC. Review store requirements, account linking and regional pricing before each launch. Consider browser checkout separately.

## Other ideas without a release date

- **Controls and camera** could include remappable keys, gamepad support, shoulder switching, less camera shake and a lighter graphics option for slower devices.
- **After a match**, offer clearable local history, a last-exchange replay with an explanation of the decisive hit and an optional fighter swap by agreement in casual online rematches. Keep [developer replay tools](balance.md#watch-a-replay) separate.
- **For combat and career**, explore directional attacks, clearer team defenses, smarter practice opponents, deeper skill branches, mastery challenges, achievements and titles. A mountain bridge could use the shared arena bounds.
- Share browser test setup as tests change. Check replay compatibility and keep test matches out of public statistics. Follow the [cleanup plan](cleanup.md).

## Questions for play tests

Use physical phones and first-time players. Keep their feedback separate from simulation results.

| Area | What to find out |
| --- | --- |
| First fight | Can a new player start in 30 seconds and explain how to stop a sword strike after three rounds? Which menu choices slow them down? |
| Connection | Do hits on a guest feel crisp on two and on four devices, over Wi-Fi and mobile data? Does either seat have a measurable advantage? |
| Recovery | Does a match survive a switch between Wi-Fi and mobile data? Does an invitation sent from another app still work on iPhone and Android? |
| Touch | Can players use every button and switch targets in both orientations? Is 90 pixels of drag right for aiming? |
| Combos | Can players tell whether a late tap, low stamina, a snare or the cooldown prevented an escape? |
| New fighters | Are Power Nap and Called It fun to fight against? Do Haluk, Arda and Sanjar recognize themselves? |
| Team Duel | Can players follow the fight when two rivals focus on one target? |
| Market | Do strikes and counters stay readable under flames and wings? Does a phone cope with two fighters in legendary gear? Do coins come too fast or too slowly? |
| Arenas | Are fighters and cues readable at night and in the rain? |
| Sound | How do the menu theme, the arena themes, the weapon hits and the outcome sounds come across? |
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
