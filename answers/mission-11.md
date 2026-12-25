# mission-11: 9edd1dd0

**Alone it does not hold (downs 0.8, wagons 6.1, run over 280 s twice, quiet over 20 s); with four it finishes and nobody is put at the goal, but run has a 33 s quiet and chase 23 s (downs 1.6, report only).**

| bar | alone, 6 games | four, 4 games |
|---|---|---|
| all finish | yes, 6 of 6 | yes, 4 of 4 |
| nobody put at the goal | yes | yes |
| downs in ten minutes (alone 1 to 2.5; four 2 to 4.5, report only) | **no: 0.8** (5 downs; had 3.4) | 1.6, under (28 downs; had 1.3) |
| run 150 to 280 s | **no: 283 and 290 s (seeds 1, 3)**, others 192-236 | yes, 172-257 |
| wagons not above 4.7 downs in ten minutes, alone | **no: 6.1** (5 downs; had 8.6) | 4.8 (had 4.7; no bar) |
| no quiet above 20 s | **no:** run 48 s and 23 s; chase 21-22 s in all 6; wagons 20.2 s | **no:** run 33 s; chase 23 s and 21 s |
| no broken rule (lab, 2 seeds, 32 games) | **no:** soldiers stacked in gold (12:00, wanderer 1) and ride (9:35, pair 1) | (one check for both) |
| whole game 10 to 14 minutes | **no:** 2 of 6 shorter (9:26, 9:43) | 1 of 4 shorter (9:45) |

How little some of this proves: alone there are only 5 downs, so the true value can be anything from half to twice 0.8. Wagons alone is 5 downs in 8 minutes of the act: one down fewer and it would read 4.9, so 6.1 against 4.7 decides nothing.

**The two sides are not the same player.** The lab's player changed between 4a266c03 and 9edd1dd0 (docs/TESTERS.md, point 7), so part of any difference may be the player and not the mission. "Without the garage" is tester-l's garage-11.md, its "before" columns (0a474031, 8 games alone, 4 with four), an older player too.

### Alone, seeds 1 to 6

Cells: 4a266c03 / 9edd1dd0 / without the garage. Downs: all players' count (per player in ten minutes of the act). Health: lost a minute, each player. Quiet: longest, seconds (seed, time).

| act | seconds | downs | health a minute | longest quiet |
|---|---|---|---|---|
| load | 16-17 / **16-17** / 16-17 | 0 (0.0) / **0 (0.0)** / (0.0) | 44 / **44** / 44 | 6 (s1, 0:05) / **6 (s1, 0:05)** / 6 |
| chase | 122-185 / **122-150** / 73-107 | 0 (0.0) / **0 (0.0)** / (0.0) | 22 / **19** / 8 | 23 (s5, 2:10) / **22 (s6, 0:35)** / 31 |
| garage | 57-58 / **57-58** / - | 0 (0.0) / **0 (0.0)** / - | 8 / **10** / - | 2 (s1, 2:46) / **2 (s1, 2:46)** / - |
| run | 170-239 / **192-290** / 171-281 | 9 (4.3) / **0 (0.0)** / (0.4) | 24 / **11** / 15 | 34 (s5, 6:15) / **48 (s1, 5:59)** / 15 |
| wagons | 74-297 / **61-122** / 84-232 | 15 (8.6) / **5 (6.1)** / (4.7) | 62 / **32** / 29 | 116 (s3, 7:17) / **20 (s5, 7:31)** / 33 |
| bed | 22-34 / **20-26** / 21-28 | 0 (0.0) / **0 (0.0)** / (0.0) | 0 / **0** / 5 | 24 (s5, 9:24) / **16 (s6, 8:13)** / 15 |
| ride | 41 / **41** / 39-41 | 0 (0.0) / **0 (0.0)** / (0.0) | 34 / **41** / 61 | 5 (s4, 9:28) / **4 (s3, 10:44)** / 7 |
| gold | 29-30 / **29-30** / 27-28 | 0 (0.0) / **0 (0.0)** / (0.0) | 52 / **59** / 50 | 4 (s6, 9:42) / **3 (s6, 9:35)** / 4 |
| porch | 3 / **3** / 3 | 0 (0.0) / **0 (0.0)** / (0.0) | 0 / **0** / 0 | 3 (s1, 10:20) / **3 (s1, 11:15)** / 3 |

