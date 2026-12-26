# Fair play

**Account XP requires a verified result.** The server runs online matches and replays eligible solo games. Guests can play offline and keep a separate local career. Signing up carries completed lessons over and leaves guest XP, purchases and streaks on that device. Existing accounts keep their progress.

| Mode | Who checks the result | Account reward |
| --- | --- | --- |
| Ranked Classic | The online referee runs both fighters with base stats. | Once per decided fight. A forfeit can change the rating but earns no XP. |
| Casual Classic, public or private | The online referee checks both players’ controls. | Once per decided match. |
| Online World Tour | The referee advances the route and tracks skill uses between stops. | Each decided stop pays once, even if the series ends early. A draw repeats the stop. |
| Online Team Duel | The referee runs all four seats, including computer fighters. | Each eligible human earns for their own fighter and the team result. |
| Solo Classic, Tour, Survival and Team Duel | The server replays the player's controls against the original seeded opponents. | Once per verified match, stop or wave. |
| Offline starts, warm-ups, lessons, training, previews and replays | Local play only. | No account XP. |

## 2. Progress and goods

A result gives 60 XP, plus 30 for winning and 5 for each of the first six successful skill uses. Each XP also gives one coin. A server receipt belongs to one account and one match. Two separate wins with no casts give 180 XP. A lost reply and a repeated claim still give 180. A rematch gets a new receipt.

The server accepts equipment choices and lessons from a save. Match counters and the Survival record come from verified results. The account starts with 300 coins. The server checks the current catalog, the available balance and whether the player already owns an item before accepting a purchase. Changing devices or choosing a save after a conflict keeps earned XP and confirmed purchases.

## 3. All online matches

A browser sends controls. The referee runs the simulation and sends each player the resulting state. Rated and Balanced games use base stats. Full upgrades use the account's unlocked equipment, skill ranks, paths and owned outfits. Guests in an online room and computer fighters use base stats. Equipment bonuses stop at 8% per stat.

A disconnection can pause play while a seat reconnects. Returning to the same match keeps its identity. A disconnect or forfeit cannot create a second reward. A local test harness can still run browser-hosted practice. That transport is ineligible for account rewards.

## 4. Solo fights

A signed-in player must receive a ticket before combat starts. It records the rules, account build, fighters and bot seed. The player sends their own recorded inputs after the fight. The server runs the same engine from the published page and checks the end of combat, result and skill uses. Later Tour stops and Survival waves start from a verified win. The server carries forward Survival health.

The device can retry if the connection drops after it gets a ticket. Unverified tickets expire after seven days or a change in combat rules. Expiration leaves previously credited rewards intact. **XP pending** and **Retry pending XP** are explained in [Saves and devices](player-guide.md#saves-and-devices).

## Limits and release checks

- A valid input stream can come from a human or automation. A replay confirms what those controls achieve.
- Two accounts might deliberately trade wins. Only the first five eligible rated duels per pair per UTC day affect their ratings.
- A client can inspect the state it receives. Keep private information outside those packets.
- Browser math can differ from server math. Check real input recordings across the supported browsers before launch. A mismatch must fail visibly and leave the account unchanged.

See [Career and saves](architecture.md#career-and-saves) for storage and transaction details. [Receipt tests](../test/receipts.py) cover independent wins, retries, invalid results, purchases and rollback. [Browser logic tests](../test/receipts.cjs) exercise seeded opponents, offline restart and two tabs in Node. The optional [Playwright check](../test/receipt_browser.py) uses a disposable account over loopback HTTPS. It runs the packed recorder against the server for all four solo formats, then selects both save-conflict choices. Run it with each supported browser engine before release.
