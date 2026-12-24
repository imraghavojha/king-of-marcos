# Elliott Hall Building A: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Gallery walk | -492.28 | -0.46 | 113.0 | a sunken walk; the hill stands behind a wall to sit on |
| Steps to Elliott C | -507.76 | 1.31 | 116.17 | ten steps up to the patio |
| South end door | -473.93 | -0.46 | 110.38 |  |
| North end door | -513.13 | -0.46 | 134.46 |  |
| Gallery, second floor | -496.34 | 2.86 | 117.84 |  |
| Gallery, third floor | -496.34 | 6.16 | 117.84 | sees over Elliott C to the other gallery |

## Ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Corridor | -493.52 | -0.44 | 122.45 | from one end of the house to the other |
| Stair hall, south | -478.07 | -0.44 | 110.14 |  |
| Stair hall, north | -511.47 | -0.44 | 130.66 |  |
| Room of 1963 | -480.33 | -0.44 | 112.58 | a student's room as it was, behind a cord |
| Mail room | -484.38 | -0.44 | 114.01 |  |
| Laundry | -478.77 | -0.44 | 115.5 |  |
| Kitchen | -490.95 | -0.44 | 122.98 |  |

## Second floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Corridor, second floor | -493.52 | 2.86 | 122.45 |  |

## Third floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Corridor, third floor | -493.52 | 6.16 | 122.45 |  |
| Training room | -500.41 | 6.16 | 128.8 |  |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Command post | -512.0 | 2.86 | 130.75 | map table, radio |
| Post on the third gallery | -496.11 | 6.16 | 118.23 | over the yard |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`elliottA0` 24, `elliottA1` 24, `elliottA2` 24, `gallery` 18, `occupied` 1, `stairs` 6, `walk` 7

# Elliott Hall A (`c24629`)

A hall of residence of 1963, now offices: three storeys, twelve bays, an open gallery with steel railings and a row of maroon doors along
the side that looks up to Elliott C. The brown spandrels and the maroon doors tell it from its twin, Elliott B, which has teal ones.

The shell, the corridor, the stairs and the kinds of rooms are shared with B in `../west-kit/elliott.py` (and `fit.py`, `hill.py`).
`model.py` says which room is where and draws what only A has; `outside.py` holds the walks, the roof, the cuts and the occupation.

## Documented
- Outline 11.9 by 43.7 m, eaves 11.0 m, highest point 11.8 m, the red-brown roof (`data/geo/buildings.json`); a small box on the roof (aerial).
- Built in 1963 with B and C as one group; A and B were halls of residence and are offices now (the brief).

## Guessed
- The gallery side, the bay of 3.64 m, room numbers and what every room is for. No photos.
- The hill stands about a metre higher on the gallery side than on the other, so the gallery walk is sunk behind a low wall, and the end
  doors have steps. Both follow from the survey of the ground.

## What nobody else has
- Room 101, kept as in 1963: two iron beds with striped blankets, a record player, a lamp, one round rug, a cord across the front.
- The mail room with its wall of brass letterboxes, and the last laundry on the hill.

## Ways through
- Two end doors and the corridor between them on every floor; the gallery on every floor, open to both stair halls; a door from the
  gallery to every front room (some stand open).
- From the gallery walk: ten steps up to Elliott C, or level out at both ends (gentle ramps, no steps).
- `walks.json` holds seven routes, all walked with the game's movement. McCoy Hall's waste container stands 1 m from the foot of the north steps;
  the route from the north door goes round it to the east.

## Sets and lamps
- `occupied`: two banners on the upper gallery, sandbags on the walk and on both upper galleries, a command post with map and radio in the
  north stair hall of the second floor, crates, a standard.
- Circuits: `elliottA0` to `elliottA2` by storey, `stairs`, `gallery`, `walk`, `occupied`.

## For whoever changes it
- The upper floors hang on the outer walls alone, so the light walls between the rooms can all go without anything falling.
- Panes are single faces seen from outside, so the leak test lists every window. No other spots were found.
- Every west building runs `../west-kit/panes.py` over its finished model: windows show off-white blinds or nothing, never curtains. Glass that lies
  flat cannot go through it; use paint there. `../west-kit/panes.ts` counts what the shader draws. `../west-kit/hung.py` finds boards and posters that cover a door or a window.