| whole game | 4a266c03 | 9edd1dd0 |
|---|---|---|
| finished | 6 of 6 | 6 of 6 |
| minutes | 10:07 to 14:10 | 9:26 to 11:23 |
| downs in ten minutes | 3.4 (24 downs) | 0.8 (5 downs) |
| put at the goal | seed 2 wagons 10:25; seed 3 wagons 8:47; seed 5 wagons 11:22; seed 5 bed 12:22 | nobody |
| restarts | 6 | 1 |

Per game at 9edd1dd0 (seconds / downs of the act):

| seed | whole | chase | run | wagons | bed |
|---|---|---|---|---|---|
| 1 | 11:18 | 150 / 0 | 283 / 0 | 77 / 1 | 21 / 0 |
| 2 | 10:03 | 128 / 0 | 236 / 0 | 67 / 1 | 23 / 0 |
| 3 | 11:23 | 131 / 0 | 290 / 0 | 94 / 0 | 20 / 0 |
| 4 | 10:39 | 122 / 0 | 224 / 0 | 122 / 2 | 24 / 0 |
| 5 | 9:26 | 136 / 0 | 192 / 0 | 70 / 0 | 21 / 0 |
| 6 | 9:43 | 122 / 0 | 227 / 0 | 61 / 1 | 26 / 0 |

### Four players, seeds 1 to 4

Cells: 4a266c03 / 9edd1dd0 / without the garage. Downs: all players' count (per player in ten minutes of the act). Health: lost a minute, each player. Quiet: longest, seconds (seed, time).

| act | seconds | downs | health a minute | longest quiet |
|---|---|---|---|---|
| load | 12-14 / **12-14** / 12-14 | 0 (0.0) / **0 (0.0)** / (0.0) | 52 / **52** / 52 | 6 (s4, 0:04) / **6 (s4, 0:04)** / 6 |
| chase | 122-371 / **122-267** / 71-319 | 2 (0.4) / **1 (0.2)** / (0.5) | 8 / **13** / 7 | 32 (s1, 4:15) / **23 (s1, 3:37)** / 53 |
| garage | 63-64 / **63** / - | 0 (0.0) / **0 (0.0)** / - | 0 / **0** / - | 8 (s4, 2:46) / **7 (s2, 2:14)** / - |
| run | 227-310 / **172-257** / 249-492 | 9 (1.3) / **11 (2.0)** / (0.8) | 16 / **25** / 13 | 27 (s2, 5:56) / **33 (s1, 7:49)** / 68 |
| wagons | 73-200 / **82-152** / 135-157 | 16 (4.7) / **15 (4.8)** / (5.9) | 28 / **30** / 39 | 18 (s3, 9:51) / **5 (s4, 7:29)** / 12 |
| bed | 14-20 / **14-38** / 19-22 | 0 (0.0) / **1 (1.4)** / (0.0) | 8 / **6** / 6 | 13 (s3, 10:21) / **6 (s2, 9:11)** / 10 |
| ride | 41-44 / **41-43** / 41-42 | 0 (0.0) / **0 (0.0)** / (0.0) | 31 / **31** / 61 | 5 (s1, 13:45) / **4 (s2, 9:52)** / 7 |
| gold | 30-55 / **29-41** / 27-34 | 0 (0.0) / **0 (0.0)** / (0.0) | 34 / **26** / 63 | 2 (s1, 14:44) / **3 (s3, 10:00)** / 3 |
| porch | 3 / **3** / 3 | 0 (0.0) / **0 (0.0)** / (0.0) | 0 / **0** / 0 | 3 (s1, 14:59) / **3 (s2, 10:39)** / 3 |

