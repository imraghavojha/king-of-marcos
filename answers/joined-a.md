# joined-a (tester-k)

**Does anything speak against playing this build tomorrow at noon Central? No game crashed and all 30 whole games finished, but by the bars yes: 12 times the lab's player stood still for two minutes and had to be put at the goal (14: 6 times, 07: 4, 13: 2), and the big-moment steps 06 `shuts`, 16 `turns` and 14 `in` are outside the bar. Whether that stops people from playing is for the authors; I cannot see it from a count.**

Commit c1bee71e, clean worktree. Pack: core and meshes from release cloud-inputs-1224-1715 (other parts from 1223-1917, 1224-0802, -1021, -1145, as tools/cloud/inputs.json names them). sha256 of assets/built/city/buildings/index.json: 6c0f61d8. Seeds 1, 2, 3. One count at a time on 4 processors. Raw lines: answers/joined-a/.

## Part 1: moments (--draw)
| Mission | Seen by, per step, seeds 1/2/3 | Result |
|---|---|---|
| 16 | light 7/5/7, goes 7/7/7, silence 7/7/7, meet 7/7/7, crush 7/7/7, hand 7/7/6, hold 7/7/7, turns 7/6/7, look 6/6/7 | all steps pass the 6-of-7 bar; finish step `turns` OUTSIDE (nobody may miss it) |
| 06 | brake 7/7/7, snaps 7/7/7, drops 7/7/6, runs 7/6/7, shuts 7/6/6, quiet 7/6/7 | `shuts` fails (OUTSIDE); first hit and finish ok |
| 07 | pin, gives, run, swept, bridge, lookback all 7/7/7 | ok |
| 13 | street 7/5/6, comes 7/7/6, rams, across, taut, tips, falls, look back all 7/7/7 | ok (street seed 2 is 5 of 7: goes down 29 % after the fall, runs back 13 %) |
| 14 | hook, out, round, rope 7/7/7, street 7/7/6, in 7/6/7, quiet 7/6/7 | all steps pass; finish step `in` OUTSIDE: runs back, seed 2, in sight 26 % |
| 15 | saddles, go, corner, wall, pool, sun, grass, free all 7/7/7 | ok |

16, who misses:
- `turns` (finish step, nobody may miss): runs back, seed 2, in sight 38 %.
- `light`: seed 2 only: shoots elsewhere 4 %, goes down 49 % (after the fall). Seeds 1 and 3 nobody.
- Also: `look` runs back seed 1 13 %, seed 2 20 %; `hand` stays behind (second player) seed 3, never larger than 22 % of picture height.

06, the failing step:
- `shuts`: looks away, seed 2 (49 %) and seed 3 (50 %), more than half is needed; so only seed 1 passes (the one who misses is not "runs back"). Shoots elsewhere refused to look in seed 2 (46 %, one refusal allowed).

## Part 2: whole games (acts, seeds 1,2,3, alone and with four)
| Mission, crew | finished | minutes | downs in 10 min (bar alone 1 to 2.5, four 2 to 4.5) | longest quiet | put at the goal | Result |
|---|---|---|---|---|---|---|
| 16 alone | 3/3 | 11:03 to 12:36 | 2.2 | 34 s king 8:21 seed 2 | 0 | ok, but `wall` quiet 12 s (bar 10) OUTSIDE |
| 16 four | 3/3 | 9:48 to 12:05 | 1.4 TOO FEW | 16 s king 8:23 seed 1 | 0 | downs OUTSIDE; seed 3 lasts 9:48 (bar 10 to 14) OUTSIDE |
| 07 alone | 3/3 | 12:18 to 17:27 | 1.6 | 43 s lake 8:33 seed 1 | **1x**: dam 6:24 seed 3 | OUTSIDE: put at goal; seed 3 17:27 |
| 07 four | 3/3 | 11:36 to 16:02 | 0.8 TOO FEW | **74 s** lake 7:38 seed 3 (over 60) | **3x**: drift 12:17 seed 2; lake 9:07 and horse 10:07 seed 3 | OUTSIDE: put at goal, quiet, downs; seed 2 16:02 |
| 13 alone | 3/3 | 7:40 to 11:43 | 0.7 TOO FEW | 16 s tower 4:42 seed 1 | **1x**: out 11:27 seed 2 | OUTSIDE: put at goal, downs, two games under 10 min |
| 13 four | 3/3 | 9:30 to 14:16 | 1.7 TOO FEW | 29 s out 9:06 seed 1 | **1x**: counted 14:15 seed 1 | OUTSIDE: put at goal, downs, one under 10, one over 14 |
| 15 alone | 3/3 | 8:22 to 9:09 | 0.4 TOO FEW | 35 s officers 8:00 seed 1 | 0 | OUTSIDE: downs, all under 10 min, `officers` quiet (bar 15 s) |
| 15 four | 3/3 | 8:11 to 9:18 | 0.6 TOO FEW | 20 s officers 7:20 seed 1 | 0 | OUTSIDE: same three |
| 14 alone | 3/3 | 13:10 to 16:04 | 4.4 TOO MANY | 16 s gun 7:02 seed 2 | **5x**: store 5:42 and gun 6:42 seed 1; gun 7:50 and last 16:02 seed 2; gun 8:03 seed 3 | OUTSIDE |
| 14 four | 3/3 | 8:44 to 11:59 | 2.2 | 5 s gun 6:42 seed 2 | **1x**: gun 10:05 seed 3 | OUTSIDE: put at goal; seed 1 under 10 min |

All 30 games finished, none crashed. A game with "put at the goal" was finished only after help, and its downs and minutes say little. With three games a row, a downs number can truly be half to twice as much.

16 `wall`: near alone 67 %, four 69 % (bar about 60 or more: ok); longest quiet alone 12 s at 1:44 seed 3 OUTSIDE (bar 10), four 9 s at 0:13 seed 1 ok; downs in 10 min alone 5.3, four 2.6. `king` length not judged.

## Look at (mission, seed, time)
- 14 alone, seed 1, 5:42 act store and 6:42 act gun; seed 2, 7:50 gun and 16:02 last; seed 3, 8:03 gun; four, seed 3, 10:05 gun: player stood two minutes, put at the goal.
- 07 alone seed 3, 6:24 dam: put at goal. 07 four: seed 2, 12:17 drift; seed 3, 9:07 lake and 10:07 horse: put at goal; seed 3, 7:38 lake: 74 s quiet.
- 13 alone seed 2, 11:27 out; four seed 1, 14:15 counted: put at goal.
- 15 seed 1, officers: quiet 35 s at 8:00 (alone), 20 s at 7:20 (four).
- 16 alone seed 3, 1:44 wall: 12 s quiet.
