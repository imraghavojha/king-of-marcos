# balance (tester-c): missions 15 and 16, before and after one change of the soldiers

Before: commit 0a474031 of origin/cloud/next, unchanged. Pack: core and meshes `cloud-inputs-1224-1715`, arba and models `1224-1145`, audio `1224-1021`, army and vehicles `1224-0802`, blender `1223-1917`; index.json 6c0f61d8.
`npm run -s lab -- acts <m> --seeds 1,2,3,4,5,6,7,8 --crews 1` and `--seeds 1,2,3,4 --crews 4`, one count at a time. Raw files: balance-before-<mission>-<crew>.json and .log.
Goals: downs alone 1 to 2.5, with four 2 to 4.5. "Dangerous acts" is my reading: acts with attacks in 5 % of the time or more, or 15 health a minute or more, over all 'before' games of the mission; the same acts are used for 'after'. 15: ready, stampede, duel, officers; 16: breach, quad, hill.
After: commit a06459f2 of origin/cloud/pressure, its own clean folder. Between 0a474031 and it: three commits of STATUS.md and docs/handoff only, then the change; nothing under tools/, src/lab, content/ or assets/ differs.
Falls apart from wounds: the counter does not give them; "downs" includes falls.

| mission, crew | downs in 10 min: before | downs in 10 min: after | finished: before | finished: after | restarts: before | restarts: after | put at goal: before | put at goal: after | minutes (range; mean): before | minutes (range; mean): after | attacked, dangerous acts: before | attacked, dangerous acts: after | health lost a minute, dangerous acts: before | health lost a minute, dangerous acts: after | longest quiet (act, seed, at): before | longest quiet (act, seed, at): after | act with most downs: before | act with most downs: after |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 15, alone | 2.0 (15 downs) | 1.1 (8 downs) | 8 of 8 | 8 of 8 | 4 | 2 | 0 | 0 | 8:05 to 11:18; 9:35 | 7:15 to 10:07; 8:43 | 11.4% | 7.8% | 34 | 25 | 41 s (officers, seed 1, 7:51) | 34 s (officers, seed 2, 7:42) | duel (12 of 15) | duel (4 of 8) |
| 15, four | 0.9 (12 downs) | 0.5 (6 downs) | 4 of 4 | 4 of 4 | 0 | 0 | 0 | 0 | 6:54 to 9:15; 7:55 | 6:59 to 8:59; 8:00 | 8.0% | 6.9% | 20 | 15 | 20 s (officers, seed 4, 6:23) | 18 s (officers, seed 4, 8:11) | officers (10 of 12) | duel (4 of 6) |
| 16, alone | 1.7 (16 downs) | 2.0 (18 downs) | 8 of 8 | 8 of 8 | 4 | 5 | 1 | 1 | 10:03 to 12:29; 11:29 | 8:57 to 14:21; 11:17 | 15.8% | 13.8% | 43 | 47 | 24 s (hill, seed 1, 7:03) | 32 s (hill, seed 3, 10:22) | quad (10 of 16) | breach (8 of 18) |
| 16, four | 0.8 (12 downs) | 0.7 (11 downs) | 4 of 4 | 4 of 4 | 0 | 1 | 1 | 2 | 8:58 to 10:42; 9:24 | 8:53 to 10:45; 9:55 | 11.9% | 13.8% | 37 | 33 | 16 s (class, seed 4, 10:10) | 26 s (hill, seed 4, 6:27) | hill (5 of 12) | quad (5 of 11) |

## Rows to note
- 15, four: downs 0.5 after, outside 2 to 4.5 (already outside before: 0.9).
- 16, alone: has more restarts (4 before, 5 after).
- 16, four: downs 0.7 after, outside 2 to 4.5 (already outside before: 0.8).
- 16, four: has more restarts (0 before, 1 after).
- 16, four: has more put at the goal (1 before, 2 after).

## The dangerous acts one by one

| mission, crew | act | attacked: before | after | health a minute: before | after | downs: before | after |
|---|---|---|---|---|---|---|---|
| 15, alone | ready | 9.4% | 5.1% | 23 | 17 | 2 | 1 |
| 15, alone | stampede | 8.9% | 10.6% | 30 | 27 | 0 | 0 |
| 15, alone | duel | 28.5% | 21.9% | 68 | 59 | 12 | 4 |
| 15, alone | officers | 2.5% | 2.3% | 19 | 14 | 1 | 3 |
| 15, four | ready | 4.6% | 4.5% | 0 | 14 | 0 | 0 |
| 15, four | stampede | 7.2% | 5.5% | 53 | 18 | 0 | 2 |
| 15, four | duel | 23.4% | 20.2% | 19 | 22 | 2 | 4 |
| 15, four | officers | 3.4% | 1.6% | 22 | 12 | 10 | 0 |
| 16, alone | breach | 23.5% | 18.0% | 58 | 76 | 5 | 8 |
| 16, alone | quad | 13.5% | 13.5% | 40 | 44 | 10 | 4 |
| 16, alone | hill | 7.2% | 7.4% | 20 | 7 | 0 | 1 |
| 16, four | breach | 8.9% | 12.1% | 37 | 35 | 4 | 4 |
| 16, four | quad | 16.9% | 19.3% | 42 | 41 | 3 | 5 |
| 16, four | hill | 10.7% | 5.0% | 28 | 11 | 5 | 2 |

## Seconds to look at (quiet over 25 s and every put at the goal)
- before, 15, alone, seed 1, 7:51: 41 s of quiet in `officers`.
- before, 15, alone, seed 4, 7:06: 28 s of quiet in `officers`.
- before, 15, alone, seed 6, 8:24: 28 s of quiet in `officers`.
- before, 15, alone, seed 7, 7:27: 33 s of quiet in `officers`.
- before, 15, alone, seed 8, 8:02: 35 s of quiet in `officers`.
- after, 15, alone, seed 2, 7:42: 34 s of quiet in `officers`.
- after, 15, alone, seed 4, 8:34: 32 s of quiet in `officers`.
- after, 15, alone, seed 5, 5:20: 25 s of quiet in `officers`.
- after, 15, alone, seed 6, 9:04: 34 s of quiet in `officers`.
- after, 15, alone, seed 7, 6:52: 34 s of quiet in `officers`.
- before, 16, alone, seed 1: put at the goal, 2:09 in `wall`.
- after, 16, alone, seed 3, 10:22: 32 s of quiet in `hill`.
- after, 16, alone, seed 8: put at the goal, 2:09 in `wall`.
- before, 16, four, seed 3: put at the goal, 2:09 in `wall`.
- after, 16, four, seed 1: put at the goal, 2:09 in `wall`.
- after, 16, four, seed 3: put at the goal, 2:09 in `wall`.
- after, 16, four, seed 4, 6:27: 26 s of quiet in `hill`.

## Left out
No game left out or repeated. Eight games alone and four with four are few: a rate from a handful of downs can be anything from half to twice as much.
