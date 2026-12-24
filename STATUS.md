state: ready
step: tests on 68b1e00a (trial) are done, see tests-68b1e00a.txt: 8 new, all TEST; 1 old, repaired in `d21aeaa5` on `cloud/lure` and played through all 60 mission files; all five car parks stay ready

**Tests on 68b1e00a, branch trial** (`tests/sim`, `tests/core`, `tests/lab`, `tests/sim.test.ts`): 116 files, 960 tests, 951 passed, 9 failed, 0 skipped. One is old: quiet:33, the game, repaired in `d21aeaa5`, which is not in trial. **Eight are new, all in `moments`, all TEST:** the camera may tilt by five degrees only, and the lab's new player has two new habits. **One of them spoils the lab's numbers:** he turns away from the big moment by himself, so "plays along" misses 25 steps in 8 of 15 real moments; without that one line (`tools/lab/person.ts:226`) 3 steps in 3. Old and real: "street" in mission 13 is in sight for 0 % of its 4.2 s. All in `tests-68b1e00a.txt`.

**Tests on de81cabf** (`tests/sim`, `tests/core`, `tests/lab`, `tests/sim.test.ts`): 111 files, 938 tests, 936 passed, 2 failed, 0 skipped; 6 gone since 2f6ebf13, none new. The captain of mission 15 is through the gym in 28 s every time, and 144 of 144 soldiers survive the winding stairs, both as on 0aec911a. Left: quiet:33 (the game, a bottle gives too little time) and stride:41 (the test, an old limit). Nothing repaired by me.

**Tests on 2f6ebf13** (`tests/sim`, `tests/core`, `tests/lab`, `tests/sim.test.ts`): 110 files, 935 tests, 927 passed, 8 failed, 0 skipped; 10 gone since 558fd3ea, 2 new. **New and the game: stairs:12.** Since 6fe602af a man who steps off an edge drops straight down, so on a winding staircase 12 of 144 soldiers fall into the well and die, before it none. New and the test: under:190. **Still there: the boss of mission 15 gets stuck in the gym** (boss-yards:35), and quiet:33. The net and the hanging men are repaired. Nothing repaired by me.

**Tests on 558fd3ea** (`tests/sim`, `tests/core`, `tests/lab`, `tests/sim.test.ts`): 109 files, 933 tests, 917 passed, 16 failed, 0 skipped; 10 gone since 28841ca6, 3 new. None is old, each has a reason: 4 the game, 12 the test. **The walk is clean. The long horse is not: the boss of mission 15 can get stuck in the gym for good** (boss-yards:35, `src/sim/horse.ts`); 0aec911a has the same walk without it. Also the game: a bottle is too short for a sneaking player (quiet:33), men who fall hang in the air until the player comes down (course:112, `src/sim/army.ts:870`), a net during a boss's warning (boss-rules:55); the last two are older than the walk. Nothing repaired.

**Tests on 28841ca6** (`tests/sim`, `tests/core`, `tests/lab`, `tests/sim.test.ts`): 108 files, 927 tests, 904 passed, 23 failed, 0 skipped; 16 new since ec0bb15b, 3 gone. **Before it goes live:** in a crowd he stands still for 49 of 209 ticks instead of 7 (herd:127, the softer first step); the wall is mended only for whoever stands square to it, a door and the theatre trap still let him slip (plays:94, water-and-traps:66); soldiers are milder by the new brake, 57 damage for 66 (squad:7, squad:17). Older than the walk: a man who falls can hang above the ground alive (course:112). Ten of the new ones are the test. Word for word in `tests-28841ca6.txt`. Nothing repaired.

**Tests on ec0bb15b** (`tests/sim`, `tests/core`, `tests/lab`, `tests/sim.test.ts`): 107 files, 922 tests, 912 passed, 10 failed, 0 skipped. **Six are the game, four of them one fault:** whoever pushes straight at a flat wall slips off sideways, a metre in five seconds (`src/shared/movement.ts:630`, from b6c51938, also on build): plays:94, water-and-traps:66, parking:189, course:198. Then boss-gait:47, the Archivist's staff hits more than twice as often after 0.4 s, and quiet:33, a thrown bottle does not last for the slower sneaking. Four are the test: course:79, course:130, boss-rules:106, moments:125. Word for word in `tests-ec0bb15b.txt`. Nothing repaired.

**Tests on 5a86579a** (`tests/sim`, `tests/core`, `tests/lab`, `tests/sim.test.ts`): 103 files, 888 tests, 887 passed, 1 failed, 0 skipped. **New: gait:34.** The test still reckons with `PUSH.brake` alone, the new brake is `PUSH.brake + PUSH.harder * speed`; with that in line 35 it passes. The switch `gait.on` is off in play. Gone: cars:48, because its limit went from 3 m to 2 m. None of the tests that wait for the army or the Arba furniture is in these files. Word for word in `tests-5a86579a.txt`. Nothing repaired.

**Tests on 552917bc** (`tests/sim`, `tests/core`, `tests/lab`, `tests/sim.test.ts`): 100 files, 867 tests, 866 passed, 1 failed, 0 skipped. Nothing that passed on 894f210a fails now, and course:266 is gone. **New: cars:48**, in a new file: a car throws him 2.94 m, the test wants 3. With the new walk (`gait.on`) it is 3.24 m, but then cars:81 fails. The rule is behind the switch `cars.on`, which is off. Word for word in `tests-552917bc.txt`. Nothing repaired.

