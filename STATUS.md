state: ready
step: student halls. **Lantana and Butler are ready to take in**, Sterry is being built (nothing of it to take yet)

## Take over
Lantana first or both together: Butler uses files in `dorm-lantana/`, and both use `landmark-joann/`, which is in `build` already.

- `tools/city/heroes/dorm-lantana/`, whole folder. `python3 tools/city/heroes/dorm-lantana/model.py`. Four floors, 64 open rooms of 179, lobby over two storeys, portico with clay screens, stair of 25 steps, flat roof, 165 lamps. 2,951 panels, 50,656 triangles outside, 116,308 inside, 167 far.
  Set `occupied`: the regiment's tree, pikes and shields 4.5 m high through both storeys of the lobby, the king's sun on top.
- `tools/city/heroes/dorm-butler/`, whole folder. `python3 tools/city/heroes/dorm-butler/model.py`. Three floors, 56 open rooms of 146, teal alcove, maroon wall, brick stair, 123 lamps. 2,463 panels, 46,911 outside, 92,099 inside, 132 far.
  Set `occupied`: the king's barber in the alcove. Everybody gets the same moustache, sixty hang ready on a board.
- Both `hero.json` have `cuts` (the hill goes out of the lowest storey) and `clear` (stairs, doors).
- `NOTES.md` in each folder: sure and guessed, doors, supports, which shared file does what.

## Tested
- `build` merged. Both models come out the same, byte for byte, when made twice.
- `quad-kit/walk.ts`, the game's own movement: Lantana 8 of 8 routes, Butler 9 of 9.
- `science-kit/flood.ts`: every named place reached in both (231,653 and 219,346 standing places). It opens all doors; in the game the outer doors under "Ways in" stand open, closed rooms have to be broken open.
- **Two ways into every open room:** each door of every open pair and every big bathroom was shut in turn on the staged building (78 doors in Lantana, 68 in Butler) and its room reached another way, all good.
  For this I used a script of my own. `flood.ts --ways` itself was run in full only on an earlier state of Lantana and called 55 rooms "one way"; part of that was real (10 cm between washbasins and bath door) and is fixed, the check was not repeated in full after that, because it takes 40 minutes here. My script closes the same circle of 0.95 m round a door as `flood.ts` does, but floods only round the pair.
  Dead ends on purpose: balconies behind the screens, flat roofs.
- Supports with single panels, rows and whole storeys: numbers in the notes. One panel takes at most 31 others with it in Lantana, 25 in Butler; all columns of a storey more than 120.
- Panes: blinds in off-white 52 %, nothing 48 %, curtains 0.2 %, with the shader's own rule.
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

## Needs from others
Nothing.

## Open
- `tests/sim/slabs.test.ts` fails in `build`, see above.
- Behind the doors of closed rooms there is next to nothing. If players break many of them, say so and I put beds in.
