state: ready
step: the commit for the first players (ea9eb35b), mission 13: done. This machine lends its processors (tools/cloud/runner.sh)

## Measured: the commit for the first players (ea9eb35b, `net8/`), mission 13
**On the network of mission 13 nothing speaks against putting it in front of players tonight.** Both games ran to the end without an error, nothing the players were told was lost or late, no jumps.

Commit ea9eb35b on trial, clean checkout of its own, four players, seed 1, `evening.ts 13-bus-loop --ping <p> --tour 30 --pulls --steps --jerks`. Corrections and jerks are per player and minute.
*old* is the old walk on 552917bc, *walk* the new walk alone on 558fd3ea (0aec911a is the same to the last digit).

| ping | >5 cm/min | | | | >30 cm/min | | | | jerks/min on foot | | | | jumps | | | | KB/s, top 5 s | | | |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | old | ec0bb15b | walk | **ea9eb35b** | old | ec0bb15b | walk | **ea9eb35b** | old | ec0bb15b | walk | **ea9eb35b** | old | ec0bb15b | walk | **ea9eb35b** | old | ec0bb15b | walk | **ea9eb35b** |
| 80 | 3.6 | 1.2 | 1.4 | **5.5** | 0 | 0 | 0 | **0.22** | 2.1 | 3.4 | 1.3 | **2** | 0 | 0 | 0 | **0** | 11.7, 17.8 | 12.2, 17.1 | 12.3, 16.9 | **12.5, 17.6** |
| 150 | 1.5 | 1.5 | 2.3 | **3** | 0 | 0 | 0.11 | **0.34** | 2.8 | 3.3 | 2.4 | **2.5** | 0 | 0 | 0 | **0** | 12.4, 16.6 | 13.7, 24.1 | 13.2, 23.4 | **13.6, 23.9** |

- **The higher number at 80 ms is one place:** act `out`, seconds 8 to 10, beside the bus [−602, 13.4, −45], 43 corrections, most about 5 cm, the worst 0.85 m. I played seed 2 as well for that: nothing there, 2.8 a minute in all.
- **At 150 ms, act `out`, second 13:** the bus is corrected by 1.39 m at the wheel, at 11 m/s. With seed 2 the bus has none over 30 cm, and 1.7 a minute in all.

**The bridge, played alone** (`--act tower --minutes 2.6`, `net8/tower/`), because the tour does not get that far:
- **The edge of the parking deck is still the worst place,** as on the walk alone: 23 corrections in a grip at 80 ms (seed 1, up to 1.26 m) and 15 at 150 ms (seed 2, up to 1.33 m). They come when somebody pulls up a friend who hangs there. `src/sim/heave.ts`, for the owner of the engine; it slides, nobody is stuck.
- **At 150 ms with seed 1 the bridge never began.** All four came up to the deck, but nobody up to the wall; three fell or went down again and were on the way up once more when the time was over. In the other two games it began after 69 and 72 s and ran through to the end. No fault of the line that I could see; whether people find the wall more easily I cannot say.

**What this cannot say.** Bots, one or two games for each cell. Other missions were not played on this commit.

## Measured: the build for the first players (8f79dc73, `net8/`), mission 07
**On the network of mission 07 nothing speaks against putting it in front of players tonight.** Both games ran to the end without an error, nothing was lost or late, no jumps.

Commit 8f79dc73 on trial, clean checkout of its own, four players, seed 1, `evening.ts 07-high-water --ping <p> --tour 30 --pulls --steps --jerks`. Corrections and jerks are per player and minute.
*old* is the old walk on 552917bc (`net6/` on cloud/encounter-groups).

| ping | >5 cm/min | | | >30 cm/min | | | jerks/min on foot | | | jumps | | | KB/s, top 5 s | | |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | old | ec0bb15b | **8f79dc73** | old | ec0bb15b | **8f79dc73** | old | ec0bb15b | **8f79dc73** | old | ec0bb15b | **8f79dc73** | old | ec0bb15b | **8f79dc73** |
| 80 | 6.9 | 17.1 | **4.2** | 0.66 | 2.09 | **0.05** | 5.4 | 5.9 | **1.8** | 0 | 0 | **0** | 13.6, 25.8 | 14.5, 33.9 | **14.3, 31.6** |
| 150 | 21.1 | 17.9 | **13.1** | 0.87 | 0.64 | **0.41** | 4.8 | 2.3 | **1.6** | 0 | 0 | **0** | 14.7, 31.2 | 14.4, 33.7 | **14.7, 31.2** |

- **What is left at 150 ms is one place:** act `water`, seconds 5 to 9, on foot in the mud, 206 of the 226 corrections, up to 0.64 m. ec0bb15b has 180 there. It is the crowd that pushes on the server only (`push()` in `content/missions/07-high-water/bed.ts`, proven on cloud/encounter-groups), not the walk.
- **The wave itself:** in the tour nobody got that far in thirty seconds, so I played `water` alone as well (`--act water --minutes 1.8`, `net8/water/`). It runs through at both pings, no jumps. Over 5 cm: 0.7 → 24.4 a minute at 80 ms, 14.7 → 22.3 at 150, nearly all in the same crowd before the wave. Over 30 cm: 0 → 0.74 and 1.25 → 0.63.
- **Soldiers near by in the wrong place** at 150 ms: 464 → 667 in 2436 looks, at 80 ms 355 → 391. One game each, cause not looked for.
- **At `drum`, second 3, a friend is pulled into a vehicle from 6.9 m away** (80 ms). On ec0bb15b too, 7.9 m.

**What this cannot say.** Bots, one game for each cell. Part of the difference is that they drove less this time. Other missions were not played on this commit.

## Measured: the final walk that goes live (558fd3ea, `net8/`), missions 11 and 13
**I found nothing in it that speaks against going live today.** All eight games ran to the end without an error.

Commit 558fd3ea (`src/shared/movement.ts` has the SHA-1 f656a794…), clean checkout, four players, `evening.ts <mission> --ping <p> --seed <s> --tour 30 --pulls --steps --jerks`.
Corrections and jerks are per player and minute. *old* is the old walk on 552917bc. Seed 1 of the two older versions is from `net8/` on cloud/encounter-groups, seed 2 I played here.

| mission | ping | seed | >5 cm/min | | | >30 cm/min | | | jerks/min on foot | | | jumps | | | KB/s, top 5 s | | |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | | | old | ec0bb15b | **558fd3ea** | old | ec0bb15b | **558fd3ea** | old | ec0bb15b | **558fd3ea** | old | ec0bb15b | **558fd3ea** | old | ec0bb15b | **558fd3ea** |
| 11-last-mile | 80 | 1 | 10.9 | 5.3 | **6.8** | 2.63 | 0.89 | **0.89** | 1.5 | 1.2 | **1.3** | 2 | 0 | **1** | 9.3, 13.9 | 9.5, 15.4 | **9.6, 17.3** |
| 11-last-mile | 80 | 2 | 6.1 | 7 | **6.3** | 1.44 | 0.82 | **0.68** | 0.9 | 1.7 | **1.1** | 0 | 0 | **0** | 8.8, 13.6 | 9.8, 15.7 | **9.4, 14.9** |
| 11-last-mile | 150 | 1 | 10.7 | 8.4 | **6.7** | 1.43 | 1.15 | **1.59** | 0.5 | 2.1 | **2** | 1 | 0 | **1** | 9.6, 15.1 | 9.7, 16.1 | **10.7, 29** |
| 11-last-mile | 150 | 2 | 7.5 | 7.6 | **9.6** | 1.05 | 1.38 | **1.38** | 3.5 | 1.7 | **1.6** | 0 | 0 | **0** | 10.1, 16 | 10.3, 15.7 | **10.2, 17.5** |
| 13-bus-loop | 80 | 1 | 3.6 | 1.2 | **1.4** | 0 | 0 | **0** | 2.1 | 3.4 | **1.3** | 0 | 0 | **0** | 11.7, 17.8 | 12.2, 17.1 | **12.3, 16.9** |
| 13-bus-loop | 80 | 2 | 3.5 | 1 | **1** | 0.54 | 0 | **0.11** | 3 | 2.4 | **2.9** | 0 | 0 | **0** | 11.6, 15.9 | 12.2, 17.5 | **11.4, 17.9** |
| 13-bus-loop | 150 | 1 | 1.5 | 1.5 | **2.3** | 0 | 0 | **0.11** | 2.8 | 3.3 | **2.4** | 0 | 0 | **0** | 12.4, 16.6 | 13.7, 24.1 | **13.2, 23.4** |
| 13-bus-loop | 150 | 2 | 2.9 | 2.6 | **0.3** | 0.23 | 0.23 | **0** | 2.1 | 2.5 | **2.2** | 0 | 0 | **0** | 12.9, 16.6 | 13.1, 18.3 | **10.8, 15.5** |
| **mean, 80 ms (jumps: sum)** | | | **6.03** | **3.62** | **3.88** | **1.15** | **0.43** | **0.42** | **1.88** | **2.17** | **1.65** | **2** | **0** | **1** | **10.3, 15.3** | **10.9, 16.4** | **10.7, 16.8** |
| **mean, 150 ms (jumps: sum)** | | | **5.65** | **5.03** | **4.72** | **0.68** | **0.69** | **0.77** | **2.23** | **2.40** | **2.05** | **1** | **0** | **1** | **11.2, 16.1** | **11.7, 18.6** | **11.2, 21.4** |

**Compared with 0aec911a, which this replaces:** only the length of the horses is new (`src/sim/horse.ts`). All four games of 13 are the same to the last digit; 11, which has riders, differs a little both ways.

**Worse than on ec0bb15b.** Counted are corrections over 5 cm:

| place | seed 1, ec0bb15b → now | seed 2, ec0bb15b → now | with seed 2 too? |
|---|---|---|---|
| **13, act `out`, about seconds 0 to 33, edge of the parking deck, 80 ms** (played on its own, see below) | 0 → **17** | 0 → **32** | **yes** |
| the same at 150 ms | 0 → **20** | 0 → 0 | no |
| 11, act `gold`, seconds 12 to 16 and 25, at the wheel, 80 ms | 34 → **67** | 59 → 59 | no |
| 11, act `gold`, seconds 16 to 17, 23 and 27, at the wheel, 150 ms | 64 → 49 | 56 → **89** | only seed 2 |
| 11, act `wagons`, seconds 22 to 27, the car, 150 ms | 0 → **9** | 14 → 15 | no |
| 13, act `over`, seconds 1 to 33, 8 to 19 cm each, 150 ms | 4 → **18** | 6 → 0 | no |

- **The two jumps in 11** are the pick-up being corrected: 2.57 m (150 ms, seed 1, act `run`, second 29) and 2.76 m (80 ms, seed 1, act `gold`, second 21). Counted is what is over 2.5 m; ec0bb15b has 2.49 m, the old walk 5.87 m. Seed 2 has none.
- **29 KB/s in 11 at 150 ms, seed 1:** one second, 113 s. All four had gone down and the game went back to the checkpoint. Two arrows were not told in that same moment. Seed 2 has 17.5.
- **Whoever is not on the truck yet when `ride` begins in 11 is pulled onto it**, up to 29 m. The mission does that, on ec0bb15b too (34 and 32 m). It is not counted as a jump in the table.

**What this cannot say.** Bots, two games for each cell: a difference of a few corrections a minute is chance. The old walk is not quite the same journey: `bed` and `ride` in 11 did not exist on 552917bc.
Mission 13 changed between ec0bb15b and 558fd3ea: `tower` now begins at the wall and has one step more, so the thirty seconds of the tour no longer reach the moving bridge. So I played it on its own as well:

**13, `--act tower --minutes 2.6`, the whole bridge and the start of `out`** (`net8/tower/`). The four games on 558fd3ea are the same to the last digit as on 0aec911a.

| ping, seed | >5 cm/min, ec0bb15b → now | >30 cm/min | jumps | corrections in a grip in `out`, now |
|---|---|---|---|---|
| 80, 1 | 1.1 → 3.9 | 0 → 0.94 | 0 → 0 | 17, worst 1.61 m |
| 80, 2 | 3.9 → 4.5 | 0.1 → **2.18** | 0 → 0 | 32, worst 1.47 m |
| 150, 1 | 3.7 → 2.7 | 0.66 → 1.21 | 0 → 0 | 20, worst 2.27 m |
| 150, 2 | 3.7 → 2.3 | 0.55 → 0 | 0 → 0 | 0 |

- **On the bridge itself nothing got worse.** What is worse comes after it, **in both seeds: `out`, about seconds 0 to 33, at the edge of the parking deck** [−610, 24.9, −45]. Somebody hangs there, a friend presses use and takes the hand, and the server moves that friend to the edge. His own screen does not know (`src/sim/heave.ts:183`), so he is pulled there, over and over. On ec0bb15b nobody hung there in four games.
- **It does not need the new walk.** It also came with `--gait 1` (1 of 3 games, played on 0aec911a) and on ec0bb15b with only the new mission 13 (1 of 3). With the final walk it was 3 of 4. That is too few to say whether the walk makes it more frequent. The fault itself is older: I had it in 09 on 4866962e. For the owner of the engine.
- Until the first of them stands at the wall it takes 65 to 84 s with the new walk and 49 to 56 s with the old one on the same commit. The network has no part in that.

## Repairs of the network faults
**For builds from 5a86579a on: `tests/needs/net/on-3f44bfb3/`** (1b, 2, 3, 5, 6; own-tick.ts has cured 1 and 4). What follows is the first set, for 4866962e.
Patches one by one in `tests/needs/net/`, with cause, proof, test and owner in its `README.md`. The engine in this branch is unpatched.
Ready: `1-load`, `1b-dragged-on-the-load`, `2-told`, `3-locked-door`, `4-horse`, `5-use-key`, `6-hung-by-hand`, in this order.

Checked together: `tests/net` 102 of 102, `tests/sim` 715 of 715, 33 recordings of all sixteen missions the same to the last digit of the state.
No patch touches `src/shared/movement.ts`, soldiers or speeds.

**Open**
- The way of the horses in 15 has kinks at the ramp of the pool, 0.21 m, on a clean line too. For the author of 15.
- Whoever takes a friend's hand at an edge is moved up to 2.2 m by `src/sim/heave.ts` without his own screen knowing (09, 151.9 s).
- When somebody really changes seats in a car, his figure hops for the others (`src/client/characters/players`). Not touched, there is no graphics chip here.

**Needs from others:** `src/client/stage/heave.ts:178` draws moving pieces at the player's own clock, but friends and soldiers at the clock of the playout.
On a load at 11 to 16 m/s friends are drawn about ten ticks, 3.7 to 5 m, behind it. Found by reading and calculating, not seen in a picture. Not patched, not asked for.

## Network matrix on e5d77a39: all sixteen missions
Clean checkout of `e5d77a39` (the newest commit of build when I fetched), `tools/cloud/setup.sh --no-check`. Raw outputs in `net5/`, replays that show a cause in `net5/watch/`. Compared with `86eaa4c4` (`net3/` of this branch and of the three branches that measured the other missions). Nothing repaired.

### The five worst things
All five are at ping 80 or 150. One evening each, seed 1.

