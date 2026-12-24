# Lampasas Building: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Lampasas

| Place | x | y | z | Note |
|---|---|---|---|---|
| Plaza side, under the arches | -50.63 | -0.82 | 5.1 | exterior only |

## Lampasas, plaza floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lost property, public side | -50.73 | -0.92 | 8.25 | behind the arches; the glass reaches the floor, break it to walk in |
| Lost property, between the shelves | -53.88 | -0.92 | 12.54 |  |
| Corridor of coats | -47.24 | -0.92 | 14.62 |  |
| The keeper | -57.6 | -0.92 | 21.26 |  |
| Umbrella and bicycle menders | -51.28 | -0.92 | 20.96 |  |
| Room of single gloves | -43.94 | -0.92 | 17.17 |  |
| The bears wait | -37.35 | -0.92 | 20.87 | glass arch to the next room |
| Where people describe it | -31.03 | -0.92 | 20.57 | window at eye level on the plaza side |
| Strong room | -31.56 | -0.92 | 25.29 |  |

## Lampasas, upper floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lost orchestra | -50.11 | 3.18 | 12.61 | up the stair in the corridor |
| The quilt | -57.54 | 3.18 | 13.27 |  |
| The watcher | -41.65 | 3.18 | 9.97 | telescope on Old Main |
| Upper corridor | -49.22 | 3.18 | 14.9 |  |
| Kitchen | -56.95 | 3.18 | 18.74 |  |

## Lampasas, stair in the tower

| Place | x | y | z | Note |
|---|---|---|---|---|
| Stair, head | -49.21 | -0.92 | 27.63 | through the menders' room |
| Stair, foot | -48.22 | -4.52 | 34.46 |  |
| Things that need a truck | -49.83 | -4.52 | 23.28 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`lampasas0` 31, `lampasas1` 16

## Confirmed and guessed

- **Confirmed:** outline, roof and heights are surveyed. The plaza front follows the edge of one photo of Old Main. The other sides are guessed.
- **Invented, December 2026:** everything indoors. There is no photo of the inside. No outside source was used, nothing was copied, and books carry no titles.

## The house

Lampasas is the lost property of the whole campus, the last house before the hill. `model.py` is the shell. `rooms.py` fills it and cuts three floor pieces and two inner walls for the two stairs.

- **What nobody else has:** the hall behind the seven arches. A counter, a shelf for each kind of lost thing between the arch axes, and a canoe that was found on the fourth floor of the library.
- **The surprise:** the corner under the roof that looks at Old Main. Somebody has watched its windows every night since the king came, has drawn them on brown paper, and has marked one lamp under the roof: STILL AWAKE.
- Whose rooms: the keeper and the cat, two menders, somebody who pairs gloves, the bears, the room where people describe what they lost, the strong room; above them the quilt of scarves, the orchestra without players, the watcher, the night porter, the sorting room, the tags, the kitchen; below, socks, things that need a truck, the stoker.
- **Light:** on the plaza floor a lamp stands in the axis of every arch, by turns over the counter and between the shelves. Circuits `lampasas0` (plaza floor and below) and `lampasas1` (upper floor).

## Ways

- The house has no door, as before. The seven plaza arches and the two side arches have glass down to the floor: break it and walk in. Hall, corridor and the five rooms behind it hang together from there. The room where people describe what they lost and the strong room lie in the west part, behind an outer wall of the shell: their way in is the long window in the room of the bears (y -3.3), glass down to the floor. The windows to the outside are 1.70 m high there, too low for a player of 1.75 m.
- **Stair in the tower at the back (block C), since 24 December 2026.** From the menders' room through a door into the tower, 21 steps down to 1.6 m, through a second door to the things that need a truck. The two rooms beside that one have no door to it, as before. The stair was handed in and carries a tag. Beside it hang five stopped clocks, each as deep as the steps are there.
- Cut for it, and listed in `cut.json`: a hole in `C.f2.0` and `C.f2.1`; `A.e0.1.3` and `A.e0.2.3` end beside their window, and the rest of each wall is a new piece with the door in it. `C.f1` was allowed too and stayed whole, because nothing is below it. Twelve neighbours would have leaned on other panels after the cut; `carried` in `cut.json` holds them to the old ones.
- **Stair to the upper floor, since 24 December 2026.** In the corridor of coats, along the north wall: 24 steps from 5.2 to 9.3 m, to the portraits, the orchestra, the quilt, the watcher and the kitchen. Cut for it: one hole, x 0.2 to 3.4, y -8.2 to -7.0, in `A.f3.8`. Four neighbours are held to their old carriers in `cut.json`. An earlier note here said that holes in block C were enough. That was wrong: its roof is at 10.0 m.
- `../old-main/wayin.ts` plays all these ways.
- The lowest floor (-2.0) has no windows and is empty.

## Hill, eave and trees

- `cuts` in `hero.json` takes the hill out of the rooms below the plaza. It only lowers grid points whose four cells lie wholly indoors, so the ground outdoors stays where it was (tested at 20,727 points). Where the hill still reaches in, boards stand in front of it.
- The south eave is open between the rafters and showed sky. Boards close it, drawn on the room side only.
- `clear` keeps trees off the seven arches and the corner that looks at Old Main.
