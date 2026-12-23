# King of Marcos

It is winter break in San Marcos, Texas, and a crusader army has taken the town. Four roommates take it back, from their apartment to the top of Old Main, before classes start.

A third-person shooter for one to four players that runs in the browser. The map is the real town and campus at full size, and almost everything in it can be broken.

## Play

You need Chrome or Edge on a desktop computer. The first visit stores the game on your machine: about 300 MB on Low, 580 MB on High. After that it loads from there, and playing alone works without internet.

| | Keys | Gamepad |
|---|---|---|
| Move, sprint | WASD, Shift | Left stick, click |
| Look, aim, fire | Mouse, right button, left button | Right stick, LT, RT |
| Jump, vault, climb | Space | A |
| Crouch, slide | C | B |
| Dive | X | D-pad up |
| Reload | R | X |
| Use, get in, help someone up | E | Y |
| Kick or shove | F | RB |
| Grenade | G | LB |
| Other shoulder | Q | Right stick click |
| Change weapon | 1 to 9, wheel | D-pad left, right |

To play together, one person picks **With friends**, presses Escape and shares the code shown there.

## Host

One Node process serves the game and the rooms. [server/README.md](server/README.md) covers a Mac at home, a small server and a download for people who prefer a folder.

## Build

The repository has the code, the missions and the scripts that make the world. The finished models, sounds and map tiles are too large for it and come from those scripts or from a release.

```sh
npm ci
npm run dev        # needs assets/built/
npm run check      # types and tests
```

To make the assets yourself you need Node 22.18 or newer, Python 3.13, Blender 5.3 and ffmpeg. Each folder in `tools/` explains its part:

1. `tools/geo/build.sh` downloads and builds the map data.
2. `tools/city/ground/` makes the terrain, roads and river. `tools/city/buildings/` makes the city, including the hand-built places in `tools/city/heroes/`.
3. `tools/models/`, `tools/characters/` and `tools/audio/` make plants, weapons, vehicles, people, sound and music.
4. `node tools/pack/build.mjs` packs everything into `dist/`.

How the parts fit together is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), the design in [docs/DESIGN.md](docs/DESIGN.md), and mission writing in [src/sim/MISSIONS.md](src/sim/MISSIONS.md).

## Licence

Code and original art: [MIT](LICENSE). Map data, scans and recordings keep their own terms, listed in [CREDITS.md](CREDITS.md).

The setting is a parody and a love letter. Names on signs are changed on purpose, and nobody mentioned on them has anything to do with this game.