1. **14-office-hours, act `site` (step `site/3`), 64.1 s, twelve minutes at ping 150: a friend falls off the load of the crane.** His picture jumps back 11.78 m and he falls for a second before he is brought after the others at 65.0 s. The replay shows how: from 63.8 to 64.07 s the server leaves him standing still in the air at one spot while the load goes on under him and his own screen still rides on it. It looks as if a passenger is only carried on in ticks in which steps of his arrive; that is my reading, I have not looked for the line. Two friends who lie there are carried in single leaps of 4 to 5 m in the same seconds (63.5 and 64.4 s).
2. **15-open-gym, act `ride` (step `ride/5`), 103.7 s, twelve minutes at ping 150: 6.85 m at the horse.** It is not one moment: 110 corrections over 30 cm at the horse from 62 to 113 s, for all four friends together. With the ride alone at ping 150 it is 85, and still 87 with the "use" key held back, so this is not the test players' doing.
3. **04-new-year, act `The tower` (step `The tower/2`), 330.8 s, twelve minutes at ping 150: 6.93 m**, before that 5.98 m at 323.1 s and 5.21 m at 324.3 s. Whoever steps off the edge is put back, and **the server does not say so every time**, so the player sees the jump instead of the blink. The same in **09-top-down, `cloth`, 166.9 s: 6.11 m** and **10-epiphany, `court`, 141.8 s: 4.07 m** (both tours at 150). In the stretches I replayed, 3 of 17, 6 of 32 and 8 of 26 put-backs were not told. `unsaid()` in `src/sim/index.ts` tells only what is further than 1.3 m + 1.2 m for every step worked off in that tick: a put-back of less than 2.5 m is never told, and when 7 or 8 steps come at once after a gap, nothing under 9.7 to 10.9 m is.
4. **04-new-year, act `The bowl`, from 64 to 654 s, twelve minutes at ping 80: 367 corrections over 30 cm in ten minutes**, 9 a minute for each friend, in the crowd (195), on foot (146) and while dragging (22); the worst 1.95 m at 87.9 s and again at 475.6 s. At ping 150 it is 189 in four and a half minutes, the worst 2.34 m at 67.3 s. Still less than half of what it was a minute on `86eaa4c4`.
5. **03-dine-in, act `among`, 33.8 s, twelve minutes at ping 150: 4.03 m.** From 17 to 38 s one friend runs past the van on his own screen while the server holds him at the same spot beside it, and he is pulled back 42 times. The tour at 150 has it too (24 times). The corrections I compared are the same to the centimetre as on `86eaa4c4`, so nothing has touched it.

Close behind: 13-bus-loop `queue` 154.5 s at 150 (4.19 m on foot, cause not looked into); 02-toll-road `out/9` 215.2 s at 80 and 359.3 s at 150 (3.85 and 3.78 m: the server lets him hang on the edge, his own screen does not); 05-still-water `call` 284.6 s in the tour at 150 (3.72 m on foot); 11-last-mile `run` 649.1 s at 80 (3.36 m at the wheel); 09-top-down `drive` 442.4 s at 150 (3.23 m at the wheel).

**Not on the list although the numbers are the largest of all:** the jerks up to 16.9 m in the bus of 08-command-performance, act `page`. The test players press "use" and change seats all the time. The act alone gives 183, 210 and 204 jerks a minute at 20, 80 and 150, and 0 at all three with the key held back.

### What ran
- **117 of 117 jobs**, exit code 0, nothing on the error output, no `stopped`: 16 `life.ts`, 96 evenings, 3 rides, 2 single games. Nothing was skipped, none took more than twenty minutes.
- The longest: 05-still-water, twelve minutes, 16 min 46 s at ping 80, about 15 min 20 s at 20 and 150, for 8 to 9 minutes of play. The old mission 05 took about one minute. Next is 02 with 8 min 53 s. Four jobs at a time.
- **What is counted has changed a little:** `friends.ts` now counts a jump within 1.5 s after a restart from a checkpoint as "put somewhere", so some jumps and corrections disappear by counting alone; that cannot be recounted from the old outputs. `life.ts` now waits up to 2 s before it calls something wrong, and its `loading` case says "good" without having compared anything when there is no wall near the start.

### life.ts
**127 of 128 cases good.** The one: 03-dine-in `late`: "the third stands 16 m from the nearest friend (10 s)". The faults of the last time in 02, 04, 05 and 09 are gone; part of that can be the longer wait.

### The two single games
| game | two answers at once | seen | sent | not asked |
|---|---|---|---|---|
| 12-quiet-floor `still,blast`, seed 1 | **0 s** | `still` at 4:02, `indoors` at 5:09 | — | bell 1, the same goal again 1 |
| 13-bus-loop `roof,indoors`, seed 2 | **0 s** | none | 1 | fuse 2 |

In the second game no answer was ever seen, so its 0 s proves little.

### Mission 15, the ride alone (`--act ride --minutes 1.2`)
Jerks of the picture a minute of riding:

| ping | friend 0 / 1 / 2 / 3 | worst | the same without the "use" key | worst | corrections >30 cm a minute, with / without the key |
|---|---|---|---|---|---|
| 20 | 241 / 250 / 233 / 237 | 1.82 m | 19 / 17 / 16 / 11 | 1.91 m | 2.96 / 2.54 |
| 80 | 192 / 227 / 219 / 268 | 3.00 m | 14 / 14 / 11 / 29 | 3.00 m | 3.96 / 2.86 |
| 150 | 244 / 311 / 262 / 273 | 6.50 m | 28 / 78 / 81 / 85 | 3.93 m | 19.97 / 20.21 |

The left half is mostly the test players' "use" key; the right half is the ride. More on it in the next section.

### The twelve missions there were before, old → new
Averages over the twelve:

| | ping 20 | ping 80 | ping 150 |
|---|---|---|---|
| tour, >5 cm a minute | 9.71 → 3.12 | 10.70 → 4.52 | 12.70 → 6.08 |
| tour, >30 cm a minute | 0.42 → 0.22 | 1.85 → 0.85 | 2.87 → 1.49 |
| tour, jumps in a game | 0.00 → 0.08 | 1.17 → 0.17 | 2.17 → 0.58 |
| 12 min, >5 cm a minute | 9.49 → 9.85 | 20.08 → 8.19 | 22.30 → 7.80 |
| 12 min, >30 cm a minute | 0.82 → 0.56 | 2.75 → 1.84 | 4.51 → 2.24 |
| 12 min, jumps in a game | 1.25 → 0.00 | 2.00 → 0.50 | 4.17 → 2.58 |

- **Better nearly everywhere:** fewer corrections over 5 cm in 65 of 72 runs, over 30 cm in 49 (more in 21), less sent in 63. The one that did not get better is over 5 cm in the 12-minute runs at ping 20, and that is 04 (33.6 → 60.9, `The bowl`) and 02 (12.1 → 21.7, `out`). Jerks while riding rose in the tour of 01 at 80 (34 → 250 a minute, around getting in and out in `overpass`); I have not checked how much of that is the "use" key.
- **Finish now and did not before:** 14 at all three pings, 01 and 04 at 150, 11 at 80, 12 at 20.
- **Do not finish now and did before:** 04 at 20 (`The bowl`), 10 at 20 (`star`, three restarts, at 3:06, 3:30 and 11:20), 12 at 150 (`dark`), 13 at 150 (`out`). One evening each: for 04 I found chance and the clock when I looked at 80 and 150, see below; for the others I cannot say.
- **As before not finished:** 02 at 20, 04 at 80 (now gets as far as `Out`), 11 at 20 and 150, 12 at 80, 15 at all three.
- The 15 jumps left in 03 at 150 are the friend at the van (number 5).
- Mission 15 on `86eaa4c4` was measured with a Blanco Hall built by hand, and the old tour of 07 at ping 20 had stopped with an error before its end.

All numbers a minute, except jumps (in the game). "Worst correction" leaves out getting in and out and what the mission has told; "tour" gives every act 30 s.

