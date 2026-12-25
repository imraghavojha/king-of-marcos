next, 0 of 5 missions (53d2176c, `next-downs-b.md`). Looks bad: nothing so far.
state: ready
The wall of mission 16, dacea312: tests green (23 and 41), 12 of 12 games finished. Ladders 2 and 3 CANNOT be shoved over: the opening's fires burn the wall-walk away at 1:00, before anybody can. Enemy near 64 % alone and 64 % with four (goal 60), attacked 5 % and 7 % (goal 8 to 20: too little), health a minute 27, downs in 10 minutes 2.3 alone and 1.5 with four (goal 2 to 4.5). Before (12bb555c): near 34 % and 18 %, health 16. Who stands still: alone 3 to 14 downs, 2 of 8 not through after 14 minutes, mostly by the crossbow of the `pavise`; with four 6 to 8 together, no trouble. `m16-wall.md`
step: the numbers for the second build, 53d2176c.
Mission 16 on 352bcf3e: finished 36 of 36 (de81cabf 14 of 14), standstills 0, falls 0 (de81cabf 0 and 0). The blocked places at (-137, -9, 2) and (-373 to -357, -4, 46) are new stone sides of stairs; nobody hangs there and every way goes round them. New, small: two soldiers in one place, wall (-260, -10, 39) and quad (-320, -4, 4). `ground-16.txt`
Mission 10 on 352bcf3e: finished 41 of 43 (de81cabf 19 of 21), standstills 0 (de81cabf 0), nobody hangs or falls. Only the two strangers find no way: (-191, -28, 749), (-188, -25, 686), (-170, -25, 696), (-208, -16, 656), all four the same on de81cabf; and, later than was played there, (-149, -26, 668), (-182, -25, 681), (-138, -28, 747), (-220, -25, 704). No films in it. `ground-10.txt`
Mission 13 on 352bcf3e: finished 36 of 43 (all but the seven big-moment players, who did not finish on de81cabf either: there 14 of 21), standstills 0 (de81cabf 0), nobody hangs or falls. Strangers find no way at (-399, 0, -27) rain and (-598, 13, -49) tower. The big moments end the same way on the old ground. No films in it. `ground-13.txt`
Tests on 68b1e00a (branch trial): all 45 files have run, 921 tests, 906 passed, 15 failed. NEW: none; all 15 are red on build and on de81cabf with the same words, and again in a second run. Three that were red on de81cabf are green, but one of them, fire-12:54, only by luck: in mission 12's fire he still ends below floor four in 3 of 8 seeds, as before. `tests-68b1e00a.txt`
Before that: my whole share of the tests on de81cabf (the candidate for the trial build): done, with reasons and a second run (the same 18 red), in `tests-de81cabf.txt`.
34 files a to l: 745 tests, 727 passed, 18 failed; eleven files of tests/sim: 175 tests, all passed. Of the 18 red ones 16 are old (red on build too). The other two: dine-in:661 is the test's fault (its runner
stands at a wall; the bowl itself spills after 6.0 m again), fire-12:54 is an old fault of the game (3 of 8 seeds here and on build). Nothing new since 558fd3ea, 13 gone.
2f6ebf13 left out, it was replaced. Before: `tests-558fd3ea.txt`, finished with reasons and a second run. Nothing repaired.
My buildings are as before: all four of the third brief are ready for build (`dorm-chautauqua`, `dorm-college-inn`, `west-central-plant`, `west-housing-office`); waiting for pictures.
## Take over
- **`cloud/encino-tests`** (622c4840, one commit on 544f4c44, only files in tests/missions): the tests that expected the old walk. All pass with both walks. Each was also run against a
  game broken on purpose, and fails there.
  - `life-04`, the candle: he runs until he has 95 % of his full sprint (1.2 s now), however long that takes. It fails if the candle stays lit or if reading takes no longer in the dark.
  - `home-court`, the student: her way is measured (36 m in 11.5 s), she has to run it, lean for the 12 s of LEANS, and zero has to come before the clock (70.1 s, without her 80).
    The old limit of 68 s is gone and not moved. It fails if she walks, if her leaning counts for less, or if she stays up there.
  - `life-11`, the light: what he gains is counted over the whole four seconds, with the blows given back. A blow of 25 put into the same tick breaks the old test and not this one.
  - `life-01`, the lamp: nothing to do. The merged build already waits for up to 120 s there; it passes.
  - Not touched, because you did not name it: `life-11:389`, the kite, looks at one tick in the same way and can trip over the same blow.
