# Baptist Student Center: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| West entry | -170.52 | -23.11 | 224.06 | upper floor, from the road |
| North entry | -165.97 | -23.11 | 212.28 | upper floor |
| East entry | -154.17 | -26.16 | 228.86 | hall, level with the car park |

## Baptist

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hall | -159.79 | -26.16 | 229.78 | two storeys high, lantern above |
| Stage | -159.84 | -25.56 | 232.21 |  |
| Pool | -159.32 | -25.56 | 233.4 | over the rim on either side |
| Lower way | -163.9 | -26.16 | 221.68 | stair to the upper floor |
| Kitchen | -161.42 | -26.16 | 222.74 | hatch and door to the hall |
| Music room | -162.36 | -26.16 | 217.62 |  |
| Store | -159.23 | -26.16 | 214.14 | one way in |
| Washroom | -162.27 | -26.16 | 214.78 | one way in |
| Lounge | -162.16 | -23.11 | 220.42 | hearth, rail over the hall |
| Porch room | -166.96 | -23.11 | 223.54 | stair down to the hall |
| Quiet room | -158.02 | -23.11 | 216.89 | the quilt |
| Office | -162.61 | -23.11 | 214.53 | one way in |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Bath | -159.44 | -26.16 | 230.84 | fire and cauldrons in front of the pool |
| Guard at the hearth | -161.92 | -23.11 | 222.1 | dice and cloaks in the lounge |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`main` 11, `occupied` 1, `room` 15, `walk` 3

## Notes

**Documented.** Outline, roof height (5.35 m), highest point (7.0 m) and two storeys come from the survey (`data/geo/buildings.json`, c41234). The aerial shows a flat, nearly white roof, a road on the west and north and a car park on the east. The ground falls by about 3 m from the road to the car park. The south end touches `landmark-baptist`, the older half; its pale stone, red clay tile, stone arches and bronze canopy with the name are taken up here.

**Guessed.** All rooms, the windows, the lantern (the survey only says that something reaches 7 m), the hearth and the blue tiles. No picture of the building was used.

**What nobody else has.** A river of blue tiles runs round the house under the eaves, falls down the east wall into a stone trough and comes back in the hall, where it ends in the pool for baptisms under a painted river.

**Ways in:** west porch and north door on the upper floor, east door into the hall. **Ways through:** porch, open stair, hall, car park; north door, second stair, lower way, hall; kitchen by the way or straight to the hall. One can walk through the pool, over the rim on one side and out on the other: cover to the chest.

**Levels.** Hall and lower rooms -1.2 m, stage -0.6 m, upper floor 1.85 m, all from the origin. The west landing stands about 0.3 m above the road, with a step and a ramp; the north landing lies a little below it, with a ramp up; the hall door is level with the car park. The lower rooms lie in the hill on the west and north and have windows on the east only.

**The south wall** stands 2 cm clear of the line both halves share and has no opening, because the older half is a closed shell. It is drawn in full, so nothing is missing if the neighbour changes.

**Set `occupied`:** the bath house of the army. The pool is full (the water is only drawn, one wades), two cauldrons boil on a hearth in front of the stage, tunics and helmets lie on benches, washing hangs across the hall, dice at the hearth upstairs, a standard and sandbags outside. The brief names the plant, McCarty and the booth; this use was chosen here.

**Check note.** The stager says that 18 panels still stand with the ground storey gone. That is the porch room: its floor lies on the hill at the height of the road, and its walls stand on it. Shooting the walls themselves brings the roof down.

**Walls.** Inner walls and ceilings are calm paint with little dirt (`paint#...`, 0.06 to 0.1). The peeling layer `plaster` is kept for one patch of about a square metre, drawn by `damp()` in `quad-boiler/modern.py`: at the edge of the big window beside the pool, which lets the rain in.
