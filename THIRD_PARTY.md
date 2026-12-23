# Dusk Duel third-party notices

## Embedded software and fonts

The [HTML template](deploy/template.html) and the [v0.4](work/v04/index.html) and [v0.5](work/v05/index.html) builds include the same library and fonts. The v0.5 build adds the face layout. The `LICENSES` comment at the end of each file contains the full MIT and SIL Open Font License texts, plus Apache 2.0 in v0.5. Keep that comment with the embedded assets.

| Component | Copyright notice | License |
| --- | --- | --- |
| Three.js r160 | Copyright © 2010-2023 three.js authors | MIT |
| MediaPipe Face Mesh triangle list (`FACES.tris` in [people.js](v05/people.js)) | Copyright 2020 [The MediaPipe Authors](https://github.com/google-ai-edge/mediapipe) | [Apache 2.0](v05/MEDIAPIPE.txt) |
| Cinzel Bold 2.000 (WOFF2, CSS family `Dusk`) | Copyright 2020 [The Cinzel Project Authors](https://github.com/NDISCOVER/Cinzel) | SIL Open Font License 1.1 |
| DM Sans Regular and Bold 4.004 (WOFF, CSS family `DM`) | Copyright 2014 [The DM Sans Project Authors](https://github.com/googlefonts/dm-fonts) | SIL Open Font License 1.1 |

The font credits above come from the embedded font metadata.

## Artwork and sound

The embedded title screen background and Dusk Duel logo are PNGs. Their C2PA metadata identifies ChatGPT (`gpt-image`) as the creation tool. The game builds the 3D fighters and arena in JavaScript and synthesizes sound effects with Web Audio.

## Separate dependencies and services

The relay uses `aiohttp`. The [test manifest](test/package.json) lists `@napi-rs/canvas`, `jsdom`, `werift` and `ws`. These packages are installed separately from the browser game.

For online play, the WebRTC client uses Google's STUN server at `stun.l.google.com:19302` to help establish a direct connection.
