# Dusk Duel v0.5

[Play the live game](https://duel.021c3e6c.nip.io/) · [Combat and animation changes](docs/v0.5.md)

Dusk Duel is a third-person browser fighting game for two players. Host a duel, choose a fighter and send a fresh match link to a friend. The guest picks a different fighter. Both players press **Ready to fight** to start.

Open `work/v05/index.html` in a desktop browser for offline practice. Choose a fighter and rival under **Fighters & moves**. First to two rounds wins.

Use **WASD** to move, **J** for a strike and **K** to draw the bow. Release **K** to fire. Tap **J** again when the next diamond lights up to chain strikes. Use **Q**, **E** and **R** for special moves. Hold **F** or **L** to guard, press **Shift** to dodge and press **Space** to jump.

## New in v0.5

- **Feint** with Strike followed by a fresh Guard press during the first 200 ms. The opening swing costs 14 stamina even if withdrawn. Recovery takes 200 ms. Follow-ups, counters, finishers and skills stay committed.
- **Counter** by dodging just before impact, then pressing Strike at the glint. Kaien uses Dawn Cut, Yura uses Crescent Turn and Ren uses Shadow Fang.
- In **Fighters & moves**, choose Counter or Feint to see the real simulation. Use the timeline, playback speed and drag-to-rotate controls to study each move.
- Weapon reach, impact poses and feedback use the same contact timing. The simulation resolves simultaneous attacks using their committed directions. Misses leave no damage flash or hit shake.

Both players need v0.5 for an online match. Refresh the game and use a new invitation.

## Escaping a combo

- Tap Dodge during the last 150 ms of hitstun. Your fighter rolls at the first legal moment if you have enough stamina and can move.
- Each rapid follow-up causes less stun. The sequence resets after a second without a hit.
- For an immediate escape, press **Guard + Dodge** together during hitstun. The breaker costs 50 stamina and takes 12 seconds to recharge. It cannot cancel a parry penalty. The host allows up to 150 ms for a delayed guest command linked to the same hit, provided the defender has not committed to another action. Damage already dealt stands.
- Sidestep a committed slash. Ren's circular Blade Dance still covers all directions.
- Punish a missed third strike during its half-second recovery.
- Dodge within the last 100 ms before impact for a 12-stamina refund. Tap Strike during the Counter prompt to attack sooner.

## Build and test

The browser client is self-contained. Rebuild it from the source modules and embedded assets with `python3 v05/pack.py deploy/template.html work/v05/index.html`. The template retains the original asset and library notices.

Run from the repository root with a recent Node.js version.

- `node test/combat05.cjs` reproduces the v0.4 simultaneous-strike bug and checks the corrected outcome, feints, reactions and counters in both player slots.
- `node test/engine05.cjs`, `node test/combos05.cjs` and `node test/timing05.cjs` check combat, skills, finishers and defensive timing.
- `node test/poses05.cjs` checks contact reach and body movement at 15, 30 and 60 fps. After installing the test dependencies, append `--render` for visual review boards.
- `node test/balance05.cjs --duels=600 --seed=433667183` and `node test/balance05.cjs --duels=1200 --seed=63052` compare the v0.4 and v0.5 engines using mirrored matchups. Both runs are saved in [the test results](work/v05-logs/).
- Install the network test dependencies with `npm ci --prefix test` and `python3 -m pip install aiohttp` in a Python virtual environment. Run `python3 test/check05.py --all` to start a temporary loopback relay and exercise both network paths. The two-client tests simulate keyboard and touch input. They use a stub renderer.

## Online matches

To play on separate computers, serve the built page over HTTPS and route the same host's `/duel` WebSocket path to one instance of `deploy/rooms.py`. Set `ORIGIN` to your exact HTTPS origin. The v0.5 network tests read that value from the relay module.

Use `application()` as the aiohttp application factory. The standalone entry point expects a socket from systemd on file descriptor 3. Configure your reverse proxy to overwrite `X-Duel-IP` with the actual client address. Rooms live in memory. Restarting the relay closes matches. The host simulates the fight, and the browsers try a direct WebRTC data channel with relay fallback. Share the single-use match invitation only with your opponent.
