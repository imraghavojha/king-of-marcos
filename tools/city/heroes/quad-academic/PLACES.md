# Academic Services Building South: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Post at the west entrance | -48.89 | -16.17 | 74.61 | sandbags, standards, banners on the bridge and the tower |

## Academic Services, ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| West entrance | -51.36 | -16.17 | 74.97 | from Bobcat Trail, under the outer bridge |
| Plaza, under the glass | -18.49 | -16.17 | 71.75 | open air, 46 x 12 |
| Plaza, east end | 7.32 | -16.17 | 68.53 | toward Edward Gary Street |
| Food hall | -16.63 | -16.17 | 84.61 | doors under both bridges |
| Food hall, behind the counter | -19.86 | -16.17 | 90.23 |  |
| Writing center | -16.25 | -16.17 | 59.2 | doors under both bridges |

## Academic Services, second floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Outer bridge | -41.11 | -11.92 | 72.48 |  |
| Bridge 1 | -8.0 | -11.92 | 70.23 |  |
| Bridge 2 | -26.31 | -11.92 | 72.87 |  |
| South corridor | -34.65 | -11.92 | 85.8 |  |
| North corridor | -18.6 | -11.92 | 63.98 |  |
| Classroom 210 | -19.52 | -11.92 | 92.61 |  |
| Classroom 220 | -34.37 | -11.92 | 94.75 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`academic1` 61, `academic2` 45, `occupied` 3, `walk` 5

## Confirmed and guessed

Confirmed: outline and every roof level (2017 laser survey), the open plaza between the halves, its sloping glass grid, the grey outer bridge, two inner bridges with doors below them, glass fronts between brick piers, the lift tower on the north wing, the free-standing concrete tower with its slot (photos of 2020 and 2024, and the 1977 dedication program). It was the first LBJ student center. The survey's building list knows neither the plaza nor the tower.

Guessed: the south and north fronts, the east door, where exactly the inner bridges stand, all rooms. The food hall and the writing center are real tenants, seen through the glass in 2020.

## Rooms, all guessed

South, ground floor: The Den with its counter, a games room from the days when this was the student center (two pool tables, three arcade machines, a jukebox), student services, a copy corner, lost and found, the hall behind the kitchen. North: the writing center, two talking cabins beside it, a store. South, second floor: a gallery along the glass, the student radio with its studio, advising, classrooms 210 and 220, a debate room. North, second floor: tutoring, a small show about 1977, a studio for video lectures.

Dressed by `rooms.py` with the toolkit `landmark-commons/furnish.py`, called last in `model.py`: nothing that stood before moved or changed its name. `places.test.ts` holds that against `keep.json` (recorded before the dressing): places, panels, doors, both sides of every opening, light circuits, routes.

Not enterable: the lower floor of the south half, the third and fourth floors, the north-west wing.

`check:` lines: the height is the lift tower's, 25 m, which the survey measures too but does not count as the ridge. Panels standing without the ground storey are the south half's upper floors, which also rest on the storey in the hill.

Walked with the game's own movement (`quad-kit/walk.ts`, routes in `walks.json`): plaza from end to end, food hall and writing center under both bridges, both stairs, both inner bridges, the outer bridge. The doors on these ways stand open; the others have to be shot.

Set `occupied`: sandbags, standards and banners on the bridge and the tower; the king's hounds sleep in The Den, scribes write his memoirs in the writing center, classroom 210 learns how to take a hill.