- **For the author of `06-home-court/roof.ts`** (`home-court:848`; nothing changed there). Where the files stop after 26 s and take the pose `guard`, I would also set `army.calm` to 1 for the
  men of that file, so that they look at whoever stands there and do not get up; running past them twice, a shot or a blow still wakes them, because `join` and a wound clear it again.
  Tried in a throwaway copy: standing still for 40 s he is noticed at 0 of 10 places instead of 8, and `home-court:848` passes with all other tests of that scene.
- `tools/city/heroes/west-housing-office`: the Housing Office (c34856). New. It needs the newest `west-kit`.
- **Take everything of mine again.** Build (2f74582) holds older versions of my files: no central plant, no housing office, both halls with invisible stair landings, and the `hero.json`
  of the first seven without the cuts that keep the hill out of the rooms. I compared every file: each one that differs in build is an earlier version from this branch, nobody else
  has edited them. This branch has build merged; where both had a file of mine I kept the newer one.
- `tools/city/heroes/west-elliott-c`: new `model.py`. Two open floor edges are closed, see "Tested".
- `tools/city/heroes/west-central-plant`: the central plant with its fuel house (c26880, c31895). It needs the newest `west-kit`, which has a new file, `works.py`.
- **Take `dorm-chautauqua`, `dorm-college-inn` and `west-kit/dorm.py` again**: their stairs' half landings were invisible, see "Tested".
- `tools/city/heroes/dorm-college-inn`: the College Inn (c20975). It needs the newest `west-kit`. **Before you build**: `dorm-kit/exteriors.mjs` writes a `model.glb` into this
  folder too and would overwrite it, see "Needs from others".
- **All nine again, for the ground only**: `west-kit/hill.py` now cuts the hill where it came up through a floor, and writes the cuts to every `hero.json`. The models of the first
  seven and of Chautauqua are the same to the byte. The ground index must be built again from the new `hero.json` files.
- `tools/city/heroes/dorm-chautauqua`: Chautauqua and Gaillardia Halls (c29639). It needs `tools/city/heroes/west-kit`, which has a new file, `dorm.py`, and three new checks.
  **Before you build**: `dorm-kit/exteriors.mjs` still writes a `model.glb` into this folder and would overwrite it, see "Needs from others".
- `tools/city/heroes/west-encino`: Encino Hall (c21082). It needs `tools/city/heroes/west-kit` (shared pieces).
- `tools/city/heroes/west-elliott-a`: Elliott Hall A (c24629). It needs `west-kit` too.
- `tools/city/heroes/west-elliott-b`: Elliott Hall B (c28581) and the stepped promenade beside the student centre. It needs `west-kit` too.
- `tools/city/heroes/west-elliott-c`: Elliott Hall C (c38358), the common house. It needs `west-kit` too.
- `tools/city/heroes/west-tank`: the water tank of Jackson Hall (c28036). It needs `west-kit` too.
- `tools/city/heroes/west-pumps`: Jackson's fire pump house, wells and plant with the yard between them (c61292, c21935, c30679). It needs `west-kit` too.
- `tools/city/heroes/west-parking-office`: Parking Services (c64500). It needs `west-kit` too.
## Tested
- `west-housing-office`: 1,882 panels; 39,646 triangles outside and 118,187 inside with the set `occupied`, 31,630 and 116,313 without it; far 143. The same files come out
  twice. 12 of 12 routes walked: corner door to court and counter, both stairs, both catwalks, the roof, the terrace, the little tower down to the mattress hall, roller door,
  yard door, all rooms on the ring of each floor, round the house. All 50 places reached; one way in only for the model room, class, parcels, inspectors, meeting room, lounge,
  files, the head of repairs, board room, drivers, and the roof (east stair). Things on walls over doors or windows: 0 of 76. Cloth in windows: 0 %.
  Earth: one spot is left, 0.36 m, in the closed tip under the corner door, behind a block wall where nobody comes. Outdoors 6 m2 beside the paving at the street door
  of the little tower and at the outer stair sink by up to 0.37 m, as a dip in the grass.
  The stage notes a height of 17.0 m against 15.6 m in the survey: the lantern and the stair head, both guessed. "52 panels still stand with the ground storey gone": the corner,
  the tower's landing and walls at the street, which rest in part on the ground there.
