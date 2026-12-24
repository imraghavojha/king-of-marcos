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