| run | ping | minutes | finished | >5 cm | >30 cm | jumps | jerks on foot | jerks riding | KB/s | worst correction now |
|---|---|---|---|---|---|---|---|---|---|---|
| 01-quiet-hours tour | 20 | 3.1 → 3.1 | 4 → 4 | 6.4 → 2.3 | 0.44 → 0.35 | 0 → 0 | 1.2 → 1.8 | 31.2 → 52.3 | 13.8 → 11.1 | 1.17 m, `drive`, 145.1 s, in a crowd |
| 01-quiet-hours tour | 80 | 3.1 → 3.1 | 4 → 4 | 15 → 4.6 | 2.81 → 0.91 | 0 → 0 | 1.6 → 2.9 | 34.0 → 249.7 | 13.8 → 11 | 1.4 m, `armed`, 72.9 s, on a moving piece |
| 01-quiet-hours tour | 150 | 3.1 → 3.1 | 4 → 4 | 15.1 → 6.4 | 3.06 → 2.77 | 4 → 0 | 3.8 → 3.0 | 33.3 → 13.5 | 13 → 11.6 | 1.55 m, `over`, 183.6 s, on foot |
| 01-quiet-hours 12 min | 20 | 8.2 → 10.3 | 4 → 4 | 5.7 → 3.9 | 0.39 → 0.34 | 3 → 0 | 1.7 → 1.1 | 7.9 → 9.7 | 15.3 → 11.7 | 1.08 m, `drive`, 342.6 s, on foot |
| 01-quiet-hours 12 min | 80 | 11.7 → 9.5 | 4 → 4 | 8.3 → 4.6 | 1.43 → 1.64 | 3 → 0 | 1.7 → 2.1 | 4.7 → 22.1 | 15.1 → 11.6 | 1.69 m, `drive`, 519.1 s, on foot |
| 01-quiet-hours 12 min | 150 | 12.1 → 7.4 | 0 → 4 | 9.8 → 7.6 | 2.8 → 2.81 | 3 → 0 | 1.2 → 1.7 | 45.4 → 9.6 | 13.8 → 11 | 2.45 m, `drive`, 376.8 s, at the wheel |
| 02-toll-road tour | 20 | 2.6 → 2.6 | 0 → 0 | 15.5 → 1.7 | 0.21 → 0.42 | 0 → 0 | 2.5 → 1.7 | 6.0 → 8.2 | 25.4 → 20.9 | 1.8 m, `strip`, 32.5 s, at the wheel |
| 02-toll-road tour | 80 | 2.6 → 2.6 | 0 → 0 | 6.7 → 5.6 | 1.09 → 0.65 | 0 → 0 | 1.9 → 1.6 | 10.3 → 6.7 | 27 → 21.4 | 0.82 m, `line`, 16.7 s, at the wheel |
| 02-toll-road tour | 150 | 2.6 → 2.6 | 0 → 0 | 27.8 → 6.7 | 3.88 → 0.68 | 1 → 1 | 2.2 → 1.3 | 7.3 → 7.2 | 26.1 → 23.1 | 2.65 m, `gate`, 49.5 s, at the wheel |
| 02-toll-road 12 min | 20 | 12.1 → 12.1 | 0 → 0, stays in `out` | 12.1 → 21.7 | 1.13 → 0.51 | 4 → 0 | 1.9 → 1.1 | 12.1 → 6.6 | 20.5 → 16.5 | 1.8 m, `strip`, 32.5 s, at the wheel |
| 02-toll-road 12 min | 80 | 9.4 → 4.6 | 4 → 4 | 11.9 → 22.3 | 3.31 → 3.44 | 0 → 2 | 1.6 → 2.8 | 9.3 → 9.9 | 18.9 → 22 | 3.85 m, `out/9`, 215.2 s, stunt hang |
| 02-toll-road 12 min | 150 | 3.4 → 6.9 | 4 → 4 | 21.8 → 10.1 | 3.94 → 1.7 | 3 → 1 | 5.3 → 3.9 | 8.6 → 10.0 | 23 → 18.9 | 3.78 m, `out/9`, 359.3 s, stunt hang |
| 03-dine-in tour | 20 | 2.6 → 2.6 | 0 → 0 | 1.6 → 1.9 | 0.21 → 0.42 | 0 → 0 | 0.0 → 0.7 | 0.0 → 0.0 | 11.8 → 10.1 | 0.99 m, `house`, 63.6 s, on foot |
| 03-dine-in tour | 80 | 2.6 → 2.6 | 0 → 0 | 2.8 → 1.3 | 0.54 → 0.65 | 0 → 0 | 0.5 → 0.2 | 0.0 → 0.0 | 14.6 → 11.5 | 0.84 m, `house`, 64.2 s, on foot |
| 03-dine-in tour | 150 | 2.6 → 2.6 | 0 → 0 | 8.9 → 6.7 | 3.42 → 3.42 | 0 → 0 | 2.1 → 2.4 | 0.0 → 0.0 | 15.5 → 11.9 | 2.49 m, `among`, 29.2 s, beside a vehicle |
| 03-dine-in 12 min | 20 | 5.4 → 4.4 | 4 → 4 | 2.5 → 0.9 | 0.3 → 0 | 0 → 0 | 0.0 → 0.2 | 0.0 → 0.0 | 12.6 → 10.3 | — |
| 03-dine-in 12 min | 80 | 5.4 → 4.8 | 4 → 4 | 2.9 → 2.3 | 0.46 → 0.53 | 0 → 0 | 0.5 → 0.4 | 0.0 → 0.0 | 11.2 → 11 | 0.94 m, `supper/4`, 152.1 s, on foot |
| 03-dine-in 12 min | 150 | 5.6 → 4.8 | 4 → 4 | 6.5 → 5.1 | 2.84 → 3.2 | 15 → 15 | 2.5 → 3.3 | 0.0 → 0.0 | 14.3 → 10.9 | 4.03 m, `among`, 33.8 s, beside a vehicle |
| 04-new-year tour | 20 | 2.1 → 2.1 | 0 → 0 | 21.5 → 6.9 | 1.81 → 0.26 | 0 → 0 | 0.6 → 0.4 | 0.0 → 0.0 | 8.9 → 9.5 | 0.35 m, `Out`, 109.1 s, on foot |
| 04-new-year tour | 80 | 2.1 → 2.1 | 0 → 0 | 27.8 → 8.1 | 7.69 → 2.29 | 0 → 0 | 2.2 → 0.4 | 0.0 → 0.0 | 9.7 → 10.1 | 1.45 m, `Out`, 118.7 s, on foot |
| 04-new-year tour | 150 | 2.1 → 2.1 | 0 → 0 | 26 → 13.7 | 6.26 → 4.55 | 0 → 0 | 3.5 → 1.1 | 0.0 → 0.0 | 10.5 → 10.3 | 1.56 m, `The bowl`, 41.5 s, on foot |
| 04-new-year 12 min | 20 | 7.6 → 12.1 | 4 → 0, stays in `The bowl` | 33.6 → 60.9 | 3.12 → 3.84 | 0 → 0 | 1.7 → 0.7 | 0.0 → 0.0 | 8.3 → 7.6 | 1.53 m, `The bowl`, 621.8 s, on foot |
| 04-new-year 12 min | 80 | 12.1 → 12.1 | 0 → 0, stays in `Out` | 124 → 40.4 | 17.83 → 8.67 | 3 → 0 | 2.5 → 1.7 | 0.0 → 0.0 | 8.5 → 8.3 | 1.95 m, `The bowl`, 475.6 s, on foot |
| 04-new-year 12 min | 150 | 12.1 → 6.5 | 0 → 4 | 160.5 → 37.4 | 30.22 → 9.97 | 6 → 3 | 5.2 → 2.6 | 0.0 → 0.0 | 8.4 → 10.1 | 6.93 m, `The tower/2`, 330.8 s, on a moving piece |
| 07-high-water tour | 20 | 2 → 2.6 | 0 → 4 | 5.1 → 0.5 | 0 → 0.1 | 0 → 0 | 3.7 → 1.4 | 0.0 → 0.0 | 26.1 → 17.7 | 0.52 m, `bed`, 49.4 s, on foot |
| 07-high-water tour | 80 | 2.6 → 2.6 | 4 → 4 | 7.2 → 1.6 | 0 → 0.33 | 0 → 0 | 3.1 → 2.1 | 0.0 → 0.0 | 20.9 → 19.1 | 0.44 m, `bed`, 35 s, in a crowd |
| 07-high-water tour | 150 | 2.6 → 2.6 | 4 → 4 | 10 → 0.8 | 2.05 → 0.57 | 0 → 0 | 2.1 → 4.1 | 0.0 → 0.0 | 24.5 → 17.9 | 1.33 m, `water/3`, 105.9 s, stunt swept |
| 07-high-water 12 min | 20 | 2.6 → 2.6 | 4 → 4 | 7.6 → 1.2 | 0 → 0.21 | 0 → 0 | 3.8 → 5.4 | 0.0 → 0.0 | 26.7 → 19.5 | 0.64 m, `water/4`, 130.6 s, stunt grip |
| 07-high-water 12 min | 80 | 4.2 → 2.3 | 4 → 4 | 8 → 4.4 | 0.33 → 1.22 | 0 → 0 | 3.2 → 5.5 | 0.0 → 0.0 | 20.5 → 19.9 | 1.31 m, `water/4`, 113.4 s, stunt grip |
| 07-high-water 12 min | 150 | 2.4 → 3.4 | 4 → 4 | 7.2 → 1.9 | 0.49 → 0.6 | 0 → 0 | 4.1 → 5.2 | 0.0 → 0.0 | 24.4 → 17.3 | 1.49 m, `dam`, 59.3 s, in a crowd |
| 10-epiphany tour | 20 | 3.1 → 3.1 | 0 → 4 | 18.6 → 2.9 | 0.26 → 0.35 | 0 → 1 | 5.6 → 4.4 | 0.0 → 0.0 | 21.8 → 14 | 3.39 m, `court`, 138.7 s, on a moving piece |
| 10-epiphany tour | 80 | 3.1 → 3.1 | 0 → 0 | 10.9 → 1.5 | 2.09 → 0.18 | 12 → 1 | 5.3 → 2.8 | 0.0 → 0.0 | 22.4 → 14.6 | 3.72 m, `court`, 134.7 s, on a moving piece |
| 10-epiphany tour | 150 | 3.1 → 3.1 | 0 → 0 | 11.5 → 6.1 | 1.91 → 1.34 | 5 → 5 | 5.2 → 5.9 | 0.0 → 0.0 | 23.1 → 14.8 | 4.07 m, `court`, 141.8 s, on a moving piece |
| 10-epiphany 12 min | 20 | 3.1 → 12.1 | 4 → 0, stays in `star` | 4.3 → 3.4 | 1.19 → 0.24 | 4 → 0 | 5.1 → 1.7 | 0.0 → 0.0 | 18.9 → 9.1 | 1.15 m, `star`, 675.8 s, in a crowd |
| 10-epiphany 12 min | 80 | 2.9 → 5.7 | 4 → 4 | 5.6 → 1.6 | 1.05 → 0.39 | 0 → 0 | 0.7 → 1.7 | 0.0 → 0.0 | 21.4 → 10.6 | 0.8 m, `houses`, 179.9 s, in a crowd |
| 10-epiphany 12 min | 150 | 5.2 → 4.3 | 4 → 4 | 6.2 → 0.8 | 1.13 → 0.14 | 4 → 0 | 3.1 → 4.1 | 0.0 → 0.0 | 19.3 → 12.9 | 0.47 m, `star`, 212.2 s, on foot |
| 11-last-mile tour | 20 | 3.1 → 3.1 | 4 → 4 | 19.5 → 13.9 | 0.78 → 0.44 | 0 → 0 | 1.2 → 0.0 | 3.3 → 1.8 | 12.9 → 7.9 | 0.65 m, `load`, 12.9 s, beside a vehicle |
| 11-last-mile tour | 80 | 3.1 → 3.1 | 4 → 4 | 23.1 → 15 | 3.26 → 2.27 | 2 → 0 | 1.4 → 2.5 | 0.0 → 5.7 | 14.1 → 8.7 | 2.32 m, `wagons`, 118.1 s, at the wheel |
| 11-last-mile tour | 150 | 3.1 → 3.1 | 4 → 4 | 10.5 → 15.1 | 2.1 → 2.48 | 2 → 0 | 3.5 → 2.6 | 9.7 → 5.9 | 12.8 → 9.9 | 1.82 m, `chase`, 15.8 s, beside a vehicle |
| 11-last-mile 12 min | 20 | 12.1 → 12.1 | 0 → 0, stays in `run` | 7.4 → 5 | 0.73 → 0.33 | 0 → 0 | 2.3 → 1.5 | 8.2 → 7.7 | 9.5 → 9.4 | 0.73 m, `run`, 593.3 s, on foot |
| 11-last-mile 12 min | 80 | 12.1 → 11.9 | 0 → 4 | 8.8 → 7.1 | 0.78 → 1.69 | 1 → 2 | 1.5 → 0.8 | 5.4 → 8.6 | 11.7 → 10 | 3.36 m, `run`, 649.1 s, at the wheel |
| 11-last-mile 12 min | 150 | 12.1 → 12.1 | 0 → 0, stays in `wagons` | 8.8 → 9.8 | 1.28 → 1.43 | 0 → 0 | 1.2 → 2.3 | 7.9 → 6.2 | 9.1 → 9.3 | 2.37 m, `run`, 163.6 s, at the wheel |
| 12-quiet-floor tour | 20 | 2.6 → 2.6 | 0 → 0 | 3.6 → 0.3 | 0.1 → 0 | 0 → 0 | 4.0 → 2.5 | 0.0 → 0.0 | 7.1 → 6.9 | — |
| 12-quiet-floor tour | 80 | 2.6 → 2.6 | 0 → 0 | 5.5 → 3.6 | 0.98 → 1.19 | 0 → 0 | 2.2 → 3.4 | 0.0 → 0.0 | 7.4 → 6.4 | 0.97 m, `door`, 95.1 s, on foot |
| 12-quiet-floor tour | 150 | 2.6 → 2.6 | 0 → 0 | 8 → 1.7 | 0.8 → 0.34 | 0 → 0 | 2.7 → 2.0 | 0.0 → 0.0 | 8.3 → 7.4 | 1 m, `door`, 100.8 s, downed |
| 12-quiet-floor 12 min | 20 | 12.1 → 9.1 | 0 → 4 | 2.8 → 0.9 | 0.22 → 0.18 | 4 → 0 | 3.9 → 4.5 | 0.0 → 0.0 | 7.2 → 7.5 | 0.78 m, `door`, 529.1 s, on foot |
| 12-quiet-floor 12 min | 80 | 12.1 → 12.1 | 0 → 0, stays in `dark` | 5.7 → 0.9 | 1.31 → 0.39 | 0 → 0 | 5.0 → 4.8 | 0.0 → 0.0 | 6.8 → 6.8 | 1.46 m, `quiet`, 121 s, on foot |
| 12-quiet-floor 12 min | 150 | 6.6 → 12.1 | 4 → 0, stays in `dark` | 5.3 → 1.9 | 0.72 → 0.56 | 0 → 0 | 4.6 → 5.4 | 0.0 → 0.0 | 7.7 → 6.9 | 1.89 m, `dark`, 587.6 s, on foot |
| 13-bus-loop tour | 20 | 2.6 → 2.6 | 4 → 4 | 13.8 → 2.2 | 0.52 → 0 | 0 → 0 | 2.1 → 3.0 | 0.0 → 0.0 | 11.3 → 10 | — |
| 13-bus-loop tour | 80 | 2.6 → 2.6 | 4 → 4 | 8.8 → 3.6 | 0.54 → 0.43 | 0 → 0 | 2.6 → 2.7 | 0.0 → 0.0 | 12.9 → 11.2 | 0.42 m, `out`, 117.8 s, on foot |
| 13-bus-loop tour | 150 | 2.6 → 2.6 | 4 → 4 | 8.8 → 6 | 0.91 → 0.34 | 0 → 0 | 5.8 → 1.5 | 0.0 → 0.0 | 13.2 → 11.8 | 0.63 m, `queue`, 45.1 s, on foot |
| 13-bus-loop 12 min | 20 | 9.3 → 8.5 | 4 → 4 | 21 → 14.5 | 0.77 → 0.38 | 0 → 0 | 3.7 → 5.5 | 7.8 → 4.8 | 10.2 → 9.2 | 1.29 m, `out`, 425 s, stunt grip |
| 13-bus-loop 12 min | 80 | 8 → 9.9 | 4 → 4 | 42.4 → 2.6 | 2.01 → 0.34 | 0 → 0 | 2.8 → 10.1 | 8.5 → 0.0 | 10.7 → 9.9 | 2.32 m, `out`, 446.1 s, stunt grip |
| 13-bus-loop 12 min | 150 | 11.4 → 12.1 | 4 → 0, stays in `out` | 18.7 → 3 | 2.83 → 0.41 | 0 → 1 | 15.0 → 7.9 | 0.0 → 7.2 | 10.9 → 10.7 | 4.19 m, `queue`, 154.5 s, on foot |
| 14-office-hours tour | 20 | 3.1 → 3.1 | 4 → 4 | 3.6 → 2.1 | 0.26 → 0.09 | 0 → 0 | 1.7 → 2.2 | 0.0 → 0.0 | 15 → 11.9 | 0.58 m, `forge/-1`, 44 s, on foot |
| 14-office-hours tour | 80 | 3.1 → 3.1 | 4 → 4 | 5.9 → 1.1 | 1.18 → 0 | 0 → 0 | 2.0 → 2.4 | 0.0 → 0.0 | 15.8 → 11.4 | — |
| 14-office-hours tour | 150 | 3.1 → 3.1 | 4 → 4 | 6.1 → 3.1 | 0.96 → 0.48 | 0 → 0 | 2.8 → 2.2 | 0.0 → 11.5 | 16.2 → 11.7 | 0.64 m, `store`, 70.2 s, on foot |
| 14-office-hours 12 min | 20 | 12.1 → 7 | 0 → 4 | 7.1 → 1.5 | 0.82 → 0.15 | 0 → 0 | 2.5 → 3.0 | 0.0 → 0.0 | 12.2 → 10.8 | 2.16 m, `site/2`, 49.5 s, on a moving piece |
| 14-office-hours 12 min | 80 | 12.1 → 6.4 | 0 → 4 | 6.5 → 4.2 | 0.71 → 1.14 | 3 → 0 | 2.2 → 3.1 | 0.0 → 0.0 | 13.3 → 12 | 1.4 m, `learned`, 326.9 s, on foot |
| 14-office-hours 12 min | 150 | 12.1 → 8.8 | 0 → 4 | 5 → 5.5 | 1.18 → 1.43 | 9 → 4 | 1.6 → 2.6 | 0.0 → 0.0 | 13.2 → 12.2 | 11.78 m, `site/3`, 64.1 s, on foot |
| 15-open-gym tour | 20 | 4.6 → 4.6 | 4 → 4 | 5.2 → 2.2 | 0.47 → 0.23 | 0 → 0 | 1.6 → 1.2 | 4.9 → 0.0 | 19.5 → 15.4 | 0.6 m, `officers`, 206.4 s, on foot |
| 15-open-gym tour | 80 | 4.6 → 4.6 | 4 → 4 | 8.4 → 6.2 | 1.04 → 0.85 | 0 → 1 | 1.3 → 1.4 | 7.2 → 46.2 | 19.3 → 16.5 | 3.02 m, `field`, 136 s, at the wheel |
| 15-open-gym tour | 150 | 4.6 → 4.6 | 4 → 4 | 13.7 → 5.7 | 8.21 → 0.77 | 14 → 1 | 2.9 → 1.8 | 40.9 → 30.5 | 20 → 15.3 | 2.64 m, `ridge`, 231.4 s, at the wheel |
| 15-open-gym 12 min | 20 | 12.1 → 12.1 | 0 → 0, stays in `officers` | 5.9 → 3.3 | 1.06 → 0.51 | 0 → 0 | 2.0 → 3.0 | 25.0 → 155.4 | 15.5 → 12.3 | 2.48 m, `ride/5`, 215.5 s, at the wheel |
| 15-open-gym 12 min | 80 | 12.1 → 12.1 | 0 → 0, stays in `ridge` | 12 → 6.7 | 2.62 → 2.23 | 14 → 2 | 2.6 → 4.5 | 7.3 → 160.7 | 15.6 → 12.8 | 2.74 m, `officers`, 328.1 s, at the wheel |
| 15-open-gym 12 min | 150 | 12.1 → 12.1 | 0 → 0, stays in `officers` | 13.1 → 9.2 | 6.08 → 4.47 | 10 → 7 | 2.7 → 4.6 | 20.3 → 219.3 | 16.1 → 14.3 | 6.85 m, `ride/5`, 103.7 s, at the wheel |
| 16-first-day tour | 20 | 2.6 → 2.6 | 4 → 4 | 2.1 → 0.6 | 0 → 0 | 0 → 0 | 1.9 → 0.9 | 0.0 → 0.0 | 22.8 → 23.6 | — |
| 16-first-day tour | 80 | 2.6 → 2.6 | 4 → 4 | 6.3 → 2.1 | 0.98 → 0.43 | 0 → 0 | 3.4 → 2.6 | 0.0 → 0.0 | 22.8 → 22.8 | 0.58 m, `quad`, 38.4 s, in a crowd |
| 16-first-day tour | 150 | 2.6 → 2.6 | 4 → 4 | 6 → 0.9 | 0.91 → 0.11 | 0 → 0 | 1.2 → 3.1 | 0.0 → 0.0 | 22.4 → 22.1 | 0.3 m, `class`, 138.8 s, on foot |
| 16-first-day 12 min | 20 | 7.9 → 8.1 | 4 → 4 | 3.9 → 1 | 0.1 → 0 | 0 → 0 | 2.9 → 3.0 | 0.0 → 0.0 | 27.3 → 24.1 | — |
| 16-first-day 12 min | 80 | 10.7 → 10.2 | 4 → 4 | 4.9 → 1.2 | 1.2 → 0.35 | 0 → 0 | 2.3 → 3.0 | 0.0 → 0.0 | 26.3 → 23.7 | 1.09 m, `quad`, 281.3 s, on foot |
| 16-first-day 12 min | 150 | 9.2 → 8 | 4 → 4 | 4.7 → 1.3 | 0.57 → 0.18 | 0 → 0 | 2.5 → 2.7 | 0.0 → 0.0 | 28.2 → 25.6 | 1.89 m, `king`, 269.9 s, on foot |

