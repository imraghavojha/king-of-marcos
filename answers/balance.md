# before-balance (missions 13 to 16), tester-e

Commit 0a474031 (origin/cloud/next), clean checkout, four processors, one count at a time, default lanes. Pack as named in tools/cloud/inputs.json: core and meshes cloud-inputs-1224-1715, arba and models 1224-1145, army and vehicles 1224-0802, audio 1224-1021. First 8 of sha256 of assets/built/city/buildings/index.json: 6c0f61d8. Seeds 1 to 8 alone, 1 to 4 with four.

Goals: downs of one player in ten minutes 1 to 2.5 alone, 2 to 4.5 with four.

"after" is commit a06459f2 (origin/cloud/pressure), clean checkout, same packs, same index, same seeds and commands. It is four commits on top of 0a474031 (two STATUS commits, the handover, the change); tools/lab, tools/cloud, content and the pack list do not differ. The counter counts downs only: it does not tell falls from wounds, so that split is not given. The "after" rows of missions 15 and 16 are tester-c's.

| mission | crew | downs in 10 min before | downs in 10 min after | finished before | finished after | restarts before | restarts after | put at goal before | put at goal after | minutes a game before | minutes a game after | somebody attacks before | somebody attacks after | health lost a minute before | health lost a minute after | longest quiet before | longest quiet after | most downs before | most downs after |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 13 | alone | 1.92 (16 downs) | 1.16 (8 downs) | 8 of 8 | 8 of 8 | 2 | 0 | 8 | 4 | 7:40 to 12:22, mean 10:26 | 7:11 to 9:49, mean 8:35 | 12% | 13% | 31 | 20 | 71 s, tower at 5:14, seed 3 | 22 s, out at 6:04, seed 4 | out (9) | out (6) |
| 13 | four | 1.55 (27 downs) | 2.98 (55 downs) | 4 of 4 | 4 of 4 | 1 | 4 | 4 | 7 | 7:57 to 15:59, mean 10:51 | 7:46 to 16:23, mean 11:32 | 9% | 14% | 21 | 34 | 37 s, out at 9:22, seed 1 | 22 s, tower at 5:42, seed 1 | tower (22) | tower (42) |
| 14 | alone | 2.79 (27 downs) | 1.75 (15 downs) | 8 of 8 | 8 of 8 | 3 | 2 | 8 | 5 | 8:58 to 16:04, mean 12:05 | 8:33 to 15:23, mean 10:43 | 22% | 21% | 47 | 43 | 16 s, gun at 7:02, seed 2 | 14 s, learned at 14:06, seed 6 | learned (13) | learned (7) |
| 14 | four | 2.02 (31 downs) | 1.96 (28 downs) | 4 of 4 | 4 of 4 | 1 | 2 | 1 | 3 | 6:58 to 11:59, mean 9:36 | 6:12 to 10:58, mean 8:56 | 20% | 16% | 38 | 34 | 5 s, gun at 6:42, seed 2 | 14 s, learned at 7:18, seed 2 | gun (18) | gun (11) |
| 15 | alone | 1.95 (15 downs) |  | 8 of 8 |  | 4 |  | 0 |  | 8:05 to 11:18, mean 9:35 |  | 18% |  | 44 |  | 41 s, officers at 7:51, seed 1 |  | duel (12) |  |
| 15 | four | 0.95 (12 downs) |  | 4 of 4 |  | 0 |  | 0 |  | 6:54 to 9:15, mean 7:55 |  | 13% |  | 19 |  | 20 s, officers at 6:23, seed 4 |  | officers (10) |  |
| 16 | alone | 1.74 (16 downs) |  | 8 of 8 |  | 4 |  | 1 |  | 10:03 to 12:29, mean 11:29 |  | 16% |  | 43 |  | 24 s, hill at 7:03, seed 1 |  | quad (10) |  |
| 16 | four | 0.80 (12 downs) |  | 4 of 4 |  | 0 |  | 1 |  | 8:58 to 10:42, mean 9:24 |  | 12% |  | 37 |  | 16 s, class at 10:10, seed 4 |  | hill (5) |  |

