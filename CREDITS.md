# Credits

The code and the models made for this game are under the [MIT License](LICENSE). Everything below keeps its own licence.

## Map

| What | From | Terms |
|---|---|---|
| Streets, paths, water, land use, names, some buildings | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | ODbL 1.0. A database made from it must be shared under the same licence |
| Building outlines and attributes | City of San Marcos, Texas, [GIS and Open Data](https://www.sanmarcostx.gov/761/GIS) | Published as open data, as is, with no standard licence. The raw records are not in this repository |
| Ground, building and tree heights | USGS 3D Elevation Program, Texas Central 2017 lidar | US public domain |
| Large-scale colour | USDA National Agriculture Imagery Program, 2024 | US public domain |
| Bridge measurements | US DOT, National Bridge Inventory | US public domain |

Places are real; names on signs are changed by one letter on purpose. This game is not connected with or endorsed by any of the businesses, the city or the university. More detail is in `data/geo/SOURCES.md` after building the map.

## Surfaces

- [Poly Haven](https://polyhaven.com/license), CC0: ground, wood, leather, bark and cloth scans. Named one by one in `src/client/world/terrain/README.md`, `tools/characters/players/README.md`, `tools/models/weapons/README.md` and `src/client/vehicles/README.md`.
- [ambientCG](https://ambientcg.com), CC0: building, metal, mail, cloth and leaf scans.

## People and animals

- [MakeHuman and MPFB](https://static.makehumancommunity.org), CC0: base bodies, heads, skin, hair and eyes.
- [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data) by ACCAD, The Ohio State University, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/): how the players walk, run, start, stop, turn, go backwards, step aside and give way under a blow ("Male 2"). Put on our own skeleton, cut, feet held still.
- [Carnegie Mellon University motion capture database](http://mocap.cs.cmu.edu): some walks, runs and falls, and how the players hold chest and arms on stairs and in bends. The database was created with funding from NSF EIA-0196217.
- [100STYLE](https://doi.org/10.5281/zenodo.8127870) by Ian Mason, Sebastian Starke and Taku Komura, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): how some of the townspeople run, and how the players step to the side and backwards behind a gun. Cut, townspeople to single steps and lengthened, and put on our skeleton.
- "Rigged Horse" from [OpenGameArt](https://opengameart.org), CC0, and a greyhound from mint.gg, CC0: starting points for the horses and hounds.

## Sound

The voices use Kokoro, Chatterbox, VoxCPM2 and Qwen3-TTS VoiceDesign. The model weights and inference code stay outside the game. All recordings, instruments and voice models are listed with author, licence and use in [`tools/audio/CREDITS.md`](tools/audio/CREDITS.md). They are CC0, CC BY 3.0, CC BY 4.0, MIT or Apache 2.0. The music was composed for this game. No voice is a copy of a real person.

## Type

Overpass, Bebas Neue, Abril Fatface, Alfa Slab One, Lobster, Old Standard and Rye, all under the SIL Open Font License. The licence texts for the fonts used on signs are in `tools/city/heroes/square-fonts/`.

## Software

| Name | Licence |
|---|---|
| [three.js](https://threejs.org) | MIT |
| [Rapier](https://rapier.rs) | Apache 2.0 |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | MIT |
| [Basis Universal](https://github.com/BinomialLLC/basis_universal) decoder, from three.js, changed by `tools/pack/basis.mjs` | Apache 2.0 |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | MIT |
| [ws](https://github.com/websockets/ws) | MIT |
| [Electron](https://www.electronjs.org), with [Chromium](https://www.chromium.org), Node.js and all that is in them: only in the program for download, which carries their licences in its folder `Licences` | MIT, BSD and others |
| [active-ragdoll-rs](https://github.com/bhubbard/active-ragdoll-rs) by Brandon Hubbard, a port of [ActiveRagdoll](https://github.com/ashleve/ActiveRagdoll): the method of pulling limbs to an animation, written again in `src/client/characters/physical/follow.ts` for comparison; not used in play | MIT or Apache 2.0 |
| [Electron Packager](https://github.com/electron/packager) and [Electron Fuses](https://github.com/electron/fuses), used to build the desktop editions | BSD-2-Clause, MIT |
| [sharp](https://sharp.pixelplumbing.com), used to resize the game's icon at build time | Apache-2.0 |