**Tests on 894f210a** (`tests/sim`, `tests/core`, `tests/lab`, `tests/sim.test.ts`): 95 files, 828 tests, 827 passed, 1 failed, 0 skipped. **New: course:266.** `BEHIND = 30` in the new `src/sim/own-tick.ts` lets a player fall through a rising floor after 31 ticks without a step; with 60 the file passes (tried in a copy only). As I read `server/room.ts` it never lets more than 30 pass, but nothing ties the two numbers together. All six failures of c18095e3 are gone; town:284 because its limit went from 15 to 18. Word for word in `tests-894f210a.txt`. Nothing repaired.

**Tests on c18095e3** (`tests/sim`, `tests/core`, `tests/lab`, `tests/sim.test.ts`): 88 files, 783 tests, 777 passed, 6 failed, 0 skipped. **Five failures are new, all from one line:** `onGrid` in `src/shared/movement.ts` rounds a height of 0 up to `-0`, and `assert.equal` tells that from 0 (dive:66, hook:37, simulation:43, specialists:53, water-and-traps:109). With `+ 0` behind it all five files pass; tried in a copy only. Gone: acts:129, fifth:46, mission-tools:181, specialists:338, boss-yards:23. Still there: town:284. Word for word in `tests-c18095e3.txt`. Nothing repaired.

**Tests on 6680d1eb** (`tests/sim`, `tests/core`, `tests/lab`, `tests/sim.test.ts`): 86 files, 738 tests, 732 passed, 6 failed, 0 skipped. No failing test is new. Of the eleven known ones acts:129, boss-yards:23, fifth:46, mission-tools:181, specialists:338 and town:284 are still there; courage, course, manner (both) and nerve pass. `specialists:338` fails at a new line (355) for a new reason: at the seed of the test the Lantern man has not moved yet when it measures. Everything word for word in `tests-6680d1eb.txt`. Nothing repaired.

**Step 10: `landmark-woods` can go in.** Three levels, a flat bay and a bay that slopes, so people park on the ramp. The upper ramp is open to the sky, as the aerial photograph shows. Four stair houses, two lifts, the way in from Talbot Street.

**Step 11: `landmark-tower-deck` can go in.** Four decks in the slope below Tower Hall. The top is level with the lane, as in the photograph, so from there it is a plain car park and from North Guadalupe Street a building. Two shafts with one ramp per level: one takes them in turn, so there is no turning round on the way up.

**Step 12: `landmark-pleasant` can go in.** Three wide decks on a falling corner: level 1 opens to Pleasant Street, level 2 to LBJ Drive and to the cut-out corner. One ramp shaft with two lanes.

**Step 13: `landmark-gary` can go in, and with it the car parks are complete.** Six decks and a round ramp from the street to the roof that falls in behind a truck, for mission 11. **The round ramp is my invention**, the aerial photograph does not show one; `NOTES.md` says what it does show.

**Car parks, step 9: `landmark-matthews` can go in.** Six decks in the hill, five straight ramps on top of each other, three stair houses with glass, two lifts that do not run, both ways in level with their streets. A pickup drives from Matthews Street to the roof and back. It needs one thing from you before its parked cars can stand on the decks, see Needs.

