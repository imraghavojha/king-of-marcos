# Comal: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Comal

| Place | x | y | z | Note |
|---|---|---|---|---|
| Quad porch | -163.92 | -10.06 | -1.2 | exterior only |

## Comal, ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Entrance hall | -165.32 | -9.46 | -9.69 | from the Quad porch; the big mirror |
| Room with the mirror | -191.31 | -9.46 | -15.7 | two armchairs |
| Behind the mirror | -189.01 | -9.46 | -12.77 | the observers; door from the corridor |
| Behind the observers | -186.9 | -9.46 | -15.16 | door marked BROOMS |
| Upside-down room | -171.47 | -9.46 | -9.7 | furniture on the ceiling |
| The cave | -177.75 | -9.46 | -21.59 | shadows, fire behind a wall |
| Points and lever | -184.49 | -9.46 | -8.22 | five or one |
| Library of the philosophers | -195.48 | -9.46 | -8.21 | stove, armchairs |
| Sleep laboratory | -151.09 | -9.46 | -11.12 | five beds |
| Common room | -181.69 | -9.46 | -20.07 | in the wing |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`comal0` 46, `comal1` 38, `comal2` 35

## Confirmed and guessed

- **Confirmed:** outline and heights are surveyed. Bands of steel windows, diamonds, painted brick piers and the porch follow the panoramas. The rounded corner in the dossier could not be found in the outline and is left out. The brick is painted white and stays white.
- **Guessed:** all rooms.
- **Invented:** every experiment, and who watches whom.

## The house

- **What nobody else has:** the room with the two-way mirror, at the north end on the side away from the Quad. Two armchairs, and a long mirror. From behind one looks through it: three more armchairs in the dark, and a board on which somebody writes down what the visitor does.
- **The surprise:** the observers have a mirror on their other wall. Behind it is a narrow room with one chair, a lamp and a note: "They think they are the observers". Its door in the corridor says "Brooms".
- **Ground floor:** the hall with a mirror under "Know thyself"; a room built upside down; optical illusions; the children's laboratory; the table with the trolley, five on one track and one on the other; the office; the philosophers' library with a stove; the sleep laboratory; rats and pigeons; the couch; brains; memory; the waiting room. In the wing Plato's cave with fire, wall and shadows, a circle of twelve chairs, the common room with a line on the floor between the two departments, and the lecterns YES and NO.
- **Second floor, psychology:** the ink blot lecture, doctoral students, the archive of dreams, two therapists behind one screen, painting, the driving laboratory with the duck, a white room without echo, the wall of faces, a very long table for couples.
- **Third floor, philosophy:** the great seminar, a pessimist beside an optimist, forty clocks, unfinished books, the debating chamber, one who labels everything with a question mark, the logician, silence, the ship of Theseus twice, tea, the journal of questions, hammocks.
- A painted line runs down each corridor, red, blue or yellow, and on the walls stands a question now and then. Lamps on circuits `comal0` to `comal2`.

## Stairs: to be decided

The shell has none, so the two upper floors can be seen but not reached on foot. The philosophers use the stair hall to prove that there is no second floor.

`STAIRS = True` in `model.py` puts two double flights there. It needs four old tiles (`A.f1.23`, `A.f1.24`, `A.f2.23`, `A.f2.24`) to become strips. They keep name, number and size, but get an `outline`, so `places.test.ts` fails on exactly that until its record is made anew. Tested: up, down, along both corridors, and the flood fill reaches both floors.

## For missions

- `places.test.ts` proves that all 512 panels of before keep name, number, place, size, opening and strength; mission 16's lamps on the roof stand where they stood. New ones come after them: `in.*` partitions, `x.*` furniture. The note "exterior only" at the place "Quad porch" is part of that record; it is no longer true.
- `cuts` in `hero.json` are new: the surveyed hill stood up to 0.75 m above the ground floor at the south end. Outside, the ground sinks by 3 cm on average within 2 m of the wall, at most 0.9 m, at the south-west corner.
- The mirrors are windows like any other: shoot them and the secret is out.
- The build check says that 691 panels still stand with the ground storey gone. It takes away only what touches the ground, and here the partitions stand on the raised floor. `collapse.ts` takes them away as well, and then everything comes down.

## Files

`model.py` shell, then `rooms.py` (ground floor, corridors, stairs) and `upper.py`. Shared with the neighbours: `../quad-math/pieces.py`, `panes.py`, `collapse.ts`, `frozen.ts`. No outside source was used for the rooms.
