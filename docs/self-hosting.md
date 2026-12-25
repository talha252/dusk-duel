# Self-host Dusk Duel

[Current release](v0.8.md) · [Victory animations](victories.md) · [Testing](../CONTRIBUTING.md) · [Roadmap](roadmap.md)

**Upgrading to v0.14.0?** Protocol 17 changes the relay too. Deploy the page and every module in `deploy/`, including the new `ranked.py`, together between matches, then restart the relay. Older tabs are asked to reload. Saved careers and fighter statistics stay valid: a newcomer starts at zero. Keep the profile database in place. Coming from v0.8.3 or older, check that the proxy forwards JSON requests to `/duel?matches=1` for the public lobby and live stats.

| Goal | What you need |
| --- | --- |
| Play solo, including 2v2 with an AI teammate | Open `work/v08/index.html` in a browser. Guest progress depends on browser storage. |
| Test with friends on a local network | Run the [local HTTPS server](#play-locally). |
| Host online matches and account saves | Serve the page at `/` and the relay at `/duel` on the same HTTPS host and port. See [reverse proxy setup](#put-the-game-behind-a-reverse-proxy). |

For hosting with Python 3.12, run these commands from the project root. They build the page, create an isolated environment and install the server dependency. On Windows, use `.venv\Scripts\python.exe` instead of `.venv/bin/python`.

```sh
python3 v08/pack.py deploy/template.html work/v08/index.html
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

## Start a two-player match

1. Open `https://127.0.0.1:8443/` or the corresponding local address. Select **Host duel** or **World Tour → Online**.
2. Choose an arena and fighter. Select **Host public match** and keep the tab open. On the second device, open **Duel lobby → Open matches** and select **Join**.
3. Pick a different fighter on the second device. In World Tour choose a different home arena too.
4. Both players press **Ready to fight**. Confirm they see the same arena and score.

For an invitation, select **Private match → Create match link** in step 2. Share the link privately. The guest opens it and selects **Join match**.

## Start a Team Duel

Choose **Team Duel → Co-op** to face two computer rivals or **Four players** for two human teams. Pick an arena and upgrade rules. Select **Host public match** for guests to join from **Duel lobby**. For a private game, select **Private match → Create team link**. Guests open the shared link and select **Join lobby**. Play starts when everyone selects **Ready**.

## Put the game behind a reverse proxy

1. Serve only the built page at `/`. Review the [asset terms](../ASSETS.md) before distributing a build. The page contains its own icon. Messengers load the [preview picture](invite.jpg) from this repository, so point `og:image` in [pack.py](../v08/pack.py) to a public address of your own when you change the artwork. iPhones before iOS 26 ignore the embedded icon and show a screenshot of the page.
2. Install [rooms.py](../deploy/rooms.py), [teams.py](../deploy/teams.py), [reconnect.py](../deploy/reconnect.py), [directory.py](../deploy/directory.py), [usage.py](../deploy/usage.py) and [profiles.py](../deploy/profiles.py) together outside the web root. Keep the backend private.
3. Forward **all methods** on the exact path `/duel` to one relay process. Preserve query strings, WebSocket upgrades, the browser's `Origin`, cookies and `Set-Cookie`. Overwrite `X-Duel-IP` with the actual client address for rate limiting.

| Request | Purpose |
| --- | --- |
| WebSocket `GET /duel` | One-on-one rooms, private signaling and relay traffic |
| WebSocket `GET /duel?teams=1` | Team lobby and all 2v2 traffic |
| JSON `POST /duel?matches=1` | Public waiting rooms, live stats, anonymous daily totals and fighter statistics |
| JSON `POST /duel?matches=1&record=1` | [Match records](architecture.md#match-records) of up to 600 KB. If your proxy limits request bodies, allow that much |
| JSON `POST /duel?profile=1` | Registration, sign-in, save, session check and sign-out |

The visible lobby sends `{"op":"browse","version":17}` every five seconds with `Content-Type: application/json` and no cookies. Preserve `Cache-Control: no-store` on responses. The relay limits browsing to 120 requests per IP per minute, separately from joins and saves.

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

## Keep saves across releases

- **Storage.** The service saves `profiles.sqlite3` under `STATE_DIRECTORY`, defaulting to `~/.local/share/dusk-duel`. With systemd, add `StateDirectory=dusk-duel` under `[Service]`. Keep storage outside the repository, release and web root. Restrict access to the service account.
- **Backup.** Before an upgrade, use SQLite's backup facility or stop writes before copying the database. Keep the previous page and relay files available for rollback.
- **Stats.** With `STATE_DIRECTORY` set, the relay writes only the dates and anonymous counts of public starts and finishes for seven UTC days to `duel-totals.json`. Otherwise totals reset on restart. Room details and live scores stay in memory. Private and solo games never enter these stats.
- **Fighter statistics.** `duel-usage.json` in the same folder holds sums per release, fighter and kind of match, including solo and private ones. It never holds names, accounts, addresses, dates or single matches. Players can switch their reports off. Delete the file while the relay is stopped to start again from zero. If the page has an address that starts with `test-`, answers to [Help us test](development-mode.md#test-tools) go to `duel-feedback.json`, also as sums only.
- **Match records.** `duel-matches.sqlite3` in the same folder holds one row per match and browser, with the account name of a signed-in player. Records leave after 30 days, or earlier once the file holds 300 MB. No request returns them. Keep the file as private as the saves. Delete it while the relay is stopped to remove all records.
- **Ranked duels.** The table `ranked` in `profiles.sqlite3` holds every ranked result with both account numbers, fighters, score, host and time. Ratings are calculated from it. It stays when an account is deleted, without the name. A duel with the state `disputed` counts for nobody until you set `ok` or `dropped`.
- **Feedback.** `duel-notes.json` in the same folder holds the newest 500 texts that players sent with the [Feedback](v0.8.md#feedback) link, each under its version. No request returns them, so read the file on the server. A player may write something personal, so keep it as private as the saves.
- **Relay changes.** A restart closes all rooms. Refresh all tabs and issue new invitations. If versions differ, check proxy and browser caches.

Accounts have [name and passphrase limits](v0.8.md#saves-and-devices) and no reset flow. The service stores a salted scrypt verifier and hashes session tokens. Secure, HttpOnly, SameSite=Strict cookies apply to `/duel` for up to 30 days. Exclude credentials, cookies and request bodies from logs.

To test sync, equip an unlocked item on a test account. Wait for **Synced**, sign in from a second browser profile and check the item. Sign out on both devices.

| Symptom | What to check |
| --- | --- |
| HTTP 403 | Check the configured browser origin, including scheme and port. |
| HTTP 404 or HTML on a save request | Verify that the proxy also forwards JSON POST requests and keeps `?profile=1`. |
| HTTP 409 on a save | Another tab saved first. **Load server save** discards local edits. **Keep this tab** replaces the server copy. Saves never merge automatically. |
| HTTP 409 or 429 on the lobby | For 409, refresh and check the protocol version on both ends. For 429, wait a minute and reduce polling. |

## What the relay handles

- Waiting rooms expire after 15 minutes. An invitation holds a digest of a private ticket that only the host receives. A host who lost the connection presents the ticket and reopens the same link, so sending it from another app does not break it. A public match returns to the lobby the same way. Matches last up to three hours. A duel admits one guest. A team room admits one or three guests until play starts. A guest leaving a team lobby clears readiness and reopens the seat.
- A lost connection pauses play for up to **15 seconds**, shared by all missing players. Keep the original tabs open for automatic return. Refreshing loses the private seat ticket. Restarting the relay clears all rooms. **Leave duel** ends a connected match immediately. An unfinished match awards no XP. Keep WebSocket payloads out of logs.
- The host browser simulates combat. Guests send inputs and receive snapshots. The relay checks message types, seats and limits. Combat results and career progress are self-reported, so this service is intended for casual play.
- All public games and Team Duels use only the relay. In private one-on-one games, browsers try WebRTC for inputs and snapshots using Google's STUN service for address discovery. They fall back to the relay when the direct path is unavailable. Keep the WebSocket open for signaling, pause and final results.

## Test without certificates

With the Python environment above and Node.js 24, run `npm ci --prefix test` and `.venv/bin/python tools/check.py --full`. These [tests](../CONTRIBUTING.md#pick-a-focused-test) run locally. For a quick directory check use `.venv/bin/python test/directory084.py`. After deployment, verify profile sync and join both public match types. Check **Duel lobby → Live stats** in a separate tab and confirm private games stay hidden.
