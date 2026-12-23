# Self-host Dusk Duel v0.5

For solo **Practice**, open `work/v05/index.html` directly. For two players, [the client](../v05/online.js) opens `wss://<page-host>/duel` and creates invitations at `/#join=…`. Serve the game at the HTTPS site root and the WebSocket on the same host and port.

Run these commands from the project root in a Python 3 virtual environment. The first command builds the page. Skip it if you already have the v0.5 build.

```sh
python3 v05/pack.py deploy/template.html work/v05/index.html
python3 -m pip install -r requirements.txt
```

## Play locally

One computer can serve both browser windows or both computers on a trusted LAN. No public server is required.

1. For two windows, use `127.0.0.1`. For two computers, use the serving computer's LAN address throughout, including in the certificate. Both browsers must trust the certificate.
2. Obtain a development certificate for that address. For example, with a trusted local mkcert CA, run `mkcert -cert-file ../duel.pem -key-file ../duel-key.pem 127.0.0.1`. Keep private keys outside the project. Only the CA's **public certificate** goes to a second computer that needs to trust it.
3. Run the [local HTTPS server](../tools/serve.py). It serves just the packed client and the relay, reads the certificate from outside the project and sets the browser origin for this process.

```sh
python3 tools/serve.py --cert ../duel.pem --key ../duel-key.pem
```

For a LAN match, add `--address` followed by the server's private IPv4 address. To change the port, add `--port` followed by a port number. The default is 8443. For LAN play, allow TCP port 8443 from your local network only. Open `https://127.0.0.1:8443/` or the corresponding LAN URL. Choose **Host duel**, pick a fighter and select **Create match link**. Keep the host window open. Open the full link in the other window or computer, select **Join match** and choose a different fighter. Both players select **Ready to fight**.

## Put the game behind a reverse proxy

Serve only the built page at `/`. Forward `/duel` with WebSocket upgrades to **one** relay process. Preserve the browser's `Origin` and overwrite `X-Duel-IP` with the actual client address for rate limiting. Keep the backend private.

For a proxy on the same machine, replace the example origin below with the exact browser origin, including any nonstandard port and no trailing slash.

```sh
python3 -c 'from aiohttp import web; from deploy import rooms; rooms.ORIGIN="https://duel.example.org"; web.run_app(rooms.application(), host="127.0.0.1", port=8090, access_log=None)'
```

`ORIGIN` is a Python module constant. An origin mismatch returns HTTP 403. Running `deploy/rooms.py` directly expects a systemd Unix socket on file descriptor 3.

## What the relay handles

- [The relay](../deploy/rooms.py) pairs two players, checks message types and enforces limits. Invitations are single-use and expire after 15 minutes. Paired sessions last up to three hours. Rooms live in memory and close when either player disconnects or the process restarts.
- The host browser simulates combat. The guest sends inputs and receives game snapshots. The relay does not verify damage or winners.
- Ready, pause, WebRTC signaling and final results use the WebSocket. Browsers try a direct WebRTC data channel for inputs and snapshots, using Google's STUN service for address discovery. They fall back to the relay when the direct path is unavailable. Keep the WebSocket open throughout.

## Test without certificates

With the Python dependencies above, Node.js and npm installed, run `npm ci --prefix test` followed by `python3 test/check05.py --all`. [The test runner](../test/check05.py) starts a temporary loopback relay and exercises both network paths with two simulated browser clients. It skips rendering and public HTTPS configuration.
