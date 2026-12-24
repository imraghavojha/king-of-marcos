# McCarty Student Center: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Porch, west entry | -276.03 | -18.54 | 268.47 | double door to the foyer |
| South door | -269.82 | -18.54 | 282.68 | to the study corner |
| Kitchen door | -248.43 | -18.54 | 276.72 | east side |
| Stage door | -254.61 | -17.29 | 252.68 | north-east, level with the stage |

## McCarty

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lounge | -261.67 | -18.54 | 272.91 | coloured windows behind it |
| Study corner | -270.74 | -18.54 | 275.14 | stair to the loft |
| Loft | -261.61 | -15.14 | 273.31 | over the lounge, balcony to the hall |
| Hall | -264.04 | -18.54 | 263.57 |  |
| Stage | -264.42 | -17.29 | 255.93 |  |
| Chair store | -272.09 | -17.29 | 256.12 |  |
| Backstage | -258.42 | -17.29 | 254.19 |  |
| Foyer | -270.82 | -18.54 | 266.85 |  |
| Office | -270.75 | -18.54 | 260.77 | one way in |
| Kitchen | -254.73 | -18.54 | 275.27 | hatch to the lounge |
| Games room | -255.66 | -18.54 | 269.95 | table tennis |
| Washroom | -255.13 | -18.54 | 263.6 | one way in |
| Prayer room | -257.82 | -18.54 | 259.36 | candles in sand |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Ward | -263.84 | -18.54 | 263.54 | seven beds in the hall |
| Surgeon | -263.18 | -17.29 | 255.44 | table on the stage |
| Triage, porch | -275.62 | -18.54 | 268.51 | benches, water, fire |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`main` 18, `occupied` 4, `room` 10, `walk` 5

## Notes

**Documented.** Outline, eaves (4.6 m) and ridge (8.4 m) come from the survey (`data/geo/buildings.json`). The aerial shows a pale metal roof with one long ridge, small dormers on both slopes and a porch with its own gable on the west. The brief gives the use: lounge with old sofas, kitchen, small hall with a stage and stacked chairs, prayer room, table tennis.

**Guessed.** Brick, stone foot, windows, every room and its place. A round paved patio lies about 16 m east of the building on the aerial; it is outside this outline and is not built.

**What nobody else has.** Five tall windows of coloured glass in the south gable, stepping up to the ridge like organ pipes. Inside they stand free in front of the loft, so lounge and loft share them.

**Ways in:** double door in the porch (west), south door, kitchen door (east), stage door (north-east). **Ways through:** foyer, hall, stage, stage door; study corner, lounge, hall; kitchen, games room, corridor, hall. From the loft a gap in the rail with a ladder leads down into the hall. The ladder is only drawn: a player drops there and cannot climb it.

**Levels.** Floor 0.25 m over the origin, stage, chair store and backstage 1.5 m, loft 3.65 m. The ground climbs from south to north by about 2 m, so the stage end stands on the higher ground and its door opens level. South, kitchen and stage door each have a landing and a short ramp; the porch lies 1.5 cm under the floor.

**Set `occupied`:** the hospital. Seven beds of poles and canvas in the hall, screens, bandages drying on two lines, a surgeon's table with a lantern on the stage, herbs in the kitchen hatch, water, a bench and a fire at the porch. The sign over the door is a green hand on a sheet; the red cross is a protected emblem and is not used.

**Check note.** The stager says that 38 panels still stand with the ground storey gone. Those are the stage end: its walls and the roof above them rest on the stage floor, a slab that the test keeps. Shooting the walls themselves brings the roof down.

**Walls.** Inner walls and ceilings are calm paint with little dirt (`paint#...`, 0.06 to 0.1). The peeling layer `plaster` is kept for one patch of about a square metre, drawn by `damp()` in `quad-boiler/modern.py`: over a bucket on the back stage, under the flat roof.
