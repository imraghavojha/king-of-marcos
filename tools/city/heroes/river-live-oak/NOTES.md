# Live Oak Hall (`c227228`)

The film studios of 2022 between East Sessom Drive and the garden behind it: a long dark metal box on a base of buff brick, a glass corner
two storeys high for the lobby, and a yard with one great red sliding door. The sign reads LIVE OAT HALL.

Inside, two sound stages lie side by side under black steel frames. In stage A stands the king's hall of a student film, "Oak King": from
the front stone, shields, a throne and a laid table, from behind plywood, studs, braces and sandbags with notes in marker pen. Whoever comes
in from the great door sees a hall; whoever comes in from stage B sees at once who built it. The army found the costumes here.

`model.py` holds the shell, floors, frames and thick walls; `rooms.py` every room but the stages; `stages.py` the stages, catwalks, the
plywood hall and the green corner; `film.py` lamps, cameras, costumes and posters; `outside.py` terraces, yard, garden court, roof;
`army.py` the occupation, the places and the cuts. Shared pieces: `../river-kit/works.py`, which stands on `../west-kit/hill.py`.

## Documented
- Outline, height 9.5 to 9.8 m, flat roof and its pale red-brown colour, the lie of the ground (`data/geo`). It opened in 2022 as a building
  for film and television. The box, the dark panels over buff brick, the 5 by 5 m door and the glass corner are the brief's.
- Pale paving on the east side, the service drive on the west side, a garden with gravel beds in the notch (aerial picture).

## Guessed
- Everything indoors, all doors but the great one, where the windows sit, the outside stair, the six air handlers and their row.
- The survey says three storeys. Two fit under 9.5 m with stages; the third is taken to be the catwalks.
- All films, posters, sheets and shop names are invented.

## Ways through
- In: glass doors on the terrace (steps and ramp) and on the road, stage B from the road, the great door, a small door and the shop's
  roller door in the yard, green room, prop store and screening room from the garden. The other road door is shut.
- Up: the lobby stair, the closed stair in the north wing, the steel stair in the garden (second floor, then roof), the wooden stair behind
  the plywood hall (to its gallery only). The attic over the prop store is reached from the upper passage.
- Across the ground floor: through the stages, or through the passage beside them. Across the second floor: the rooms' passage, or the
  catwalks. Catwalks, two bridges and the gallery look down on both stages.
- `walks.json` holds eleven routes. Three places have one door on purpose or for want of room: the projection booth, the editing suites,
  and the costume room, whose second door (to make-up) is tight between the rails.

## Standing and falling
- The roof over the stages hangs on eight steel frames, named in `stages`. One post lost changes nothing, two side by side bring down a bay,
  a whole row brings down the roof. The lobby gallery stands on three posts, the prop attic on five. `falls.json`, `river-kit/fall.ts`.

## Sets and lamps
- `occupied`: banners on three sides, standards, sandbags on the terrace, in the yard and in the garden, crates, map table and radio in front
  of the plywood hall, cots on the green floor and in stage B, heaps of costumes in the passage, two watch posts on the roof.
- Circuits: `lobby`, `passage` and one per room, `stage-a`, `stage-b`, `set` (candles and hearth), `outside`, `walk`.

## Checks
- Height is reported as 10.9 m against 9.8 m: that is the railing at the head of the roof stair.
- Eleven pieces keep standing without the ground storey: stairs that stand on the ground themselves and their rails, and the lorry.
