# Self-hosting

How to run your own server for online matches and account saves. To play solo, download the [game file](https://github.com/talha252/dusk-duel/releases/download/offline/dusk-duel.html) and open it in a browser.

| Goal | What you need |
| --- | --- |
| Test with friends on a local network | Run the [local HTTPS server](#play-locally). |
| Host online matches and account saves | Serve the page at `/` and the relay at `/duel` on the same HTTPS host and port. See [reverse proxy setup](#put-the-game-behind-a-reverse-proxy). |

For hosting with Python 3.12, run these commands from the project root. They build the page, create an isolated environment and install the server dependency. On Windows, use `.venv\Scripts\python.exe` instead of `.venv/bin/python`.

```sh
python3 tools/pack.py
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

## Play locally

One computer can host four players on a trusted local network. Use separate browser profiles for different accounts.

1. On one computer use `127.0.0.1`. Across devices, use the host's private IPv4 address in the certificate, server command and URL.
2. Obtain a trusted development certificate. With a trusted local mkcert authority, run `mkcert -cert-file ../duel.pem -key-file ../duel-key.pem 127.0.0.1`. Keep keys outside the project. Share only the authority's **public certificate** with devices that need to trust it.
3. Start the [local HTTPS server](../tools/serve.py). It serves the game, relay and account saves.

```sh
.venv/bin/python tools/serve.py --cert ../duel.pem --key ../duel-key.pem
```

For a local network match, add `--address` followed by the host's private IPv4 address. Allow TCP port 8443 from your local network only. Use `--port` to change it.

To try a match, open the address on two devices or in two browser profiles, host with **Host duel** on one and join through **Duel lobby → Open matches** on the other. The [player guide](player-guide.md#duel-lobby-and-live-stats) explains the lobby and private links.

## Put the game behind a reverse proxy

1. Serve only the built page at `/`. Review the [asset terms](../ASSETS.md) before distributing a build. The page contains its own icon. Messengers load the [preview picture](invite.jpg) from this repository, so point `og:image` in [pack.py](../tools/pack.py) to a public address of your own when you change the artwork. iPhones before iOS 26 ignore the embedded icon and show a screenshot of the page.
2. Install the entire public `deploy` directory as a unit outside the web root. Include [authority.py](../deploy/authority.py), [solo.py](../deploy/solo.py), [competition.py](../deploy/competition.py) and [spectate.py](../deploy/spectate.py). Keep the database, credentials and any private admin tools separate.
3. For every online mode and verified solo play, install Node.js 24 where the relay's `PATH` finds it, and make the built page readable as `page/index.html` beside the modules. A link or a read-only mount will do. Allow the service about 100 MB of memory and 16 tasks more than without. Everything else works without Node.js.
4. Forward **all methods** on the exact path `/duel` to one relay process. Preserve query strings, WebSocket upgrades, the browser's `Origin`, cookies and `Set-Cookie`. Overwrite `X-Duel-IP` with the actual client address for rate limiting.

| Request | Purpose |
| --- | --- |
| WebSocket `GET /duel` | One-on-one rooms, control messages and referee snapshots |
| WebSocket `GET /duel?teams=1` | Team lobby and all 2v2 traffic |
| WebSocket `GET /duel?watch=…&version=19` | Public read-only fight feed |
| JSON `POST /duel?competition=1` | Cup invites, pairings and season archives |
| JSON `POST /duel?matches=1` | Public waiting rooms, live stats, anonymous daily totals and fighter statistics |
| JSON `POST /duel?profile=1&record=1` | [Match records](architecture.md#match-records) of up to 600 KB. If your proxy limits request bodies, allow that much |
| JSON `POST /duel?profile=1` | Registration, sign-in, save, session check and sign-out |

The visible lobby sends `{"op":"browse","version":19}` every five seconds with `Content-Type: application/json` and no cookies. Preserve `Cache-Control: no-store` on responses. The relay limits browsing to 480 requests per IP per minute, separately from joins and saves.

The default `DUEL_PLAYERS` limit is 64 player seats, at most one quarter per IP. A disconnected seat remains reserved for 15 seconds. A bounded, short handshake lets a returning player reclaim it even at capacity. The gallery has a separate 32-viewer limit, at most 12 per address. Allow file descriptors for seats, viewers and the worker. For a first small pilot, start with eight seats and measure the target host before raising the cap. Run [the local load test](../tools/load.py) with the same CPU and memory limits. Select a cap below the first level that loses simulation time, drops valid reconnects or stalls results.

For a proxy on the same machine, replace the example origin below with the exact browser origin, including any nonstandard port and no trailing slash.

```sh
.venv/bin/python -c 'from aiohttp import web; from deploy import rooms; rooms.ORIGIN="https://duel.example.org"; web.run_app(rooms.application(), host="127.0.0.1", port=8090, access_log=None)'
```

`ORIGIN` takes its value from the environment variable `DUEL_ORIGIN` if it is set. An origin mismatch returns HTTP 403. Running `deploy/rooms.py` directly expects a systemd Unix socket on file descriptor 3.

For Caddy directly facing the internet, the relay portion of the site block can use the following rule. Adapt the upstream to your private listener. A matcher restricted to WebSocket upgrades would exclude saves and the lobby.

```caddyfile
reverse_proxy /duel 127.0.0.1:8090 {
    header_up X-Duel-IP {remote_host}
}
```

### Run a test version next to the live game

Give the second copy its own hostname, service, socket and `STATE_DIRECTORY`, and set `DUEL_ORIGIN` to its address. If the hostname starts with `test-`, the title screen shows **TEST**. Browsers keep guest progress and sign-ins apart by hostname. Send `X-Robots-Tag: noindex` so that search engines skip it.

## Upgrade

1. Back up the database with SQLite's backup facility, or stop writes before copying it. Keep the previous page and server files for a rollback.
2. Between matches, replace the page and every module in `deploy/` together, then restart the relay. A restart closes all rooms.
3. Refresh all tabs and issue new invitations. The relay refuses tabs with another network protocol. If versions differ, check proxy and browser caches.

Saves and statistics stay valid across versions.

## Stored data

- **Storage.** The service saves `profiles.sqlite3` under `STATE_DIRECTORY`, defaulting to `~/.local/share/dusk-duel`. With systemd, add `StateDirectory=dusk-duel` under `[Service]`. Keep storage outside the repository, release and web root. Restrict access to the service account.
- **Stats.** With `STATE_DIRECTORY` set, the relay writes only the dates and anonymous counts of public starts and finishes for seven UTC days to `duel-totals.json`. Otherwise totals reset on restart. Room details and live scores stay in memory. Private and solo games never enter these stats.
- **Fighter statistics.** `duel-usage.json` in the same folder holds sums per release, fighter and kind of match, including solo and private ones. It never holds names, accounts, addresses, dates or single matches. Players can switch their reports off. Delete the file while the relay is stopped to start again from zero. If the page has an address that starts with `test-`, answers to [Help us test](balance.md#test-tools) go to `duel-feedback.json`, also as sums only.
- **Match records.** `duel-matches.sqlite3` in the same folder holds one row per match and browser, with the account name of a signed-in player. Records leave after 30 days, or earlier once the file holds 300 MB. No request returns them. Keep the file as private as the saves. Delete it while the relay is stopped to remove all records.
- **Competition.** The same database holds verified awards, solo ticket state, rated match IDs, invitation cups, memberships, archived boards and rating boundaries. Treat these as private account data.
- **Ranked duels.** The table `ranked` in `profiles.sqlite3` holds every ranked result with both account numbers, fighters, score, host and time. Ratings are calculated from it. It stays when an account is deleted, without the name. A duel with the state `disputed` counts for nobody until you set `ok` or `dropped`.
- **Feedback.** `duel-notes.json` in the same folder holds the newest 500 texts that players sent with the [Feedback](player-guide.md#feedback) link, each under its version. No request returns them, so read the file on the server. A player may write something personal, so keep it as private as the saves.

### Developer accounts

The game shows [replays](balance.md#watch-a-replay) only to accounts with the role `developer`. The page learns the role from the server, but it runs in the player's browser, so the role hides the tools and protects no secret. The admin panel of the hosted game sets it. Elsewhere, also on the test version with its own accounts, set it in the database while the game runs. The player sees it after loading the page again:

```sh
python3 -c "import sqlite3,sys; db=sqlite3.connect(sys.argv[1]); print(db.execute('UPDATE players SET role=? WHERE name=?',('developer',sys.argv[2])).rowcount); db.commit()" profiles.sqlite3 PLAYER_NAME
```

It prints `1` when the account exists. Use `None` in place of `'developer'` to take the role away.

### Sign-in

Accounts have [name and passphrase limits](player-guide.md#saves-and-devices) and no reset flow. The service stores a salted scrypt verifier and hashes session tokens. Secure, HttpOnly, SameSite=Strict cookies apply to `/duel` for up to 30 days. Exclude credentials, cookies and request bodies from logs.

To test sync, equip an unlocked item on a test account. Wait for **Synced**, sign in from a second browser profile and check the item. Sign out on both devices.

| Symptom | What to check |
| --- | --- |
| HTTP 403 | Check the configured browser origin, including scheme and port. |
| HTTP 404 or HTML on a save request | Verify that the proxy also forwards JSON POST requests and keeps `?profile=1`. |
| HTTP 409 on a save | Another tab saved first. **Load server save** discards local edits. **Keep this tab** replaces the server copy, but never lowers XP or takes goods away. |
| HTTP 409 or 429 on the lobby | For 409, refresh and check the protocol version on both ends. For 429, wait a minute and reduce polling. |

## What the relay handles

- Waiting rooms expire after 15 minutes. An invitation holds a digest of a private ticket that only the host receives. A host who lost the connection presents the ticket and reopens the same link, so sending it from another app does not break it. A public match returns to the lobby the same way. Matches last up to three hours. A duel admits one guest. A team room admits one or three guests until play starts. A guest leaving a team lobby clears readiness and reopens the seat.
- A lost connection pauses play for up to **15 seconds**, shared by all missing players. Keep the original tabs open for automatic return. Refreshing loses the private seat ticket. Restarting the relay clears all rooms. **Leave duel** ends a connected match immediately. An unfinished match awards no XP. Keep WebSocket payloads out of logs.
- [The referee](architecture.md#ranked-duels) runs every hosted match, including private rooms. Keep WebSocket connections open for control, state, pause and results. The host transport is confined to the local test fixture.
- Use a disposable `STATE_DIRECTORY` for tests. The default ladder is a trial. Leave `DUEL_SEASON_START` unset until the first competitive season. Its value is an integer UTC Unix timestamp. Review [the season rules](competitive.md#seasons) before enabling it.

## Test

`.venv/bin/python tools/check.py --full` runs the [full suite](../CONTRIBUTING.md#setup) locally and needs no certificate. After a deployment, check that saves sync, join a public duel and a public team match, and confirm in **Live stats** that private games stay hidden.