**Sima Hall, your seven points:**
- North Street: sheathing is `drywall#83868a`, its tape a dull grey blue. The pale blue came from the layer `paint`, which mirrors the sky. The bands are `stucco#b7a688`, warm and without shine.
- Trees: `clear` now covers the whole site, 0.9 m past the fence, and all ground cuts. By the survey seven trees go: the one that hovered in the yard (30.8, 12.1 in the model's axes) and two oaks before the hall are among them. It needs a new run of `settle.mjs`.
- Roof (`roof.py`, new): the north end is finished, on the south end the roofers stopped halfway: vapour barrier, insulation, new strips. A lift motor house one can enter, four condensers with pipes on sleepers, a duct, fans, vents, drains, puddles, rolls, a hoist, walkway pads. It was not quite empty before, but too little, and as pale as the roof itself.
- Old Main lies on the other side, beyond North Street and 790 m away. My picture and the place in `PLACES.md` had it wrong.
- Sixth floor (`work.py`, new): masons at the mixer, drillers in the middle, fitters at the south windows. I added nothing in the north half, in the south-west (x 13 to 19, y -15 to -8) or along the east windows, so those stay quiet.
- Windows: Sima Hall has no `glass` material any more. Its few new panes are clear, with a cross of tape and a label, so nothing can hang behind them. Thornton House needs one line from you, see Needs.

**If you already took step 7 or 6 at commit 421f3ad or before, take them again.** That version has mistakes of mine: above 12 buried blocks round the greenhouses, each 0.6 m wide, a player could fall through the ground (1 to 2 m), some pipes hung in the lane, and four planks stood in the air over Thornton's lawn. All fixed, and `clash.py` now looks for the first kind.
## Take over

**The bottle: `d21aeaa5` on `cloud/lure`**, one commit on b588af37, only `src/sim/lure.ts`, `tools/lab/quiet.ts` and their tests.

| past the guard without a fight | six places, three players | six places, 18 players |
|---|---|---|
| before, new walk | 6 of 18 | 31 of 108 |
| only `aim()` repaired | 6 of 18 | 29 of 108 |
| only the guard repaired | 15 of 18 | 65 of 108 |
| **both, new walk** | **18 of 18** | **104 of 108** |
| old walk, before and after | 18 of 18 | 101 of 108 |

- The guard: `stretch()` does not fit, it is for somebody who runs (1.35 times). Whoever creeps is 1.77 times slower, so it is `crept()` from the same file. After a noise he goes there and back at 0.85 m/s, looks down at the pieces for 2.4 s, looks round, down again, round again (11.3 s in all, it was 5), and stops half way home for 2.5 s to look back once more. More time than that gains nothing. Without the new walk nothing changes, and whoever thinks he has seen somebody (`stare`) goes and looks as before.
- It holds for every noise that goes through `lure()`: bottle, brick, telephone, and what the missions let break or ring.
- `aim()`: no throw that would meet a man on its way, and one after which he does not look along the way one wants to go.
- `quiet:33` passes and is not changed. New: all 18 games in one test (16 have to get past), and one that counts his rounds with both walks. Both fail when either half is taken out.
- My share of the tests: 940 of 940. Type check clean. All 60 mission files are through as well: 1,252 tests, 1,216 passed, 36 failed in 16 files, and the same 36 fail on b588af37 without this commit. So the bottle breaks no mission. The 36 are therefore older than it: `west` 10, `c-signals` 7, `home-13` 4, `turn-13` 2, `water` 2, and one each in `all`, `c-game`, `dine-in`, `fire-12`, `home-court`, `life-04`, `life-13`, `still-water`, `top-down-2`, `top-down-4`, `top-down-way`. I have not looked for their reasons, and have not run them on 68b1e00a.

**Tests for the new walk: `74c7161c` on `cloud/sima-hall-tests`**, one commit on 544f4c44, only files in `tests/`. No limit is moved, all four hold with the old walk too, the type check is clean, and each one fails when I break what it guards.
- `drag:25`: he gets a second to get going, then the same four seconds with the same 6 to 6.6 m.
- `water-and-traps:110`: he walks until he is 2 m out, for two seconds at most, instead of for a number of ticks.
- `boss-rules:106`: it never saw the second blow. It stopped looking 120 ticks after the first one, and the second falls after 130 with the old walk, 169 with the new. Now another player stays where he is, is hit, and shows when it falls; whoever walks away is watched until then.
- `moments:125`: chance, with the old walk as well. With nothing to do he strolls anywhere within 25 m, and from far off the tower is small: 3 of 100 games miss with the old walk, 5 of 100 with the new. Now four players in a walled yard: 0 of 100 with either. It is four tests now, so there are three more in all.
- **`quiet:33` is left as it is: the test is right, and I take back that it is the test's fault.** A bottle no longer gives a sneaking player enough time. Six places for the guard, three players: with the old walk he gets past 18 times of 18, with the new one 6, and only 4 of them by the bottle alone. The guard is back after the same 10 seconds, but sneaking is slower (`LOOK = 150` in `src/sim/lure.ts`). With 240 / 300 / 360 it is 9 / 12 / 14 of 18 by the bottle alone. The test also needs `aim()` in `tools/lab/quiet.ts` to leave out throws that hit the guard on the way, as happens at its one place, 22 m; with that and 300 it passes, with 240 not.
- Still red on 544f4c44 in these files, and the game's: `boss-rules:55`, `water-and-traps:66`. A hint for the second: in the trap he waits to press against the side (`m.pressing`, `src/shared/movement.ts:440`). Without that condition he gets out in time, but then he is also made to climb where he should not (`water-and-traps:110`).
`tools/city/heroes/landmark-woods/`, all of it, after or with `landmark-matthews`. The same two commands with its name. `yaw` and outline are turned a quarter, so that its ramps run along y; the place is the same.

`tools/city/heroes/landmark-tower-deck/`, all of it, after or with `landmark-matthews` (its `deck/` has grown). The same two commands with its name. `hero.ts` notes 8.6 m instead of 11.9 m: the survey has no laser point there, see NOTES.md.

`tools/city/heroes/landmark-pleasant/`, all of it, after or with `landmark-matthews` (its `deck/` has grown). The same two commands with its name. `hero.ts` notes 11.0 m instead of 9.5 m: the stair roofs.

`tools/city/heroes/landmark-gary/`, all of it, after or with `landmark-matthews` (new in its `deck/`: `helix.py`, and `drive.ts` has grown). The same two commands with its name. `hero.ts` notes 24.6 m instead of 26.0 m.

`tools/city/heroes/landmark-matthews/`, all of it: `python3 tools/city/heroes/landmark-matthews/model.py`, then `hero.ts build landmark-matthews`. It brings cuts (the two lowest decks lie in the hill) and `clear` in `hero.json`. Its folder `deck/` is shared by all five car parks, so it must go in with or before the others.

Earlier sites, all in build already:

`tools/city/heroes/sima-hall/`, all of it. Build it with `python3 tools/city/heroes/sima-hall/model.py`, then `hero.ts build sima-hall` or the stage. It replaces `c289924` and brings its own ground cuts in `hero.json`.

`tools/city/heroes/west-thornton/`, all of it: `python3 tools/city/heroes/west-thornton/model.py`, then `hero.ts build west-thornton`. It replaces `c23881` and `c32966` and brings cuts and `clear` in `hero.json`.

`tools/city/heroes/west-greenhouses/`, all of it: `python3 tools/city/heroes/west-greenhouses/model.py`, then `hero.ts build west-greenhouses`. It replaces `c64502`, `c64503`, `c23273`, `c30460` and `c36008`, brings cuts and `clear`, and imports `west-thornton/common.py`, so the two folders go in together.

Step 8 is `between.py` in each of the two folders: south of West Woods Street in the greenhouses, north of it in Thornton. Nothing extra to take over.

## Tested
Woods Street Garage (step 10):
- 1,085 panels, 20,999 triangles outside, 49,496 inside, 102 far. Same files with two hash seeds. No panel floats.
- `drive.ts`: 6 of 6. Talbot Street to the roof (400 m), the flat bay to the way out, one ramp flat out at 26.6 m/s, each both ways. Wheels within 1.2 cm of one plane, least free height 2.32 m.
- `holes.ts` 199,079 points, all with their floor. `fall.ts`: one column 10 of 453 floors, two 20, the whole flat bay row by row 98. `walk.ts` 6 of 6, `reach.ts` 13 of 13 with and without `occupied`, `clash.py` none.
- Not tested: the same as at Matthews.

Tower Garage (step 11):
- 1,734 panels, 29,081 triangles outside, 75,120 inside, 218 far. Same files with two hash seeds.
- `drive.ts`: 8 of 8 with the pickup and 8 of 8 with the sedan. North Guadalupe Street to the top and out to the lane (306 m), from the cut lane down to the way out (264 m), the top, one ramp by itself, each both ways. Wheels within 4.6 cm of one plane, least free height 1.99 m (under the bar on the slope of the cut lane; 2.30 m inside).
- These ramps are short: 14 %, 18.8 % at the steepest. The pickup takes them at 13 m/s. At 16 m/s downhill it takes off at the crest by 18 cm and lands on the deck; that is over my limit of 15 cm, so the route in the test runs at 13.
- `holes.ts` 195,404 points, all with their floor. `fall.ts`: one column 4 of 1,086 floors, two 20, the west ramps row by row 177. `walk.ts` 3 of 3, `reach.ts` 16 of 16 with and without `occupied`, `clash.py` none.
- `drive.ts` takes corners tighter than before; Matthews (8 of 8) and Woods (6 of 6) were driven again with it.

Pleasant Street Garage (step 12):
- 1,858 panels, 27,166 triangles outside, 75,937 inside, 100 far. Same files with two hash seeds; Matthews and Tower come out unchanged after the changes in `deck/`.
- `drive.ts`: 6 of 6 with the pickup and 6 of 6 with the sedan. Pleasant Street to the top (278 m), LBJ Drive through level 2 to the cut-out corner, one ramp at 12 m/s, each both ways. Wheels within 3.8 cm of one plane, least free height 2.03 m (under a bar on a sloping drive).
- `holes.ts` 196,699 points, all with their floor, and no ground above the lowest floor. `fall.ts`: one column none of 1,172 floors, three in a row 32, the ramp pair by pair 119. `walk.ts` 3 of 3, `reach.ts` 12 of 12 with and without `occupied`, `clash.py` none.

Edward Gary Street Garage (step 13):
- 2,981 panels, 50,250 triangles outside, 110,137 inside, 128 far. Same files with two hash seeds.
- `drive.ts`, pickup: 7 of 7. Street to the roof and back (427 m), the ramp flat out both ways at 12.4 m/s, a round on level 4 both ways, and down while the ramp falls in behind. Wheels within 3.6 cm of one plane, least free height 2.37 m.
- The ramp falling in: 176 of its 180 pieces come down, no piece of a deck with them, the nearest 8.3 m from the truck at its own height; the truck arrives unharmed.
- `drive.ts`, sedan: **6 of 7.** From the street up it fails at once on the crown of Edward Gary Street, 4 m before the ground I made (x -45.7): its body stands 15.3 cm off the plane of its wheels, the limit is 15. That is the survey's ground. The same way back passes.
- `holes.ts` 262,499 points, all with their floor. The ground stands above the lowest floor only behind the hill wall in the east (x 36). `fall.ts`: one column none of 1,613 floors, three in a row 64. `walk.ts` 3 of 3, one of them the whole ramp on foot; `reach.ts` 15 of 15 with and without `occupied`; `clash.py` none.

All five car parks: the other four driven again with the new `drive.ts`, 28 of 28 with the pickup. `tsc --noEmit` clean. `tests/sim`: 321 of 324. The three failures are all of `tests/sim/slabs.test.ts` ("somebody who stands still is hit", "0 ticks held on", nobody grabbed). They build their own floors and load no building, and my branch has the same `src`, `content` and `tests` as `build`, so they are not from here. They are not on the list of known failures.

Matthews Street Garage (step 9), with the game's own simulation, all scripts in `landmark-matthews/deck/`:
- 2,248 panels, 46,683 triangles outside, 102,912 inside, 134 far. Two builds with different hash seeds give the same files. No panel floats.
- `drive.ts`: a pickup with a player at the wheel, real inputs. Four lines, each both ways, 8 of 8 pass: Matthews Street to the roof (882 m in 81 s), Student Center Drive down to Matthews Street, round the roof, one ramp flat out (26.6 m/s). All four wheels stay within 4.1 cm of one plane, the body within 11 cm of the floor, least free height 2.30 m (under the bar).
- `holes.ts`: 527,356 points on 1,105 pieces of deck and ramp, every one has its floor. The first run found cracks of 1 mm between pieces, enough to lose a wheel; the pieces overlap by 1 cm now.
- `fall.ts`: one column costs 18 of 1,147 floors, two neighbours 36, a corner of the roof 8. Columns shot row by row bring the ramps down from below, 15 to 18 floors at a time (240 in all). Nothing stays in the air.
- `quad-kit/walk.ts`: 6 of 6 routes. `reach.ts`: all 16 places reached, with `occupied` and without. `clash.py`: none of 50 things and 14 cars stands in another, in a door or in a lane.
- `science-kit/flood.ts` cannot be used here: it does not lower the ground at `cuts`. `reach.ts` does.
- Not tested: the running game, how a fall looks, whether the client's truck shakes on the slabs, the parked cars (they cannot stand there yet).

Before that:

All three sites again after step 8:
- Greenhouses with the ground around: 900 panels, 59,975 triangles outside (limit 60,000, so it is full), 36,749 inside, 1,226 far. 15 of 15 routes finish. Every place is reached with `occupied`; without it every place but the blind, which is hidden then.
- Thornton with its lawn: 865 panels, 33,922 outside, 56,407 inside, 327 far. 15 of 15 routes finish, every place is reached with and without `occupied`.
- `clash.py`: nothing in either. Sima Hall has no floor under the ground.
- Two builds with different hash seeds give the same five files, for both. `tests/sim` 291 of 291, `tsc --noEmit` clean.
- For the reach check I widened the searched area to all places, because `science-kit/walk.sh` looks only 14 m around the outlines.
- Not tested: the running game. Nobody has seen these sites with real textures, plants and light yet.

The numbers below are from the steps before 8.

Greenhouses:
- `model.py`: 778 panels, 58,897 triangles outside (limit 60,000), 32,847 inside, 1,226 far. Two builds with different hash seeds give the same five files. No panel floats.
- `quad-kit/walk.ts west-greenhouses`: 11 of 11 routes finish.
- `science-kit/walk.sh west-greenhouses -3,-11,0`: every place in `PLACES.md` is reached, with `occupied` and without it.
- `clash.py`: none of 131 solid things stands in a wall or a doorway.
- Glass: 315 panes, the strongest with 40 health against the 60 of a rifle round. One lost post takes no pane, two neighbours take their bay (4 panes in House 1, 6 in House 2).
- `tests/sim` 291 of 291, `tsc --noEmit` clean.
- Not tested: the running game, textures and light, how the glass sounds, and whether soldiers see people through it.

Thornton House:
- `model.py`: 823 panels, 30,124 triangles outside, 54,903 inside, 327 far. Two builds with different hash seeds give the same five files. No panel floats.
- `quad-kit/walk.ts west-thornton`: 13 of 13 routes finish, from the cellar to the attic, down the iron stair, and through the garage and its loft.
- `science-kit/walk.sh west-thornton 2.1,20,-2.8`: every place in `PLACES.md` is reached, with `occupied` and without it.
- `clash.py`: none of 129 solid things stands in a wall or a doorway.
- Not tested: the running game, textures and light.

Sima Hall:
- `model.py`: 2,966 panels, 59,980 triangles outside (limit 60,000), 118,421 inside (limit 120,000), 930 far. Two builds with different hash seeds give the same five files. No panel floats.
- `quad-kit/walk.ts sima-hall` from the stage: 13 of 13 routes finish.
- `science-kit/walk.sh sima-hall`: every place in `PLACES.md` is reached from the street, with `occupied` and without it. With `--ways`, only the hoist deck depends on a single door, as intended.
- Every floor has at least three separate ways from north to south (own script on the simulation's collision; not in the folder).
- Supports: one lost column takes the columns above it. Four in a line on level 2 take 250 panels, on level 4 189. One lost wall takes no floor (tried on an outer, a core and a partition panel). Taking out `occupied` takes nothing else.
- The stage prints one note: 14 panels stand with the ground storey gone. They lean on the lift shaft, whose walls stand on the ground slab, and that check leaves the slab in.
- `clash.py`: none of 269 solid things stands in a wall, a doorway or over a hole.
- After the changes to your pictures: walk, reach, `clash.py`, `tests/sim` (300 of 300, with the current `build` merged) and `tsc --noEmit` ran again. The other Sima Hall checks below are from before; no floor, column or stair has changed since.
- Sight from the street: `look.ts --people people.json` puts figures on the open floors and says how much of each one shows. From across North Street, a person at the slot edge shows 60 % on level 5, 59 % on 6 and 48 % on 7. From the south-east corner, people in the hall show 38 to 78 %, except one at the foot of the ramp (8 %).
- What stays hidden: slot levels 3 and 4 lie behind the terrace, and people more than about 3 m from a slot edge behind the slab. Straight before the street gate, the skip and the wall being cast hide the hall floor; its gallery and the terrace show.
- Not tested: anything in the running game, on a graphics chip, or with several players. The look was only judged with `look.ts`, which shows shape and colour, not textures or the game's light.
## Pictures, please
Camera and target in world metres, x y z. Clear weather.

Woods Street Garage:
43. The corner of Talbot and West Woods Street: from -416.9 9.5 226.2 to -458.0 0.5 197.3, 10:00
44. The way in at night: from -426.6 -0.8 191.3 to -448.0 -0.9 196.7, 20:00
45. Up the open ramp: from -457.4 2.7 201.3 to -516.6 4.3 210.7, 16:30. Does one see that it climbs?
46. Horses at the dead end: from -533.5 -0.6 206.3 to -521.4 -1.3 212.5, 20:00, `occupied` shown
47. Stair house, doors, pay stations: from -494.4 -0.7 184.9 to -493.4 -0.9 178.6, 20:00

Tower Garage:
48. From North Guadalupe Street: from -315.5 -6.5 215.8 to -347.9 -11.5 251.8, 10:00
49. The corner of West Woods Street, how the wall follows the slope: from -333.7 -3.5 192.5 to -353.3 -9.5 232.4, 16:30
50. The cut lane to level 3: from -372.7 -8.9 296.6 to -374.6 -9.1 273.6, 10:00
51. Up a ramp: from -372.7 -11.4 267.2 to -352.0 -10.7 263.6, 20:00
52. Horses on the lowest level: from -365.8 -14.1 259.9 to -375.0 -15.1 253.4, 20:00, `occupied` shown
53. Lookout toward Old Main: from -347.5 -5.3 236.5 to -341.4 -6.5 230.4, 17:30, `occupied` shown
54. The way to the stairs: from -351.8 -11.4 258.5 to -345.5 -11.7 251.4, 20:00

Pleasant Street Garage:
55. From Pleasant Street: from -197.4 -11.9 -117.8 to -180.3 -15.0 -102.0, 10:00. Is the stucco cream, or too yellow?
56. The way in from LBJ Drive: from -209.3 -11.4 -55.0 to -194.1 -12.9 -56.3, 16:30
57. The corner with the stair house: from -205.2 -4.4 -30.2 to -172.2 -12.4 -81.4, 10:00
58. Along level 2: from -194.7 -11.8 -58.2 to -169.0 -12.6 -84.4, 20:00
59. Horses on level 1: from -173.8 -14.8 -65.3 to -180.9 -15.8 -53.9, 20:00, `occupied` shown
60. The sleeping place: from -202.1 -15.3 -81.8 to -205.7 -16.6 -78.3, 20:00
61. Lookout over the crossing: from -190.6 -8.5 -97.9 to -199.3 -9.6 -102.7, 17:30, `occupied` shown
62. Stairs and lifts: from -153.0 -11.8 -72.4 to -142.6 -12.4 -69.2, 20:00

Edward Gary Street Garage:
63. From -7.6 -19.3 410.8 to -60.3 -23.3 382.2, 10:00. From the crossing with University Drive
64. From -23.7 -27.3 356.6 to -46.3 -27.3 368.0, 16:30. The way in
65. From -77.6 -19.3 375.2 to -94.3 -20.9 385.2, 20:00. Onto the ramp from level 4. Does it read as a round ramp?
66. From -82.6 -19.3 389.0 to -96.0 -22.3 380.4, 10:00. On the ramp, going down
67. From -87.5 -13.0 375.1 to -97.9 -19.3 387.8, 20:00. Down into the ramp from the roof, the view at the start of the chase
68. From -79.1 -28.9 371.8 to -70.3 -29.9 362.5, 20:00, `occupied` shown. Horses on level 1
69. From -99.0 -25.8 398.2 to -102.9 -27.5 402.1, 10:00. The sleeping place
70. From -75.6 -12.9 392.0 to -68.2 -14.0 397.5, 17:30, `occupied` shown
71. From -59.3 -26.1 382.7 to -51.4 -26.6 388.0, 20:00. Stairs and lifts on level 2
72. From -53.4 -19.1 361.0 to -41.8 -21.1 377.5, 16:30. The roof of the low front, from level 4

Matthews Street Garage:
35. From the street: from -428.5 3.3 -166.4 to -464.0 8.3 -144.9, 10:00. Does it read as a real car park, and do the bands of wall turn blue anywhere?
36. The way in: from -444.7 2.1 -143.5 to -460.1 1.9 -159.2, 20:00. Bar, island, lamps in the dark behind
37. Foot of a ramp: from -447.9 10.2 -208.3 to -460.7 9.8 -183.2, 20:00. Are the lamps enough to drive by, and are the dark stretches between them good?
38. Along a deck: from -445.9 10.2 -182.9 to -455.3 11.3 -164.3, 16:30. Columns, bays, ribs under the deck
39. Horses: from -479.9 2.1 -187.7 to -489.1 1.7 -185.3, 20:00, `occupied` shown
40. The lookout: from -471.3 20.3 -154.7 to -468.9 18.7 -142.7, 16:30, `occupied` shown
41. Roof, right after rain if there is such a weather: from -445.0 19.6 -204.1 to -483.2 18.8 -149.4, 16:30. Puddles
42. The lifts: from -511.3 13.3 -173.9 to -517.8 12.7 -175.4, 20:00

Sites from before:
1. Again, North Street: from -748.9 -1.8 284.8 to -791.7 11 268.1, 10:00. Is the sheathing grey now, and are the bands dull enough?
3. Again after `settle.mjs`: from -758.1 -1.2 298.6 to -791.9 10 282.1, 16:30. Is the view into the hall free?
5. Roof toward Old Main, right direction now: from -789.0 31.3 262.2 to -4.1 16 -10.6, 17:15. Can one see it over the parapet?
5b. Roof along its length: from -788.4 31.1 251.2 to -801.9 29.8 282.0, 10:00. Condensers, pipes, puddles: do the puddles read as water?
5c. Where the roofers stopped: from -788.6 31.2 292.8 to -793.9 29.6 282.1, 16:30
6. Again after `settle.mjs`, the yard: from -778.1 3 298.3 to -785.1 -1.5 297.2, 10:00. No tree and no grass left?
7. Sixth floor, by night this time: from -807.6 22.3 264.9 to -794.0 21.8 292.1, 20:00. Enough light to fight by?
7b. The drillers: from -804.9 22.3 272.5 to -797.8 21.2 278.0, 16:30
7c. The fitters: from -798.3 22.3 285.6 to -802.6 21.3 291.0, 16:30. Do the taped panes read as glass?
8. Horses in the hall: from -778.8 0.2 287.8 to -783.6 -0.8 279.2, 20:00, `occupied` shown. Do the horses read, and is the lantern enough?
9. Slot, by day: from -747.7 -0.1 271.8 to -791.7 13 270.1, 16:30, `occupied` shown, a few people on levels 5 to 7 near the edge. Do they read as people moving?
10. Loading deck, level 7: from -793.7 26.7 271.1 to -786.6 25 266.2, 16:30. Is it clear that one can step out there?
11. The same as 9 at 20:00. Do the lamps at the slot edges show who moves there?
12. Terrace hall from the corner: from -766.3 -1.6 310.5 to -785.0 2 288.2, 16:30, a few people in the hall. Is the frame readable behind the bare wire fence?
Thornton House:
13. Porch from West Woods Street: from -720.4 0.2 268.6 to -734.5 5.8 248.9, 10:00. Does it read as a house of 1907 and not as a new one? Is the metal roof too bright?
14. The porch gable from the greenhouses' side: from -735.5 0.6 274.2 to -734.0 5.8 253.1, 16:30, `occupied` shown. Is the king's cloth under the window too much?
15. Photographs: from -734.1 5.3 251.6 to -733.0 5.2 250.8, 20:00. Do the empty ovals read as cut-out faces from two metres?
16. Hall from the back door: from -738.5 5.3 243.2 to -732.7 4.8 253.5, 20:00. Is it light enough, and is the stair clear?
17. Meeting room: from -723.4 5.3 243.9 to -725.6 4.5 249.9, 16:30. Striped wallpaper, table, sliding doors: too dark or right?
18. Attic: from -724.0 8.6 243.0 to -735.9 8.0 249.6, 20:00, `occupied` shown. Do the bulbs and lanterns leave it readable?
19. Attic, table with the cut-out faces: from -732.8 8.5 255.4 to -733.6 7.7 256.9, 16:30. Can one tell what is on the table?
20. Garage from the drive: from -747.6 5.0 239.9 to -761.4 5.8 245.9, 10:00. Open bay against the light: does one see the cart and the car?
Greenhouses:
21. The yard at night: from -765.3 -1.8 324.3 to -745.1 -1.4 335.0, 20:00. The most important one. Do the violet room and the tomato rows glow through the walls, and does a person inside show?
22. From Sima Hall's side, from above: from -788.4 10.2 310.8 to -743.7 -2.3 331.7, 20:00. The violet as a landmark: too strong?
23. The street: from -727.8 -2.2 321.3 to -743.1 -1.3 328.9, 10:00. Panes are drawn only by bars, mist and old paint. Does it read as glass, or as an empty frame?
24. Propagation room: from -752.5 -2.0 318.3 to -744.8 -2.2 330.0, 10:00. Seedlings from two metres: do they hold?
25. Violet room: from -748.4 -2.0 324.2 to -744.4 -2.4 329.8, 20:00. Lamps, light on the leaves
26. Wild rice tanks: from -751.6 -2.0 359.5 to -743.1 -3.0 358.3, 16:30. Does the dark surface read as water?
27. Potting shed: from -758.6 -1.5 315.1 to -757.1 -2.3 305.8, 16:30, `occupied` shown. Light, and whether it is too full
28. Lab front: from -712.0 -3.3 325.4 to -726.7 -1.3 346.8, 10:00, `occupied` shown. Corrugated walls, banner, sign
The ground between:
29. The lane from the street: from -749.6 -2.0 278.8 to -762.8 -2.8 295.2, 10:00, `occupied` shown. Does it read as a held road? The new asphalt meets the ground's own paint here
30. The steps through the old wall: from -779.7 -0.9 319.4 to -781.9 -2.2 325.6, 16:30. Wall, bed and agaves; does grass grow through the bed?
31. From the blind: from -791.2 3.6 319.0 to -771.8 -2.8 307.0, 20:00, `occupied` shown. Is it too good a lookout? The violet should show below
32. The contractor's lot: from -779.6 -2.2 371.9 to -777.2 -3.0 357.2, 10:00. Pipes and spoil on the pale ground
33. Thornton's lawn from the porch: from -730.3 5.2 260.2 to -751.5 -2.2 278.0, 16:30, `occupied` shown. Stones, wall, watch; is the lawn too open?
34. The shuttle stop: from -752.7 -1.2 283.6 to -752.0 -1.4 276.0, 20:00. Lamp under the roof
## Needs from others
- **Parked cars on decks (all car parks).** A row in `parked.json` is `[model, x, z, yaw, seed, flags]` and both sides put the car on the terrain. Please allow a seventh value, the height of the floor in world metres. `src/sim/parking.ts` line 68: `const height = ...` returns that value when it is there. `src/client/vehicles/parked.ts` the same where it asks the terrain. Then add the rows from each `landmark-*/cars.json`: `position` is `[x, floor, z]`, `yaw` is the game's, `flags` are the game's. A car whose deck falls should fall or vanish with it.
- **Circuits** of the car parks: `l0` to `l4`, `stairs` and `roof` follow the town's power. `occupied` follows its set.
- **Office windows: one line in the shader, for all heroes.** I looked at `material.ts` and `look.ts`: there is no kind for offices to choose. Curtain, blind or nothing comes from a random number out of the panel's number and the building's place in memory, which no model knows. Please add in `makeGlass`:
  - after `shop = step(0.95, vInfo.y)`: `, office = step(0.5, vInfo.y).mul(sized.oneMinus())`
  - in `cloth`, after `.mul(shop.oneMinus())`: `.mul(office.oneMinus())`

  Then every hero pane with dirt 0.5 to 0.84, such as `glass#93a4ad@0.6`, has off-white blinds or nothing, and all others stay as they are. Thornton House is already marked `@0.6`; until the line is in, its curtains stay. `tsc` is clean with it; how it looks I cannot see here, and I left the file as it was.
- **Plants.** All three `hero.json` have `clear`, and step 8 made it larger: please run `tools/models/vegetation/settle.mjs` again, so that trees and grass leave the sites.
- **Glass that gives people away** (greenhouses). Today a breaking pane makes a sound for the players, but nobody in the simulation hears it. When a `panelBreak` names a panel of surface `glass`, `lure(game, point, reach)` from `src/sim/lure.ts` should run, as it does for a thrown bottle. A bottle reaches 14 m; I suggest 24 m for a pane.
- **A clear pane** (greenhouses). `makeGlass` in `src/client/world/buildings/material.ts` is opaque and paints a room behind every pane. A second kind, clear with a reflection, would finish the houses. Its name goes into `CLEAR` in `west-greenhouses/plan.py`, nothing else changes. Until then the panes show bars, mist and old paint, and one looks through between.
- The circuits `grow`, `house`, `heat`, `porch` and `garage` should follow the town's power. The violet should burn all night while there is power.
- `occupied` has to be hidden everywhere but in its mission.
- `src/client/stage/campus.ts`, near line 135: lamps of the circuit `occupied` (all three sites) should follow the set, as `camp` and `chapel` do. Now they follow the power and would burn with the set hidden.
- Paint the ground inside the site fence as gravel or dirt.
- `docs/CAMPUS.md`: the row of Sima Hall still says "missing".
- A wish: creaking boards. `west-thornton/PLACES.md` lists eight loose boards under "Creaking boards". A step there could call `s.noise` with a sound of its own, so that one hears people in the house. The sim has no such place today.
## Open
- **Mission 11 and the round ramp.** The mission's `deck` lies at (1299, -338), which is none of my five garages. The ramp that falls stands at Edward Gary Street, centre about (-95, 383). Either the chase goes through there, or `deck/helix.py` puts the same ramp where the mission is. The order of the columns is in `landmark-gary/drives.json`, see its `NOTES.md`. The truck takes the ramp at about 11 m/s, not at 70 km/h.
- Pleasant: the drive in the west lies on ground that the survey smooths; the edges of the new ground there are rough where they meet the old.
- **Which garage is in mission 13?** Its places lie at (-600, -36), in `lbj-garage`, "LBJ Student Center Parking Garage", with decks at 14.05 to 24.91. That folder was not in your list, so I leave it alone. If you want it, give it to me: the same library builds it.
- Woods: the north-east stair stands inside the outline; in the photograph its roof lies 2 m outside it.
- Matthews: how many decks there are and which ones stop at the hill is my guess from the eave and the slope (`NOTES.md`). A photo would settle it.
- Matthews: a fall takes everything above a lost column with it, also what stands on the decks. Players on a deck that falls get the game's one second of warning.
- Thornton House, a question for the story: every face in the hall's photographs has been cut out, and the ovals stand in a jar in the attic. Nothing explains it. Say so if a mission wants the reason, or if it should go.
- The brief puts James Street at the north-east corner. In `data/geo` it runs past the north-west one. I followed the data.
- The slabs add up to about 143,000 sq ft, not 168,000. `NOTES.md` says why.
- Steps 4 and 5 came as one commit, not two.
