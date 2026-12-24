# Live Oak Hall: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| Terrace, glass doors | 196.46 | -34.89 | -163.3 | from Peques Street, steps and ramp |
| Front doors | 186.52 | -34.89 | -160.75 | from the road |
| Stage B road door | 178.13 | -34.89 | -164.56 |  |
| Great door of stage A | 151.43 | -34.89 | -179.35 | 5 by 5 m, slid open |
| Yard, small door | 155.83 | -34.89 | -188.17 | to the passage |
| Shop roller door | 157.1 | -34.89 | -193.24 |  |
| Garden door | 174.63 | -34.89 | -189.83 | green room |
| Prop store door | 173.04 | -34.89 | -191.29 | from the garden walk |
| Screening room door | 194.59 | -34.89 | -187.21 | from the garden walk |
| Garden gate | 175.87 | -34.55 | -195.67 | steps through the low wall |
| Outside stair, foot | 175.44 | -34.89 | -188.03 | to the second floor and the roof |

## Ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lobby | 191.03 | -34.89 | -165.04 | two storeys of glass |
| Reception | 194.67 | -34.89 | -171.57 |  |
| Passage | 177.91 | -34.89 | -179.83 | lobby to shop |
| Costume room | 186.39 | -34.89 | -180.79 | the army took what fitted |
| Make-up | 180.53 | -34.89 | -182.26 |  |
| Green room | 174.62 | -34.89 | -186.41 |  |
| Screening room | 194.97 | -34.89 | -181.72 | 46 seats |
| Projection booth | 195.71 | -34.89 | -175.45 |  |
| Stage B, green corner | 181.96 | -34.89 | -171.88 |  |
| Stage A, camera side | 156.39 | -34.89 | -176.62 |  |
| Plywood hall | 162.98 | -34.89 | -177.66 | the king's hall of the student film |
| Behind the plywood hall | 173.3 | -34.89 | -173.87 | studs, braces, sandbags |
| Prop store | 169.02 | -34.89 | -191.95 | under the mezzanine |
| Scene shop | 161.97 | -34.89 | -193.11 |  |

## Second floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Gallery over the lobby | 192.1 | -30.59 | -172.12 |  |
| Editing passage | 194.97 | -30.59 | -181.72 | three suites and the machine room |
| Production office | 185.83 | -30.59 | -181.0 |  |
| Camera room | 180.96 | -30.59 | -183.38 | door to the outside stair |
| Sound | 176.18 | -30.59 | -182.62 |  |
| Story room | 173.79 | -30.59 | -185.34 |  |
| Prop attic | 166.17 | -30.59 | -190.35 | over the prop store |
| Catwalk, stage B | 185.62 | -30.59 | -174.78 |  |
| Bridge over the green corner | 179.99 | -30.59 | -171.77 |  |
| Catwalk, stage A | 165.97 | -30.59 | -182.2 |  |
| Bridge over the camera | 160.21 | -30.59 | -178.82 | looks into the plywood hall |
| Minstrels' gallery | 171.02 | -31.94 | -176.87 | in the film set |

## Roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| Roof over the stages | 175.36 | -25.94 | -173.09 |  |
| Roof, head of the stair | 189.47 | -25.94 | -180.16 |  |
| Roof over the shop | 168.38 | -25.94 | -188.56 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`cinema` 7, `editing` 6, `green` 2, `lobby` 10, `makeup` 4, `offices` 5, `outside` 8, `passage` 6, `set` 3, `shop` 10, `stage-a` 4, `stage-a-work` 2, `stage-b` 3, `stage-b-work` 2, `walk` 3, `wardrobe` 2, `wc` 1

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