| whole game | 4a266c03 | 9edd1dd0 |
|---|---|---|
| finished | 4 of 4 | 4 of 4 |
| minutes | 10:30 to 15:34 | 9:45 to 13:41 |
| downs in ten minutes | 1.3 (27 downs) | 1.6 (28 downs) |
| put at the goal | seed 2 wagons 9:13 | nobody |
| restarts | 1 | 0 |

Per game at 9edd1dd0 (seconds / downs of the act):

| seed | whole | chase | run | wagons | bed |
|---|---|---|---|---|---|
| 1 | 13:41 | 267 / 1 | 257 / 4 | 117 / 3 | 21 / 0 |
| 2 | 10:42 | 122 / 0 | 172 / 3 | 152 / 7 | 36 / 0 |
| 3 | 10:25 | 145 / 0 | 196 / 3 | 120 / 1 | 14 / 0 |
| 4 | 9:45 | 122 / 0 | 183 / 1 | 82 / 4 | 38 / 1 |

## Seconds to look at (mission 11, 9edd1dd0; times are minute:second of the whole game)

"Quiet" is the count's own word: no enemy near, no wound, no new sentence, find or signal.
- run, alone, seed 1, 5:59: 48 s quiet
- run, four, seed 1, 7:49: 33 s quiet
- run, alone, seed 2, 5:12: 23 s quiet
- chase, four, seed 1, 3:37: 23 s quiet
- chase, alone, seeds 1-6, at 1:02, 2:00, 2:02, 1:53, 2:08, 0:35: 21-22 s quiet
- wagons, alone, seed 5, 7:31: 20.2 s quiet
- wagons, four, seed 2 (act 152 s): 7 downs, the most in one act
- rules run (its own players and clock): gold 12:00, ride 9:35, two soldiers in one place

## Rules check (npm run -s lab -- 11 --seeds 2 --budget 1500; mission-11-9edd-rules.txt)

- Soldiers stacked (two men in one place for 3 s): gold, wanderer seed 1, 12:00, at (-1249, 17, 104); ride, pair seed 1, 9:35, at (-1251, 18, 97). 4a266c03 had it too.
- The two garage moments are still reported missed (shoots elsewhere: "light"; stays behind: "falls"). You said they are not needed.
- The two strangers do not finish `load` (25:00), as at 4a266c03.

## Who hurt whom (zz-pain, alone, seeds 1 to 6; same games as above, raw in mission-11-pain/)

- wagons: 264 health lost in six games. wall/3 145, wall/2 42, camp/watch/3 34, wall/11 29, camp/1 14.
- The 5 downs in wagons are all on foot, from 16 to 27 m. The last hit is wall/3 in 4 and wall/11 in 1. Seed 4 has two of them and then the one restart (wagons second 60).
- run: no downs; 257 health in six games, 189 of it from pack/1, the rest one hit each from street/17 and street/3. run fails on its length (seed 1 283 s, seed 3 290 s); zz-pain does not say why it takes that long.

## Left out

- The garage's moments (the order: garage.ts is unchanged).
- zz-pain with four players: not run (wagons has no bar with four, run holds there).
- Orders 3 and 4 of the first list (run alone with zz-into, moments): stopped by the new order.

## 4a266c03, finished before the new order (out of date)

- Whole games: in the tables above. Rules check: 2 garage moments missed, soldiers stacked twice (mission-11-rules.txt).
- chase (zz-into, mission-11-chase/): alone at most 150 s in 6 of 8, riding 81-83 s, longest nothing while riding 20.0 s, no hang, no down on the bed. With four never more than 1 player on the truck; seed 1 took 371 s.

## What it was run on

Packs (cloud-inputs-): core 1224-2101; meshes 1224-2101; arba 1224-2101; models 1224-1145; audio 1224-2101; army 1224-0802; vehicles 1224-0802; blender 1223-1917; . assets/built/city/buildings/index.json: 95284147 (4a266c03: 6c0f61d8). 4 processors, default lanes, one count at a time. Raw: mission-11-9edd-acts-{alone,four}.{json,txt}.