### The new ones: only what is bad
05, 06 and 09 are new. 08 has changed so much (1,200 lines) that I treat it the same way.
- **05-still-water:** `call`, on foot, in all three tours: 1.91 m at 282 s (ping 20), 2.47 m at 281.7 s (80), 3.72 m at 284.6 s (150). In `lake` at 80 and 150 the picture jerks 27 to 39 times a minute while riding, up to 3.7 m; about half of the big ones are getting in and out. (The largest jerk, 8.65 m in `house` at 254.1 s, is the mission putting them somewhere, and it says so.) And it takes very long to compute, see above.
- **06-home-court:** 11 to 14 jerks a minute on foot at every ping, also at 20, where the other missions have 0 to 5; nearly all of 0.2 m while standing, in `zero`, `roof`, `board` and `dark`. `dark`: 3.16 m on foot at 230 s (tour, 150) and 15 corrections up to 1.32 m on the grip from 216 to 238 s (tour, 80).
- **08-command-performance:** at ping 150 the evening is not finished in twelve minutes: one restart in `battle` at 5:47, `swords` only at 7:05, they are in `herald` at the end. Soldiers near by stand in the wrong place in 225 and 298 of 1,000 looks in the tours at 80 and 150. Corrections stay small, 1.35 m at most.
- **09-top-down:** `cloth`: put-backs that are not told (number 3), and they fall there a lot: 30 to 64 put-backs in one tour. `drive` at the wheel: 39 corrections over 30 cm from 442 to 498 s at ping 150, up to 3.23 m. `lift` 2.51 m at 349.1 s (80). `lean/2` on foot 3.32 m at 173.4 s (20) and 3.68 m at 228.4 s (80). In the tour at 80 soldiers near by are missing in 226 of 1,000 looks, 11 inputs lost and a restart at 3:50. The 158 jerks a minute while riding at 80 are nearly all getting in and out in `out`; I have not checked how much of that is the "use" key.

| run | ping | minutes | finished | >5 cm | >30 cm | jumps | jerks on foot | jerks riding | KB/s | worst correction now |
|---|---|---|---|---|---|---|---|---|---|---|
| 05-still-water tour | 20 | 5.6 | 4 | 6.1 | 0.1 | 0 | 5.1 | 0.0 | 8 | 1.91 m, `call`, 282 s, on a moving piece |
| 05-still-water tour | 80 | 5.6 | 4 | 3.8 | 0.15 | 0 | 2.6 | 4.6 | 8 | 2.47 m, `call`, 281.7 s, on foot |
| 05-still-water tour | 150 | 5.6 | 4 | 4.2 | 0.42 | 1 | 4.5 | 8.1 | 7.7 | 3.72 m, `call`, 284.6 s, on foot |
| 05-still-water 12 min | 20 | 9.1 | 4 | 3 | 0.09 | 0 | 4.6 | 7.7 | 7 | 0.62 m, `call`, 444.1 s, at the wheel |
| 05-still-water 12 min | 80 | 8.6 | 4 | 10.7 | 0.13 | 0 | 5.5 | 38.7 | 7.9 | 0.52 m, `sky`, 183.2 s, on a vehicle |
| 05-still-water 12 min | 150 | 7.9 | 4 | 7.9 | 0.6 | 0 | 6.1 | 26.8 | 8.3 | 1.1 m, `sky`, 165.4 s, on a vehicle |
| 06-home-court tour | 20 | 6.1 | 0 | 3 | 0.09 | 0 | 12.2 | 0.0 | 8.1 | 0.68 m, `dark`, 231.1 s, stunt grip |
| 06-home-court tour | 80 | 6.1 | 0 | 4.5 | 0.78 | 0 | 13.6 | 0.0 | 8.7 | 1.32 m, `dark`, 236.4 s, stunt grip |
| 06-home-court tour | 150 | 6.1 | 0 | 4.7 | 0.63 | 1 | 12.6 | 0.0 | 8.8 | 3.16 m, `dark`, 230 s, on foot |
| 06-home-court 12 min | 20 | 8 | 4 | 3.6 | 0 | 0 | 11.4 | 0.0 | 7.6 | — |
| 06-home-court 12 min | 80 | 8 | 4 | 9.9 | 0.45 | 0 | 12.8 | 0.0 | 7.7 | 1.03 m, `board/3`, 270.8 s, stunt swept |
| 06-home-court 12 min | 150 | 10.4 | 4 | 3.6 | 0.2 | 0 | 13.7 | 0.0 | 8.2 | 1.15 m, `star`, 556.5 s, on foot |
| 08-command-performance tour | 20 | 6.6 | 4 | 2.2 | 0.41 | 0 | 0.9 | 92.3 | 10.6 | 0.65 m, `swords`, 215.2 s, on foot |
| 08-command-performance tour | 80 | 6.6 | 4 | 0.9 | 0.3 | 0 | 0.8 | 221.1 | 10.8 | 1.24 m, `storm`, 57.7 s, on foot |
| 08-command-performance tour | 150 | 6.6 | 4 | 1.7 | 0.58 | 0 | 0.3 | 92.9 | 11.4 | 0.93 m, `battle`, 191 s, downed |
| 08-command-performance 12 min | 20 | 9.4 | 4 | 0.8 | 0.03 | 0 | 1.3 | 191.0 | 9.4 | 0.31 m, `swords`, 205.2 s, on foot |
| 08-command-performance 12 min | 80 | 8.6 | 4 | 2.4 | 0.81 | 0 | 1.2 | 222.4 | 10.9 | 0.92 m, `swords`, 199.5 s, in a crowd |
| 08-command-performance 12 min | 150 | 12.1 | 0, stays in `herald` | 1.7 | 0.46 | 0 | 0.5 | 0.0 | 9.5 | 1.35 m, `storm`, 53.1 s, on foot |
| 09-top-down tour | 20 | 6.6 | 4 | 4.9 | 0.12 | 0 | 2.6 | 23.8 | 10.2 | 1.58 m, `drive`, 307.1 s, at the wheel |
| 09-top-down tour | 80 | 6.6 | 4 | 7.6 | 1.39 | 0 | 3.3 | 31.2 | 10.4 | 1.56 m, `drive`, 303.4 s, at the wheel |
| 09-top-down tour | 150 | 6.6 | 4 | 6.3 | 0.31 | 4 | 1.0 | 0.0 | 10.4 | 6.11 m, `cloth`, 166.9 s, stunt hang |
| 09-top-down 12 min | 20 | 8.8 | 4 | 16.7 | 0.34 | 1 | 1.4 | 2.4 | 9.7 | 3.32 m, `lean/2`, 173.4 s, on foot |
| 09-top-down 12 min | 80 | 11.8 | 4 | 11.8 | 0.35 | 2 | 2.3 | 157.9 | 9.5 | 3.68 m, `lean/2`, 228.4 s, on foot |
| 09-top-down 12 min | 150 | 8.8 | 4 | 52.9 | 1.86 | 2 | 0.8 | 5.1 | 10.6 | 3.23 m, `drive`, 442.4 s, at the wheel |

## Correction: most of the jerks in the ride of mission 15 come from the test players
For the author of mission 15. I reported that the picture jerks four times a second during the ride. That number is right, but **about nine in ten of them at ping 20 and 80 are not the fault of the ride**. The test players press the "use" key about once a second while they sit on a horse. `mount()` in `content/missions/15-open-gym/ride.ts` (line 103) puts whoever has just let go back on at once, and for that one step he is at the origin of the horse instead of in the saddle: 46 cm to the side and 15 cm too low, then back. That makes four jerks of 0.48 m each time. A person who does not press the key sees none of this; one who does sees one twitch.

I played the ride alone (`--act ride --minutes 1.2`) on `e5d77a39`, once as it is and once with the key held back while riding. Jerks a minute of riding, for each friend:

| ping | as it is: friend 0 / 1 / 2 / 3 | worst, m | without the key: friend 0 / 1 / 2 / 3 | worst, m |
|---|---|---|---|---|
| 20 | 241 / 250 / 233 / 237 | 1.82 | 19 / 17 / 16 / 11 | 1.91 |
| 80 | 192 / 227 / 219 / 268 | 3.00 | 14 / 14 / 11 / 29 | 3.00 |
| 150 | 244 / 311 / 262 / 273 | 6.50 | 28 / 78 / 81 / 85 | 3.93 |

What is left without the key is real: single jumps back of 1.3 to 1.7 m, one to three for some of the friends at ping 20 and 80, many at 150 (steps `ride/1` to `ride/3` and `ride/6`), and small ones of 0.2 m in `ride/6`. On `f295c93c` the ride alone gives the same numbers for the ride itself, so mending the horses has changed nothing there. Outputs: `net5/15-open-gym.ride.*`, `net5/ride/`.

## Mission 15 on the network: 86eaa4c4 against f295c93c, and what stops mission 04
Clean checkout of `f295c93c` (the newest commit of build when I fetched), `tools/cloud/setup.sh --no-check`, Blanco Hall is there. `tests/net/evening.ts`, `friends.ts` and `life.ts` are the same in both commits, so the rules of counting are the same and nothing had to be recounted. Outputs in `net4/`, old ones: `net3/15-open-gym.*` in commit `9ccf212f` of `cloud/director-learns` (no longer at the tip of that branch), measured there with a Blanco Hall built by hand.
- **13 of 13 jobs ran**, exit code 0, nothing on the error output, no `stopped`. The longest took 10 min 46 s (15-open-gym.12min.ping80; the old one 3 min 33 s). Nothing repaired.
- **`life.ts` 15-open-gym: 8 of 8 good**, as before.

### 15-open-gym, old → new
All rates a minute. "At the wheel" is the number of corrections over 30 cm on a horse or in a car. "Riding" is jerks of the picture a minute, in so many minutes of riding.

| run | ping | minutes | friends who finished | >5 cm | >30 cm | jumps | at the wheel >30 cm | riding: jerks a minute | worst jerk, m | friend in the wrong place, of 1000 looks | KB/s | not heard | inputs lost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| tour | 20 | 4.6 → 4.6 | 4 → 4 | 5.2 → 2.6 | 0.47 → 0.64 | 0 → 0 | 3 → 0 | 4.9 in 3.7 → 0 in 0 | 2.95 → 0.38 | 4 → 5 | 19.5 → 14.8 | 2 → 2 | 0 → 0 |
| tour | 80 | 4.6 → 4.6 | 4 → 4 | 8.4 → 8.3 | 1.04 → 0.67 | 0 → 0 | 0 → 1 | 7.2 in 1.1 → 11.9 in 1 | 3.62 → 2.12 | 12 → 15 | 19.3 → 16.5 | 0 → 0 | 0 → 0 |
| tour | 150 | 4.6 → 4.6 | 4 → 4 | 13.7 → 3.7 | 8.21 → 0.71 | 14 → 0 | 119 → 0 | 40.9 in 3.3 → 37.1 in 0.7 | 6.53 → 2.58 | 119 → 48 | 20 → 16.7 | 0 → 0 | 0 → 0 |
| 12 min | 20 | 12.1 → 12.1 | 0 → 0 | 5.9 → 5 | 1.06 → 0.71 | 0 → 4 | 18 → 15 | 25 in 2.4 → 158.5 in 3.1 | 2.24 → 3.06 | 21 → 27 | 15.5 → 12.6 | 2 → 2 | 0 → 2 |
| 12 min | 80 | 12.1 → 11.1 | 0 → 4 | 12 → 5.1 | 2.62 → 1.02 | 14 → 0 | 28 → 20 | 7.3 in 3.9 → 112 in 4.1 | 13.11 → 4.06 | 46 → 43 | 15.6 → 15.4 | 0 → 0 | 41 → 0 |
| 12 min | 150 | 12.1 → 12.1 | 0 → 0 | 13.1 → 11.2 | 6.08 → 3.72 | 10 → 7 | 130 → 102 | 20.3 in 2.2 → 281 in 2.1 | 12.33 → 5.45 | 69 → 60 | 16.1 → 12.7 | 0 → 0 | 25 → 0 |

- **Better:** in all three 12-minute runs fewer corrections, over 5 cm and over 30 cm. At 80 the friends now finish (11.1 minutes) where they stayed in `officers`. At 20 and 150 they still stay in `officers`. Hardly any inputs are lost any more, and less is sent.
- **Corrected above: mostly the test players themselves.** During the ride the picture jerks. Jerks while riding, in the 12-minute runs: 25 → 158, 7 → 112, 20 → 281 a minute. I replayed the three evenings and noted where (`net4/watch/`): nearly all fall into the ride itself, in every one of its steps from `go` to the grass, for all four friends together 446 at ping 20, 396 at 80 and 553 at 150, each in 1.9 minutes on horseback. That is three and a half to five a second for each of them, up to 5.45 m. A jerk is counted when the way from one frame to the next changes by more than 15 cm at once. It happens at ping 20 as well, so it is not the line alone. I have not looked for the cause.
- **The tours do not show the ride.** They give every act 30 seconds and in none of the three does the ride get under way: it ends before the step `go`, and nobody sits on a horse in it. So 8.21 → 0.71 in the tour at 150 does not prove that the ride is mended; in the old tour they rode 3.3 minutes, now 0.7. In the tours the old and the new numbers do not measure the same thing.
- The 4 jumps at ping 20: the one that is listed (136 m) comes one second after a restart from the checkpoint (9:11). The list of 25 ends before the others.

### 04-new-year, twelve minutes, three seeds

| ping | seed | minutes | stays in | far cell opened | finishes later | >5 cm | >30 cm | jumps |
|---|---|---|---|---|---|---|---|---|
| 80 | 1 | 7.5 | finished | 1.8 min | — | 32.6 | 6.61 | 0 |
| 80 | 2 | 7.3 | finished | 1.4 min | — | 35.7 | 8.9 | 1 |
| 80 | 3 | 7.3 | finished | 1.3 min | — | 39.6 | 12.17 | 0 |
| 150 | 1 | 12.1 | **The bowl** | never | yes, after 15.5 min | 70.8 | 12.69 | 3 |
| 150 | 2 | 7 | finished | 1.7 min | — | 36.2 | 9.83 | 5 |
| 150 | 3 | 12.1 | **The bowl** | never | yes, after 19.3 min | 51.9 | 11.82 | 2 |

**They stay in `The bowl`, in two of six games, and what stops them is the clock.** For this I replayed the six games with an observer that only reads at the server, and let them go on for 13 minutes more (`net4/watch/`). The replays agree with the measured games.
1. **The four games that finish take the short way.** In the first round a friend opens the cell on the far side (`far/open`). Then the evening breaks open 12 s after the second round begins (`break/prisoners`), and they are at the tower at 5.4 to 6.0 minutes.
2. **In the two that stay nobody opens it**, so all four rounds have to be fought. In seed 1 a friend stands about two metres from it at 1:15 and walks on. The test players use things they happen to look at, so whether it is opened is chance; that it is the ping I cannot show.
3. **No round is ever won there.** Rounds 1, 2 and 3 end in both games only because their longest time is over (`LONGEST` in `evening.ts`: 180, 220, 200 s), with men still standing: about 10 and Sir Anselm at the end of the first, 4 and 7 riders and dogs in the second, 28 and 7 in the third. With the pauses the fourth round cannot begin before about 11.3 minutes, and it may take 300 s itself. **On this way twelve minutes are not enough, even if nothing goes wrong.**
4. What costs more time: seed 1 loses all four in round 3 (9:45, back to its beginning; round 4 begins at 13:20). Seed 3 reaches the champion at 11:16, he still has all his 1700 points three and a half minutes later: for two minutes nothing they do costs him any, and from 13:26 on they are up in the east stand while he waits in the ring (`champion/waits`); at 14:59 all are down, back to the start of round 4, and then they beat him in 1:20.
5. Nothing is stuck for good: left alone both finish.

