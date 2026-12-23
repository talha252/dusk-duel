# Self-host Dusk Duel v0.8

Open `work/v08/index.html` directly for solo play, including Team Duel with an AI partner. Guest progress stays in the browser when storage is available. For invitations and account saves, serve the page at the HTTPS site root and the relay at `/duel` on the same host and port.

Run these commands from the project root in a Python 3 virtual environment. The first command builds the page. Skip it if you already have the v0.8 build.

```sh
python3 v08/pack.py deploy/template.html work/v08/index.html
python3 -m pip install -r requirements.txt
```

## Play locally

One computer can serve up to four players on a trusted LAN. No public server is required.

1. For multiple windows, use `127.0.0.1`. For multiple computers, use the serving computer's LAN address throughout, including in the certificate. All browsers must trust the certificate. Use separate browser profiles if testing multiple accounts.
2. Obtain a development certificate for that address. For example, with a trusted local mkcert CA, run `mkcert -cert-file ../duel.pem -key-file ../duel-key.pem 127.0.0.1`. Keep private keys outside the project. Only the CA's **public certificate** goes to a second computer that needs to trust it.
3. Run the [local HTTPS server](../tools/serve.py). It serves the packed client, the relay and account saves. It reads the certificate from outside the project and sets the browser origin for this process.

```sh
python3 tools/serve.py --cert ../duel.pem --key ../duel-key.pem
```

For a LAN match, add `--address` followed by the server's private IPv4 address. To change the port, add `--port` followed by a port number. The default is 8443. For LAN play, allow TCP port 8443 from your local network only.

## Start a two-player match

1. Open `https://127.0.0.1:8443/` or the corresponding LAN URL. For Classic Duel choose **Host duel**. For World Tour choose **World Tour → With a friend**.
2. Pick an arena and fighter. Select **Create match link**, share the link privately and keep the host window open.
3. In the other window or computer, open the full link, select **Join match** and choose a different fighter. For World Tour, choose a different home arena too.
4. Both players select **Ready to fight**. Classic stays at the host's arena. World Tour visits each home in turn, then a neutral arena if a third round is needed.

## Start a Team Duel

Choose **Team Duel → Co-op** for two players against the computer, or **Four players** for two human teams. Choose an arena and whether to allow upgrades. Select **Create team link** and share it privately. Each guest opens the same link and selects **Join lobby**. Once everyone is ready, the lobby closes to new arrivals and the host starts the match.

All players need v0.8.2 for protocol 10. When upgrading, replace the served HTML and the four relay modules together. Restart the relay between matches, refresh every tab and create new links. If versions still differ, check the page cache at the proxy and browser.

## Put the game behind a reverse proxy

Serve only the built page at `/`. Install [rooms.py](../deploy/rooms.py), [teams.py](../deploy/teams.py), [reconnect.py](../deploy/reconnect.py) and [profiles.py](../deploy/profiles.py) together outside the web root. Forward **all** methods on the exact path `/duel` to one relay process. Preserve query strings, WebSocket upgrades, the browser's `Origin`, cookies and `Set-Cookie`. Overwrite `X-Duel-IP` with the actual client address for rate limiting. Keep the backend private. Review the [asset terms](../ASSETS.md) before distributing your build.

| Request | Purpose |
| --- | --- |
| WebSocket `GET /duel` | One-on-one invitations, signaling and relay traffic |
| WebSocket `GET /duel?teams=1` | Team lobby and all 2v2 traffic |
| JSON `POST /duel?profile=1` | Registration, sign-in, save, session check and sign-out |

For a proxy on the same machine, replace the example origin below with the exact browser origin, including any nonstandard port and no trailing slash.

```sh
python3 -c 'from aiohttp import web; from deploy import rooms; rooms.ORIGIN="https://duel.example.org"; web.run_app(rooms.application(), host="127.0.0.1", port=8090, access_log=None)'
```

`ORIGIN` is a Python module constant. An origin mismatch returns HTTP 403. Running `deploy/rooms.py` directly expects a systemd Unix socket on file descriptor 3.

For Caddy directly facing the internet, the relay portion of the site block can use the following rule. Adapt the upstream to your private listener. A matcher restricted to WebSocket upgrades would exclude saves.

```caddyfile
reverse_proxy /duel 127.0.0.1:8090 {
    header_up X-Duel-IP {remote_host}
}
```

## Keep saves across releases

The service stores `profiles.sqlite3` in the directory named by `STATE_DIRECTORY`. With systemd, add `StateDirectory=dusk-duel` in the service's `[Service]` section to provision persistent writable storage. Without that environment variable, the service uses `~/.local/share/dusk-duel`. Keep the directory outside the repository, the web root and any replaceable release directory. Restrict access to the service account. Use SQLite's backup facility or stop writes before copying the database. Back up before an upgrade.

Accounts require a name of 3–24 ASCII letters, digits, underscores or hyphens and a printable passphrase of 10–128 characters. There is no reset flow. The service stores a salted scrypt verifier and hashes session tokens. The browser receives a Secure, HttpOnly, SameSite=Strict session cookie scoped to `/duel` for up to 30 days. Exclude credentials, cookies and request bodies from logs.

To verify a deployment, create a test account in one browser profile, equip an unlocked item, wait for **Synced**, and sign in from a second profile. Confirm that the same item appears. Concurrent edits from an older revision return HTTP 409. The player chooses which save to keep in the account panel. Sign out on both devices after testing. An unexpected 404 or HTML response to profile requests usually means that the proxy routes only WebSocket traffic.

## What the relay handles

- Invitations expire after 15 minutes and matches last up to three hours. One-on-one links accept one guest. Team links admit one or three guests until the match starts. Rooms live in memory. A guest leaving a team lobby clears readiness and reopens the seat. An explicit exit during play ends the room. Lost connections during play share a 15-second grace period. Seat tickets live only in memory on the relay and in each original tab. A relay restart invalidates all tickets. Keep WebSocket payloads out of logs.
- The host browser simulates combat. Guests send inputs and receive snapshots. The relay checks message types, seats and limits. Combat results and career progress are self-reported, so this service is intended for casual play.
- In one-on-one play, browsers try WebRTC for inputs and snapshots using Google's STUN service for address discovery. They fall back to the relay when the direct path is unavailable. Keep the WebSocket open for signaling, pause and final results. Team Duel uses the WebSocket for every message.

## Test without certificates

With the Python dependencies above, Node.js and npm installed, run `npm ci --prefix test` followed by `python3 tools/check.py --full`. Use `python3 test/teamnet08.py` for the team relay and `python3 test/check05.py tour06.cjs` for World Tour. These checks use loopback services. Verify the public HTTPS configuration separately.
