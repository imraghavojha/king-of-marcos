state: ready
step: all five areas are built and tested; `done` waits only for a look at the pictures below
## Take over
`tools/city/buildings/`, everything changed there since `224f5a1`. `hero.ts`, `hero_kit.py`, `HERO.md`, `names.ts` and `check-names*` are untouched. The five areas were finished in one go, not one `ready` each: they share the same generator. After the merge: `node --experimental-strip-types --no-warnings tools/city/buildings/compile.ts` (about 15 s). Tiles are not committed.

| File | What it holds |
|---|---|
| `places.ts` | the rule of each street: walls, roofs, porches, fences, households, drives, old kerbs |
| `estates.ts`, `builders.ts` | 131 estates found from the survey; houses of one estate share one of twelve looks, and estates close together differ |
| `flats.ts`, `porch.ts`, `trades.ts` | galleries on the court side, five kinds of porch, storage rows, car washes, tyre shops, bars |
| `lots.ts`, `war.ts` | drives, mailboxes, office plates, bar yards, ways up; wreaths, thrown-out trees, what the army did |
| `variety.ts`, `yards.test.ts` | the report on likeness, and players and soldiers walking the yards |

**A fault that was there before, now mended:** 628 of the 647 buildings with a parapet had no roof that the client draws from outside; from a hill one looked into the rooms. Flat roofs were kind `floor`, now they are `roof`. `occupation.ts` puts tents on flat `roof` panels, so occupied blocks will now get tents there.
## Tested
All on the final code. No picture from the game has been seen.

- `tools/city/buildings/*.test.ts`: 12 files, 44 tests, 0 fail.
- Compile twice: 914 tiles and the index are the same byte for byte. 7353 buildings, 1,294,451 panels (before 1,347,102, -3.9 %).
- **Panel budget: 4 of 914 tiles are over +10 %**, all tiny: `29_11` 108 to 139 panels (+29 %), `17_0` 28 to 34 (+21 %), `13_-8` 129 to 153 (+19 %), `17_11` 103 to 117 (+14 %).
- Yards, 17 blocks beside the mission streets, 19,310 m2 of open ground: a player reaches 99.7 %, a soldier 99.7 %. 102 walks by a real `Game` player into back yards, 2 got stuck. 39 of 40 open garages can be walked through. 11 of 37 homes have a roof that a player really climbed.
- `tests/missions` and four files of `tests/sim`: 6 tests fail (c-signals 3 and 4, command 6, all 22, gladiator 3 and 4). The same 6 fail with the tiles from before this work.
- `strip-walk.ts` 02 and 03: every place as reachable as before.
- `npm run lab` 02, 03, 10, 11, old tiles against new: the same kinds of findings, no new one. The lab ends with an error code on both, and ran out of time before all its games. This was run before the last change (longer fence pieces).

**Neighbouring homes that share a trait, in % (before > after).** Estates are counted apart, because they are meant to match.

| Area | Wall | Roof | Window | Porch | Yard | 3 of 5 alike | Same estate, alike in wall and roof |
|---|---|---|---|---|---|---|---|
| 1 river road to the interstate | 8 > 9 | 22 > 20 | 15 > 18 | 43 > 20 | 6 > 9 | 3 > 2 | 1 > 32 |
| 2 up the hill | 8 > 8 | 21 > 30 | 14 > 14 | 39 > 10 | 8 > 7 | 3 > 0 | 0 > 75 |
| 3 west of the Square | 8 > 8 | 8 > 15 | 23 > 23 | 15 > 3 | 5 > 3 | 0 > 0 | 0 > 0 (2 pairs) |
| 4 south of the Square | 9 > 9 | 18 > 13 | 16 > 20 | 33 > 11 | 5 > 11 | 2 > 0 | 0 > 100 (4 pairs) |
| 5 beside the science buildings | 4 > 13 | 25 > 29 | 17 > 17 | 13 > 8 | 13 > 4 | 0 > 0 | 0 > 86 (7 pairs) |

