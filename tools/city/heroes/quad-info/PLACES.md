# Info Booth: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hatch, outside | 68.6 | -34.25 | 130.08 | the open metre of the window |
| End door, towards the trees | 64.61 | -33.82 | 130.18 |  |
| End door, towards the car park | 67.44 | -33.82 | 126.18 |  |

## Booth furniture

| Place | x | y | z | Note |
|---|---|---|---|---|
| Behind the counter | 66.2 | -33.82 | 128.37 | map on the wall, heater under the counter |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Toll pole | 69.9 | -34.25 | 132.22 | across the drive |
| Toll chest | 64.39 | -33.82 | 128.31 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`occupied` 1, `room` 2, `walk` 3

## Notes

**Documented.** The outline (2.6 by 3.4 m) and the highest point (4.7 m) come from the survey (`data/geo/buildings.json`, c61291). The aerial shows it between a drive on the south-east and a second lane beyond the trees on the west. The brief gives windows on all sides, a tile roof, a counter, a map of the campus, a chair and a heater.

**Guessed.** Brick, colours, the hatch towards the drive, both doors, the paving round it. The survey puts the eaves at 4.45 m; that is almost the ridge and cannot be true of a hipped roof, so they are at 2.7 m and the tile peaks at 4.25 m. The sign goes up to 5.6 m.

**What nobody else has.** The round "i" on the peak, and coloured Christmas lamps under the eaves: it is the end of December. The map on the wall and the one in the shelters are drawn from the survey (`quad-boiler/signs.py`), with a red dot where you stand; the roads on it are rough.

**Ways in:** two glass doors at the ends, both open. The middle pane of the hatch is open too, above a counter: things can be shot or handed through it. **Ways through:** end to end behind the counter, or round it on the drive.

**Levels.** Floor 0.17 m over the origin; paving 1.5 cm lower. The paving stands 0.35 to 0.45 m above the drive on that side and runs out level on the west.

**Set `occupied`:** the toll post. A striped pole across the drive with a sack as counterweight and hooks against crawling under it, a board with the prices, a chest, scales on the counter, luggage taken instead of money, a brazier, two sandbag walls, a standard. The pole needs 5.3 m of free drive; if the road there turns out narrower, shorten `own("pole", …)` in `things.py`.

**Walls and red.** Inner walls are calm paint with little dirt; no peeling layer. Window and door frames and the eaves board are dark bronze, not red, and the standard of the army stands beside the hut, not before the hatch.
