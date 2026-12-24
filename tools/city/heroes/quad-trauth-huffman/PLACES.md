# Trauth-Huffman Hall: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Trauth-Huffman

| Place | x | y | z | Note |
|---|---|---|---|---|
| Under the arch | -336.12 | -5.75 | 142.52 | 9 wide, 11 high; the road to town starts here |
| Forecourt | -338.24 | -4.35 | 128.18 | between the timber canopies |

## Trauth-Huffman, over the arch

| Place | x | y | z | Note |
|---|---|---|---|---|
| The count, middle of the room | -335.96 | 6.25 | 143.61 | no way in yet, see NOTES |
| Window to the Quad | -336.54 | 6.25 | 139.65 | signal lamp; looks north over the forecourt |
| Window to town | -332.31 | 6.25 | 146.41 | telescope; looks down the road |
| Bunks | -332.32 | 9.75 | 142.27 | up the stair in the waiting hall, through the thin wall into the drill hall, through the window |
| Behind the banners | -340.85 | 9.75 | 143.32 | twelve coats, twelve suitcases |

## Trauth-Huffman, ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| The long exam | -351.95 | -5.35 | 125.66 | break a window beside the forecourt to walk in |
| What you may not take in | -348.72 | -5.35 | 143.47 |  |
| Waiting hall | -359.21 | -5.35 | 138.15 |  |
| Advising | -323.5 | -5.35 | 133.48 | break a window beside the forecourt to walk in |
| Corridor of the advisers | -291.02 | -5.35 | 130.3 |  |

## Trauth-Huffman, stair in the west wing

| Place | x | y | z | Note |
|---|---|---|---|---|
| Stair, foot | -357.83 | -5.35 | 138.55 | in the waiting hall |
| Stair, first floor | -358.59 | -0.55 | 138.87 |  |
| Stair, second floor | -358.59 | 4.05 | 138.87 |  |
| Stair, head | -358.59 | 8.85 | 138.87 | the wall to the drill hall is drywall and falls to a few shots |
| Drill hall | -349.59 | 8.85 | 140.97 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`arch` 3, `trauth0` 16, `trauth1` 39, `trauth2` 14, `trauth3` 14, `trauth4` 12

## Confirmed and guessed

- **Confirmed:** outline, heights, red brick base, tan storeys, limestone link with the stepped arch and its motto, timber canopies, lantern tower. Testing center and advising are in the house.
- **Guessed:** window rhythm on the long sides, the vault's ribs, the tower's roof, every wall indoors.
- **Invented, December 2026:** all rooms, all names, numbers and notes. No outside source was used and nothing was copied.

## The house

`model.py` is the shell and has not changed. `rooms.py` fills it, after the last panel of the shell.

- **Over the arch, lower room (floor 12.2 m).** The army was told to hold the gate and not what to do with it, so it counts. **What nobody else has:** the two side walls are the tan brick of the neighbours, and they are covered with strokes in fives. WENT OUT, 1,430. CAME BACK, 305. A ledger and two clickers on the table, a signal lamp in the middle window to the Quad, a telescope in a window to town, sandbags under four windows, seven rifles and a broom.
- **Upper room (15.7 m).** Eight beds, cards, a fiddle. **The surprise** is behind the king's banners: twelve civilian coats with name cards, twelve packed suitcases, and seven of twelve white flags sewn.
- **Beside it (14.8 m).** West a drill hall with the steps of a waltz painted on the floor. East the mess: one mountain of potatoes.
- **Ground floor west, testing center.** The last exam still runs, the clock has no hands, and the invigilator has knitted a scarf from the high chair to the back of the hall. Then: what you may not take in (68 watches), the pencil sharpener, three piles of marking, a room for the nervous, the bank of questions, big print, the waiting hall.
- **Ground floor east, advising.** Five lines on the floor start together. Along the corridor of hands: hats, tutoring in pairs, gowns under flying caps, the jar, the plants, going abroad, excuses since 1903, a town of forms, hammocks, and the adviser who has been away for five minutes since 1987.
- **The storey under the hill, east end:** keys, signposts.
- **Light:** `arch` as before. New: `trauth0` over the arch, `trauth1` ground floor, `trauth2` to `trauth4` the storeys above.

## For soldiers

World places are in the table above. Good windows, in the building's axes: north x 15.2, 18.4, 21.6 at y 1.2, south the same at y 10.0, floors 12.2 and 15.7. The sills are 0.8 m above the floor, so a standing soldier sees and is seen.

## Ways, ground, trees

- **There is no stair and no door, as before.** The ground floor is entered through a broken window. The rooms over the arch can only be reached from the wings at 14.8 m through their windows, and nothing leads up to 14.8 m.
- For a stair somebody has to allow holes in floor pieces `W.f1`, `W.f2`, `W.f3` in the middle of the west wing, about x 38 to 44, y -8 to 4. The waiting hall there is kept free of heavy things for it.
- The hill stands up to 1.35 m over the ground floor along the forecourt. `cuts` in `hero.json` takes it away where whole ground cells lie indoors. What is left near the walls is under timber galleries at the height of the lawn, with steps.
- `clear` keeps trees off the forecourt, the arch and the road before it.

## Not dressed

The storeys at 5.4 and 10.0 m, and at 14.8 m away from the arch, have lamps in a rhythm, one long wall and something on every second sill. They are made to be seen from the road, not to be walked. The rest of the storey under the hill is earth.
