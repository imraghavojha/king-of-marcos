# Elliott Hall B (`c28581`) and the promenade

The upper of the twin halls of 1963: three storeys, twelve bays, open galleries that look down on Elliott C, teal doors and teal
spandrels (Elliott A has maroon doors and brown ones). Languages and study abroad on the ground floor, the help desk on the second.
The shell and the kinds of rooms are shared with A in `../west-kit/elliott.py`.

`model.py` says which room is where and draws what only B has; `outside.py` holds the walks, the light well, the roof and the occupation;
`promenade.py` holds the stepped promenade between this house and the student centre.

## Documented
- Outline 11.8 by 43.5 m, eaves 10.0 m, highest point 10.8 m, the red-brown roof (`data/geo/buildings.json`); a small box on the roof (aerial).
- Built in 1963, a hall of residence turned into offices (the brief).
- The promenade: its line, about 10 m wide, and its flights of steps are in `data/geo/roads.json`; angular beds with trees along it are on
  the aerial picture; the heights are the survey's.

## Guessed
- What every room is for, the bay, the galleries on this side, all fittings. No photos.
- The number of steps in each flight, the smooth strip beside them, the exact corners of the beds.
- The student centre's model has no notes. Its floor at the round lamp bed lies 4.06 m above our ground floor, and four of its round beds
  stand on the line of the promenade. The paving bends a little to the west so that at least 3 m stay free beside each of them, and ends
  in a level terrace flush with that floor.

## What nobody else has
- The study-abroad office: seven clocks, and a map of the world with a thread to every student who is away.
- The darkroom: blacked-out windows, a red lamp, baths, enlargers, prints on a line.
- The help desk: two rows of teal booths with headsets and a board that counts who waits.

## Ways through
- Two end doors and the corridor on every floor; the gallery on every floor, open to both stair halls; doors from the gallery.
- Thirteen steps from the gallery walk down to the terrace of Elliott C. Level walks at both ends without steps.
- Behind the house a paved light well, open at the north end.
- From the foot of the promenade a flight goes down to the south door.
- The promenade falls 5.6 m over 112 m: five flights, each with a smooth strip 3 m wide beside it that a car can take.
- `walks.json` holds eleven routes, all walked with the game's movement.

## Sets and lamps
- `occupied`: three banners on the upper gallery, sandbags on the walk, on two galleries and on the terrace, a command post in the north
  stair hall of the second floor, crates, two standards.
- Circuits: `elliottB0` to `elliottB2` by storey, `stairs`, `gallery`, `walk`, `promenade`, `darkroom` (red), `occupied`.

## For whoever changes it
- The upper floors hang on the outer walls alone, so the light walls between the rooms can all go without anything falling.
- The stage says the height is 13.2 m: that is the lamp at the top of the promenade, not the house.
- Trees inside the angular beds are not cleared. Change a bed and look whether its tree still stands in it.
- Every west building runs `../west-kit/panes.py` over its finished model: windows show off-white blinds or nothing, never curtains. Glass that lies
  flat cannot go through it; use paint there. `../west-kit/panes.ts` counts what the shader draws. `../west-kit/hung.py` finds boards and posters that cover a door or a window.
