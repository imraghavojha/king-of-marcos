# Math Computer Science: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Math Computer Science

| Place | x | y | z | Note |
|---|---|---|---|---|
| South door | -357.12 | -3.27 | -8.29 | exterior only |

## Math, ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Machine room | -359.75 | -3.17 | -27.11 | behind glass; the consoles are at (-1.6, 5.2) in the building's axes |
| The proof | -346.94 | -3.17 | -21.43 | it stops beside the door |
| Entrance hall | -358.48 | -3.17 | -16.18 | from the south door |
| Night shift | -349.2 | -3.17 | -27.47 | bed, sink |
| Stair hall | -371.75 | -3.17 | -24.83 | the stairs are out since October |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`machine` 7, `math0` 21, `math1` 11, `math2` 23, `math3` 20, `math4` 20

## Confirmed and guessed

- **Confirmed:** outline and heights are surveyed. The second floor is closed since October 2026 (`docs/CAMPUS.md`).
- **Guessed:** no close photo exists; the front copies Derrick, as the dossier says. All rooms.
- **Invented:** the machine, the proof, the missing stairs.

## The house

- **What nobody else has:** the machine room, 19 by 12 m behind a wall of glass. Tape drives, cabinets full of lamps, one of them open with its boards showing, disk drives, console, two floor tiles up with the cables below. One sees it from the south door down the hall.
- **The proof:** six boards in the classroom at the south-east corner, along two walls. It shows that no number is lonely, and stops in the middle of a line, beside the door. The chair lies as it fell.
- **The surprise:** the strip of paper on the corridor floor leads from the printer to the last board. Job 117 had run for 412 days, and on 3 October it found the number that is lonely. The professor's door says "back in 5 minutes, 3 Oct".
- **Floors:** ground floor also has the beginners' computers, the help room, the office, the night shift and its tapes. Second, closed: dust sheets, the burst pipe, a castle of stacked chairs, robots (one still on), and somebody who lives there. Third, pure mathematics: bodies, knots, chance, a seminar that has met since 1979, library, the journal. Fourth, computing: an arcade, terminals, the maze for robots, servers, kitchen. Fifth: a house of cards, a man who counts, slide rules, plants, table tennis, old exams.
- Broad stripes in the corridors, in other colours on every floor. Lamps on circuits `math0` to `math4` and `machine`.

## Stairs: to be decided

The shell never had any, and the floors were to stay as they are. So the flights lie in pieces in the hall at the west end ("stairs out, back in March") and the four upper storeys can be seen but not reached on foot.

`STAIRS = True` in `model.py` puts them back: a well at the west end and four double flights. It needs eight old tiles (`A.f1.35`, `A.f1.42` and the same on the next three floors) to become strips. They keep name, number and size, but get an `outline`, so `places.test.ts` fails on exactly that until its record is made anew. Tested with the game's own walker (up, down, all four corridors) and with the flood fill of science-kit, which then reaches every floor.

## For missions

- `places.test.ts` proves that all 777 panels of before keep name, number, place, size, opening and strength. New ones come after them: `in.*` partitions, `x.*` furniture. The note "exterior only" at the place "South door" is part of that record; it is no longer true.
- `cuts` in `hero.json` are new: the surveyed hill stood up to 2.5 m above the ground floor. They are small, one for each point of the height grid, so that the ground outside moves as little as possible: 6 cm on average within 2 m of the wall, at most 1.1 m, at the north and north-east wall. The tower at the back stays full of earth; it has no door.
- `in.sill` is new and lies outside, before the south door: the sill stood 7 cm above the ground, and the game's walker could get neither in nor out. The slab is 1.1 m deep and level with the floor.
- The east porch has a door 1.5 m above the ground, no steps to it and no way on into the house, as before.

## Files

`model.py` shell, then `rooms.py`. Shared with the neighbours: `pieces.py` (furniture, partitions), `panes.py` (blinds, no curtains), `collapse.ts`, `frozen.ts`. No outside source was used for the rooms.
