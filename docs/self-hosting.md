# Self-host Dusk Duel

[Current release](v0.8.md) · [Victory animations](victories.md) · [Testing](../CONTRIBUTING.md) · [Roadmap](roadmap.md)

**Upgrading from v0.8.2?** v0.8.3 changes the browser client only. Both use protocol 10. Replace the built page, verify that the public page matches it and refresh between matches. Leave the relay and profile database in place. Builds after v0.8.3 also update `rooms.py`, `teams.py` and `reconnect.py` so that invitations survive a visit to another app. Old and new versions still play together.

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

1. Open `https://127.0.0.1:8443/` or the corresponding local address. Select **Host duel** or **World Tour → With a friend**.
2. Choose an arena and fighter. Select **Create match link**, share it privately and keep the host tab open.
3. Open that link on the second device. Choose **Join match** and a different fighter. In World Tour choose a different home arena too.
4. Both players press **Ready to fight**. Confirm they see the same arena and score.

## Start a Team Duel

Choose **Team Duel → Co-op** to face two computer rivals or **Four players** for two human teams. Pick an arena and upgrade rules. Select **Create team link** and share it privately. Guests open the same link and select **Join lobby**. Play starts when everyone selects **Ready**.

## Put the game behind a reverse proxy

1. Serve only the built page at `/`. Review the [asset terms](../ASSETS.md) before distributing a build.
2. Install [rooms.py](../deploy/rooms.py), [teams.py](../deploy/teams.py), [reconnect.py](../deploy/reconnect.py) and [profiles.py](../deploy/profiles.py) together outside the web root. Keep the backend private.
3. Forward **all methods** on the exact path `/duel` to one relay process. Preserve query strings, WebSocket upgrades, the browser's `Origin`, cookies and `Set-Cookie`. Overwrite `X-Duel-IP` with the actual client address for rate limiting.

| Request | Purpose |
| --- | --- |
| WebSocket `GET /duel` | One-on-one invitations, signaling and relay traffic |
| WebSocket `GET /duel?teams=1` | Team lobby and all 2v2 traffic |
| JSON `POST /duel?profile=1` | Registration, sign-in, save, session check and sign-out |

For a proxy on the same machine, replace the example origin below with the exact browser origin, including any nonstandard port and no trailing slash.

```sh
.venv/bin/python -c 'from aiohttp import web; from deploy import rooms; rooms.ORIGIN="https://duel.example.org"; web.run_app(rooms.application(), host="127.0.0.1", port=8090, access_log=None)'
```

`ORIGIN` is a Python module constant. An origin mismatch returns HTTP 403. Running `deploy/rooms.py` directly expects a systemd Unix socket on file descriptor 3.

For Caddy directly facing the internet, the relay portion of the site block can use the following rule. Adapt the upstream to your private listener. A matcher restricted to WebSocket upgrades would exclude saves.

```caddyfile
reverse_proxy /duel 127.0.0.1:8090 {
    header_up X-Duel-IP {remote_host}
}
```

## Keep saves across releases

- **Storage.** The service saves `profiles.sqlite3` under `STATE_DIRECTORY`, defaulting to `~/.local/share/dusk-duel`. With systemd, add `StateDirectory=dusk-duel` under `[Service]`. Keep storage outside the repository, release and web root. Restrict access to the service account.
- **Backup.** Before an upgrade, use SQLite's backup facility or stop writes before copying the database. Keep the previous page and relay files available for rollback.
- **Relay changes.** Deploy matching HTML and all four Python modules together. Restart only between matches. Refresh all tabs and issue new invitations. If versions differ, check proxy and browser caches.

Accounts have [name and passphrase limits](v0.8.md#saves-and-devices) and no reset flow. The service stores a salted scrypt verifier and hashes session tokens. Secure, HttpOnly, SameSite=Strict cookies apply to `/duel` for up to 30 days. Exclude credentials, cookies and request bodies from logs.

To test sync, equip an unlocked item on a test account. Wait for **Synced**, sign in from a second browser profile and check the item. Sign out on both devices.

| Symptom | What to check |
| --- | --- |
| HTTP 403 | Check the configured browser origin, including scheme and port. |
| HTTP 404 or HTML on a save request | Verify that the proxy also forwards JSON POST requests and keeps `?profile=1`. |
| HTTP 409 | Another tab saved first. **Load server save** discards local edits. **Keep this tab** replaces the server copy. Saves never merge automatically. |

## What the relay handles

- Invitations expire after 15 minutes. The link holds a digest of a private ticket that only the host receives. A host who lost the connection presents the ticket and reopens the same link, so sending it from another app does not break it. Matches last up to three hours. A duel link admits one guest. A team link admits one or three guests until play starts. A guest leaving a team lobby clears readiness and reopens the seat.
- A lost connection pauses play for up to **15 seconds**, shared by all missing players. Keep the original tabs open for automatic return. Refreshing loses the private seat ticket. Restarting the relay clears all rooms. **Leave duel** ends a connected match immediately. An unfinished match awards no XP. Keep WebSocket payloads out of logs.
- The host browser simulates combat. Guests send inputs and receive snapshots. The relay checks message types, seats and limits. Combat results and career progress are self-reported, so this service is intended for casual play.
- In one-on-one play, browsers try WebRTC for inputs and snapshots using Google's STUN service for address discovery. They fall back to the relay when the direct path is unavailable. Keep the WebSocket open for signaling, pause and final results. Team Duel uses the WebSocket for every message.

## Test without certificates

With the Python environment above and Node.js 24, run `npm ci --prefix test` and `.venv/bin/python tools/check.py --full`. These [tests](../CONTRIBUTING.md#pick-a-focused-test) run locally. Check the public page, profile sync and both match types separately.
