# Small things

The things that stand closest to the players in most missions: a crate of fireworks, a crate, a can of cartridges, a first aid bag, a lantern, a school bag, a bucket, a chair, a ledger open and shut, a tool box, a post, a rope, an open letter, a parcel, a quill, a candle, a tin cup, a loaf. They replace the drawings of the same name in `src/client/stage/props.ts`, `supplies.ts`, `street.ts`, `business.ts`, `arena.ts` and `river.ts`: same size, same origin, same front. Without the built files the game shows the drawings.

```sh
tools/models/things/make.sh            # everything into assets/built/things, the same bytes every time, about half a minute
tools/models/things/.venv/bin/python tools/models/things/shapes.py      # what each costs and measures, no Blender (or the .venv of ../weapons)
```

| File | Does |
| --- | --- |
| `sheet.py`, `skin.py` | The one sheet all things share: strips of wood, paint, steel, zinc, cloth, rope, vinyl, card, paper and webbing that repeat to the side, and the prints. A second sheet holds bumps and roughness. Numpy, Pillow, a seed; no photo |
| `kit.py` | Boxes with broken edges, turned bodies, tubes, soft bodies, prints. Metres, x right, y up, 1024 pixels to a metre |
| `made/<name>.py` | One thing: `draw(t)`. A new file there is a new model, and the game takes it for the drawing of that name by itself |
| `build.py` | Blender: three shapes for near, middle and far; measures how much light reaches each corner and puts dirt where little does. Writes `things.bin` |
| `pack.py` | How places and corner numbers are written: as steps from the one before, a tenth smaller |
| `cost.mjs` | Frame time with the models and with the older drawings, on one page in turns. Waits in the line for the graphics chip |
| `today.ts`, `view.py`, `contact.py` | A picture of the old drawing beside the new model |

Built: `things.bin` (615 KB), `full/skin.jpg` (783 KB), `full/relief.jpg` (573 KB) for Medium and High, `low/skin.jpg` (259 KB) for Low. At most 2 MB and 0.9 MB, the test says so: the next thing needs room made for it. The game's side is `src/client/stage/small.ts`, its test `tests/stage/small.test.ts`.

The words on the letter are the opening and the close of any medieval open letter, in Latin. They name nobody and decide nothing, because the same sheet is an order, a script and an examination in different missions.

Brand names have exactly one letter changed. The lettering uses fonts that come with macOS; on another system the letters look different, everything else is the same.

All shapes, pictures and names are original work of these scripts, project-owned.

## The falcon

`made/falcon.py` has bones (`BONES`), a file (`falcon.bin`) and a sheet of its own (`falcon.jpg`, painted at the end of `skin.py`): only who meets a falconer loads it. `src/client/combat/falcon.ts` moves it. `poses.ts <built folder> <out.json>` writes it in its poses, for looking at it without the game.

## What flies and what the army carries

`FILE = 'ordnance'` puts a model into `ordnance.bin`: arrow, bolt, fire pot, boulder, brick, the bottle, bricks and telephone that lie about (`junk…`, also used in flight), hook, grapple, cord (one metre of rope, drawn as long and as thin as needed), net weight, sewer cover, car door, siphon, and the pavise in five parts (`pavise1` `2` `4` `8` are the quarters that can be shot off, numbered like the bits of its mask). `small.arms()` loads it, `src/client/combat/projectiles.ts` and `ordnance.ts` draw it, many at once. `FLIES = True`: no ground under it, so no dirt at its foot.

## Stones

`hewn()` in `kit.py` strikes limestone into shape: flat faces, chisel marks, dirt. From it come `boulder` (in flight, from the engines), `rock` and `rock2` (the stage picks one by the name of the place, `OTHERS` in small.ts), and `rockBroken`. All of them are in `ordnance.bin`.
