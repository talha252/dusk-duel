# Dusk Duel third-party notices

## Embedded software and fonts

The [template](src/template.html) and the [built page](dist/index.html) contain the same library and fonts. The built page also includes the Face Mesh triangle layout. Keep the full notices in the `LICENSES` comment at the end of the HTML.

| Component | Copyright notice | License |
| --- | --- | --- |
| Three.js r160 | Copyright © 2010-2023 three.js authors | MIT |
| MediaPipe Face Mesh triangle list (`FACES.tris` in [people.js](src/fighters/people.js)) | Copyright 2020 [The MediaPipe Authors](https://github.com/google-ai-edge/mediapipe) | [Apache 2.0](src/fighters/MEDIAPIPE.txt) |
| Cinzel Bold 2.000 (WOFF2, CSS family `Dusk`) | Copyright 2020 [The Cinzel Project Authors](https://github.com/NDISCOVER/Cinzel) | SIL Open Font License 1.1 |
| DM Sans Regular and Bold 4.004 (WOFF, CSS family `DM`) | Copyright 2014 [The DM Sans Project Authors](https://github.com/googlefonts/dm-fonts) | SIL Open Font License 1.1 |

The font credits above come from the embedded font metadata.

## Artwork and sound

The title screen background and Dusk Duel logo were created with ChatGPT (`gpt-image`). The [icon](src/icon.png) and the [preview picture](docs/invite.jpg) are made from the same artwork. The pages embed WebP copies, which are about 90% smaller and do not carry the C2PA metadata of the originals. The original PNGs with that metadata are in the [v0.8.3 template](https://github.com/talha252/dusk-duel/blob/2740e6d26a7b4734a2209b51b74a284ef265bb20/src/template.html). The game builds the 3D fighters and arena in JavaScript and synthesizes sound effects with Web Audio.

## Separate dependencies and services

The relay uses `aiohttp`. The [test manifest](test/package.json) lists `@napi-rs/canvas`, `jsdom`, `werift` and `ws`. These packages are installed separately from the browser game.

For online play, the WebRTC client uses Google's STUN server at `stun.l.google.com:19302` to help establish a direct connection.
