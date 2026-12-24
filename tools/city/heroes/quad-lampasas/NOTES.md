## Confirmed and guessed

- **Confirmed:** outline, roof and heights are surveyed. The plaza front follows the edge of one photo of Old Main. The other sides are guessed.
- **Invented, December 2026:** everything indoors. There is no photo of the inside. No outside source was used, nothing was copied, and books carry no titles.

## The house

Lampasas is the lost property of the whole campus, the last house before the hill. `model.py` is the shell and has not changed. `rooms.py` fills it.

- **What nobody else has:** the hall behind the seven arches. A counter, a shelf for each kind of lost thing between the arch axes, and a canoe that was found on the fourth floor of the library.
- **The surprise:** the corner under the roof that looks at Old Main. Somebody has watched its windows every night since the king came, has drawn them on brown paper, and has marked one lamp under the roof: STILL AWAKE.
- Whose rooms: the keeper and the cat, two menders, somebody who pairs gloves, the bears, the room where people describe what they lost, the strong room; above them the quilt of scarves, the orchestra without players, the watcher, the night porter, the sorting room, the tags, the kitchen; below, socks, things that need a truck, the stoker.
- **Light:** on the plaza floor a lamp stands in the axis of every arch, by turns over the counter and between the shelves. Circuits `lampasas0` (plaza floor and below) and `lampasas1` (upper floor).

## Ways

- The house has no door and no stair, as before. The seven plaza arches and the two side arches have glass down to the floor: break it and walk in. Hall, corridor and the five rooms behind it hang together from there. The room where people describe what they lost and the strong room lie in the west part, behind an outer wall of the shell: their way in is the long window in the room of the bears (y -3.3), glass down to the floor. The windows to the outside are 1.70 m high there, too low for a player of 1.75 m. `../old-main/wayin.ts` plays both ways.
- The upper floor and the floor below the plaza have no way in. They are seen through their windows. A stair would fit the tower at the back (block C, 3.7 x 10 m, windows made for it). It needs holes in `C.f1` and `C.f2` and an opening from C into A on each floor, so it changes the shell. Not done.
- The lowest floor (-2.0) has no windows and is empty.

## Hill, eave and trees

- `cuts` in `hero.json` takes the hill out of the rooms below the plaza. It only lowers grid points whose four cells lie wholly indoors, so the ground outdoors stays where it was (tested at 20,727 points). Where the hill still reaches in, boards stand in front of it.
- The south eave is open between the rafters and showed sky. Boards close it, drawn on the room side only.
- `clear` keeps trees off the seven arches and the corner that looks at Old Main.
