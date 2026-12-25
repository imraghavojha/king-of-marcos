**With four 0 of my 2 missions hold (15: 0.2, 16: 1.3 downs; bar 2 to 4.5); alone 1 of 2 holds (16: 1.2; 15 fell to 0.8, under 1, though "before" was inside).** No mission has fewer finished games than before.

# ten-metres (tester-v): missions 15 and 16

Ten metres: commit c238ac1e of origin/cloud/pressure-count, one clean folder, nothing changed in it. Pack: core and meshes `cloud-inputs-1224-1715`, arba and models `1224-1145`, audio `1224-1021`, army and vehicles `1224-0802`, blender `1223-1917`; index.json 6c0f61d8 (the same as the old counts).
`npm run -s lab -- acts <m> --seeds 1,2,3,4,5,6,7,8 --crews 1` and `--seeds 1,2,3,4 --crews 4`, one count at a time. Raw files: ten-<mission>-<crew>.json. 24 games, no crash (the tool's exit code 1 means a number is outside its bar).
"Before" (0a474031) and "after" (a06459f2) are computed from tester-c's raw files; my script gives exactly the numbers of answers/balance.md for them.
Dangerous acts, as tester-c took them: 15 ready, stampede, duel, officers; 16 breach, quad, hill. In brackets after downs: the number of downs. "Downs" includes falls.

| mission, crew | downs in 10 min: before | downs in 10 min: after | downs in 10 min: ten metres | finished: before | finished: after | finished: ten metres | restarts: before | restarts: after | restarts: ten metres | put at goal: before | put at goal: after | put at goal: ten metres | minutes (range; mean): before | minutes (range; mean): after | minutes (range; mean): ten metres | attacked, dangerous acts: before | attacked, dangerous acts: after | attacked, dangerous acts: ten metres | health a minute, dangerous acts: before | health a minute, dangerous acts: after | health a minute, dangerous acts: ten metres | longest quiet: before | longest quiet: after | longest quiet: ten metres | act with most downs: before | act with most downs: after | act with most downs: ten metres |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 15, alone | 2.0 (15) | 1.1 (8) | 0.8 (6) | 8 of 8 | 8 of 8 | 8 of 8 | 4 | 2 | 1 | 0 | 0 | 1 | 8:05 to 11:18; 9:35 | 7:15 to 10:07; 8:43 | 8:24 to 10:25; 9:35 | 11.4% | 7.8% | 9.4% | 34 | 25 | 25 | 41 s (officers, seed 1, 7:51) | 34 s (officers, seed 2, 7:42) | 35 s (officers, seed 5, 8:08) | duel (12 of 15) | duel (4 of 8) | duel (5 of 6) |
| 15, four | 0.9 (12) | 0.5 (6) | 0.2 (3) | 4 of 4 | 4 of 4 | 4 of 4 | 0 | 0 | 0 | 0 | 0 | 0 | 6:54 to 9:15; 7:55 | 6:59 to 8:59; 8:00 | 7:36 to 8:49; 8:15 | 8.0% | 6.9% | 8.6% | 20 | 15 | 14 | 20 s (officers, seed 4, 6:23) | 18 s (officers, seed 4, 8:11) | 20 s (officers, seed 3, 7:13) | officers (10 of 12) | duel (4 of 6) | stampede (1 of 3) |
| 16, alone | 1.7 (16) | 2.0 (18) | 1.2 (11) | 8 of 8 | 8 of 8 | 8 of 8 | 4 | 5 | 0 | 1 | 1 | 1 | 10:03 to 12:29; 11:29 | 8:57 to 14:21; 11:17 | 9:59 to 14:06; 11:18 | 15.8% | 13.8% | 14.6% | 43 | 47 | 37 | 24 s (hill, seed 1, 7:03) | 32 s (hill, seed 3, 10:22) | 27 s (hill, seed 6, 9:08) | quad (10 of 16) | breach (8 of 18) | quad (5 of 11) |
| 16, four | 0.8 (12) | 0.7 (11) | 1.3 (20) | 4 of 4 | 4 of 4 | 4 of 4 | 0 | 1 | 0 | 1 | 2 | 2 | 8:58 to 10:42; 9:24 | 8:53 to 10:45; 9:55 | 9:05 to 11:33; 9:50 | 11.9% | 13.8% | 16.1% | 37 | 33 | 39 | 16 s (class, seed 4, 10:10) | 26 s (hill, seed 4, 6:27) | 17 s (king, seed 4, 7:58) | hill (5 of 12) | quad (5 of 11) | breach (11 of 20) |

## Bars

| mission | alone | with four | finished (alone; four) |
|---|---|---|---|
| 15 | **fails**: 0.8 (before 2.0) | **fails**: 0.2 (before 0.9) | 8 of 8; 4 of 4, as before |
| 16 | holds: 1.2 (before 1.7) | **fails**: 1.3 (before 0.8) | 8 of 8; 4 of 4, as before |

No seed has more than ten downs in one act, in any of the three counts.

## The dangerous acts one by one

| mission, crew | act | attacked: before | after | ten metres | health a minute: before | after | ten metres | downs: before | after | ten metres |
|---|---|---|---|---|---|---|---|---|---|---|
| 15, alone | ready | 9.4% | 5.1% | 5.7% | 23 | 17 | 10 | 2 | 1 | 0 |
| 15, alone | stampede | 8.9% | 10.6% | 6.5% | 30 | 27 | 47 | 0 | 0 | 0 |
| 15, alone | duel | 28.5% | 21.9% | 28.9% | 68 | 59 | 56 | 12 | 4 | 5 |
| 15, alone | officers | 2.5% | 2.3% | 3.0% | 19 | 14 | 12 | 1 | 3 | 0 |
| 15, four | ready | 4.6% | 4.5% | 2.8% | 0 | 14 | 4 | 0 | 0 | 0 |
| 15, four | stampede | 7.2% | 5.5% | 6.5% | 53 | 18 | 44 | 0 | 2 | 1 |
| 15, four | duel | 23.4% | 20.2% | 23.2% | 19 | 22 | 17 | 2 | 4 | 1 |
| 15, four | officers | 3.4% | 1.6% | 1.4% | 22 | 12 | 8 | 10 | 0 | 1 |
| 16, alone | breach | 23.5% | 18.0% | 20.0% | 58 | 76 | 55 | 5 | 8 | 3 |
| 16, alone | quad | 13.5% | 13.5% | 13.1% | 40 | 44 | 34 | 10 | 4 | 5 |
| 16, alone | hill | 7.2% | 7.4% | 7.4% | 20 | 7 | 5 | 0 | 1 | 0 |
| 16, four | breach | 8.9% | 12.1% | 11.5% | 37 | 35 | 45 | 4 | 4 | 11 |
| 16, four | quad | 16.9% | 19.3% | 16.8% | 42 | 41 | 41 | 3 | 5 | 4 |
| 16, four | hill | 10.7% | 5.0% | 22.3% | 28 | 11 | 29 | 5 | 2 | 5 |

## Seconds to look at
Put at the goal (the counter does this after two minutes without progress):
- 15, alone, seed 7, 8:42, `officers`: put at the goal (none in "before" or "after").
- 16, alone, seed 8, 2:09, `wall`: put at the goal.
- 16, four, seed 1, 2:09, `wall`: put at the goal.
- 16, four, seed 4, 2:09, `wall`: put at the goal.

Quiet over 25 s (nothing happens: no enemy near, no wound, no new sentence, find or signal):
- 15, alone, `officers`: seed 1 7:42 (26 s), seed 3 7:59 (35 s), seed 4 9:20 (27 s), seed 5 8:08 (35 s), seed 6 7:23 (31 s), seed 7 7:48 (35 s), seed 8 8:53 (34 s).
- 16, alone, `hill`: seed 6 9:08 (27 s). (Seed 7, 7:36, is at 25 s, just over the line.)

Also: 16, four, seed 2 has 10 of that count's 20 downs (5 in `breach`, 4 in `hill`); without it, three games have 10 downs.

## Left out
No game left out or repeated. Falls from wounds are not given apart by the counter. The second of a restart is not in the raw files (15, alone, seed 1 has the one restart of this count). Eight games alone and four with four are few: with 3 to 20 downs in a count, the true rate can be anything from half to twice as much or more (15, four: 3 downs). Alone, 15 at 0.8 and 16 at 1.2 are both close enough to the bar of 1 that these games do not settle it.
