state: ready
step: 1 of 5, the raw frame: outline, eight storeys, slabs, columns, two cores, shafts, open stair, scaffold stair, ramps, backfill
## Take over
`tools/city/heroes/sima-hall/` is new. Build it with `python3 tools/city/heroes/sima-hall/model.py`, then `hero.ts build sima-hall` or the stage. It replaces `c289924` and brings its own ground cuts in `hero.json`.
It is only the bare frame. No walls yet, so it may be better to wait for step 2 before it goes into a public build.
## Tested
`model.py`: 2,108 panels, 20,016 triangles outside, 14,750 inside. No panel floats. One note is left: a lift wall on the second floor stands when the ground storey is gone.
`quad-kit/walk.ts sima-hall` from the stage: 13 of 13 routes finish. Street to the hall floor, the gallery ramp, both cores from the plant room to the roof, the open stair to the seventh floor, the scaffold to the lower roof, the barrow ramp to the terrace, three sills, the plant room stair.
Supports: one column of the fourth floor takes the columns above it and two slab pieces a floor (12 panels). Four next to each other in a line take the bay above them (104 panels).
Not tested: anything in the running game, on a graphics chip, or with several players.
## Pictures, please
None yet, they come with step 2.
## Needs from others
Nothing that stops the work.
## Open
Steps 2 to 5: the outside, the inside floor by floor, the site, the set with lamps and notes.
