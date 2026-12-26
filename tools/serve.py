"""Serve the v0.8 game and relay together over HTTPS for local testing."""
import argparse
from ipaddress import IPv4Address
from pathlib import Path
import ssl
import sys

from aiohttp import web

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "deploy"))
import rooms

GAME = ROOT / "dist" / "index.html"


async def page(request):
    return web.FileResponse(GAME, headers={"Cache-Control": "no-store"})


@web.middleware
async def client_ip(request, handler):
    # This listener accepts connections directly. Ignore caller-supplied headers.
    headers = request.headers.copy()
    headers["X-Duel-IP"] = request.remote or "local"
    return await handler(request.clone(headers=headers))


def application(origin, *, local_practice=False):
    rooms.ORIGIN = origin
    app = rooms.application(local_practice=local_practice)
    app.middlewares.append(client_ip)
    app.router.add_get("/", page)
    return app


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--address", default="127.0.0.1", help="IPv4 address for the certificate and listener")
    parser.add_argument("--port", type=int, default=8443)
    parser.add_argument("--cert", type=Path, required=True)
    parser.add_argument("--key", type=Path, required=True)
    args = parser.parse_args()
    address = IPv4Address(args.address)
    if address.is_unspecified or not (address.is_loopback or address.is_private):
        parser.error("Choose a loopback or private LAN IPv4 address")
    if not 1 <= args.port <= 65535:
        parser.error("Choose a port between 1 and 65535")
    if not GAME.is_file():
        parser.error("Build dist/index.html first")
    port_suffix = "" if args.port == 443 else f":{args.port}"
    origin = f"https://{address}{port_suffix}"
    tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    tls.load_cert_chain(args.cert, args.key)
    web.run_app(application(origin), host=str(address), port=args.port,
                ssl_context=tls, access_log=None)


if __name__ == "__main__":
    main()