- `west-elliott-c`: the slit over the green wall was the raw edge of the upper floor, and the same edge was open round the north stair. Both closed, looked at; 10 triangles more.
- After merging build, all eleven staged together: 114 of 114 routes, earth above floors 0 but for the spot above. Simulation tests 319 of 319 (the three in `slabs.test.ts` pass
  now). `npx tsc --noEmit` has one error that comes with build: `tests/missions/c-pilot.ts` line 5 imports `soundSources`, which `12-quiet-floor/places.ts` does not export.
  Not run: the stage, mission and load tests. The office was judged in a plain viewer only, not in the game.
- `west-central-plant`: 2,052 panels; 51,432 triangles outside and 114,616 inside with the set `occupied`, about 38,600 and 112,400 without it; far 150. The same file comes
  out twice. 13 of 13 routes walked: street to catwalks, the front stair from tunnel to roof, the steel stair in the yard, ramp and both tunnels, through the dry cooling
  tower to the roof, round the house, the fuel house. All 53 places reached; one way in only for the chief's room, washroom, computers, switch room, showers, loft, lookout
  and the barred tunnel. Earth above floors: 0. Things on walls over doors or windows: 0 of 29. Cloth in windows: 0 %.
  With all ten buildings of the hill staged together: 102 of 102 routes, 0 floors under earth.
  The stage notes "35 panels still stand with the ground storey gone": first-floor walls at the street, which rest in part on the paving there.
  Not run again: simulation tests (nothing in `src` or `tests` changed). Judged in a plain viewer only, not in the game.
- **Fault found and mended in both halls (College Inn, Chautauqua): take both again.** The half landings of their inner stairs had no picture: one stood on them and saw
  nothing. A comment in `west-kit/dorm.py` had swallowed the line that draws them. Walks could not show it, since the panels were there. All landings are drawn now (looked at
  in both halls), 144 triangles more in Chautauqua, 120 in College Inn; panels and routes are unchanged.
- `dorm-college-inn`: 3,612 panels; 54,042 triangles outside and 100,534 inside with the set `occupied`, 40,654 and 99,128 without it; far 218. The same file comes out twice.
  15 of 15 routes walked, with Chautauqua and the seven others staged beside it: the balcony stair from the street to the roof, the one at the back, both inner stairs
  from the basement to the roof, the basement from end to end, round the house. All 60 places reached; one way in only for an office, room 401 and the lounges.
  Posters over doors or windows: 0 of 141. Cloth in windows: 0 %. Types clean. Simulation tests not run again: nothing in `src` or `tests` changed.
  The stage notes "14 panels still stand with the ground storey gone": the bay over the sunken entrance, which rests in part on the roof of the sign.
- **The hill inside the houses.** The game's ground is a grid of 2 m and a cut lowers its corners only, so earth sloped up to 2.8 m into rooms whose cut ended at the wall. New check
  `west-kit/earth.ts <slugs>`: before, earth stood above floors in all of my buildings: 0.88 m in a room of Parking Services, 0.46 m on Elliott C's terrace, 0.32 m on a
  stair of Elliott A, a few centimetres in Encino. Now 0 floors in all nine, and all 89 routes walk as before. **Other builders' cellars may have the same fault**; the check
  runs on any staged hero with a `hero.json`.
- `dorm-chautauqua`: 5,345 panels; 70,411 triangles outside and 120,853 inside with the set `occupied`, 58,467 and 119,627 without it; far 562. The same
  files come out twice. It stages, alone: its neighbours are still shells. 16 of 16 routes walked, among them both roofs, all four stairs and one pair of
  rooms with its shared bath in every wing. All 70 places reached; one way in only for the laundries, the tower rooms and the roofs. Posters over doors or
  windows: 0 of 214. Cloth in windows: 0 %. Types clean.
  The stage notes "4 panels still stand with the ground storey gone": they are the curved stair.
- Two new checks in `west-kit`, both for any hero. `reach.ts <slug> x,y,z` asks what can be reached and by how many ways, on a finer grid than
  `science-kit/flood.ts` (that one steps 25 cm and missed 0.92 m doors in slanting wings) and in about 6 s. `holes.ts <slug>` looks for missing faces from
  every 2 m of the routes and counts glass as solid. They found, in this building, a crack of 25 cm in the floor under each roof door, open stair shafts,
  and slits where the front steps back; all closed. What `holes.ts` still lists here are the undersides beside the flights, seen looking straight up.
