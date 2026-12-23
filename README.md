# Dusk Duel v0.4

[Play the live game](https://duel.021c3e6c.nip.io/) · [Proposed combat and animation changes for v0.5](docs/v0.5.md)

Dusk Duel is a third-person browser fighting game for two players. Host a duel, choose a fighter and send a fresh match link to a friend. The guest picks a different fighter. Both players press **Ready to fight** to start.

Open `work/v04/index.html` in a desktop browser for offline practice. Choose a fighter and rival under **Fighters & moves**. First to two rounds wins.

Use **WASD** to move, **J** for a strike and **K** to draw the bow. Release **K** to fire. Tap **J** again when the next diamond lights up to chain strikes. Use **Q**, **E** and **R** for special moves. Hold **F** or **L** to guard, press **Shift** to dodge and press **Space** to jump.

## Escaping a combo

- Tap Dodge during the last 150 ms of hitstun. Your fighter rolls at the first legal moment if you have enough stamina and can move.
- Each rapid follow-up causes less stun. The sequence resets after a second without a hit.
- For an immediate escape, press **Guard + Dodge** together during hitstun. The breaker costs 50 stamina and takes 12 seconds to recharge. It cannot cancel a parry penalty. The host allows up to 150 ms for a delayed guest command linked to the same hit, provided the defender has not committed to another action. Damage already dealt stands.
- Sidestep a committed slash. Ren's circular Blade Dance still covers all directions.
- Punish a missed third strike during its half-second recovery.
- Dodge within the last 100 ms before impact for a 12-stamina refund. Tap Strike during the Counter prompt to attack sooner.

## Balance results

One known issue affects simultaneous attacks. A hit can turn a sidestepped strike back toward the defender when both strikes resolve on the same tick. The [reproduction and expected result](docs/v0.5.md#1-resolve-simultaneous-attacks-fairly) are included in the v0.5 proposal.

In 600 bot matches per build, the share of fighter time spent stunned fell from 9.93% in v0.3 to 8.00% in v0.4. Win rates for Kaien, Yura and Ren were 45.5%, 52% and 52.5% in v0.4. The new practice AI also waits out Mirror Edge before Yura releases a shot. This comparison includes that behavior change.

In a fixed test at 2.3 m, Kaien tapped Dodge 100 ms after Ren's first Blade Dance hit. He took 33 damage in v0.3 and 11 in v0.4. Without a defensive input, the attack still deals 33. Test with a partner on your usual network to judge the feel of the timing.

## Build

Run commands from the extracted folder. The browser client uses Python 3 to assemble the JavaScript modules and CSS in `v04/`. The template contains the visual assets, Three.js, fonts and license notices. Rebuild the playable client with `python3 v04/pack.py deploy/template.html work/v04/index.html`.

## Local checks

Use a recent Node.js release. The combat tests run without installing packages.

- `node test/engine04.cjs` checks combat rules and practice opponents.
- `node test/combos04.cjs` checks the three finishers.
- `node test/timing04.cjs` checks defensive timing.
- `node test/balance04.cjs --duels=600 --seed=433667183` compares the v0.3 baseline in `next/engine.js` with the current game. The saved run is in `work/v04-logs/duels.txt`. Bot outcomes do not predict human win rates.

For the two-client tests, install dependencies with `npm ci --prefix test` and `python3 -m pip install aiohttp` in a Python virtual environment. Run each check separately. The Python launchers start a temporary loopback relay and exit when the test finishes.

- `python3 test/check03.py flow04.cjs` exercises the relay.
- `python3 test/check03.py direct04.cjs` exercises direct peer transport.
- `python3 test/check.py skills04.cjs` exercises fighter selection and abilities.
- `python3 test/check04.py defense04.cjs` exercises defensive moves across the connection.

## Online matches

To play on separate computers, serve the built page over HTTPS and route the same host's `/duel` WebSocket path to one instance of `deploy/rooms.py`. Set `ORIGIN` to your exact HTTPS origin. The tests use the same origin value in their local clients. If you change it, update those test fixtures too.

Use `application()` as the aiohttp application factory. The standalone entry point expects a socket from systemd on file descriptor 3. Configure your reverse proxy to overwrite `X-Duel-IP` with the actual client address. Rooms live in memory. Restarting the relay closes matches. The host simulates the fight, and the browsers try a direct WebRTC data channel with relay fallback. Share the single-use match invitation only with your opponent.
