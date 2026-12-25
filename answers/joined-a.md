# joined-a (tester-k)

(verdict sentence comes with parts 1 and 2 complete)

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

16 `wall`: near alone 67 %, four 69 % (bar about 60 or more: ok); longest quiet alone 12 s at 1:44 seed 3 OUTSIDE (bar 10), four 9 s at 0:13 seed 1 ok; downs in 10 min alone 5.3, four 2.6. `king` length not judged.
