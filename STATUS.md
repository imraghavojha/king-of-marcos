state: ready
step: round two, 1 of 4 is ready (the points from the pictures). Next: 2 the strip, 3 the industrial east, 4 the roofs
## Round two
`origin/build` is merged (`7597a30`).

### 1. The points from the pictures: ready
- **Picture 5, the white wall under the porch.** Every base higher than 0.85 m is closed with something now: laths or slats between brick piers, boards, field stone, vents, and on some a small door. This is on homes and flats all over town, not only on this house. The steps used to stop at five and ended in the air on steep ground; they now go down to the ground, in pale concrete with handrails. Cactus, planters, firewood or a bench stand before the base. New file `skirts.ts`.
- **Picture 9, empty shop fronts.** The client's glass is a painted room that nothing can stand behind, so the display stands within a hand of the pane. Seven kinds by trade: half curtains and a menu (79 shops), painted glass and signs in bars (21), figures in coats (11), goods on shelves (90), shelf backs with offers (55), blinds and a plant (114), brown paper and FOR LEASE (6). New file `shopfront.ts`.
- **Picture 4, the bar yard.** The yard lies between bar and street where there are 4.2 m, else beside the bar at the street end. The client draws distant lamps on one face only, and that face now looks at the street; each post also has a shaded lamp toward the street. 74 of the 92 bars and diners have a yard, the other 18 have no room.
- Also mended: coolers beside houses on a slope hung in the air.

Tested on the final code: 13 test files, 48 tests, 0 fail (`fronts.test.ts` is new and covers these three points). Compile twice, the same byte for byte. 1,300,250 panels (-3.5 % against the start). 5 of 914 tiles are over +10 %, all below 150 panels: `29_11` +29 %, `13_-8` +19 %, `17_0` +18 %, `12_-10` +14 %, `17_11` +14 %. I have seen it only as flat-shaded drawings, not in the game.

| | Camera | Target | Hour | Question |
|---|---|---|---|---|
| 13 | -294.4, -2.8, -516.4 | -318.2, -1.3, -513.3 | 10 | your picture 5 again: is the base good now? |
| 14 | -1137.4, -1.5, 563.3 | -1153.3, -0.1, 578.5 | 15 | the tallest base, 3 m: slats, piers, long steps |
| 15 | -87.7, -29.5, 836.8 | -66.8, -29.7, 843.5 | 12 | your picture 9 again: enough in the windows? Do things look as if they stand behind the glass? |
| 16 | -95.0, -29.0, 836.0 | -66.8, -29.7, 826.0 | 20 | the same shops in the evening: do the letters shine too much? |
| 17 | 1738.3, -27.7, -301.9 | 1764.6, -28.7, -316.4 | 20 | the Anchor yard from the street. Your picture 4 was taken from the back of the house |
## Round one
### Take over
`tools/city/buildings/`, everything changed there since `224f5a1`. `hero.ts`, `hero_kit.py`, `HERO.md`, `names.ts` and `check-names*` are untouched. The five areas were finished in one go, not one `ready` each: they share the same generator. After the merge: `node --experimental-strip-types --no-warnings tools/city/buildings/compile.ts` (about 15 s). Tiles are not committed.

| File | What it holds |
|---|---|
| `places.ts` | the rule of each street: walls, roofs, porches, fences, households, drives, old kerbs |
| `estates.ts`, `builders.ts` | 131 estates found from the survey; houses of one estate share one of twelve looks, and estates close together differ |
| `flats.ts`, `porch.ts`, `trades.ts` | galleries on the court side, five kinds of porch, storage rows, car washes, tyre shops, bars |
| `lots.ts`, `war.ts` | drives, mailboxes, office plates, bar yards, ways up; wreaths, thrown-out trees, what the army did |
| `variety.ts`, `yards.test.ts` | the report on likeness, and players and soldiers walking the yards |

**A fault that was there before, now mended:** 628 of the 647 buildings with a parapet had no roof that the client draws from outside; from a hill one looked into the rooms. Flat roofs were kind `floor`, now they are `roof`. `occupation.ts` puts tents on flat `roof` panels, so occupied blocks will now get tents there.
### Tested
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
### Pictures, please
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

- **Client, `material.ts`, `makeGlass`, the shop branch of `picture()`: a brighter shop with depth.** Goods hang only on the back wall at 6.5 m and are nearly black by day. Wished: a second layer of shelves at 2.2 m with gaps between them, `goods` about twice as bright, and by day a lit ceiling strip. Now: displays before the pane, see above.
- **Client, `parts.ts`, `signRows`: only 256 different words.** The list grows while a worker meshes and is never emptied, so after 256 different signs every further sign shows the last word. The town has about 680. I read this in the code and have not seen it happen. Wished: free the rows of tiles that were unloaded. I added only six new words.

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