- Simulation tests: 306 of 309. Three in `tests/sim/slabs.test.ts` fail (men across the gap, a floor that tips, one who holds on). That file came with
  build, and this branch changes nothing in `src` or `tests`, so they are not from here.
  Not run: the stage, mission and load tests.
- **Second round, all seven staged together** with the newest versions of their neighbours from the other branches (`lbj-garage`, `lbj-center`, `alkek`,
  `landmark-mccoy`, `landmark-jones`, `west-870`, `landmark-roy`): 58 of 58 routes walked.
  My earlier "6 of 6" for Elliott A was true only beside an older McCoy Hall. With the newest one the route stopped at 0.28, 25.58, 0.33, as on the Mac.
  What stands there is not a parapet of mine but McCoy's waste container (`block.212`), 1 m from the foot of my north steps. The route now goes round it
  to the east, and a new route goes from the north door by the ramp. See "Needs from others".
- Windows: `node --experimental-strip-types tools/city/heroes/west-kit/panes.ts <slugs>` does the shader's sum for every pane of the staged buildings.
  Before: 52 to 67 % of the glass showed cloth, up to 48 % red or blue. Now: cloth 0 % in all seven, off-white blinds 43 to 59 %, nothing in the rest.
  This is arithmetic, not a picture.
- Things on walls: new check `python3 west-kit/hung.py <slug>`. It found 26 cork boards and posters that covered part of a door or a window; all moved, 0 left.
- Triangles now, outside / inside: encino 75,863 / 119,586; elliott-a 39,878 / 60,002; elliott-b 52,899 / 60,168; elliott-c 27,568 / 28,246; tank 24,979 / 12,610;
  pumps 31,332 / 21,641; parking-office 29,507 / 55,885. Encino's inside was 123,720, over the limit of 120,000; it is under it now.
- Reachability again for Encino and Elliott A: as before. Leaks again for Encino. Types clean, simulation tests 300 of 300.
  Not run: the stage, mission and load tests.
- The lines below are from the first round; their triangle counts and route counts are out of date.
- Setup: `tools/cloud/setup.sh` ready in 103 s, types and simulation tests pass, lab 01 plays 9 games.
- `west-encino`: model 2,640 panels, 73,860 triangles outside (about 19,000 of them in the set `occupied`), 123,720 inside, far 310. It stages.
  12 of 12 routes in walks.json walked. Reachability with `--ways`: every place reached; one way in only for the roof (stair B) and the two
  stores under the lecture halls. Leaks: only at window panes, which are single faces.
  The stage notes "23 panels still stand with the ground storey gone" (seat counters and two glass rails).
- `west-elliott-a`: model 1,113 panels, 39,878 triangles outside, 61,042 inside, far 28. It stages. 6 of 6 routes walked. Reachability: every
  place reached; the laundry, the kitchen and the training room have one door each. Leaks: only at window panes.
  The stage notes "85 panels still stand with the ground storey gone": they are the inner walls and cupboards of the ground floor itself.
- `west-elliott-b`: model 1,287 panels, 52,899 triangles outside (the promenade is about half of them), 61,230 inside, far 28. It stages.
  11 of 11 routes walked, two of them down the whole promenade past the student centre's real panels. Reachability: every place in and round the
  house reached; the upper promenade lies outside that search and is covered by the two routes only. The darkroom has one door.
  Leaks: only at window panes. The stage notes a height of 13.2 m: that is a lamp on the promenade, which is higher ground.
- `west-elliott-c`: model 577 panels, 27,568 triangles outside, 28,630 inside, far 40. It stages. 11 of 11 routes walked, one of them up the
  steps to Elliott B; the routes of A (6) and B (11) were walked again beside it. Reachability: every place reached, only the lavatories have
  one door. Leaks: only at window panes. The stage notes "2 panels still stand": the upper half of the oak flight and its rail.
- `west-tank`: model 496 panels, 24,979 triangles outside, 12,610 inside, far 288. It stages. 5 of 5 routes walked: up the winding stair, up and down
  the dry shaft, through the valve room. Reachability with `--ways`: all good. The caged ladder is drawn but was not climbed, because heroes cannot
  declare ladders. Leaks: no hole; a few single rays pass where the walls meet the floor. The stage notes a height of 23.3 m: a banner pole.
