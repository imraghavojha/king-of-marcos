# Nueces Building: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Post on the north steps | -230.65 | -10.33 | 103.92 | sandbags, standards, two banners on the bay |

## Nueces, ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| West porch | -250.04 | -10.33 | 109.76 | main door |
| North terrace | -226.71 | -10.33 | 103.19 | above Bobcat Trail |
| East terrace | -207.78 | -10.33 | 116.38 | 2 to 3 m above the walk |
| Lobby | -233.76 | -10.33 | 112.31 | north door |
| Corridor | -226.61 | -10.33 | 118.92 |  |
| Testing lab | -219.91 | -10.33 | 124.47 | four rows of screened desks |
| Classroom 104 | -243.91 | -10.33 | 125.28 |  |
| Stair, foot | -215.15 | -10.33 | 132.1 |  |

## Nueces, second floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Corridor | -235.16 | -5.93 | 122.89 |  |
| Stair, head | -213.71 | -5.93 | 132.31 |  |
| Office, north | -227.89 | -5.93 | 116.87 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`nueces0` 33, `nueces1` 20, `occupied` 3, `walk` 3

## Confirmed and guessed

Confirmed: outline and heights (survey), the terrace round the north and east side with rails between brick piers, tiled porches at both north corners, the taller blank bay between them, paired windows, pilasters and downpipes of the west front (photos of October 2024). It holds the testing center since the campus police moved out in 2022.

Guessed: the east and south fronts, all rooms.

## Rooms, all guessed

Ground floor: lobby with phone lockers, queue ropes and a number board; ID check in the west hall; proctors' room with cameras; the lab with numbered screens and row letters; room 104; the stair hall. Upstairs: the vault of old tests, the writers of questions with their white wall, the press room, the director, cubicles, a meeting room, and the rooms the campus police left, with an evidence cage.

Dressed by `rooms.py` with the toolkit `landmark-commons/furnish.py`, called last in `model.py`: nothing that stood before moved or changed its name. `places.test.ts` holds that against `keep.json` (recorded before the dressing): places, panels, doors, both sides of every opening, light circuits, routes.

Walked with the game's own movement (`quad-kit/walk.ts`, routes in `walks.json`): north steps to the lobby, west door, terrace, lab, stair. The main north door and the west door stand open.

Set `occupied`: two banners on the bay, sandbags and standards at the north steps; in the lab the king holds an exam with one question, from a high chair, with a sealed box for the answers.