Seen by the way: the men who go home after a round are never taken away. They walk on outside the stadium, those of round 1 are 2 to 3 km away at the end and still counted among the living.

## The army's answers: 77ac5f7d
Clean checkout of `77ac5f7d` in its own folder, `tools/cloud/setup.sh --no-check` there (new packs fetched), `tools/lab/answers.ts` of that commit, one player, 12 minutes at most, four games at a time. Every ANSWERS line unshortened: `balance4/all.txt`; summary: `balance4/sum.txt`.
- **32 of 32 games ran**, exit code 0, one line each, nothing on the error output. None is missing. Nothing repaired.
- **An answer was seen in 19 of 32 games (59%).** Two answers at once: never.

```
mission                   games  seen in  groups sent  two at once
01-quiet-hours                8      75%          3.4          0 s
02-toll-road                  8      63%          2.0          0 s
03-dine-in                    8      38%          1.4          0 s
06-home-court                 8      63%          1.5          0 s
all                          32      59%          2.1          0 s
```
| habits | seen in |
|---|---|
| still,blast | 5 of 8 |
| far,officer | 6 of 8 |
| roof,indoors | 5 of 8 |
| run,wheels | 3 of 8 |

**Only in 15 of the 32 was it an answer to one of the habits the player came with.** In the other four the army answered something the bot did itself: 01 seed 1 with roof,indoors and with run,wheels (both saw `still`), 02 seed 2 with still,blast and with roof,indoors (both saw `officer`). The two games of each pair have the same line apart from the word for the habits, so there the habits brought along made no difference that shows. Seen at all: officer in 9 games, still in 6, indoors in 3, wheels in 2. **Never seen: far, roof, blast, run.**

The 13 games without an answer seen: in 8 the army never had a habit to answer (`wanted` 0); in 3 one was wanted, but no group came or heard of it meanwhile (`became` empty); in 2 a group took it on and nobody saw it (03 seed 1, still,blast and far,officer).

**Why a group did not take one on** (`became`, counted only while there is a habit to answer): 65 groups took one on, 56 of them men who live in the act (`at home`) and 9 sent by the director (`answer`); 42 did not:

| reason | groups | in games | what it means in `src/sim/answers.ts` |
|---|---|---|---|
| somebody else was sent | 17 | 6 | a group with an answer could have come, but the one that came did not carry it |
| not asked: drum 4, horn 3, bell 2, fuse 1, dogs 1 | 11 | 8 | the group came another way than through `answered()`, for example as a special band, so nobody asked it; the word is its band |
| two in a row | 8 | 6 | the two before it had an answer, the third comes without on purpose |
| no place | 4 | 4 | no place found for such a group in time |
| not in this act | 1 | 1 | the act does not want that goal |
| the same goal again | 1 | 1 | one of the last two groups had the same goal |

Of the 51 groups that came while an answer was wanted, 9 carried one; nearly all of what is seen comes from the men who live there. "Somebody else was sent" is 12 times in 02-toll-road and 5 times in 01. In 06-home-court no group was counted but those at home.

Eight games a mission, two seeds: one game is 13 points in the table. Many games are over long before 12 minutes (02 seed 1 after 3.7 in three of four games, 03 after 4.4 to 6.4, 06 after 4.0 to 4.9), so there is less time for an answer.

## Network matrix: 86eaa4c4 against 0d072bad
Clean checkout of `86eaa4c4` in its own folder, the same 28 commands, four at a time, afterwards the three test files. Outputs in `net3/`, same names as in `net/`; the tests are `net3/test.<name>.txt`.
- **No job stopped on an error.** 28 of 28 ran with exit code 0, nothing on the error output, no `stopped`. The longest took 7 min 13 s (02-toll-road.12min.ping20). Nothing repaired.
- **The three test files: nothing fails.** `life.test.ts` 8 of 8, `moments.test.ts` 19 of 19, `together.test.ts` 12 of 12, none skipped. But `life.test.ts` plays only 13-bus-loop; the faults below are in missions 01 to 04, which no test covers.

**The measure has changed between the two commits**, so the printed numbers cannot be compared directly. In 86eaa4c4 `tests/net/friends.ts` no longer counts corrections while somebody is dragged, on the hook, held, lifted or carried, and `evening.ts` leaves "put somewhere", "getting in or out" and "dead" out of the 5 cm column too. I counted the old run again by these rules, from its PULL lines ("old recounted"). Two things cannot be recounted: the new event `moved` makes corrections after a jump by the mission count as "put somewhere", which lowers the column of jumps and a little the one of 30 cm by itself; and "not heard" now includes arrows, hooks and moved players.

| job | mission | ping | minutes | >5 cm/min: old printed / **old recounted → new** | >30 cm/min: old printed / **old recounted → new** | jumps | KB/s | not heard | late |
|---|---|---|---|---|---|---|---|---|---|
| tour | 01-quiet-hours | 20 | 3.1 → 3.1 | 8.0 / **3.2 → 6.4** | 0.37 / **0.37 → 0.44** | 0 → 0 | 12.7 → 13.8 | 2 → 2 | 0 → 0 |
| tour | 01-quiet-hours | 80 | 3.1 → 3.1 | 17.6 / **11.5 → 15.0** | 1.19 / **1.19 → 2.81** | 0 → 0 | 13.4 → 13.8 | 0 → 0 | 0 → 0 |
| tour | 01-quiet-hours | 150 | 3.1 → 3.1 | 24.9 / **14.0 → 15.1** | 4.04 / **3.49 → 3.06** | 0 → 4 | 14.1 → 13 | 0 → 0 | 0 → 0 |
| tour | 02-toll-road | 20 | 2.6 → 2.6 | 32.2 / **9.2 → 15.5** | 0.55 / **0.55 → 0.21** | 0 → 0 | 26.2 → 25.4 | 8 → 8 | 0 → 0 |
| tour | 02-toll-road | 80 | 2.6 → 2.6 | 28.8 / **6.6 → 6.7** | 0.71 / **0.71 → 1.09** | 0 → 0 | 26.5 → 27 | 0 → 0 | 0 → 0 |
| tour | 02-toll-road | 150 | 2.6 → 2.6 | 16.5 / **4.8 → 27.8** | 1.70 / **1.70 → 3.88** | 0 → 1 | 27.7 → 26.1 | 0 → 0 | 0 → 0 |
| tour | 03-dine-in | 20 | 2.6 → 2.6 | 5.0 / **1.1 → 1.6** | 0.22 / **0.22 → 0.21** | 1 → 0 | 12.8 → 11.8 | 17 → 17 | 13 → 12 |
| tour | 03-dine-in | 80 | 2.6 → 2.6 | 6.2 / **2.5 → 2.8** | 0.48 / **0.48 → 0.54** | 0 → 0 | 15.8 → 14.6 | 0 → 0 | 0 → 0 |
| tour | 03-dine-in | 150 | 2.6 → 2.6 | 13.7 / **10.8 → 8.9** | 4.05 / **4.05 → 3.42** | 1 → 0 | 15.7 → 15.5 | 0 → 0 | 0 → 0 |
| tour | 04-new-year | 20 | 2.1 → 2.1 | 18.5 / **15.8 → 21.5** | 2.06 / **2.06 → 1.81** | 6 → 0 | 8.7 → 8.9 | 4 → 4 | 0 → 0 |
| tour | 04-new-year | 80 | 2.1 → 2.1 | 31.9 / **27.3 → 27.8** | 5.61 / **5.61 → 7.69** | 9 → 0 | 9.5 → 9.7 | 0 → 0 | 0 → 0 |
| tour | 04-new-year | 150 | 2.1 → 2.1 | 38.9 / **26.2 → 26.0** | 13.52 / **6.03 → 6.26** | 0 → 0 | 9.5 → 10.5 | 0 → 0 | 0 → 0 |
| 12 min | 01-quiet-hours | 20 | 6.2 → 8.2 | 10.8 / **6.0 → 5.7** | 1.24 / **0.87 → 0.39** | 4 → 3 | 13.9 → 15.3 | 2 → 2 | 0 → 0 |
| 12 min | 01-quiet-hours | 80 | 9 → 11.7 | 16.3 / **15.4 → 8.3** | 2.08 / **2.01 → 1.43** | 4 → 3 | 14.8 → 15.1 | 0 → 14 | 0 → 0 |
| 12 min | 01-quiet-hours | 150 | 12.1 → 12.1 | 10.5 / **8.8 → 9.8** | 2.93 / **2.40 → 2.80** | 1 → 3 | 14 → 13.8 | 0 → 0 | 0 → 0 |
| 12 min | 02-toll-road | 20 | 9.6 → 12.1 | 10.1 / **7.2 → 12.1** | 1.07 / **0.98 → 1.13** | 0 → 4 | 18.2 → 20.5 | 8 → 8 | 0 → 0 |
| 12 min | 02-toll-road | 80 | 7.4 → 9.4 | 15.0 / **8.5 → 11.9** | 4.49 / **2.47 → 3.31** | 1 → 0 | 21.7 → 18.9 | 0 → 0 | 0 → 0 |
| 12 min | 02-toll-road | 150 | 6.9 → 3.4 | 15.4 / **13.7 → 21.8** | 3.86 / **3.71 → 3.94** | 4 → 3 | 17.7 → 23 | 0 → 0 | 0 → 0 |
| 12 min | 03-dine-in | 20 | 5.4 → 5.4 | 2.0 / **1.7 → 2.5** | 0.21 / **0.21 → 0.30** | 0 → 0 | 13 → 12.6 | 17 → 17 | 34 → 33 |
| 12 min | 03-dine-in | 80 | 5.4 → 5.4 | 2.8 / **2.3 → 2.9** | 0.68 / **0.68 → 0.46** | 0 → 0 | 13 → 11.2 | 0 → 0 | 0 → 0 |
| 12 min | 03-dine-in | 150 | 5.6 → 5.6 | 8.3 / **7.8 → 6.5** | 3.53 / **3.53 → 2.84** | 16 → 15 | 12.5 → 14.3 | 0 → 0 | 0 → 0 |
| 12 min | 04-new-year | 20 | 12.1 → 7.6 | 27.8 / **17.0 → 33.6** | 3.52 / **2.79 → 3.12** | 5 → 0 | 7.9 → 8.3 | 4 → 4 | 2 → 0 |
| 12 min | 04-new-year | 80 | 7.2 → 12.1 | 52.9 / **37.0 → 124.0** | 8.59 / **5.50 → 17.83** | 10 → 3 | 9.1 → 8.5 | 0 → 0 | 0 → 0 |
| 12 min | 04-new-year | 150 | 12.1 → 12.1 | 62.6 / **29.6 → 160.5** | 30.82 / **13.20 → 30.22** | 6 → 6 | 8.6 → 8.4 | 0 → 0 | 0 → 0 |

What it says, by the recounted numbers. One run a row, one seed, and the missions 01, 02 and 04 have changed too, so only the large differences mean something.

Better:
- 01-quiet-hours, 12 minutes: at 80 over 5 cm 15.4 → 8.3 and over 30 cm 2.01 → 1.43; at 20 over 30 cm 0.87 → 0.39.
- 03-dine-in at 150, the mission that has not changed: tour 10.8 → 8.9 and 4.05 → 3.42, 12 minutes 7.8 → 6.5 and 3.53 → 2.84.
- Jumps in 04-new-year: tours 6, 9, 0 → 0, 0, 0; 12 minutes 5, 10, 6 → 0, 3, 6 (see `moved` above). The worst jump of the picture in the tours of 03 and 04 falls from between 11 and 18 m to less than half a metre (JERKS lines); the same event may explain a part of it.

Worse:
- 04-new-year, 12 minutes: over 5 cm 17.0 → 33.6, 37.0 → 124.0, 29.6 → 160.5; over 30 cm at 80 5.50 → 17.83, at 150 13.20 → 30.22. Mostly "on foot" and "in a crowd". For 20 and 80 this came with the change of the mission, not with the new prediction: 8529f1c2, counted the same way, already had 32.4 and 124.5.
- 02-toll-road: over 5 cm clearly higher in five of six runs, most in the tour at 150 (4.8 → 27.8, over 30 cm 1.70 → 3.88), nearly all "at the wheel" (216 of the corrections over 5 cm). The mission has changed as well.
- 01-quiet-hours, tour: over 5 cm 3.2 → 6.4 at 20, 11.5 → 15.0 at 80; over 30 cm at 80 1.19 → 2.81; at 150 four jumps where there were none.
- Not better: 03-dine-in, 12 minutes at 150, 16 → 15 jumps, "beside a vehicle".

Also new:
- Completing in 12 minutes: 02-toll-road at 20 no longer does (reaches `out`), 04-new-year at 80 no longer does (reaches `The tower`), 04 at 20 now does. 04 at 150 (`The bowl`) and 01 at 150 (`drive`) did not before and do not now.
- In all eight runs at ping 20 the server drops 16 inputs (`dropped`); before it was 0 everywhere.
- 01-quiet-hours, 12 minutes at 80: 14 arrows not heard (ids 271 to 284). The old script did not look for arrows.
- 01-quiet-hours, tour at 150: a client sees the act `overpass` once more after `over`.

`life.ts`, 32 cases (24 before): 24 good, 8 not.

| mission | case | 0d072bad | 86eaa4c4 |
|---|---|---|---|
| 02-toll-road | late | third 45 m away, 18 panels differ | third 42 m away, 18 panels differ |
| 03-dine-in | down | 12 of 13 things told | the same |
| 04-new-year | late | 5 panels differ | the same |
| 04-new-year | back | 6 panels differ | the same |
| 04-new-year | down | 5 panels differ | the same |
| 03-dine-in | late | good | **new:** third 16 m away |
| 04-new-year | asleep | good | **new:** 4 panels differ |
| 02-toll-road | loading | no such case | "there is no wall to knock down": the case finds no wall near the start, so it proves nothing here |

