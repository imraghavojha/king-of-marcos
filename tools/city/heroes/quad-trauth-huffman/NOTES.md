## Confirmed and guessed

- **Confirmed:** outline, heights, red brick base, tan storeys, limestone link with the stepped arch and its motto, timber canopies, lantern tower. Testing center and advising are in the house.
- **Guessed:** window rhythm on the long sides, the vault's ribs, the tower's roof, every wall indoors.
- **Invented, December 2026:** all rooms, all names, numbers and notes. No outside source was used and nothing was copied.

## The house

`model.py` is the shell. `rooms.py` fills it, after the last panel of the shell, and cuts six floor pieces for the stair.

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

- There is no door to the outside, as before. The ground floor is entered through a broken window.
- **Stair in the west wing, since 24 December 2026.** From the waiting hall (0.6 m) by 5.4 and 10.0 to 14.8 m, two flights to a storey round a half landing. Each floor has a hall of its own, and each asks for less noise: QUIET, QUIETER, QUIETEST. On the first people sit who failed, and somebody fills the box of handkerchiefs. On the second stand the boots of the soldiers, because over the arch one goes in socks: eleven pairs for twelve soldiers. On the third a door is drawn on the wall.
- **From there to the arch:** the wall with the drawn door (`u2.w.6`) is drywall and falls to a few shots, like the glass elsewhere. Then the drill hall, then its window at y 8.0 into the bunks at 15.7 m. A real door in that wall would change a panel that was not allowed, so there is none.
- Cut for the stair, and listed in `cut.json`: one hole, x 38.5 to 41.7, y -8.2 to -3.0, through `W.f1.24`, `W.f1.31`, `W.f2.24`, `W.f2.31`, `W.f3.24`, `W.f3.31`.
- **The lower room over the arch, the count at 12.2 m, still has no way in.** The stair from the bunks is written (`downward` in `rooms.py`), tested in a private copy, and needs a hole in one floor piece, `U.f1.4`. To build it, move that entry from `asked` to `panels` in `cut.json`.
- `../old-main/wayin.ts` plays all these ways.
- The hill stands up to 1.35 m over the ground floor along the forecourt. `cuts` in `hero.json` takes it away where whole ground cells lie indoors. What is left near the walls is under timber galleries at the height of the lawn, with steps.
- `clear` keeps trees off the forecourt, the arch and the road before it.

## Not dressed

Apart from the halls round the stair, the storeys at 5.4 and 10.0 m, and at 14.8 m away from the arch, have lamps in a rhythm, one long wall and something on every second sill. They are made to be seen from the road, not to be walked. The rest of the storey under the hill is earth.
