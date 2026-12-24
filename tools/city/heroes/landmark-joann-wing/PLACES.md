# Joann Cole Mitte (JCM): places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Exterior doors

| Place | x | y | z | Note |
|---|---|---|---|---|
| Roller door to the yard | -858.36 | 12.24 | -59.58 | level 1, 3.2 wide |
| South door | -861.53 | 12.24 | -57.77 | level 1 |
| North door | -856.49 | 12.24 | -63.29 | level 1, toward the kilns |
| Loading door of the hoist | -858.55 | 21.24 | -59.42 | level 3; the army's planks lead from it to the low roof of the west block |

## Stairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| Tower stair, level 1 to 2: foot | -863.99 | 12.24 | -64.07 |  |
| Tower stair, level 1 to 2: head | -862.98 | 16.74 | -62.83 |  |
| Tower stair, level 2 to 3: foot | -863.99 | 16.74 | -64.07 |  |
| Tower stair, level 2 to 3: head | -862.98 | 21.24 | -62.83 |  |
| Tower stair, level 3 to 4: foot | -863.99 | 21.24 | -64.07 |  |
| Tower stair, level 3 to 4: head | -862.98 | 24.59 | -62.83 |  |

## Level 1

| Place | x | y | z | Note |
|---|---|---|---|---|
| Clay and glaze | -859.16 | 12.24 | -62.28 | ochre |

## Level 2

| Place | x | y | z | Note |
|---|---|---|---|---|
| Archive of drawings | -857.67 | 16.74 | -60.79 | brick red |

## Level 3

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hoist loft | -858.99 | 21.24 | -61.13 | blue-green |

## Level 4

| Place | x | y | z | Note |
|---|---|---|---|---|
| Drawing room | -860.57 | 24.59 | -60.22 | moss green, windows on four sides |

## Set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| The pigeon post | -857.06 | 24.59 | -61.94 | sent 14, back 14, answers 0; nobody else has this |
| Roll of arms | -861.61 | 16.74 | -59.36 | every company, three fields empty |
| Plank bridge, middle | -854.48 | 21.84 | -54.48 | over the yard, 9 m up |
| Plank bridge, end on the low roof | -849.91 | 21.26 | -48.92 | on Joann Cole Mitte |

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Yard before the roller door | -855.86 | 12.14 | -56.71 | between tower and west block |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`level1` 3, `level2` 3, `level3` 2, `level4` 2, `occupied` 2, `stairs` 4, `yard` 3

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