The full text of `life.ts`:
```
01-quiet-hours late: good (13 s)
01-quiet-hours loading: good (10 s)
01-quiet-hours back: good (28 s)
01-quiet-hours host: good (19 s)
01-quiet-hours lost: good (18 s)
01-quiet-hours down: good (12 s)
01-quiet-hours asleep: good (15 s)
01-quiet-hours stall: good (6 s)
02-toll-road late: 
  the third stands 42 m from the nearest friend
  three seconds after the fourth came: 18 panels stand differently for friend 0
  three seconds after the fourth came: 18 panels stand differently for friend 1
  three seconds after the fourth came: 18 panels stand differently for friend 2
  three seconds after the fourth came: 18 panels stand differently for friend 3 (19 s)
02-toll-road loading: 
  there is no wall to knock down (16 s)
02-toll-road back: good (60 s)
02-toll-road host: good (19 s)
02-toll-road lost: good (12 s)
02-toll-road down: good (13 s)
02-toll-road asleep: good (16 s)
02-toll-road stall: good (5 s)
03-dine-in late: 
  the third stands 16 m from the nearest friend (12 s)
03-dine-in loading: good (8 s)
03-dine-in back: good (28 s)
03-dine-in host: good (13 s)
03-dine-in lost: good (12 s)
03-dine-in down: 
  after the checkpoint: friend 0 knows 12 of 13 things that were told
  after the checkpoint: friend 1 knows 12 of 13 things that were told
  after the checkpoint: friend 2 knows 12 of 13 things that were told
  after the checkpoint: friend 3 knows 12 of 13 things that were told (6 s)
03-dine-in asleep: good (9 s)
03-dine-in stall: good (3 s)
04-new-year late: 
  three seconds after the fourth came: 5 panels stand differently for friend 0
  three seconds after the fourth came: 5 panels stand differently for friend 1
  three seconds after the fourth came: 5 panels stand differently for friend 2
  three seconds after the fourth came: 5 panels stand differently for friend 3 (9 s)
04-new-year loading: good (7 s)
04-new-year back: 
  somebody has been away for more than two minutes: 6 panels stand differently for friend 0
  somebody has been away for more than two minutes: 6 panels stand differently for friend 2 (22 s)
04-new-year host: good (12 s)
04-new-year lost: good (7 s)
04-new-year down: 
  after the checkpoint: 5 panels stand differently for friend 0
  after the checkpoint: 5 panels stand differently for friend 1
  after the checkpoint: 5 panels stand differently for friend 2
  after the checkpoint: 5 panels stand differently for friend 3 (5 s)
04-new-year asleep: 
  the tab is in front again: 4 panels stand differently for friend 0
  the tab is in front again: 4 panels stand differently for friend 1
  the tab is in front again: 4 panels stand differently for friend 2 (7 s)
04-new-year stall: good (3 s)
```
15 files reach the limit of 25 AT lines, so their lists are cut: 01-quiet-hours.12min.ping150, 01-quiet-hours.12min.ping80, 01-quiet-hours.tour30.ping150, 01-quiet-hours.tour30.ping80, 02-toll-road.12min.ping150, 02-toll-road.12min.ping20, 02-toll-road.12min.ping80, 02-toll-road.tour30.ping150, 03-dine-in.12min.ping150, 03-dine-in.tour30.ping150, 04-new-year.12min.ping150, 04-new-year.12min.ping20, 04-new-year.12min.ping80, 04-new-year.tour30.ping150, 04-new-year.tour30.ping80.

## Not needed any more: 8529f1c2 beside 0d072bad
This was the wrong commit. Kept only because it shows mission 04 changed, but with the old prediction.

