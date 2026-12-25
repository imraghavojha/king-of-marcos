# before-balance (missions 13 to 16), tester-e

Commit 0a474031 (origin/cloud/next), clean checkout, four processors, one count at a time, default lanes. Pack as named in tools/cloud/inputs.json: core and meshes cloud-inputs-1224-1715, arba and models 1224-1145, army and vehicles 1224-0802, audio 1224-1021. First 8 of sha256 of assets/built/city/buildings/index.json: 6c0f61d8. Seeds 1 to 8 alone, 1 to 4 with four.

Goals: downs of one player in ten minutes 1 to 2.5 alone, 2 to 4.5 with four. "after" is empty until that order comes.

| mission | crew | downs in 10 min before | downs in 10 min after | finished before | finished after | restarts before | restarts after | put at goal before | put at goal after | minutes a game before | minutes a game after | somebody attacks before | somebody attacks after | health lost a minute before | health lost a minute after | longest quiet before | longest quiet after | most downs before | most downs after |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 13 | alone | 1.92 (16 downs) |  | 8 of 8 |  | 2 |  | 8 |  | 7:40 to 12:22, mean 10:26 |  | 12% |  | 31 |  | 71 s, tower at 5:14, seed 3 |  | out (9) |  |
| 13 | four | 1.55 (27 downs) |  | 4 of 4 |  | 1 |  | 4 |  | 7:57 to 15:59, mean 10:51 |  | 9% |  | 21 |  | 37 s, out at 9:22, seed 1 |  | tower (22) |  |
| 14 | alone | 2.79 (27 downs) |  | 8 of 8 |  | 3 |  | 8 |  | 8:58 to 16:04, mean 12:05 |  | 22% |  | 47 |  | 16 s, gun at 7:02, seed 2 |  | learned (13) |  |
| 14 | four | 2.02 (31 downs) |  | 4 of 4 |  | 1 |  | 1 |  | 6:58 to 11:59, mean 9:36 |  | 20% |  | 38 |  | 5 s, gun at 6:42, seed 2 |  | gun (18) |  |
| 15 | alone | 1.95 (15 downs) |  | 8 of 8 |  | 4 |  | 0 |  | 8:05 to 11:18, mean 9:35 |  | 18% |  | 44 |  | 41 s, officers at 7:51, seed 1 |  | duel (12) |  |
| 15 | four | 0.95 (12 downs) |  | 4 of 4 |  | 0 |  | 0 |  | 6:54 to 9:15, mean 7:55 |  | 13% |  | 19 |  | 20 s, officers at 6:23, seed 4 |  | officers (10) |  |

"Somebody attacks" and "health lost a minute" are over the dangerous acts together. My reading of "dangerous": somebody attacks at least 5 % of the time, alone or with four (acts shorter than 10 s on average are left out). The same acts will be used for "after". Each act by itself is in the logs.

- Mission 13: rain, queue, tower, out
- Mission 14: store, gun, learned
- Mission 15: ready, stampede, duel