- `west-pumps`: model 297 panels, 31,322 triangles outside, 21,659 inside, far 126. It stages. 7 of 7 routes walked. Reachability with `--ways`: every
  place reached; the control room and the chlorine store have one door each, on purpose. Leaks: only at windows and open doors.
- `west-parking-office`: model 625 panels, 29,507 triangles outside, 56,249 inside, far 72. It stages. 5 of 5 routes walked. Reachability with
  `--ways`: every place reached; the director, the control room, the kitchen and the two lavatories have one door each. Leaks: the forty largest spots all lie at
  windows and at the open arches; I did not go through the smaller ones.
  The stage notes "3 panels still stand": the canopy and its two posts.
- At the end, all seven staged side by side: the routes of the other six walked again, 52 of 52. `npx tsc --noEmit` clean, simulation tests 291 of 291.
  Not run at the end: the stage, mission and load tests. Nobody has seen any of the seven in the game yet; I judged shapes in a plain viewer only.
## Pictures, please
`west-housing-office`, 3 pm, clear; 1 and 5 with `occupied` shown and 1 once more at 9 pm; 2, 3, 4 and 6 as they are indoors with the power on:
1. The corner door: camera (-551.7, 0.1, 248.2) target (-572.8, 0.1, 274.8)
2. Inside, the court and the wall of keys: camera (-568.2, -1.1, 270.6) target (-572.7, -1.9, 281.9). Do the keys read as keys, and is it bright enough?
3. Inside, the same from the third floor: camera (-569.4, 5.7, 270.3) target (-573.6, 2.1, 282.0)
4. Inside, the foyer with the brass key: camera (-561.1, -1.1, 262.6) target (-567.5, -1.9, 269.9)
5. The yard and the low hall: camera (-601.0, -2.9, 307.6) target (-581.5, -4.9, 302.5)
6. Inside, the mattress hall: camera (-560.2, -5.6, 292.7) target (-577.6, -4.9, 301.9)
7. The terrace and the little tower: camera (-570.9, -0.7, 299.3) target (-555.6, -1.9, 306.5)
8. The street side with the tower: camera (-545.3, -0.9, 314.0) target (-563.4, -1.9, 301.7)

`west-central-plant`, 3 pm, clear; 1 and 5 once more at 9 pm with `occupied` shown; 3 to 7 and 9 as they are indoors with the power on:
1. The street front: camera (-559.1, 13.9, -153.4) target (-555.7, 9.9, -183.9)
2. The cooling towers: camera (-597.5, 18.9, -199.9) target (-555.1, 8.0, -208.6)
3. Inside, the lobby: camera (-558.4, 9.2, -182.8) target (-553.7, 9.3, -187.6). Is the wheel lit well enough?
4. Inside, the wall of dials: camera (-552.4, 12.9, -195.2) target (-547.9, 12.3, -183.2)
5. Inside, the machine hall: camera (-550.4, 9.3, -193.5) target (-528.2, 7.5, -207.3). Too dark, or right for half the lamps?
6. Inside, the generators: camera (-512.9, 9.3, -221.7) target (-514.3, 6.0, -241.4)
7. Inside the dry cooling tower: camera (-544.3, 9.2, -225.2) target (-537.7, 12.9, -224.8)
8. The yard: camera (-497.5, 12.9, -275.4) target (-498.8, 6.0, -245.7)
9. The south tunnel: camera (-528.4, 1.9, -238.5) target (-512.9, 1.8, -254.1)
10. On the roof between the fans: camera (-553.0, 16.9, -206.5) target (-543.8, 15.9, -222.7)

`dorm-college-inn`, 3 pm, clear; 1 and 2 once more at 9 pm; 4, 5 and 8 as they are indoors with the power on:
1. The front with the balcony stair: camera (-732.4, 21.9, 44.1) target (-732.6, 24.9, 3.1). Do brick strips and pale green glass read as in the photos?
2. The sunken entrance and its sign: camera (-745.7, 17.4, 15.5) target (-737.0, 14.3, 7.2). Is there earth in the stair well or on the forecourt?
3. From balcony to balcony: camera (-731.8, 21.9, 24.4) target (-725.2, 23.9, 13.9)
4. Inside, the lobby from the gallery stair: camera (-728.8, 16.8, 6.4) target (-733.2, 13.6, -3.3)
5. Inside, a corridor on the second floor: camera (-714.6, 19.8, 13.6) target (-728.3, 19.1, -1.0)
6. The back, terrace and lane: camera (-724.2, 22.9, -46.2) target (-726.7, 22.9, -8.0)
7. On the roof: camera (-747.1, 44.0, -10.7) target (-711.6, 42.0, 10.8)
8. Inside, the room of someone who stayed: camera (-721.1, 22.6, 11.5) target (-721.2, 21.9, 15.2)