Clean checkout of `8529f1c2` in its own folder, the same 28 commands, four at a time. One file per job in `net2/`, with the same names as in `net/`. In the tables: old → new, `=` where nothing changed.
- **No job stopped on an error.** 28 of 28 ran with exit code 0, nothing on the error output, no `stopped`. The longest took 7 min 14 s (02-toll-road.12min.ping20). Nothing repaired.
- **01, 02 and 03 are the same as before, line for line** (all 18 outputs of jobs 1 and 2, apart from the running time). So a run with the same seed repeats exactly, and nothing in this commit touches these three missions on the line. Of the four missions only the folder of 04-new-year has changed.
- **All five faults of `life.ts` are still there, with the same numbers:** 02-toll-road late; 03-dine-in down; 04-new-year late, back and down. If they were among the three that were mended, the repair does not work or is not in this commit; origin/build had nothing newer when I looked.
- New in `life.ts` is the case `lost` (the host's line breaks for good, the next one takes over): good in all four missions. There is no old result for it.

Better, all in 04-new-year:
- Tour at 80: everything (over 5 cm 31.9 → 20.5, over 30 cm 5.61 → 3.10, jumps 9 → 5).
- Tour at 150: over 5 cm 38.9 → 29.3, over 30 cm 13.52 → 7.82. Tour at 20: over 5 cm 18.5 → 14.8.
- 12 minutes: at 20 and at 150 all four now complete the mission (7.6 and 7.0 minutes; before they hung in `The bowl` for all 12). At 150 over 30 cm 30.82 → 25.27; at 80 jumps 10 → 3; at 20 late 2 → 0.

Worse, all in 04-new-year:
- 12 minutes at 80: over 5 cm 52.9 → 133.6, over 30 cm 8.59 → 22.36, and they now hang in `The bowl` for all 12 minutes, where they finished in 7.2 before.
- 12 minutes at 20: over 5 cm 27.8 → 43.7, jumps 5 → 7. At 150: over 5 cm 62.6 → 98.2, jumps 6 → 12.
- Tour at 150: jumps 0 → 8, with corrections of up to 8.5 m on a moving piece. Tour at 20: over 30 cm 2.06 → 2.61, jumps 6 → 9.

How far to trust 04: one run a row, with one seed. The mission has changed, so the four play a different evening, and a run that hangs in `The bowl` counts other minutes than one that gets through. Only the tours spend the same time in the same acts. That somebody hangs in `The bowl` is not mended; it has moved from 20 and 150 to 80. More seeds would tell better from worse.

14 files reach the limit of 25 AT lines, so their lists are cut: 01-quiet-hours.12min.ping150, 01-quiet-hours.12min.ping20, 01-quiet-hours.12min.ping80, 01-quiet-hours.tour30.ping150, 01-quiet-hours.tour30.ping80, 02-toll-road.12min.ping150, 02-toll-road.12min.ping20, 02-toll-road.12min.ping80, 03-dine-in.12min.ping150, 03-dine-in.tour30.ping150, 04-new-year.12min.ping150, 04-new-year.12min.ping20, 04-new-year.12min.ping80, 04-new-year.tour30.ping150.

Jobs of 1, `--tour 30`:

| mission | ping | minutes | >5cm/min | >30cm/min | jumps | KB/s | top 5 s | not heard | late |
|---|---|---|---|---|---|---|---|---|---|
| 01-quiet-hours | 20 | 3.1 = 3.1 | 8.0 = 8.0 | 0.37 = 0.37 | 0 = 0 | 12.7 = 12.7 | 27.3 = 27.3 | 2 = 2 | 0 = 0 |
| 01-quiet-hours | 80 | 3.1 = 3.1 | 17.6 = 17.6 | 1.19 = 1.19 | 0 = 0 | 13.4 = 13.4 | 28.2 = 28.2 | 0 = 0 | 0 = 0 |
| 01-quiet-hours | 150 | 3.1 = 3.1 | 24.9 = 24.9 | 4.04 = 4.04 | 0 = 0 | 14.1 = 14.1 | 38.1 = 38.1 | 0 = 0 | 0 = 0 |
| 02-toll-road | 20 | 2.6 = 2.6 | 32.2 = 32.2 | 0.55 = 0.55 | 0 = 0 | 26.2 = 26.2 | 39.9 = 39.9 | 8 = 8 | 0 = 0 |
| 02-toll-road | 80 | 2.6 = 2.6 | 28.8 = 28.8 | 0.71 = 0.71 | 0 = 0 | 26.5 = 26.5 | 40.3 = 40.3 | 0 = 0 | 0 = 0 |
| 02-toll-road | 150 | 2.6 = 2.6 | 16.5 = 16.5 | 1.70 = 1.70 | 0 = 0 | 27.7 = 27.7 | 40.1 = 40.1 | 0 = 0 | 0 = 0 |
| 03-dine-in | 20 | 2.6 = 2.6 | 5.0 = 5.0 | 0.22 = 0.22 | 1 = 1 | 12.8 = 12.8 | 30.2 = 30.2 | 17 = 17 | 13 = 13 |
| 03-dine-in | 80 | 2.6 = 2.6 | 6.2 = 6.2 | 0.48 = 0.48 | 0 = 0 | 15.8 = 15.8 | 32.8 = 32.8 | 0 = 0 | 0 = 0 |
| 03-dine-in | 150 | 2.6 = 2.6 | 13.7 = 13.7 | 4.05 = 4.05 | 1 = 1 | 15.7 = 15.7 | 35.7 = 35.7 | 0 = 0 | 0 = 0 |
| 04-new-year | 20 | 2.1 = 2.1 | 18.5 → 14.8 | 2.06 → 2.61 | 6 → 9 | 8.7 → 8.9 | 15.5 → 16.1 | 4 = 4 | 0 = 0 |
| 04-new-year | 80 | 2.1 = 2.1 | 31.9 → 20.5 | 5.61 → 3.10 | 9 → 5 | 9.5 → 9.4 | 16.9 → 17.0 | 0 = 0 | 0 = 0 |
| 04-new-year | 150 | 2.1 = 2.1 | 38.9 → 29.3 | 13.52 → 7.82 | 0 → 8 | 9.5 → 9.7 | 17.6 → 18.9 | 0 = 0 | 0 = 0 |

Jobs of 2, `--minutes 12`:

| mission | ping | minutes | >5cm/min | >30cm/min | jumps | KB/s | top 5 s | not heard | late |
|---|---|---|---|---|---|---|---|---|---|
| 01-quiet-hours | 20 | 6.2 = 6.2 | 10.8 = 10.8 | 1.24 = 1.24 | 4 = 4 | 13.9 = 13.9 | 38.5 = 38.5 | 2 = 2 | 0 = 0 |
| 01-quiet-hours | 80 | 9.0 = 9.0 | 16.3 = 16.3 | 2.08 = 2.08 | 4 = 4 | 14.8 = 14.8 | 35.9 = 35.9 | 0 = 0 | 0 = 0 |
| 01-quiet-hours | 150 | 12.1 = 12.1 | 10.5 = 10.5 | 2.93 = 2.93 | 1 = 1 | 14.0 = 14.0 | 27.2 = 27.2 | 0 = 0 | 0 = 0 |
| 02-toll-road | 20 | 9.6 = 9.6 | 10.1 = 10.1 | 1.07 = 1.07 | 0 = 0 | 18.2 = 18.2 | 39.6 = 39.6 | 8 = 8 | 0 = 0 |
| 02-toll-road | 80 | 7.4 = 7.4 | 15.0 = 15.0 | 4.49 = 4.49 | 1 = 1 | 21.7 = 21.7 | 39.8 = 39.8 | 0 = 0 | 0 = 0 |
| 02-toll-road | 150 | 6.9 = 6.9 | 15.4 = 15.4 | 3.86 = 3.86 | 4 = 4 | 17.7 = 17.7 | 33.4 = 33.4 | 0 = 0 | 0 = 0 |
| 03-dine-in | 20 | 5.4 = 5.4 | 2.0 = 2.0 | 0.21 = 0.21 | 0 = 0 | 13.0 = 13.0 | 30.5 = 30.5 | 17 = 17 | 34 = 34 |
| 03-dine-in | 80 | 5.4 = 5.4 | 2.8 = 2.8 | 0.68 = 0.68 | 0 = 0 | 13.0 = 13.0 | 33.3 = 33.3 | 0 = 0 | 0 = 0 |
| 03-dine-in | 150 | 5.6 = 5.6 | 8.3 = 8.3 | 3.53 = 3.53 | 16 = 16 | 12.5 = 12.5 | 23.1 = 23.1 | 0 = 0 | 0 = 0 |
| 04-new-year | 20 | 12.1 → 7.6 | 27.8 → 43.7 | 3.52 → 3.46 | 5 → 7 | 7.9 → 8.3 | 14.5 → 18.9 | 4 = 4 | 2 → 0 |
| 04-new-year | 80 | 7.2 → 12.1 | 52.9 → 133.6 | 8.59 → 22.36 | 10 → 3 | 9.1 → 7.9 | 19.5 → 16.8 | 0 = 0 | 0 = 0 |
| 04-new-year | 150 | 12.1 → 7.0 | 62.6 → 98.2 | 30.82 → 25.27 | 6 → 12 | 8.6 → 9.5 | 14.2 → 20.2 | 0 = 0 | 0 = 0 |

Jobs of 3, `life.ts`, new (the old text is in the section below):
```
01-quiet-hours late: good (13 s)
01-quiet-hours back: good (24 s)
01-quiet-hours host: good (15 s)
01-quiet-hours lost: good (14 s)
01-quiet-hours down: good (10 s)
01-quiet-hours asleep: good (12 s)
01-quiet-hours stall: good (6 s)
02-toll-road late: 
  the third stands 45 m from the nearest friend
  three seconds after the fourth came: 18 panels stand differently for friend 0
  three seconds after the fourth came: 18 panels stand differently for friend 1
  three seconds after the fourth came: 18 panels stand differently for friend 2
  three seconds after the fourth came: 18 panels stand differently for friend 3 (17 s)
02-toll-road back: good (44 s)
02-toll-road host: good (17 s)
02-toll-road lost: good (12 s)
02-toll-road down: good (14 s)
02-toll-road asleep: good (17 s)
02-toll-road stall: good (6 s)
03-dine-in late: good (10 s)
03-dine-in back: good (27 s)
03-dine-in host: good (11 s)
03-dine-in lost: good (9 s)
03-dine-in down: 
  after the checkpoint: friend 0 knows 12 of 13 things that were told
  after the checkpoint: friend 1 knows 12 of 13 things that were told
  after the checkpoint: friend 2 knows 12 of 13 things that were told
  after the checkpoint: friend 3 knows 12 of 13 things that were told (7 s)
03-dine-in asleep: good (10 s)
03-dine-in stall: good (3 s)
04-new-year late: 
  three seconds after the fourth came: 5 panels stand differently for friend 0
  three seconds after the fourth came: 5 panels stand differently for friend 1
  three seconds after the fourth came: 5 panels stand differently for friend 2
  three seconds after the fourth came: 5 panels stand differently for friend 3 (8 s)
04-new-year back: 
  somebody has been away for more than two minutes: 6 panels stand differently for friend 0
  somebody has been away for more than two minutes: 6 panels stand differently for friend 2 (18 s)
04-new-year host: good (12 s)
04-new-year lost: good (10 s)
04-new-year down: 
  after the checkpoint: 5 panels stand differently for friend 0
  after the checkpoint: 5 panels stand differently for friend 1
  after the checkpoint: 5 panels stand differently for friend 2
  after the checkpoint: 5 panels stand differently for friend 3 (6 s)
04-new-year asleep: good (7 s)
04-new-year stall: good (3 s)
```
## Network matrix: missions 01-04, four clients against the real server
Clean checkout of `0d072bad` in its own folder, `tools/cloud/setup.sh --no-check` there, four jobs at a time. One file per job in `net/`: `<mission>.tour30.ping<P>.txt`, `<mission>.12min.ping<P>.txt`, `<mission>.life.txt`.
- **28 of 28 jobs ran.** None ended with an error (all exit code 0, nothing on the error output, no `stopped`), and none took more than twenty minutes; the longest took 5 min 18 s (02-toll-road.12min.ping20). Nothing repaired.
- **`life.ts` ends with exit code 0 also when it finds faults.** Of its 24 cases 19 are good and 5 are not: 02-toll-road late; 03-dine-in down; 04-new-year late, back and down. Full text below.
- Each table row is one run with seed 1, so small differences between rows prove little.
- The 12-minute runs end when all four have completed the mission. Three played the whole time without completing it: 01-quiet-hours at 150 (reached `drive`), 04-new-year at 20 and at 150 (both still in `The bowl`). The other nine ended after 5.4 to 9.6 minutes.
- `evening.ts` prints at most 25 AT lines a run, in the order of the friends, not the worst ones. 15 files reach that limit, so their AT lists are cut and lean to the first friends: 01-quiet-hours.12min.ping150, 01-quiet-hours.12min.ping20, 01-quiet-hours.12min.ping80, 01-quiet-hours.tour30.ping150, 01-quiet-hours.tour30.ping80, 02-toll-road.12min.ping150, 02-toll-road.12min.ping20, 02-toll-road.12min.ping80, 03-dine-in.12min.ping150, 03-dine-in.tour30.ping150, 04-new-year.12min.ping150, 04-new-year.12min.ping20, 04-new-year.12min.ping80, 04-new-year.tour30.ping150, 04-new-year.tour30.ping80. The PULL and PICTURE lines count everything.

Jobs of 1, `--tour 30`:
```
mission                 ping  runs  minutes  >5cm/min  >30cm/min  jumps  KB/s  top 5 s  not heard  late
01-quiet-hours            20     1      3.1       8.0       0.37      0  12.7     27.3          2     0
01-quiet-hours            80     1      3.1      17.6       1.19      0  13.4     28.2          0     0
01-quiet-hours           150     1      3.1      24.9       4.04      0  14.1     38.1          0     0
02-toll-road              20     1      2.6      32.2       0.55      0  26.2     39.9          8     0
02-toll-road              80     1      2.6      28.8       0.71      0  26.5     40.3          0     0
02-toll-road             150     1      2.6      16.5       1.70      0  27.7     40.1          0     0
03-dine-in                20     1      2.6       5.0       0.22      1  12.8     30.2         17    13
03-dine-in                80     1      2.6       6.2       0.48      0  15.8     32.8          0     0
03-dine-in               150     1      2.6      13.7       4.05      1  15.7     35.7          0     0
04-new-year               20     1      2.1      18.5       2.06      6   8.7     15.5          4     0
04-new-year               80     1      2.1      31.9       5.61      9   9.5     16.9          0     0
04-new-year              150     1      2.1      38.9      13.52      0   9.5     17.6          0     0
```
Jobs of 2, `--minutes 12`:
```
mission                 ping  runs  minutes  >5cm/min  >30cm/min  jumps  KB/s  top 5 s  not heard  late
01-quiet-hours            20     1      6.2      10.8       1.24      4  13.9     38.5          2     0
01-quiet-hours            80     1      9.0      16.3       2.08      4  14.8     35.9          0     0
01-quiet-hours           150     1     12.1      10.5       2.93      1  14.0     27.2          0     0
02-toll-road              20     1      9.6      10.1       1.07      0  18.2     39.6          8     0
02-toll-road              80     1      7.4      15.0       4.49      1  21.7     39.8          0     0
02-toll-road             150     1      6.9      15.4       3.86      4  17.7     33.4          0     0
03-dine-in                20     1      5.4       2.0       0.21      0  13.0     30.5         17    34
03-dine-in                80     1      5.4       2.8       0.68      0  13.0     33.3          0     0
03-dine-in               150     1      5.6       8.3       3.53     16  12.5     23.1          0     0
04-new-year               20     1     12.1      27.8       3.52      5   7.9     14.5          4     2
04-new-year               80     1      7.2      52.9       8.59     10   9.1     19.5          0     0
04-new-year              150     1     12.1      62.6      30.82      6   8.6     14.2          0     0
```
Jobs of 3, `life.ts`:
```
01-quiet-hours late: good (11 s)
01-quiet-hours back: good (19 s)
01-quiet-hours host: good (12 s)
01-quiet-hours down: good (8 s)
01-quiet-hours asleep: good (9 s)
01-quiet-hours stall: good (5 s)
02-toll-road late: 
  the third stands 45 m from the nearest friend
  three seconds after the fourth came: 18 panels stand differently for friend 0
  three seconds after the fourth came: 18 panels stand differently for friend 1
  three seconds after the fourth came: 18 panels stand differently for friend 2
  three seconds after the fourth came: 18 panels stand differently for friend 3 (15 s)
02-toll-road back: good (37 s)
02-toll-road host: good (13 s)
02-toll-road down: good (13 s)
02-toll-road asleep: good (13 s)
02-toll-road stall: good (4 s)
03-dine-in late: good (9 s)
03-dine-in back: good (21 s)
03-dine-in host: good (9 s)
03-dine-in down: 
  after the checkpoint: friend 0 knows 12 of 13 things that were told
  after the checkpoint: friend 1 knows 12 of 13 things that were told
  after the checkpoint: friend 2 knows 12 of 13 things that were told
  after the checkpoint: friend 3 knows 12 of 13 things that were told (5 s)
03-dine-in asleep: good (8 s)
03-dine-in stall: good (3 s)
04-new-year late: 
  three seconds after the fourth came: 5 panels stand differently for friend 0
  three seconds after the fourth came: 5 panels stand differently for friend 1
  three seconds after the fourth came: 5 panels stand differently for friend 2
  three seconds after the fourth came: 5 panels stand differently for friend 3 (6 s)
04-new-year back: 
  somebody has been away for more than two minutes: 6 panels stand differently for friend 0
  somebody has been away for more than two minutes: 6 panels stand differently for friend 2 (16 s)
04-new-year host: good (9 s)
04-new-year down: 
  after the checkpoint: 5 panels stand differently for friend 0
  after the checkpoint: 5 panels stand differently for friend 1
  after the checkpoint: 5 panels stand differently for friend 2
  after the checkpoint: 5 panels stand differently for friend 3 (6 s)
04-new-year asleep: good (5 s)
04-new-year stall: good (3 s)
```
## Measuring: missions 13-16
Clean checkout of origin/build `f7188525` in a second folder, `tools/cloud/setup.sh` run there, `tools/lab/downs.ts`, four games at a time. All lines: `balance/all-13-16.txt`, table: `balance/sum-13-16.txt`.
- **144 of 144 games are in the table.** All ended with exit code 0 and wrote one GAME line; none wrote an error, none has `stopped`, none hung. The longest took 79 s.
- **The rows for easy, regular and hard say nothing about the levels.** Each of the 48 combinations of mission, crew and seed gives the same lines on all three, apart from the word for the level. `src/lab/session.ts:117` builds the game without `difficulty`, so `src/sim/index.ts:134` falls back to regular; asked for easy or hard, the game reports `regular`. In fact these are 48 different games on regular, each counted three times. The averages are those of regular; easy and hard are not measured. Older tables made with `--level` through this Session should be checked for the same. Nothing repaired, as asked.
- 24 of the 144 (8 different ones) are shorter than five minutes, 3.0 to 4.5: all in 15-open-gym, where the objective ended before the time was up. No error.
- `setup.sh` ended with NOT READY on this commit, not repaired: `tests/missions/c-pilot.ts(5,10)` imports `soundSources`, which `content/missions/12-quiet-floor/places.ts` does not export; and 3 of 581 simulation tests fail: "stuck distant ranks find space around a barricade instead of walking in place", "an ordinary rank routes around the bumper and a penitent charges across the roof", "contingents change movement and the Guild breaks through occupied buildings".

```
                          games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen
13-bus-loop                  36                  1.2                7.5          4%         0%        27     38%
14-office-hours              36                  2.7               11.3          0%         0%        40     38%
15-open-gym                  36                  0.5               10.9          0%         0%        21     24%
16-first-day                 36                  2.2                5.2          0%         3%        31     20%
all                         144                  1.7                8.6          1%         1%        31     31%
easy, 1 player               12                  1.5                8.3          0%         0%        34     31%
easy, 2 players              12                  1.6                6.8          0%         3%        36     27%
easy, 3 players              12                  1.7                9.6          2%         0%        27     32%
easy, 4 players              12                  1.8                9.8          2%         0%        30     32%
hard, 1 player               12                  1.5                8.3          0%         0%        34     31%
hard, 2 players              12                  1.6                6.8          0%         3%        36     27%
hard, 3 players              12                  1.7                9.6          2%         0%        27     32%
hard, 4 players              12                  1.8                9.8          2%         0%        30     32%
regular, 1 player            12                  1.5                8.3          0%         0%        34     31%
regular, 2 players           12                  1.6                6.8          0%         3%        36     27%
regular, 3 players           12                  1.7                9.6          2%         0%        27     32%
regular, 4 players           12                  1.8                9.8          2%         0%        30     32%
```
## Take over
- `tools/city/heroes/quad-boiler` (ready): `python3 tools/city/heroes/quad-boiler/model.py` writes model.glb, lights.json, PLACES.md and the `cuts` in hero.json. Its helpers `shell.py`, `hillside.py`, `plant.py` and `modern.py` are used by the other folders of this branch too, so take them together.
- `tools/city/heroes/quad-hill` (ready): the same command in its folder.
- `tools/city/heroes/quad-chiller` and `tools/city/heroes/quad-info` (ready): the same command in each folder. Both use the helpers in quad-boiler; quad-info also reads `quad-hill/campus.json` for its map.
- `tools/city/heroes/quad-mccarty` (ready): the same command in its folder.
- `tools/city/heroes/quad-baptist` (ready): the same command in its folder. Its furniture comes partly from the new `quad-boiler/parish.py`, which quad-mccarty uses too.
- `tools/city/heroes/quad-stops` (ready): the same command in its folder. Three small stops and the big one along North LBJ, and the guard booth.
- `tools/city/heroes/quad-stop-woods` (ready): the same command in its folder. It takes the shelter's parts from `quad-stops/stop.py`.
- `tools/city/heroes/dorm-mesquite` (ready): the same command in its folder. `dorm.py` there holds what the four halls share, so take it together with the other three. It uses helpers of quad-boiler, and the bicycle of quad-stops.
- `tools/city/heroes/dorm-laurel` (ready): the same command in its folder. It uses `dorm.py` and the new `common.py` in dorm-mesquite.
- `tools/city/heroes/dorm-brogdon` (ready): the same command in its folder. It uses `dorm.py` and `common.py` in dorm-mesquite.
- `tools/city/heroes/dorm-retama` (ready): the same command in its folder. It uses `dorm.py` and `common.py` in dorm-mesquite.
## Tested
- `tools/cloud/setup.sh`: Ready, types and sim tests pass, lab 01 played 16 games.
- quad-boiler: staged (792 panels); 9 of 9 routes of walks.json walk with the game's movement and with the occupation shown; 324000 rays from the named places reach the sky only through broken panes; looked at with a plain software renderer from 24 views, not in the game.
- The stager's note "195 panels still stand with the ground storey gone" is explained in quad-boiler/NOTES.md.
- quad-hill: staged (570 panels or so); 8 of 8 routes walk with the occupation shown; 288000 rays from the named rooms, 39 single ones reach the sky; looked at from 30 software views, not in the game.
- After a repair in `hillside.py` (it had sunk hidden points under the boiler plant by up to 95 m; now 6.5 m below a floor at most) quad-boiler was staged and all 9 routes walked again.
- quad-chiller: staged (180 panels); 7 of 7 routes walk with the occupation shown, one of them the drop from the hoist opening; 90000 rays from the named places, 12 single ones reach the sky; looked at from 16 software views, not in the game.
- quad-info: staged (46 panels); 2 of 2 routes walk with the occupation shown; no ray test, because the booth is open on three sides; looked at from 16 software views, not in the game.
- quad-mccarty: staged (557 panels); 9 of 9 routes walk with the occupation shown, one of them the drop from the loft; 306000 rays from the named places, none reaches the sky (before the last two wall pieces at the stage door were added); with every wall gone no roof panel stays up; looked at from 28 software views, not in the game.
- quad-baptist: staged (328 panels); 9 of 9 routes walk with the occupation shown, one of them through the pool; 234000 rays from the named places, none reaches the sky; with every wall gone no roof panel stays up; looked at from 32 software views, not in the game and not together with landmark-baptist.
- quad-stops: staged (284 panels); 13 of 13 routes walk with the occupation shown; 30000 rays from the desk and the booth, none reaches the sky; with every wall and post gone no roof panel stays up; looked at from 28 software views, not in the game. The stager says the height is 2.5 m against 5.6 m in the survey: explained in NOTES.md.
- quad-stop-woods: staged (77 panels); 4 of 4 routes walk with the occupation shown; with the wall and all posts gone no roof panel stays up; looked at from 14 software views, not in the game. It is open on all sides, so there was nothing to test for holes.
- Whole project, 24 December: `npx tsc --noEmit` passes (it does not cover `quad-boiler/nodes.ts` and `quad-hill/campus.ts`, which I checked by themselves). `npm test`: 557 of 568 pass. The 11 that fail are five in `tests/stage/stage.test.ts` and six in `tests/missions`, the groups the README names as known; I did not compare them one by one with an older state. `tools/city/buildings/hero.test.ts` cannot run here: `heroes/example/model.glb` is not in the cloud.
- dorm-mesquite: staged (1577 panels, 32,900 triangles outside, 126,700 inside: 6,700 over the guide); 9 of 9 routes walk with the occupation shown; 426000 rays from the named places, 9 single ones reach the sky (before the last pieces of furniture moved); with walls and columns gone no roof or ceiling stays up; looked at from 18 software views, not in the game. The stager's note "942 panels still stand with the ground storey gone" is explained in NOTES.md.
- dorm-laurel: staged (1854 panels, 35,400 triangles outside, 127,400 inside: 7,400 over the guide); 9 of 9 routes walk with the occupation shown; 210000 rays from the named places, none reaches the sky; with walls and columns gone no roof or ceiling stays up; looked at from 30 software views, not in the game. After common.py was split off, dorm-mesquite was staged and all 9 routes walked again.
- dorm-brogdon: staged (1653 panels, 31,300 triangles outside, 126,000 inside: 6,000 over the guide); 9 of 9 routes walk with the occupation shown; 354000 rays from the named places, none reaches the sky; with walls and columns gone no roof or ceiling stays up; looked at from 34 software views, not in the game.
- dorm-retama: staged (1692 panels, 41,100 triangles outside, 125,200 inside: 5,200 over the guide); 8 of 8 routes walk with the occupation shown; 162000 rays from the named places, none reaches the sky; with walls and columns gone no roof or ceiling stays up; looked at from 36 software views, not in the game.
- Whole branch: `npx tsc --noEmit` is clean. `npm test`: 747 of 781 pass, 13 skipped, 21 fail; the same 21 fail on a clean checkout of origin/build in this container (missions, slabs, clock).
- Walls, view and red cloth, 24 December: quad-boiler, quad-chiller, quad-mccarty, quad-info, quad-baptist, quad-hill, quad-stops and the four halls built and staged again together; all 92 of their routes walk. A count over the models finds the peeling layer only in seven patches of about 1 m2 (hill, mccarty, baptist, four halls); quad-stop-woods never had any. My renderer shows no textures, so how calm the walls look in the game is not seen. The view is checked against `data/geo/trees.json` only (three oaks in the opening to the yard door go or step aside, none is left within 45 m); `settle.mjs` cannot run here, because `plants.f32` is not in the cloud.
## Pictures, please
quad-boiler (camera -> target, world metres):
1. (-46.6, -15.5, -141.2) -> (-32.7, -14.5, -108.0), 9:00, clear: the yard front. Do the tall windows and the lantern read as a boiler house?
2. (4.0, -6.5, -62.0) -> (-24.9, -11.5, -94.4), 9:00, clear: State Street front. Is the brick right beside quad-brazos?
3. (-67.4, -7.5, -84.0) -> (-36.3, -12.5, -101.8), 17:00, clear: coal store from the west. Does the paving meet the grass without a gap?
4. (4.4, -12.5, -126.1) -> (-24.6, -14.5, -106.4), 21:00, set `occupied`: chimney and pump house at night.
5. (-38.2, -17.5, -117.2) -> (-27.6, -16.5, -106.3), 9:00, inside: hall and boilers. Too bright or too clean?
6. (-30.3, -17.5, -102.5) -> (-35.6, -18.3, -106.8), 21:00, inside, set `occupied`: the forge. Does the fire carry the room?

quad-hill:
1. (69.0, -14.5, -24.5) -> (87.6, -15.5, -33.3), 9:00, clear: porch and red roofs from the Quad. Does it read as 1956?
2. (98.0, -15.5, -8.6) -> (98.2, -16.5, -26.7), 9:00, clear: the south court.
3. (124.0, -17.5, -39.1) -> (103.6, -18.5, -33.3), 21:00, set `occupied`: the wing from the slope, with the beacon.
4. (98.9, -17.5, -54.7) -> (99.0, -18.5, -40.6), 9:00, clear: lower door and paving from the north.
5. (82.6, -16.3, -23.6) -> (89.1, -17.2, -26.2), 9:00, inside: the model of the hill. Is the card too white?
6. (97.1, -16.3, -42.3) -> (102.5, -17.3, -31.4), 9:00, inside: the drawing office.

quad-chiller:
1. (-141.6, -11.5, -106.0) -> (-127.9, -13.0, -89.6), 9:00, clear: from the road. Do the louvres on top flicker or look solid?
2. (-113.1, -10.5, -103.6) -> (-126.1, -12.5, -87.8), 17:00, clear: stair bay, hoist and yard.
3. (-138.0, -13.3, -101.4) -> (-127.0, -12.1, -90.7), 21:00, set `occupied`: the larder with its fire in the yard.
4. (-117.0, -12.1, -79.9) -> (-124.6, -12.5, -84.0), 9:00, clear: the alley. Do the two mains end in the wall of Centennial Hall?
5. (-125.4, -11.4, -91.6) -> (-130.0, -14.7, -86.3), 9:00, inside: machine hall from the catwalk. Too bright?
6. (-128.2, -8.9, -88.1) -> (-130.0, -7.9, -86.9), 9:00, inside tower 1, looking up through the fan.

quad-info:
1. (76.5, -31.8, 128.3) -> (66.9, -32.2, 128.9), 9:00, clear: from the drive. Is the paving clear of the road surface?
2. (67.3, -31.6, 137.8) -> (67.3, -32.4, 129.1), 21:00, set `occupied`: the toll pole. Does it span the drive and nothing more?
3. (64.5, -31.8, 121.0) -> (66.5, -32.2, 128.6), 9:00, clear: the back, with the trees. Do branches stick into the roof?
4. (69.4, -32.1, 130.7) -> (66.9, -32.6, 128.9), 21:00: hatch, heater and coloured lamps at night.
5. (65.4, -32.2, 129.4) -> (67.2, -33.1, 127.2), 9:00, inside.
6. (66.5, -32.1, 127.1) -> (67.1, -33.0, 129.5), 9:00, inside: counter and heater.

quad-mccarty:
1. (-272.4, -13.8, 298.3) -> (-264.9, -15.8, 268.8), 17:00, clear: the coloured windows in the south gable. Do they look like glass?
2. (-287.9, -15.8, 270.3) -> (-271.1, -15.8, 267.7), 9:00, set `occupied`: the porch as a hospital.
3. (-237.2, -14.8, 277.6) -> (-252.1, -16.8, 272.8), 9:00, clear: kitchen door and bay from the east. Do ramp and path meet the grass?
4. (-248.8, -14.8, 242.0) -> (-255.7, -15.8, 256.2), 9:00, clear: the stage door on the high side.
5. (-262.3, -16.9, 269.8) -> (-262.0, -16.2, 279.4), 17:00, inside: the lounge against the windows. Does coloured light show?
6. (-262.7, -16.8, 268.0) -> (-264.7, -17.2, 258.6), 21:00, inside, set `occupied`: the ward.

quad-baptist:
1. (-179.8, -20.5, 218.3) -> (-168.9, -22.0, 223.8), 17:00, clear: the porch from the road. Do landing and ramp meet the pavement?
2. (-143.3, -21.5, 233.3) -> (-156.2, -22.5, 228.0), 9:00, clear: from the car park, with the older half on the left. Do stone and coping match, does anything flicker where the halves meet?
3. (-147.9, -23.5, 222.8) -> (-156.5, -23.2, 226.1), 21:00, set `occupied`: arches and falling tiles at night. Does the light of the hall carry?
4. (-175.2, -20.5, 208.6) -> (-166.0, -22.0, 216.3), 9:00, clear: the north corner on the slope.
5. (-160.3, -21.4, 224.1) -> (-159.9, -24.4, 233.6), 9:00, inside: from the lounge over the rail to the pool.
6. (-163.7, -21.4, 219.6) -> (-157.6, -22.4, 221.7), 21:00, inside, set `occupied`: the hearth.

quad-stops:
1. (-234.0, -10.3, -80.6) -> (-241.7, -10.4, -83.0), 9:00, clear: the armadillo in tiles. Can one read the animal, do the joints flicker?
2. (-228.5, -11.3, -102.2) -> (-236.2, -11.9, -111.7), 9:00, clear: a small stop in the hill. Do paving, kerb and road meet?
3. (-220.7, -13.4, -152.9) -> (-214.4, -14.6, -166.8), 17:00, clear: the big stop from the road.
4. (-230.5, -15.6, -179.0) -> (-234.7, -16.1, -190.6), 21:00, set `occupied`: the toll post. Do arms and sandbags stand right on the lanes?
5. (-214.2, -13.8, -175.0) -> (-215.6, -14.5, -171.5), 9:00, inside: the shuttle desk.
6. (-233.8, -15.9, -192.6) -> (-235.6, -16.6, -189.0), 21:00, inside: the booth.

quad-stop-woods:
1. (-293.4, -11.0, 212.4) -> (-287.3, -11.6, 200.2), 9:00, clear: from Woods Street. Do paving and kerb meet?
2. (-298.7, -10.0, 193.0) -> (-287.3, -12.0, 200.2), 17:00, clear: from the lawn. Do the trees leave the roof free?
3. (-283.2, -11.4, 204.0) -> (-284.3, -11.6, 199.7), 9:00, clear: the owl.
4. (-285.9, -11.0, 212.2) -> (-287.3, -11.6, 200.2), 21:00, set `occupied`: fire and sandbags at the kerb.
5. (-287.5, -10.4, 193.2) -> (-290.5, -12.5, 199.8), 9:00, under the roof: the back of the wall.
6. (-292.4, -11.3, 197.8) -> (-289.7, -12.5, 198.2), 9:00, under the roof: books and chess.

dorm-mesquite:
1. (-193.5, -10.3, 136.1) -> (-177.3, -11.8, 122.6), 9:00, clear: the front, arches, gallery and outside stair. Does it read as a white stone palazzo?
2. (-187.1, -12.6, 125.1) -> (-177.5, -11.6, 121.6), 21:00, set `occupied`: arches and terrace at night with fire and banners.
3. (-143.2, -12.3, 134.8) -> (-161.3, -13.3, 121.3), 9:00, clear: the east side and the lower floor. Do steps and grass meet?
4. (-182.6, -12.8, 141.6) -> (-177.1, -11.3, 130.7), 17:00, clear: the stair to the brown door.
5. (-169.4, -12.6, 128.5) -> (-174.6, -12.9, 115.1), 21:00, inside: the Spanish hall. Is it candle-light, or too bright?
6. (-173.1, -9.4, 112.9) -> (-172.3, -13.3, 124.9), 21:00, inside, set `occupied`: the hall from the balcony.

dorm-laurel:
1. (-192.9, -12.2, 149.6) -> (-173.1, -14.7, 162.1), 17:00, clear: porch and lean-to from the walk. Does the stone look flat above the porch?
2. (-180.4, -15.7, 198.4) -> (-166.1, -13.7, 184.4), 17:00, clear: the round corner with its cone.
3. (-148.9, -16.2, 161.9) -> (-159.4, -17.2, 174.4), 9:00, clear: the inner corner, both court doors. Do steps and grass meet?
4. (-152.8, -18.2, 208.8) -> (-156.9, -17.7, 193.2), 21:00, clear: four floors above the street, with the lights of those who stayed.
5. (-173.5, -14.7, 161.9) -> (-164.1, -15.0, 157.9), 21:00, inside: lobby with globes, piers and hood. Does the hearth carry the room?
6. (-168.2, -11.1, 159.0) -> (-164.1, -12.7, 162.1), 21:00, inside, set `occupied`: from the lookout down on the hood.

dorm-brogdon:
1. (-71.7, -15.3, 98.1) -> (-87.7, -16.8, 109.6), 9:00, clear: the front from the brick path: four arches over square openings, gallery, bridge.
2. (-73.3, -17.3, 121.6) -> (-87.0, -17.8, 114.5), 9:00, clear: the sunken yard and the lower door. Do paving, walls and grass meet?
3. (-82.2, -14.8, 81.5) -> (-89.1, -15.8, 96.6), 17:00, clear: the outside stair to the green door.
4. (-115.4, -15.3, 96.5) -> (-109.6, -16.8, 104.7), 17:00, clear: the west side with its door, toward the Commons.
5. (-92.1, -16.8, 101.5) -> (-98.5, -17.2, 111.7), 21:00, inside: the lobby. Do the discs float, is the ceiling dark?
6. (-91.3, -16.9, 110.7) -> (-98.7, -17.4, 109.6), 21:00, inside, set `occupied`: the maple wall with the shutter, brazier, arms.

dorm-retama:
1. (-193.0, -12.8, 164.1) -> (-215.2, -11.8, 164.0), 9:00, clear: the U from North LBJ, wall and steps before it. Do steps, path and grass meet?
2. (-211.1, -12.8, 164.5) -> (-216.3, -13.1, 159.5), 9:00, clear: a curved stair, porch and agaves from the court.
3. (-201.0, -9.3, 133.9) -> (-212.5, -11.3, 153.6), 9:00, clear: the north wing with its door, the court behind.
4. (-251.5, -8.3, 148.6) -> (-236.3, -11.3, 164.7), 17:00, clear: the west side from the service road.
5. (-220.7, -11.4, 171.6) -> (-232.2, -12.0, 165.2), 21:00, inside: the lobby with brick piers, black leather, the counter.
6. (-230.7, -11.4, 159.4) -> (-232.7, -12.0, 169.3), 21:00, inside, set `occupied`: along the counter, brazier and shields.

After the repair of walls, trees and red cloth (24 December):
1. (-35.4, -23.7, -151.9) -> (-33.5, -15.5, -118.9), 9:00, clear, plants rebuilt: quad-boiler from the walk. Is the yard door free, and is this the front you meant?
2. (-131.2, -17.9, -123.5) -> (-127.1, -14.0, -92.2), 9:00, clear, plants rebuilt: quad-chiller from the road.
3. (-265.7, -16.8, 269.9) -> (-264.7, -16.6, 257.0), 9:00, inside: quad-mccarty, hall with grey-green curtains.
4. (-158.5, -24.2, 226.4) -> (-161.6, -24.8, 232.9), 9:00, inside: quad-baptist, hall and pool.
5. (86.4, -16.5, -30.4) -> (80.7, -17.0, -35.8), 9:00, inside: quad-hill, hall.
6. (74.9, -32.2, 127.2) -> (66.5, -32.8, 128.6), 9:00, set `occupied`: quad-info with bronze frames.
7. (-232.6, -15.4, -182.1) -> (-234.6, -16.5, -190.9), 9:00, set `occupied`: the guard booth.
8. (-173.5, -14.7, 161.9) -> (-164.1, -15.0, 157.9), 21:00, inside: lobby of dorm-laurel, for the walls of the halls.
## Needs from others
- `src/client/stage/campus.ts`, in the line `circuit === 'camp' || circuit === 'chapel'`: add `|| circuit === 'occupied'`. Then fires and lamps on the circuit `occupied` burn exactly while the set `occupied` of that building is shown. Until then they follow the ordinary power.
- `docs/CAMPUS.md`: mark quad-boiler, quad-hill, quad-chiller, quad-info, quad-mccarty, quad-baptist, quad-stops, quad-stop-woods, dorm-mesquite, dorm-laurel, dorm-brogdon and dorm-retama as built.
- `tools/city/heroes/dorm-kit/exteriors.mjs`: it writes the shells of dorm-mesquite, dorm-laurel, dorm-brogdon and dorm-retama. Please take these four out of it, or it will overwrite their hero.json and PLACES.md the next time it runs.
- `tools/models/vegetation/settle.mjs`: run it again (and whatever patches the plants after it). It reads the new `clear` of quad-boiler and quad-chiller; until then the oaks stand where they stood.
## Open
- The brief's lean-to on the south is on the west, where the survey has it (NOTES.md).
- quad-hill: the survey says one storey, eaves 3.3 m, highest point 8.1 m. I built two storeys on the north-west block and one on the rest (NOTES.md).
- quad-stops: the three small shelters stand about 2.4 m nearer the road than the survey has them, where the aerial shows their roofs. If trees, kerb or lamps of the street stand in the way there, tell me which.
- quad-stops: the barrier over the lane in stands down across North LBJ. If convoys or buses must pass, break `booth.arm0` or send them over the other lane.
- quad-stop-woods: the survey calls the roof flat, eaves 4.4 m; I built a hipped one, eaves 3.2 m, highest point 5.25 m (NOTES.md).
- dorm-mesquite: the arches face west, to the end of the mapped footpath; the brief does not say which side (NOTES.md).
- dorm-laurel: the long porch faces west, toward the walk along North LBJ. That is a guess; the brief does not say which side (NOTES.md).
- dorm-brogdon: the arches face east, down the hill, where there is room for the square openings below them; the brief does not say which side. The survey says three storeys, I built four as the brief asks (NOTES.md).
- dorm-retama: the survey says two storeys, the brief three floors; I built two all round and a third under the south wing, where the hill falls (NOTES.md).
- All four halls: 5,000 to 7,000 triangles over the guide of 120,000 inside. If that is too much, tell me and I take furniture out of the open rooms first.
- quad-boiler: I took the yard side in the north, with the tall windows and the wide door, for the main front. If you meant State Street, the oaks there stand on the hill across the road, two of them 14 m from the doors; tell me and I clear those too.
- Red cloth: "the booth" could be the info booth or the guard booth, so I changed both, and the big stop. Banners elsewhere (boiler plant, Hill House, chiller, Baptist hall, the halls) are still red.
