state: done
step: the halls of the library in mission 12 are furnished, floors 1 to 7 and the stairs, and tested against every way

## Take over
- New: `src/client/stage/missions/12-rooms.ts`. In `12.ts` two lines: the import and `rooms(f);`.
- New: `tests/missions/rooms-12.test.ts` (10 tests), `rooms-12.ways.ts` and `.json` (the ways of nine games), `rooms-12.solids.ts` and `.json` (the list for the author).
- 2822 things of 71 kinds, everything instanced, no new light, no shadow thrown. Each floor has its reason:
  1. what may burn: shelves sawn up, covers torn off, the pages tied and kept; the machines stand behind tables like prisoners
  2. the gate: whatever comes in is counted in rows of ten; the kitchen where the copiers were; the way to the street blocked with desks and shelves
  3. the sorting by tongue, each heap with its sign in chalk; the maps in a room of their own
  4. the school: benches before a board, two copies on every desk, beds for the shift that writes at night
  5. the old books: no flame, no loose paper on the floor, cords from shelf to shelf for the one who does not see
  6. beds, bowls, and pages hung up to dry; everybody has got up and gone to write
  7. what is finished, in rows along the walls, and more desks than there are writers
- The stairs from 2 to 7: on the landings the number of the floor, an arrow, strokes, papers. On floor 1 the stair rooms have no wall there, so it has none.
- In fourteen places a few papers move in the draught.
- All lamps are cold, on purpose: in this mission a light is a man (`12.ts`).

## Tested
- `rooms-12.test.ts`, 10 of 10. The ways are from quiet, control and pair, seeds 1 to 3. Players keep 0.42 m from everything that is not flat, the army 0.24 m. Also clear: the fire (where one stands, is led, what falls, the hole) and the ten situations.
- Eight of the nine games reached `complete`. **Pair, seed 1, ended in the fire at 501 s and did not.** Its way up to there is in the test. The games were played before the furniture, which is only drawn and cannot change them.
- "The army" means wherever somebody was in at least two of the nine games. 146 of the 2822 things lie where somebody has strayed in a single game; there a man can walk through a heap.
- Cost, counted from 2397 places where somebody has stood: at most 35 draw calls and 69,370 triangles on the large machine, 33 and 41,844 on the small laptop. On the processor 0.06 ms in a frame that sorts anew (after each metre), 0.01 ms in the others, here in Node.
- **Not shown: the half millisecond on the small laptop.** There is no graphics chip here. No picture has been seen either.
- Green as well: `quiet-floor`, `quiet-hours`, `life-12`, `things`. Type check: nothing in these files.
- **Red, and just as red without the furniture (commit ef8c538, build 5a86579 merged):** `fire-12.test.ts` no. 4 (blind man killed: the player is not on floor 4 at the end) and `stage.test.ts` no. 39 (line cancellation: one child stays after the reset). 13 tests of `stage.test.ts` were skipped here. I repaired neither.

## Pictures, please
Metres of the house (x east, z south); `outside()` in `rooms-12.ways.ts` turns them into those of the city.
1. Floor 7, x 0, z 19, looking north: the dearest view. With the time of the graphics chip on the small laptop, with and without `rooms(f);`. This one decides the budget.
2. Floor 2, x -11, z -23, looking west: the kitchen, and the most draw calls on the small laptop.
3. Floor 1, x -3, z 12, looking north: was the barest hall.
4. Floor 5, x 12, z -10, looking west: are the cords seen, and is it still calm?
5. The south stair, landing of floor 4: can the chalk be read on concrete?

## Needs from others
For the author of mission 12:
- Everything is drawn only: one walks through it. What a body would bump into is in `tests/missions/rooms-12.solids.json`: 346 boxes, floor by floor, with `center`, `half` and `yaw` as a `Panel` or `Furniture` has them, in metres of the city. If only a few: `tableUp`, `tangle`, `shelfStands`, `counter`. Please play the nine games again afterwards.
- Several brothers had candles at the height of a table with no table under them. Where there was room they now have a desk. Seven still have none, because people walk there: floor 2 (-12.85, -22.3), floor 4 (4.5, -30.8) and (12.2, -21.6), floor 7 (-3.6, -35.8), (2.3, -34.5), (2.4, -27.9) and (-9, -33.5).
- If ways, brothers or the fire change: `node --experimental-strip-types tests/missions/rooms-12.ways.ts` (about ten minutes), then the test. The file does not notice by itself.

For whoever has the stage: `rooms` hangs on one ordinary thing and finds the scene through `globalThis.__game`. A hook in the score that takes an object of one's own would be cleaner. Not urgent.

## Open
- The tests show that nothing stands in a way and what is drawn. They cannot show that it's fun, nor that it looks like people live there.
- About 1270 of the things were placed by a tool along walls and in empty corners, after rules for each floor. If a picture shows a spot that looks strewn, name floor and place: they are single numbers in `ABOUT` and `HUNG`.
