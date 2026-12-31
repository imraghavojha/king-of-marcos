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

## Player movement

- [100STYLE](https://doi.org/10.5281/zenodo.8127870), Ian Mason, Sebastian Starke and Taku Komura, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Neutral takes ID, FW, FR, BW, BR, SW, SR and TR1 were trimmed, retimed, retargeted and converted to pose and trajectory records.
- Starts, braking and reversals also use the retargeted Male 2 takes from the [ACCAD Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), The Ohio State University, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Trimmed and retimed for the mover.
- [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) and [Universal Animation Library 2](https://quaternius.com/packs/universalanimationlibrary2.html), Standard editions by Quaternius, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Selected actions were resampled and retargeted.
- Search, adjustment, spring inertialisation and foot locks adapt [Motion-Matching](https://github.com/orangeduck/Motion-Matching/tree/57b7250e0d34a4e456a34d47e24c2f05fdcc711e) and [MotionMatching](https://github.com/JLPM22/MotionMatching/tree/35fc8ee9a0fd97f12de458ea81eaef7c8219d87a). Code only. See also Daniel Holden's [Code vs Data Driven Displacement](https://theorangeduck.com/page/code-vs-data-driven-displacement), [Inertialization Transition Cost](https://theorangeduck.com/page/inertialization-transition-cost) and [Spring-It-On](https://theorangeduck.com/page/spring-roll-call).

The parts adapted from Motion-Matching and MotionMatching are under the MIT License:

Copyright (c) 2021 Daniel Holden

Copyright (c) 2022-present Jose Luis Ponton

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


## Camera and sight

The sweep in the chase camera adapts the safe travel fraction in [Godot SpringArm3D 4.4](https://github.com/godotengine/godot/blob/4.4-stable/scene/3d/physics/spring_arm_3d.cpp) to the local Rapier queries. The field checks and the separate lines from sight and gun follow [camera-controls 2.10.1](https://github.com/yomotsu/camera-controls/blob/v2.10.1/src/CameraControls.ts) and the [Godot third-person demo](https://github.com/godotengine/tps-demo/tree/a82f15448e9b015440d3bbdf5e10801b260c4e9f/player). Original TypeScript implementation. These projects' code is under the MIT License.

Copyright (c) 2014-present Godot Engine contributors (see [AUTHORS.md](https://github.com/godotengine/godot/blob/4.4-stable/AUTHORS.md)).

Copyright (c) 2007-2014 Juan Linietsky, Ariel Manzur.

Copyright (c) 2017 @yomotsu

Copyright (c) 2018-2021 Juan Linietsky, Godot Engine contributors.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
