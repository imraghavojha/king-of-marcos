# Tennis Center: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Tennis hall, north doors | 339.34 | -35.68 | -131.53 | from the car park |
| Tennis hall, entrance | 340.67 | -35.75 | -160.99 |  |
| Field side | 303.18 | -35.58 | -151.58 |  |
| Road side | 312.29 | -35.67 | -120.7 |  |
| Path to the courts | 320.28 | -35.29 | -178.75 |  |

## Hall

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lobby | 336.0 | -35.51 | -154.76 |  |
| Stringing | 329.94 | -35.51 | -156.4 |  |
| First aid | 323.32 | -35.51 | -160.7 |  |
| Weights | 316.55 | -35.51 | -162.22 |  |
| Room of machines | 339.63 | -35.51 | -151.15 |  |
| Indoor court one | 320.61 | -35.51 | -148.87 |  |
| Indoor court two | 321.28 | -35.51 | -130.9 | stand of three steps |
| Gallery | 330.48 | -32.23 | -158.57 | two stairs |
| Backhand Cafe | 341.6 | -32.23 | -153.55 |  |
| Office upstairs | 315.72 | -32.23 | -162.82 |  |
| North gallery | 339.92 | -32.23 | -141.58 |  |
| High walk | 320.95 | -30.03 | -139.89 | between the courts |

## Changing rooms

| Place | x | y | z | Note |
|---|---|---|---|---|
| Changing room north | 296.94 | -34.55 | -190.08 |  |
| Changing room south | 292.8 | -34.55 | -194.49 |  |
| Umpires' passage | 295.88 | -34.55 | -193.52 |  |

## Roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| Red roof | 294.71 | -31.38 | -191.13 | two stairs |

## Courts

| Place | x | y | z | Note |
|---|---|---|---|---|
| Court three | 340.71 | -33.53 | -201.61 |  |
| Court four | 330.53 | -33.53 | -189.39 |  |
| Court five | 312.74 | -33.53 | -224.9 |  |
| Court six, centre court | 302.56 | -33.53 | -212.68 |  |
| Court seven | 284.46 | -33.53 | -248.45 |  |
| Court eight | 274.29 | -33.53 | -236.24 |  |
| Court nine | 354.97 | -34.47 | -176.07 |  |
| Court ten | 267.91 | -35.01 | -212.01 | lowest |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`changing` 3, `courts` 8, `courts out` 11, `doors` 13, `fires` 3, `gallery` 4, `lobby` 2, `rooms` 3

# Tennis hall, changing rooms and eight courts (`c25480 c28277 c31488 c20962`)

The hall stands square to its own axes (x to Aquarena Springs Drive, y to the car park); the courts and the changing rooms lie askew to it
by 15 degrees and have frames of their own: `CF` (u along the short side of a court, v up the row) and `KZ`.

`model.py` hall, frames, floors with painted courts; `hall.py` rooms, gallery, high walk, nets, benches; `changing.py` the brick house with
the red roof; `courts.py` courts, fences, shelters, score, steps, paths, lamps, cuts; `army.py` the occupation and the places.

## Documented
- Four outlines, eaves, ridge, roof colours (pale gable, red flat roof, blue-grey shelters) and the ground (`data/geo`).
- From the aerial picture: place, number and direction of the eight courts, their pale surrounds, the dark cloth on the fences between
  them, the two terraces, the path from the car park past the shelters, the ridge running north to south.
- Purple courts, green screens, nets, a scoreboard and ball machines are the brief's.

## Guessed
- Everything inside. Two indoor courts of true size fit the outline exactly beside a strip of two storeys.
- The court surfaces are drawn to the real measures (23.77 by 10.97 m). Fence gates, steps and lamp posts were placed where the ground allows.
- `BOBCADS` is the name chosen in `content/names.ts`. The other words are plain ones.

## Ways through
- Hall: ten doors and gates on four sides. Up: two stairs in the strip, the long stair in the south, which leads to the high walk between the
  courts, from there to the north gallery and the cafe. Through the strip one goes along five rooms or beside the courts.
- Changing rooms: four doors, a passage right through, two steel stairs to the roof with a view of all courts.
- Courts: 23 gates; every enclosure has at least three. The bank in the west is held by a low wall one can climb over.
- `walks.json` holds fourteen routes.

## Standing and falling
- One lost post or wall brings down at most the tent standing on it. Rows that bring down the roof, the gallery or the high walk are in
  `falls.json`.

## Sets and lamps
- `occupied`: a tournament. Striped pavilions on two courts, straw men on indoor court one, butts on court eight, a judge's seat on the
  stand, swords in racks, a map in the lobby, beds on the gallery.
- Circuits: `courts lobby rooms gallery changing doors`, `courts out` for the masts and shelters, `fires`.

## Checks
- Walked, flooded, collapse and leaks as in STATUS.md. The flood test is limited to 14 m round the houses, so the three southern courts are
  proved by walks b1, b2, b4 and b5 only.