`dorm-chautauqua`, 3 pm, clear; 2 with `occupied` shown and once more at 9 pm; 3 to 5 as they are indoors with the power on:
1. The front, the pavilion and both towers: camera (-653.1, 24.9, -88.6) target (-695.5, 15.9, -97.1)
2. The amphitheatre and the court: camera (-759.9, 13.1, -111.7) target (-736.1, 11.4, -106.4)
3. Inside, the atrium from the balcony: camera (-708.2, 17.3, -101.7) target (-698.8, 15.4, -89.3). Does the vault read as wood?
4. Inside, the pool room: camera (-700.6, 12.9, -95.0) target (-696.3, 12.1, -109.7)
5. Inside, a corridor on the second floor: camera (-734.4, 16.9, -81.4) target (-749.2, 16.5, -75.3)
6. The court from above: camera (-779.7, 26.9, -86.3) target (-731.2, 14.9, -99.7)

`west-encino`, 3 pm, clear; 1 to 3 as they are indoors with the power on:
1. Hall by the glass: camera (-654.6, 17.0, 33.5) target (-666.5, 16.5, 40.8). Do the bands in the floor and the bars of light read as rings and rays?
2. The hall and its wall of notices from the court: camera (-644.9, 17.0, 47.2) target (-657.1, 18.5, 41.7). Still no curtains?
3. Lecture hall 101, the runner in the aisle: camera (-656.4, 17.0, 22.7) target (-665.9, 18.6, 15.4)
4. Comanche corner, brick and cleared ground: camera (-715.7, 21.1, 40.9) target (-674.9, 20.1, 41.9). Is the brick right beside McCoy?
5. Bus-loop front with the canopy: camera (-614.9, 18.1, 4.7) target (-629.1, 19.1, 21.6)

`west-elliott-a`, 3 pm, clear, the last two as they are indoors with the power on:
1. Gallery side from the south: camera (-481.7, 7.8, 84.4) target (-495.7, 2.8, 118.9)
2. Steps from Elliott C: camera (-503.5, 3.0, 111.9) target (-507.6, 1.8, 126.2)
3. The back, from the drive: camera (-508.7, 3.8, 155.0) target (-500.4, 3.8, 126.5)
4. Along the sunken walk: camera (-482.1, 1.2, 106.7) target (-505.8, 1.2, 121.5)
5. Inside, the room of 1963: camera (-479.2, 1.1, 111.8) target (-482.8, 0.3, 111.6)
6. Inside, second-floor stair hall with `occupied` shown: camera (-511.2, 4.5, 129.3) target (-512.5, 3.7, 132.7)

`west-elliott-b`, 3 pm, clear, the last two as they are indoors with the power on:
1. Down the promenade from its top: camera (-634.8, 21.5, 74.8) target (-569.4, 8.5, 62.9). Do the student centre's round beds stand well in it?
2. The galleries from Elliott C: camera (-509.1, 6.0, 96.4) target (-526.8, 5.0, 88.5)
3. Up the promenade from its foot: camera (-521.0, 12.5, 61.5) target (-570.4, 9.5, 61.2)
4. North end and the light well: camera (-562.3, 6.9, 93.8) target (-542.7, 4.5, 83.6)
5. Inside, study abroad: camera (-523.2, 5.3, 84.0) target (-525.0, 5.2, 83.2)
6. Inside, darkroom: camera (-520.2, 5.3, 71.6) target (-523.4, 4.7, 77.8)

`west-elliott-c`, 3 pm, clear, the last two as they are indoors with the power on:
1. The corner towards Elliott A: camera (-484.8, 5.0, 112.3) target (-515.0, 5.0, 104.5)
2. The terrace from Elliott B's steps: camera (-522.9, 6.7, 87.1) target (-515.8, 4.5, 105.0)
3. South gable and door: camera (-497.9, 3.5, 94.0) target (-515.0, 4.9, 104.5)
4. Along the patio: camera (-500.6, 4.0, 111.1) target (-512.8, 2.5, 116.0)
5. Inside, the common room: camera (-507.5, 3.4, 111.1) target (-520.4, 3.5, 97.2)
6. Inside, the kitchen: camera (-509.2, 3.3, 103.2) target (-502.8, 2.7, 105.4)

