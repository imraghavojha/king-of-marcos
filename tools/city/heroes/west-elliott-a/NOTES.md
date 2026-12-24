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