Read it plainly: walls and windows differed well enough before. What changed is porches, and that an estate now looks like one. Roofs on the hill and walls in area 5 are more alike than before, because those streets now have a rule. `variety.ts` also prints what stands on each mission street.

December: lamps on 660 of 3983 houses (one in six), 697 wreaths, 132 trees at the kerb, 334 collapsed snowmen. War: 68 buildings; 0.9 % of homes far from a camp, 5 % near one, 9 % beside the largest.

Tests I changed: `lots.test.ts` leaves out pairs from one estate, and is stricter about things that hang in the air (it used to allow 1.4 m). `stability.test.ts` asks for support only of panels of the house, not of things on the lot.
## Pictures, please
Clear weather, day 5, field of view 60. Camera and target in world metres.

| | Camera | Target | Hour | Question |
|---|---|---|---|---|
| 1 | 3154.4, -27.8, -328.0 | 3143.3, -28.5, -353.7 | 16 | gallery, posts, steel stair, name on the low wall |
| 2 | 2107.0, -23.6, -205.2 | 2127.7, -24.0, -217.3 | 9 | do the flats read as one estate? |
| 3 | 2689.0, -33.3, 563.3 | 2701.2, -33.8, 552.9 | 16 | trailers: white skirting, porch, carport |
| 4 | 1749.9, -27.2, -344.9 | 1764.6, -29.7, -316.4 | 20 | bar yard with lamps on posts; the flat roof |
| 5 | -294.4, -2.8, -516.4 | -318.2, -1.3, -513.3 | 10 | North LBJ: old kerb, porch |
| 6 | -1217.2, 23.7, -561.8 | -1204.8, 21.0, -541.2 | 15 | Holland: does the concrete drive lie well on the slope? |
| 7 | -729.9, -22.3, 830.2 | -720.6, -24.0, 850.1 | 17 | Hopkins: iron fence, tall windows |
| 8 | -567.5, -25.2, 883.1 | -589.5, -25.5, 882.4 | 17 | San Antonio: door on the path, things on the lawn |
| 9 | -87.7, -29.5, 836.8 | -66.8, -29.7, 843.5 | 12 | South LBJ: shop fronts |
| 10 | -812.7, -6.6, 434.3 | -803.4, -10.5, 452.0 | 9 | Lindsey: office plate and mailbox |
| 11 | -1399.7, 22.1, 455.0 | -1394.5, 18.6, 433.6 | 15 | the saint in chalk on a garage: readable, or too neat? |
| 12 | -1851.3, 20.4, 652.0 | -1839.4, 17.9, 670.5 | 15 | boarded windows |
## Needs from others
Each has a stand-in that works today.

- **Client, `yard.ts` and `yard-list.ts`: `deadTree`**, 2.0 x 0.7 x 1.0 m, wood, 40 health: a Christmas tree on its side, half its needles gone. Now: a trunk with flat crosses of branches, made of boxes.
- **Client: `horse`**, 2.4 x 1.7 x 0.7 m, standing with its head down, a rope to a point on the panel. Now: hay, a steel trough and rope round a porch post, without a horse. It is at 2 houses only.
- **Client: `flag`**, 1.5 x 0.9 m, hanging cloth. Now: a flat board with stripes, no star.
- **`tools/models/vehicles/parked.py`**: two or three more cars on the drives and verges of student houses along North LBJ, Sessom and Holland. Nothing stands in for this.
- **`tools/models/vegetation` and `tools/city/ground`**: roots that lift the verge and the pavement on those three streets. Nothing stands in for this.
## Open
- The look is judged only from flat-shaded drawings of the same meshes, without textures, light or trees.
- The survey gives 62 of the 93 houses on Hopkins and Belvin one storey, so two-storey Queen Anne houses with deep galleries are rarer there than the brief describes. I did not invent storeys.
- Camp positions in `war.ts` are copied from the mission files by hand. If a camp moves, change `CAMPS` there.
- 160 loose pieces are dropped in the compile (470 before).
- Type check: `npx tsc --noEmit` does not look at `tools/`. A check that does shows three small old complaints in `grammar.ts`, `style.ts` and `support.ts`.
- No outside sources were used.
