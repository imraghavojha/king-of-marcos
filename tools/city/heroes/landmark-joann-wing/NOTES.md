## What is documented

- **Outline:** city survey c23875, 9.35 by 9.06 m. The brief says about 13 by 13 m and 16 m high; the outline here is the survey's.
- **Roof:** one flat, dark, brownish metal sheet with faint ribs, in the 2024 aerial. The yard wall runs along the west side.

## What is inferred

- **The height.** 16 m and four storeys are the brief's. The survey's height is only a storey count, and in the aerial the shadow of this building is about 1.6 m wide where the 9 m west block beside it casts about 2.9 m, which points to a shed of about 5 m. `HIGH = False` in `model.py` builds that shed: one storey, same walls and roof. Set `eave` 4.8, `ridge` 5.1 and `storeys` 1 in `hero.json` with it.
- Everything else: doors, windows, the stair, the hoist, the use of the rooms. The kilns next door suggested clay and glaze below.

## How it is built

- `model.py` shell, floors, stair; `dress.py` rooms and set; `outside.py` ground, places, far model. Doors, floors and furniture come from `../landmark-joann/common.py` and `things.py`, so that folder has to be there.

## For mission 14

- Ways in: roller door, south door, north door, and the loading door on level 3.
- Colours of the storeys as in the main building: ochre, brick red, blue-green, moss green.
- Set `occupied`: barrels of pigment under the stair, the roll of arms, the great banner on the south side, a plank bridge from the loading door over the yard to the low roof of the west block, and on top **the pigeon post**: fourteen birds sent, fourteen back, no answers. They live here. One lost leg of the trestle brings the bridge down.
- Hide the set and the loading door opens onto a drop of 9 m.
- Lamps: circuits `level1` to `level4`, `stairs`, `yard`, `occupied`.
