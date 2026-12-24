state: ready
step: student halls. **Lantana, Butler and Sterry are ready to take in**, all three

## Take over
All three together, or Lantana first: Butler and Sterry use files in `dorm-lantana/`, and all use `landmark-joann/`, which is in `build` already. If you took Butler before: one inner door moved 40 cm since, away from a column.

- `tools/city/heroes/dorm-lantana/`, whole folder. `python3 tools/city/heroes/dorm-lantana/model.py`. Four floors, 64 open rooms of 179, lobby over two storeys, portico with clay screens, stair of 25 steps, flat roof, 165 lamps. 2,951 panels, 50,656 triangles outside, 116,308 inside, 167 far.
  Set `occupied`: the regiment's tree, pikes and shields 4.5 m high through both storeys of the lobby, the king's sun on top.
- `tools/city/heroes/dorm-butler/`, whole folder. `python3 tools/city/heroes/dorm-butler/model.py`. Three floors, 56 open rooms of 146, teal alcove, maroon wall, brick stair, 123 lamps. 2,463 panels, 46,911 outside, 92,099 inside, 132 far.
  Set `occupied`: the king's barber in the alcove. Everybody gets the same moustache, sixty hang ready on a board.
- `tools/city/heroes/dorm-sterry/`, whole folder. `python3 tools/city/heroes/dorm-sterry/model.py`. Four floors, 62 open rooms of 203, lobby over two storeys under white coffers, letters TXSL, curved orange bench, brick stair under the dark canopy, an iron stair from the roof of the block to the west roof, 196 lamps. 3,221 panels, 59,751 outside, 116,661 inside, 160 far.
  Set `occupied`: the king's bed, twenty layers of the hall's mattresses, three metres high, with a gangplank from the gallery and a cannon ball at the bottom.
- All three `hero.json` have `cuts` (the hill goes out of the lowest storey) and `clear` (stairs, doors).
- `NOTES.md` in each folder: sure and guessed, doors, supports, which shared file does what.

## Tested
- `build` merged. All three models come out the same, byte for byte, when made twice.
- `quad-kit/walk.ts`, the game's own movement: Lantana 8 of 8 routes, Butler 9 of 9, Sterry 14 of 14.
- `science-kit/flood.ts`: every named place reached in all three (231,653, 219,430 and 173,827 standing places). It opens all doors; in the game the outer doors under "Ways in" stand open, closed rooms have to be broken open.
- **Two ways into every open room:** each door of every open pair and every big bathroom was shut in turn on the staged building (78 doors in Lantana, 68 in Butler, 78 in Sterry) and its room reached another way, all good. That was a script of my own, which floods only round the pair.
  `flood.ts --ways` in full: Butler names only the two balconies and the roof (run before the one inner door was moved). Lantana names those and 43 rooms, but wrongly: each time it shuts a circle of 0.95 m round the *bath* door, and that circle also covers the lane beside it from the room's own door. I compared all 43, the door named is the bath door every time.
  Sterry: every room has two ways; it names only the flat roof of the east wing, which has the lobby stair and nothing else.
  Dead ends on purpose: the balconies behind the screens, the flat roofs of Lantana and Butler, the east roof of Sterry.
- Supports with single panels, rows and whole storeys: numbers in the notes. One panel takes at most 31 others with it in Lantana, 25 in Butler, 20 in Sterry; all columns of the lowest storey more than 130.
- Panes: blinds in off-white 52 %, nothing 48 %, curtains 0.2 %, with the shader's own rule.
- Ground: after the `cuts` it lies nowhere above a floor (every 30 cm, all three halls).
- Trees with the rule of `settle.mjs`: nothing stands on a stair or before a door, a few step aside by less than a metre.
- `npx tsc --noEmit` clean. `tests/sim`: 308 of 311 pass. The three that fail are all in `tests/sim/slabs.test.ts`; they fail in the same way in an untouched checkout of `origin/build` (ed2a0a7).
- No mission was played. I looked at the shapes in a plain viewer with flat colours, which says nothing about materials, light or trees.

## Pictures, please
10:00, clear, set `occupied` on. World metres.

| View | Camera | Target | Question |
|---|---|---|---|
| Lantana, long stair | -57.3, -29.2, 275.1 | -72.8, -23.5, 265.3 | Clay screens orange-red enough? Brick not yellow? |
| Lantana, lobby | -76.4, -24.9, 261.7 | -82.8, -25.0, 252.5 | The tree, the maroon desk: bright enough? |
| Lantana, corridor of level 2 | -114.4, -25.0, 271.1 | -144.1, -25.5, 275.4 | Too dark? |
| Lantana, west wing from the south | -120.9, -28.5, 296.4 | -103.9, -24.5, 273.8 | Does it stand well in the hill? |
| Butler, brick stair | -28.3, -30.8, 269.8 | -19.0, -27.6, 256.4 | Different enough from Lantana? |
| Butler, the barber | -17.6, -29.4, 248.7 | -17.8, -30.1, 240.5 | Teal, white tiles, can one read the board? |
| Butler, lobby from the door | -19.9, -29.4, 257.1 | -10.3, -30.2, 246.1 | |
| Butler, a packed room on level 3 | 13.7, -23.4, 250.4 | 15.4, -24.4, 246.8 | |
| Butler, roof of the block | -22.5, -15.6, 259.3 | -11.5, -22.2, 245.3 | |
| Sterry, brick stair and canopy | -95.3, -27.1, 293.7 | -100.1, -24.8, 314.6 | Grey enough? Do the arches read from here? |
| Sterry, letters, bench and bed from the door | -99.3, -24.6, 319.6 | -99.5, -24.3, 334.8 | The view one should remember |
| Sterry, hall from the gallery | -105.8, -21.6, 330.9 | -98.3, -23.3, 335.6 | Coffers too bright? |
| Sterry, pink bathroom on level 1 | -114.8, -27.5, 326.3 | -112.8, -28.4, 326.3 | |
| Sterry, lower court | -69.0, -27.3, 328.8 | -91.4, -23.3, 334.6 | Too plain? |
| Sterry, roofs | -110.5, -15.5, 321.7 | -97.2, -19.8, 336.4 | |

## Needs from others
Nothing.

## Open
- `tests/sim/slabs.test.ts` fails in `build`, see above.
- Behind the doors of closed rooms there is next to nothing. If players break many of them, say so and I put beds in.
