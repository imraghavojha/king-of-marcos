# Bus Stop: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hillside stop, floor | -241.13 | -11.87 | -82.77 | armadillo in tiles on the back wall |
| Hillside stop, from the road | -235.61 | -12.11 | -80.69 |  |
| Midway stop, floor | -235.56 | -13.12 | -111.74 | turtle in tiles on the back wall |
| Midway stop, from the road | -229.67 | -13.55 | -112.12 |  |
| Garage North stop, floor | -239.01 | -14.62 | -143.41 | bat in tiles on the back wall |
| Garage North stop, from the road | -233.14 | -14.72 | -144.02 |  |
| Big stop, upper floor | -216.14 | -15.57 | -164.61 | from the road; board and map |
| Big stop, lower floor | -211.43 | -17.47 | -167.23 | beside the garage; vending machines |
| Big stop, broad steps | -214.1 | -16.2 | -162.85 | to sit on, and cover |
| Clock over the ridge | -214.41 | -9.87 | -166.85 | four dials, stopped at 11.52 |
| Barrier over the lane in, down | -239.31 | -17.27 | -186.44 |  |
| Barrier over the lane out, open | -228.87 | -17.45 | -187.57 |  |

## Shuttle desk

| Place | x | y | z | Note |
|---|---|---|---|---|
| Shuttle desk | -215.72 | -15.56 | -173.13 | two doors and a hatch over the steps |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Carters' halt | -210.84 | -17.47 | -167.31 | cart, jars, sacks, fire |
| Toll table | -234.89 | -17.62 | -187.02 |  |

## Guard booth

| Place | x | y | z | Note |
|---|---|---|---|---|
| Guard booth | -234.46 | -17.61 | -190.89 | between the lanes; two doors, two windows without glass |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`occupied` 2, `room` 3, `walk` 14

## Notes

**Documented.** Five outlines, their heights and the colour of the tiles come from the survey (`data/geo/buildings.json`: c37020, c21075, c27709 the small shelters, c25915 the big one, c38704 the booth). The aerial shows orange tile roofs, brick paving along the kerb, the small shelters on the west side of North LBJ under the wooded hill, the big hipped roof beside the garage and the booth on the island between the lanes.

**Moved.** The survey puts the three small shelters inside the bank; the aerial shows their roofs about 2.5 m nearer the road, on the pavement. They stand there now: 2.35 m from the surveyed outline for the first, 2.45 m for the other two. The big one and the booth stand where they were measured. The heights of the small ones in the survey (up to 5.6 m) are measured to the ground on the bank or to the trees; the roofs here are 3.8 m high above the paving. That is what the stager's line about the height means.

**Guessed.** Everything else: stone back walls that hold the hill, timber posts, all signs, the shuttle desk, the clock, the inside of the booth. Names and lines of the stops are made up.

**How to tell them apart.** Every small stop has an animal in tiles on its back wall and on its sign: armadillo, turtle, bat, going up the road. The big one has a clock with four dials on the ridge, stopped at 11.52, and broad steps to sit on between its two floors. The booth has the barriers: down over the lane in, open over the lane out.

**Ways.** Small stops: open to the road and at both ends. Big stop: upper floor from the road and from the north ramp, lower floor from the garage side, a stair and the seats between them; the shuttle desk has two doors and a hatch without glass. Booth: a door to the lane out, one at the north end, and two windows with half the glass pushed aside.

**Set `occupied`:** the booth is the toll post (counting table, spears, shields, jars and sacks taken in kind, fire, sandbags in the lanes, standard) and the big stop the halt of the carters (cart, jars, sacks, a standard, fire, sandbags). The small stops have nothing of the army.

**Ground.** The hill is lowered under the floors and for a few metres at the ends of the small stops. Floors: -1.95, -3.2 and -4.7 m for the small ones, -5.65 and -7.55 m for the big one, -7.7 m for the booth, all from the origin.

**The barrier** over the lane in stands across the road at 0.4 to 1.0 m. A convoy must break it (panel `booth.arm0`) or take the other lane.

`stop.py` holds the shelter and its furniture; `quad-stop-woods` uses it too.

**Walls and red.** The booth and the shuttle desk have calm painted walls with little dirt; no peeling layer. No red cloth hangs before their windows: the standard stands at the side of the booth, and the big stop has no banners.
