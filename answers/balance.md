# balance (tester-c): missions 15 and 16, before and after one change of the soldiers

Before: commit 0a474031 of origin/cloud/next, unchanged. Pack: core and meshes `cloud-inputs-1224-1715`, arba and models `1224-1145`, audio `1224-1021`, army and vehicles `1224-0802`, blender `1223-1917`; index.json 6c0f61d8.
`npm run -s lab -- acts <m> --seeds 1,2,3,4,5,6,7,8 --crews 1` and `--seeds 1,2,3,4 --crews 4`, one count at a time. Raw files: balance-before-<mission>-<crew>.json and .log.
Goals: downs alone 1 to 2.5, with four 2 to 4.5. "Dangerous acts" is my reading: acts with attacks in 5 % of the time or more, or 15 health a minute or more, over all 'before' games of the mission; the same acts are used for 'after'. 15: ready, stampede, duel, officers; 16: breach, quad, hill.

| mission, crew | downs in 10 min: before | downs in 10 min: after | finished: before | finished: after | restarts: before | restarts: after | put at goal: before | put at goal: after | minutes (range; mean): before | minutes (range; mean): after | attacked, dangerous acts: before | attacked, dangerous acts: after | health lost a minute, dangerous acts: before | health lost a minute, dangerous acts: after | longest quiet (act, seed, at): before | longest quiet (act, seed, at): after | act with most downs: before | act with most downs: after |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 15, alone | 2.0 (15 downs) |  | 8 of 8 |  | 4 |  | 0 |  | 8:05 to 11:18; 9:35 |  | 11.4% |  | 34 |  | 41 s (officers, seed 1, 7:51) |  | duel (12 of 15) ||
| 15, four | 0.9 (12 downs) |  | 4 of 4 |  | 0 |  | 0 |  | 6:54 to 9:15; 7:55 |  | 8.0% |  | 20 |  | 20 s (officers, seed 4, 6:23) |  | officers (10 of 12) ||
| 16, alone | 1.7 (16 downs) |  | 8 of 8 |  | 4 |  | 1 |  | 10:03 to 12:29; 11:29 |  | 15.8% |  | 43 |  | 24 s (hill, seed 1, 7:03) |  | quad (10 of 16) ||
| 16, four | 0.8 (12 downs) |  | 4 of 4 |  | 0 |  | 1 |  | 8:58 to 10:42; 9:24 |  | 11.9% |  | 37 |  | 16 s (class, seed 4, 10:10) |  | hill (5 of 12) ||

## The dangerous acts one by one

| mission, crew | act | attacked: before | after | health a minute: before | after | downs: before | after |
|---|---|---|---|---|---|---|---|
| 15, alone | ready | 9.4% | | 23 | | 2 | |
| 15, alone | stampede | 8.9% | | 30 | | 0 | |
| 15, alone | duel | 28.5% | | 68 | | 12 | |
| 15, alone | officers | 2.5% | | 19 | | 1 | |
| 15, four | ready | 4.6% | | 0 | | 0 | |
| 15, four | stampede | 7.2% | | 53 | | 0 | |
| 15, four | duel | 23.4% | | 19 | | 2 | |
| 15, four | officers | 3.4% | | 22 | | 10 | |
| 16, alone | breach | 23.5% | | 58 | | 5 | |
| 16, alone | quad | 13.5% | | 40 | | 10 | |
| 16, alone | hill | 7.2% | | 20 | | 0 | |
| 16, four | breach | 8.9% | | 37 | | 4 | |
| 16, four | quad | 16.9% | | 42 | | 3 | |
| 16, four | hill | 10.7% | | 28 | | 5 | |

## Seconds to look at (before; quiet over 25 s and every put at the goal)
- 15, alone, seed 1, 7:51: 41 s of quiet in `officers`.
- 15, alone, seed 4, 7:06: 28 s of quiet in `officers`.
- 15, alone, seed 6, 8:24: 28 s of quiet in `officers`.
- 15, alone, seed 7, 7:27: 33 s of quiet in `officers`.
- 15, alone, seed 8, 8:02: 35 s of quiet in `officers`.
- 16, alone, seed 1: put at the goal, 2:09 in `wall`.
- 16, four, seed 3: put at the goal, 2:09 in `wall`.

## Left out
No game left out or repeated. Eight games alone and four with four are few: a rate from a handful of downs can be anything from half to twice as much.