`west-tank`, 3 pm, clear; 1 and 4 with `occupied` shown and once more at 9 pm if it is little work; 5 and 6 as they are indoors with the power on:
1. The name and the whole tank from the south: camera (-562.3, 17.4, -74.1) target (-586.9, 23.4, -96.3)
2. The winding stair from the west: camera (-599.9, 27.4, -75.6) target (-586.9, 25.4, -96.3)
3. Ladder, stair foot and front door: camera (-576.3, 15.4, -94.3) target (-584.3, 15.9, -95.2)
4. On the roof with the beacon: camera (-587.9, 34.8, -91.1) target (-587.1, 32.9, -99.4)
5. Inside, the valve room: camera (-584.0, 15.3, -92.5) target (-589.0, 15.0, -98.7)
6. Inside, a window into the water: camera (-585.8, 19.2, -96.1) target (-588.2, 18.4, -96.8)

`west-pumps`, 3 pm, clear; 1 and 4 with `occupied` shown; 5 and 6 as they are indoors with the power on:
1. The whole yard from the north-west: camera (-629.6, 19.9, -88.4) target (-603.4, 13.9, -89.5)
2. North gate, under the pipe bridge: camera (-607.9, 14.1, -102.8) target (-599.8, 15.1, -86.0)
3. The chlorine store and the wind sock: camera (-585.3, 14.9, -108.1) target (-593.1, 13.5, -107.3)
4. The stair to the roof, the flues: camera (-583.8, 17.9, -76.7) target (-594.1, 15.9, -77.6)
5. Inside, pumps and boilers: camera (-604.4, 15.0, -78.1) target (-594.1, 14.3, -80.4)
6. Inside, the fire engine: camera (-603.7, 14.7, -87.2) target (-605.2, 13.7, -82.8)

`west-parking-office`, 3 pm, clear; 1 and 4 with `occupied` shown; 5 and 6 as they are indoors with the power on:
1. Front with both towers: camera (-518.4, 11.3, -112.8) target (-500.9, 11.1, -117.1)
2. The yard under the arches: camera (-460.7, 9.1, -120.9) target (-484.7, 8.7, -119.9).
3. West tower and the badly parked car: camera (-499.9, 10.5, -94.5) target (-499.2, 12.1, -110.1)
4. On the roof between the towers: camera (-487.1, 16.5, -118.0) target (-503.1, 13.5, -119.1)
5. Inside, counter and wall of clamps: camera (-504.0, 10.2, -121.3) target (-494.6, 10.3, -119.5)
6. Inside, the yard with the cars: camera (-485.8, 6.8, -114.9) target (-481.1, 5.9, -124.7)
## Needs from others
- `tools/cloud/setup.sh` on 5a86579a names files that no pack brings here: `assets/built/vegetation/`, `assets/built/menu/title.jpg` and `title.mp4`. (`assets/built/audio/` too, but that is
  only fetched with `--audio`.) No lab game and no test of my share needed them.
- docs/CAMPUS.md, row 115: the housing office is a hero building now (`west-housing-office`).
- `tests/missions/c-pilot.ts`, line 5: `soundSources` is missing in `content/missions/12-quiet-floor/places.ts` (type error in build).
- docs/CAMPUS.md, row 113: the central plant is a hero building now (`west-central-plant`).
- Sound for `west-central-plant`, if heroes ever get a list of sounds: a deep roar before boiler 3 (building axes -7.6, -2, 0), a hum over the whole hall, water in the running
  cooling towers. The boiler's end could also be a mission: with its fire out the hill goes cold.
- `tools/city/heroes/dorm-kit/exteriors.mjs`, lines 46 and 47: please delete the entries `'college-inn'` and `chautauqua`. They write the old shells over my models.
- docs/CAMPUS.md, row 114: Chautauqua and Gaillardia (`dorm-chautauqua`) and the College Inn (`dorm-college-inn`) are hero buildings now.
- `landmark-mccoy`: the waste container `block.212` stands at about world (-515.8, 135.8), 1 m before the foot of the north steps of Elliott A. Please move
  it about 3 m away from that door. One can pass it, but it is the first thing in the way of whoever comes out.
