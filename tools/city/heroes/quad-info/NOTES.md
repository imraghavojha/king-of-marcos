## Notes

**Documented.** The outline (2.6 by 3.4 m) and the highest point (4.7 m) come from the survey (`data/geo/buildings.json`, c61291). The aerial shows it between a drive on the south-east and a second lane beyond the trees on the west. The brief gives windows on all sides, a tile roof, a counter, a map of the campus, a chair and a heater.

**Guessed.** Brick, colours, the hatch towards the drive, both doors, the paving round it. The survey puts the eaves at 4.45 m; that is almost the ridge and cannot be true of a hipped roof, so they are at 2.7 m and the tile peaks at 4.25 m. The sign goes up to 5.6 m.

**What nobody else has.** The round "i" on the peak, and coloured Christmas lamps under the eaves: it is the end of December. The map on the wall and the one in the shelters are drawn from the survey (`quad-boiler/signs.py`), with a red dot where you stand; the roads on it are rough.

**Ways in:** two glass doors at the ends, both open. The middle pane of the hatch is open too, above a counter: things can be shot or handed through it. **Ways through:** end to end behind the counter, or round it on the drive.

**Levels.** Floor 0.17 m over the origin; paving 1.5 cm lower. The paving stands 0.35 to 0.45 m above the drive on that side and runs out level on the west.

**Set `occupied`:** the toll post. A striped pole across the drive with a sack as counterweight and hooks against crawling under it, a board with the prices, a chest, scales on the counter, luggage taken instead of money, a brazier, two sandbag walls, a standard. The pole needs 5.3 m of free drive; if the road there turns out narrower, shorten `own("pole", …)` in `things.py`.

**Walls and red.** Inner walls are calm paint with little dirt; no peeling layer. Window and door frames and the eaves board are dark bronze, not red, and the standard of the army stands beside the hut, not before the hatch.
