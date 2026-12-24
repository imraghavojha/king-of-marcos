# Jones Dining Center: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| pergola door west | -415.18 | -4.25 | 138.45 | glass doors under the pergola |
| pergola door east | -406.32 | -4.25 | 153.25 | glass doors under the pergola |
| end door | -440.22 | -4.25 | 130.9 | from the bus loop, at ground level |
| lawn door | -391.85 | -4.25 | 170.54 | steps up from the lawn |
| east door | -418.11 | -4.25 | 196.45 | beside the road |
| back door | -433.33 | -4.25 | 154.86 | behind the raised middle |
| staff door | -355.55 | -4.25 | 167.77 |  |
| dock | -372.74 | -8.55 | 191.47 | three roll-up doors over the yard |
| dock person door | -383.18 | -8.55 | 193.28 |  |

## Main floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| food court | -409.56 | -4.25 | 182.38 | six counters round it |
| seating hall | -407.28 | -4.25 | 158.27 | tall windows to the pergola |
| seating hall far end | -427.67 | -4.25 | 137.84 |  |
| light well | -429.14 | -4.25 | 150.96 | nine metres up to the tiles |
| under the loft | -421.18 | -4.25 | 164.26 |  |
| end lobby | -437.52 | -4.25 | 132.09 |  |
| oak room | -427.66 | -4.25 | 126.18 | a dining room to rent |
| kitchen | -382.26 | -4.25 | 182.21 |  |
| behind the counters | -405.32 | -4.25 | 196.7 | service way from the kitchen to three counters |
| dish room | -369.11 | -4.25 | 169.05 |  |
| preparation | -366.14 | -4.25 | 181.75 |  |
| staff room | -358.24 | -4.25 | 167.37 |  |
| manager | -356.57 | -4.25 | 178.24 |  |

## Loft and roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| loft | -421.27 | -1.25 | 163.14 | over the hall, under the tiles |
| roof | -415.68 | -0.19 | 153.97 | flat and white |
| roof over the kitchen | -362.12 | -0.19 | 175.05 | behind the white screen |

## Yard floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| dock hall | -374.43 | -8.55 | 187.07 |  |
| long store | -375.62 | -8.55 | 179.36 |  |
| cold stores | -361.05 | -8.55 | 181.97 |  |
| west stair | -354.57 | -8.55 | 181.98 |  |
| east stair | -388.9 | -8.55 | 187.69 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`cold` 2, `court` 16, `end` 5, `hall` 17, `kitchen` 20, `loft` 2, `occupied` 8, `office` 5, `outside` 7, `terrace` 4, `walk` 5, `workshop` 3, `yard` 16

# Jones Dining: what is known and what is guessed

Local axes: x along the yard front, y toward W. Woods Street and the yard, z up from the origin in `hero.json`. The wing under the pergola stands askew: `A(u, v)` in `model.py`, u along its front from the bend, v into the house.

Known: outline, height (5.3 m, middle 9.3 m), ground on all sides (survey); the flat, nearly white roof with a raised middle and a tiled end, the screen round the machines (public aerial picture, looked at, not stored); rendered walls, tall dark windows, the brown steel pergola with close slats, decks over a dry stream bed, the long pale wall with black capitals, steps, grasses, a food court with six counters, dock, kitchen (the brief).

Guessed: the names and colours of the six counters, all rooms, the loft in the raised middle, the floor at yard level (the hill falls about 5 m from the end block to the yard, so the dock lies one floor lower), the fire stair, where the screen has gaps.

`hero.json` has four cuts: yard floor, far end of the hall, terrace, upper deck. `P.dig` in `landmark-commons/pieces.py` adds the grid corners beside them and writes all of them; `P.beds` covers the hollow outside the walls with planting (see the notes of Education). The main floor lies 1.2 m above the origin, so the terrace hangs over the stream bed at one end and is cut into the hill at the other.

## Inside

Main floor: food court with six counters, each its own colour, drinks in the middle; behind them a service way and the kitchen, then dish room, preparation, staff room, manager. The seating hall runs 46 m along the windows, with booths, high tables, a fireside of sofas under the loft and trees in the light well; at its end lobby, oak room, washrooms. Loft: billiards, borrowed books, a door to the roof. Yard floor: dock hall, long store, milk, meat, laundry. Quiet places: oak room, loft, long store, staff room. Floors read apart: pale concrete and wood; warm boards; green paint with orange lines.

## The army (`occupied`)

The field kitchen for ten thousand. The thing no other building has: **a treadwheel for two men that turns three oxen on spits through a shaft, bicycle wheels and bicycle chains, under the pergola**. Beside it cauldrons cut from tanks, bowls by the hundred, a tally board in the light well, the tasters' bench with numbered pots in the preparation room, a tinker's forge in the dock hall. Circuits `occupied` (fires, flicker) and `workshop` (white-blue).

## Lamps

Circuits: terrace, outside, walk, yard, court, hall, loft, end, kitchen, office, cold, occupied, workshop.

## Rules worth keeping

Ceiling and yard ceiling name the two nearest columns of their row as supports, so one column may go and a row may not. The back doors of the six counters stay free of machines. Check: `walk.sh landmark-jones -20,3,0.3 --ways`. The old oak in the gap between two decks is meant to stay, so `P.clear` takes no margin round a raised deck.
