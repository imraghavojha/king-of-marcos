# Encino Hall (ENC): places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Lecture halls

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hall 101, front | -657.18 | 15.29 | 22.1 | 13 rows climb from here to the second floor |
| Hall 101, last row | -669.87 | 19.28 | 18.45 | the doors behind it open on the second floor |
| Under hall 101 | -667.45 | 15.29 | 18.91 | store below the upper rows, door on the back corridor |
| Hall 102, front | -668.4 | 15.29 | 36.76 | 13 rows climb from here to the second floor |
| Hall 102, last row | -681.1 | 19.28 | 33.1 | the doors behind it open on the second floor |
| Under hall 102 | -678.68 | 15.29 | 33.56 | store below the upper rows, door on the back corridor |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Map table | -656.62 | 15.29 | 38.78 | in the gallery behind the glass, radio beside it |
| Post in the lobby | -631.02 | 15.29 | 23.12 | sandbags facing the bus-loop doors |
| Post at the lawn doors | -648.41 | 15.29 | 60.94 |  |
| Gallery post, second floor | -654.65 | 19.59 | 33.24 | looks down on the court and the stair |
| Gallery post, third floor | -660.04 | 23.89 | 39.94 |  |
| Roof post over the bus loop | -618.95 | 28.19 | 31.36 | standard and sandbags |
| Roof post over the court | -646.09 | 28.19 | 56.93 |  |
| Roof post, north-west corner | -666.3 | 28.19 | -5.16 |  |

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Round court | -646.49 | 15.27 | 41.0 | the oak in the middle, the glass wall and its stair beside you |
| Steps from the court to the lawn | -631.45 | 14.79 | 55.74 |  |
| Ramp from the court to the lawn | -638.02 | 14.89 | 61.49 |  |
| Bus-loop landing | -627.73 | 15.27 | 18.84 | canopy with the name, ramp and front to the walk |
| Bicycle racks | -634.28 | 15.15 | 12.56 |  |
| Comanche door | -678.79 | 15.27 | 55.3 | toward McCoy |
| Service drive, upper door | -695.54 | 15.27 | 26.1 |  |
| Service drive, lower door | -675.16 | 15.27 | -0.49 |  |
| Lawn door | -646.45 | 15.27 | 63.32 |  |
| West end door | -622.39 | 15.27 | 39.81 |  |

## Ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lobby | -633.82 | 15.29 | 26.77 | information desk, sofas, vending machines |
| Glass gallery and the oak mural | -651.94 | 15.29 | 26.74 |  |
| Foot of the sweeping stair | -659.34 | 15.29 | 46.34 | one curve from the ground to the third floor |
| Lift lobby | -660.21 | 15.29 | 33.26 |  |
| The Acorn, coffee counter | -659.73 | 15.29 | 60.59 |  |
| Lockers by hall 101 | -657.96 | 15.29 | 12.56 |  |
| Back corridor | -675.35 | 15.29 | 20.15 | stores under both halls |
| Classroom 104 | -646.41 | 15.29 | 17.88 |  |

## Second floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Gallery | -655.59 | 19.59 | 31.51 |  |
| Back doors of the halls | -669.88 | 19.59 | 13.0 | you come out above the last row |
| Quiet study | -652.67 | 19.59 | 58.94 |  |

## Third floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Reading room | -661.16 | 23.89 | 19.05 | under nine roof domes |
| Graduate desks | -667.85 | 23.89 | 33.7 |  |
| Staff room | -662.12 | 23.89 | 59.76 |  |

## Outside, on the roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| Head of the back stair | -691.0 | 28.19 | 32.22 | the only way up here |
| Above the court | -656.13 | 28.19 | 37.14 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`court` 3, `encino0` 58, `encino1` 55, `encino2` 47, `gallery` 21, `lecture` 14, `occupied` 1, `stairs` 7, `walk` 21

# Encino Hall (`c21082`)

Classrooms and offices of three storeys between the bus loop and North Comanche Street, with a round bite out of the side that looks to
the lawn. Whoever sees one picture of it sees the bite: three storeys of glass on a curve, one stair climbing behind it, a paved round
court with an old oak in the middle.

`model.py` holds the shell, the floors, the sweeping stair and the walls between rooms; `rooms.py` the furniture, signs, lamps and the
occupation; `outside.py` the court, the ways in, the roof, the cuts and the cleared ground. Shared pieces are in `../west-kit/hill.py`.

## Documented
- Outline with 35 corners, eaves 13.3 m, highest point 13.9 m, flat roofs, the roof's red-brown colour (`data/geo/buildings.json`).
- The round bite: its corners lie on a circle of 15.45 m round (-24.3, 4.8). That circle is the court.
- The great oak near the middle of the circle (height 14.8 m) and the trees round it (`data/geo`). The bed is laid round it.
- About two dozen small white boxes on the roof, most of them over the middle (aerial picture). They are roof domes here.
- The name: *encino* is Spanish for live oak.

## Guessed
- Everything else. No photos: walls, windows, rooms, doors and numbers are what a campus building of this size and use has.
- Buff brick with a little pink (`#cfb395`, after McCoy next door) over a pale stone ground floor, red-brown brick under the upper windows, bronze frames, pale bands: the campus's own look.
- Two lecture halls of thirteen rows that climb from the ground floor to back doors on the second floor, with one runner up each aisle.
- The hall by the glass: bands of darker stone in the floor are the growth rings of the oak. They, the oak ribs and the bars of light overhead all run
  round or out from the middle of the court (`CX`, `CY` in `model.py`), so change them together.

## Ways through
- Bus loop, lobby, gallery, passage between the halls, service drive.
- Lawn, court, glass doors or the door in the round wall, lobby or gallery.
- Lawn door, back corridor, Comanche Street or the upper service door: the way to McCoy.
- Up: the sweeping stair (ground to third), two closed stairs, both lecture halls (ground to second). Only stair B goes on to the roof.
- `walks.json` holds twelve routes, all walked with the game's movement.

## Sets and lamps
- `occupied`: banners on the bus-loop front, the west end and the lawn end, sandbags at the doors and on the galleries, a map table and a
  radio behind the glass, crates, cots in 330, three roof posts with standards.
- Circuits: `encino0` to `encino2` by storey, `gallery`, `lecture`, `stairs`, `walk`, `court`, `occupied`.

## For whoever changes it
- Panes are single faces seen from outside, so from indoors one looks out. The leak test therefore lists every window; look only at spots
  that are not on a window.
- Everything between the glass and the lecture halls hangs in the outside mesh, because the court sees it before the rooms load.
- About 57,000 triangles outside without the set `occupied`, 19,000 in the set, 119,600 inside. The limit inside is 120,000: whatever comes in, something must go out.
- `clear` in hero.json keeps plants off the corner on Comanche Street, the bus-loop front, every door and the court. The great oak stands in a hole of the court's outline.
- Every west building runs `../west-kit/panes.py` over its finished model: windows show off-white blinds or nothing, never curtains. Glass that lies
  flat cannot go through it; use paint there. `../west-kit/panes.ts` counts what the shader draws. `../west-kit/hung.py` finds boards and posters that cover a door or a window.
- The stage counts 23 panels (seat counters, two glass rails) that stay when the whole ground storey is taken away.