- `src/client/world/buildings/material.ts`, `makeGlass`: there is no kind for offices. The kind is drawn by lot from the panel's number (`kind` below 0.42 full blind,
  0.42 to 0.62 half blind, the rest none) and cloth hangs at the sides of every pane from 0.42 up; its colour, red and blue among them, is drawn by lot too.
  Heroes do not say the size of their panes, so the cloth lands in the middle of the glass. All hero buildings have this, not only mine. A mark would do,
  for example dirt 0.8 on a pane = no cloth, off-white blinds or nothing. Until then any hero can run `west-kit/panes.py` over its finished model
  (`office(path)`): it tells the shader a size at which no cloth shows. If the sum in `makeGlass` changes, `panes.py` must change with it.
- The same function gives glass that lies flat (skylights) no direction to hang its blinds; I use paint there.
- Sound for `west-pumps`: the brief calls it loud, and a hero has no way to say so. A list `sounds` in hero.json (`at`, `loop`, `radius`, `circuit`) would do. Wanted:
  a low hum with a rush of water at the two cooling towers (world (-610.2, 14.5, -89.1) and (-614.3, 14.0, -92.5)), a boiler hum in the plant at (-595.2, 14.5, -77.0),
  motors at (-600.2, 14.0, -79.6), and with the power off: silence, which players will notice. If soldiers hear less well within 15 m of it, the yard becomes a way in.
- Chlorine: the panels `chlorine0` (seven bottles) and `chlorine1` (four) of `west-pumps` do nothing when they break. A panel property such as `gas: 7` could start a yellow-green
  cloud, some 6 m wide, that drifts with the wind for 40 s and hurts everybody in it. The wind sock beside the door is there to be read; today it is still.
- Ladders in hero buildings: only a mission can make a ladder climbable (`World.ladders` comes from `Mission['ladders']`). A `ladders` list in
  hero.json (`foot` in the building's axes, `height`) that the city loader adds to `World.ladders` would do. Until then missions 11, 13 and 14 need
  `ladders: [{ foot: [-580.66, 13.65, -96.06], height: 18.56 }]` for the water tank.
- The 300 tonnes in the water tank. What the engine would need:
  1. A volume in hero.json, for example `water: { outline, floor: 3.85, top: 7.1, holders: ["shell0.*", "shaft0.*", "shaft1.*"], surface: "..." }`.
  2. When a holder breaks, the opening's lowest point and width set the outflow, about 1.7 x width x depth^1.5 cubic metres a second: one sheet
     gone, 1.5 m wide with 3 m of water behind it, lets 13 cubic metres a second out, so the tank is empty in about a minute, most of it in 30 s.
  3. While it flows: a jet at the hole that pushes players, soldiers and loose things (force falling with distance, about 25 m down the slope
     to the pumps' yard), puts out fires, and does heavy damage to light panels within 6 m. The surface sinks with the volume.
  4. When three or more of the legs `leg0` to `leg7` go, the floor falls as it does today; then all the water comes at once as one wave of a few seconds.
  5. A drawn surface that the engine may lower: today it is part of the panels `deck.*`; I can move it to a node of its own once there is a name for it.
- docs/CAMPUS.md: the rows of Elliott A, B and C are hero buildings now too (`west-elliott-a`, `west-elliott-b`, `west-elliott-c`), and so are the Jackson water tank (`west-tank`) and row 109, pump house, well and plant (`west-pumps`).
- docs/CAMPUS.md: the row of Encino Hall says "box"; it is a hero building now (`west-encino`).
- `landmark-matthews`: its west wall is closed and it has no inside, so Parking Services touches the garage but has no door into it. A doorway about 1.2 m
  wide where the east tower stands (building axes of `west-parking-office`: x 11.85, y -4 to 4.6) would join the two; tell me the garage's floor height
  there and I open the tower's wall to match.
- docs/CAMPUS.md: row 112, Parking Services, is a hero building now (`west-parking-office`).
## Open
- The pictures. I can mend what they show.
- Brick: only Encino has the new colour (`BUFF` in its `model.py`). Elliott A, B, C, the pump house and Parking Services keep the old buff of `west-kit/hill.py` until they are seen.
- Waiting for the engine or for others: the water in the tank, chlorine, sounds, climbable ladders, the door into the garage (all above).