## Under the table (after against before)

- Mission 13, four: more restarts: 1 to 4; more put at the goal: 4 to 7.
- Mission 14, four: was inside its goal and is now outside: downs 2.02 to 1.96, goal 2 to 4.5; more restarts: 1 to 2; more put at the goal: 1 to 3.

"Somebody attacks" and "health lost a minute" are over the dangerous acts together. My reading of "dangerous": somebody attacks at least 5 % of the time, alone or with four (acts shorter than 10 s on average are left out). The same acts will be used for "after". Each act by itself is in the logs.

- Mission 13: rain, queue, tower, out
- Mission 14: store, gun, learned
- Mission 15: ready, stampede, duel
- Mission 16: breach, quad, hill

Mission 15: the act "officers" is not among the dangerous acts by this rule (somebody attacks 2 % alone, 3 % with four), although it has 10 of the 12 downs with four.

## What happened in the run

- 48 of 48 games finished, none left out or repeated, no crash. The "exit 1" at the end of a log is the lab's own code for "outside its bar" (downs, put at the goal or quiet).
- No mission took much longer than the others: 6 to 9 minutes of machine time each, alone and four together.
- "Put at the goal" counts as help: whoever got no further for two minutes was moved there, so "finished" includes games that needed it. Mission 13 and 14 alone each had 8 such moves; the acts and seconds are on the "finished" line of each log.

## Against the goals (before)

- Alone, 1 to 2.5: missions 13, 15 and 16 inside, 14 above (2.79).
- Four, 2 to 4.5: mission 14 just inside (2.02); 13 (1.55), 15 (0.95) and 16 (0.80) below.
- These are few games: with 12 to 31 downs in a row of the table, a value near a goal (14 with four) may be on either side of it.

## Seconds to look at

| mission | crew | act | seed | time | what happens |
|---|---|---|---|---|---|
| 13 | alone | tower | 3 | 5:14 | quiet for 71 s |
| 13 | alone | out | 2 | 11:27 | put at the goal |
| 13 | four | tower | 1 | 7:19, 9:35, 11:37 | put at the goal three times in one game |
| 14 | alone | gun | 2 | 7:50 | put at the goal |
| 15 | alone | officers | 1 | 7:51 | quiet for 41 s |
| 16 | alone | wall | 1 | 2:09 | put at the goal |
| 16 | four | wall | 3 | 2:09 | put at the goal |

## Left out

- The downs have no second or player here: the order did not ask, and the acts command does not give them.
- Raw files: balance-raw/before-<mission>-<crew>.json and .log. run.sh there is the script that played them, one command after another, outside the checkout.

## Change of the order

After all 48 games were played, the order was changed: tester-e does missions 13 and 14, tester-c does 15 and 16. My part is the rows for 13 and 14 (24 games). The rows for 15 and 16 were already played and stay as extra; tester-c's numbers count for those missions. "after" from me will be 13 and 14 only.

## "after": the run and the seconds to look at

24 of 24 games finished (missions 13 and 14), none left out or repeated, no crash; "exit 1" is again the lab's code for "outside its bar". Raw files: balance-raw/after-<mission>-<crew>.json and .log.

| mission | crew | act | seed | time | what happens |
|---|---|---|---|---|---|
| 13 | four | tower | 1 | 9:26, 12:17 | put at the goal (four times in that game, also out 13:17 and 15:38) |
| 13 | alone | out | 4 | 6:04 | quiet for 22 s |
| 14 | alone | gun | 6 | 8:14 | put at the goal |
| 14 | four | store | 1 | 6:43 | put at the goal |

With 8 to 55 downs in a row of the table, these are few games: 1.96 for mission 14 with four (goal from 2) may be on either side of the goal.
