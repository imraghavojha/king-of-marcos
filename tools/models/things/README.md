# Small things

What stands, hangs and lies close to a player and is not a weapon: a crate, a lamp, a bucket, the box of fireworks. `make.sh` makes all of them from numbers, without a photo and without the network.

```bash
tools/heavy.sh tools/models/things/make.sh
```

Twenty seconds. It writes one file, `assets/built/things/things.glb` (1.6 MB), the same bytes every time. The game loads it once for all missions ([src/client/stage/real.ts](../../../src/client/stage/real.ts)). As long as it is missing, or a thing is not in it, the drawn one from `props.ts` stands there.

| File | What |
|---|---|
| `ink.py` | noise, letters (Overpass, SIL Open Font License, from node_modules), lines and areas |
| `sheet.py` | one sheet of 2048 x 2048 for all: `RECTS` says where wood, rope, iron, labels and paper lie. Colour, and a second picture with slope (red, green) and roughness (blue) |
| `kit.py` | board, nail, turned body, line, net; edges, bends, dirt in the corners, found by rays from each of them |
| `models.py` | the things, one function each, in three steps (`s.level` 0, 1, 2) |
| `pack.mjs` | the file. It stops at more than 3000 triangles, at a step that is not coarser, and at 2 MB |
| `where.ts` | how many seconds of a mission a thing stands near a player |

**One more thing:** a function with `@thing` in `models.py`, named as in `props.ts`, in metres, with the same origin (x right, y up, z towards whoever looks); its name in `REAL` in `real.ts`. `tests/stage/real.test.ts` compares its size with the drawn one, which stays in `props.ts` for exactly that and for a game without the file. For a quick look at numbers: Blender with `build.py -- <folder> --shapes --only crate`.

**Names on labels** are real ones with exactly one letter changed. Writing by hand is nobody's: loops that cannot be read.
