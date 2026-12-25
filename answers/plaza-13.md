# plaza-13 (tester-c)

Commit 993f1e0f. Pack: core and meshes from `cloud-inputs-1224-1715`, arba and models from `cloud-inputs-1224-1145`, audio as in tools/cloud/inputs.json. Ground checked: index.json 6c0f61d8, west-elliott-b.mesh 4c9429b5.
Games were played by `play()` and the counter of `lab -- acts` (its own 3 lanes), called from a small wrapper outside the repository that also keeps each player's downs and standing still.
In the raw .jsonl files the times of `falls` and `stills` are in ticks (30 a second).

## Alone, seeds 1 to 8

## 13-bus-loop, alone, 8 games (seed 1, 2, 3, 4, 5, 6, 7, 8)
finished 8 of 8; 7:12 to 11:50 minutes; downs in ten minutes 2.2 (bar 1 to 2.5: ok); longest quiet 29 s in out at 7:43 (seed 3); put at the goal 5x: counted 11:02 (seed 3), out 10:39 (seed 5), out 9:32 (seed 7), out 8:48 (seed 8), out 11:37 (seed 8)

| act | games | length | near | attacks | longest quiet | health a minute | downs in 10 min |
|---|---|---|---|---|---|---|---|
| rain | 8 | 0:41 to 1:57 | 81% | 7% | 6 s at 0:06 (seed 1) | 13 | 1.3 |
| queue | 8 | 3:04 to 3:47 | 96% | 13% | 9 s at 4:27 (seed 5) | 26 | 0.7 |
| tower | 8 | 1:45 to 2:49 | 65% | 15% | 20 s at 4:51 (seed 7) | 35 | 2.2 |
| out | 8 | 1:10 to 5:44 | 69% | 13% | 29 s at 7:43 (seed 3) | 37 | 3.9 |
| counted | 8 | 0:01 | 80% | 0% | 1 s at 11:15 (seed 6) | 0 | 0.0 |

### Each game

| seed | minutes | finished | downs of each player | put at the goal (time, act) | restarts (time, act) | downs (time, act, player) |
|---|---|---|---|---|---|---|
| 1 | 7:40 | yes | 0 | - | - | - |
| 2 | 8:21 | yes | 3 | - | 6:17 tower | 3:13 queue p1, 5:56 tower p1, 6:15 tower p1 |
| 3 | 11:03 | yes | 4 | 11:02 counted | 9:02 out | 7:31 out p1, 8:53 out p1, 9:00 out p1, 9:36 out p1 |
| 4 | 7:12 | yes | 0 | - | - | - |
| 5 | 11:29 | yes | 2 | 10:39 out | - | 7:31 tower p1, 8:53 out p1 |
| 6 | 11:17 | yes | 2 | - | - | 0:38 rain p1, 4:02 tower p1 |
| 7 | 9:58 | yes | 1 | 9:32 out | - | 3:21 queue p1 |
| 8 | 11:50 | yes | 5 | 8:48 out, 11:37 out | 8:49 out | 7:06 out p1, 8:14 out p1, 8:41 out p1, 8:47 out p1, 10:00 out p1 |

### Standing still (moved less than 1.5 m, on foot)

- rain: longest 9 s (seed 5, player 1, from 0:31)
- queue: longest 9 s (seed 2, player 1, from 2:37)
- tower: longest 14 s (seed 1, player 1, from 5:27)
- out: longest 50 s (seed 8, player 1, from 6:15)
- counted: longest 1 s (seed 6, player 1, from 11:15)
Stretches over 20 s: [(5, 'out', 1, '8:30', 23, [-610, 25, -46]), (8, 'out', 1, '6:15', 50, [-612, 23, -50])]

### Against the bar, alone
- Finished 8 of 8: met.
- Nobody put at the goal: NOT met, 5 times in 4 games (4 in `out`, 1 stamped on the second the act changes to `counted`).
- 10 to 14 minutes: NOT met in 4 of 8 (seeds 1, 2, 4, 7: 7:40, 8:21, 7:12, 9:58).
- Downs 1 to 2.5: met, 2.2 (17 downs; with so few the true value can easily be a third higher or lower). 10 of the 17 are in `out`.
- Longest quiet 15 s in a dangerous act: NOT met in `out` (29 s) and `tower` (20 s). `rain` 6 s, `queue` 9 s.

### The act `rain`, alone
No stretch over 20 s standing still (longest 9 s), nobody put at the goal, no restart, one down (seed 6, 0:38), longest quiet 6 s. Alone, nothing shows a player stuck or needing help there.

### Seconds to look at, alone (13-bus-loop)
- seed 8, 6:15: in `out`, stands 50 s at (-612, 23, -50) without firing. Downs follow at 7:06, 8:14, 8:41, 8:47, restart 8:49.
- seed 5, 8:30: in `out`, stands 23 s at (-610, 25, -46) without firing, the same spot.
- put at the goal (two minutes without getting closer): seed 5 10:39, seed 7 9:32, seed 8 8:48 and 11:37, seed 3 11:02.
- seed 3, 7:43: `out`, 29 s of quiet.
- seed 7, 4:51: `tower`, 20 s of quiet.

## Four players, seeds 1 to 4

## 13-bus-loop, 4 players, 4 games (seed 1, 2, 3, 4)
finished 4 of 4; 9:00 to 15:59 minutes; downs in ten minutes 1.7 (bar 2 to 4.5: TOO FEW); longest quiet 37 s in out at 9:22 (seed 1); put at the goal 5x: tower 7:19 (seed 1), tower 9:35 (seed 1), tower 11:37 (seed 1), out 8:26 (seed 2), out 9:21 (seed 4)

| act | games | length | near | attacks | longest quiet | health a minute | downs in 10 min |
|---|---|---|---|---|---|---|---|
| rain | 4 | 0:42 to 0:54 | 77% | 2% | 6 s at 0:00 (seed 1) | 3 | 0.0 |
| queue | 4 | 2:54 to 3:30 | 87% | 11% | 10 s at 2:51 (seed 1) | 24 | 0.4 |
| tower | 4 | 1:54 to 9:19 | 77% | 13% | 11 s at 5:23 (seed 1) | 31 | 3.1 |
| out | 4 | 1:01 to 3:14 | 52% | 7% | 37 s at 9:22 (seed 1) | 20 | 1.0 |
| counted | 4 | 0:01 | 92% | 12% | 0 s at 0:00 (seed 1) | 11 | 0.0 |

### Each game

| seed | minutes | finished | downs of each player | put at the goal (time, act) | restarts (time, act) | downs (time, act, player) |
|---|---|---|---|---|---|---|
| 1 | 15:59 | yes | 4/2/4/4 | 7:19 tower, 9:35 tower, 11:37 tower | 9:13 tower | 2:30 queue p4, 4:38 tower p1, 5:24 tower p3, 6:19 tower p3, 6:49 tower p2, 7:05 tower p1, 7:54 tower p3, 8:15 tower p4, 8:52 tower p4, 8:55 tower p1, 9:06 tower p3, 9:11 tower p2, 6:19 tower p1, 6:58 tower p4 |
| 2 | 9:00 | yes | 2/2/1/1 | 8:26 out | - | 5:08 tower p1, 5:31 tower p2, 6:03 out p2, 6:46 out p3, 7:39 out p1, 7:39 out p4 |
| 3 | 10:39 | yes | 1/4/2/3 | - | - | 2:21 queue p4, 4:09 tower p2, 5:13 tower p4, 5:46 tower p4, 6:18 tower p3, 6:38 tower p2, 7:22 tower p2, 8:45 tower p1, 8:55 tower p3, 9:02 tower p2 |
| 4 | 9:44 | yes | 0/0/0/0 | 9:21 out | - | - |

### Standing still (moved less than 1.5 m, on foot)

- rain: longest 8 s (seed 4, player 3, from 0:27)
- queue: longest 15 s (seed 4, player 1, from 2:07)
- tower: longest 34 s (seed 1, player 3, from 5:07)
- out: longest 111 s (seed 4, player 1, from 7:34)
- counted: longest 1 s (seed 1, player 1, from 10:57)
Stretches over 20 s: [(1, 'tower', 1, '4:15', 22, [-580, 14, -65]), (1, 'tower', 3, '4:57', 26, [-580, 14, -66]), (1, 'tower', 1, '5:44', 27, [-580, 14, -66]), (1, 'tower', 2, '7:39', 23, [-604, 14, -2]), (1, 'tower', 2, '8:42', 21, [-604, 14, -3]), (1, 'tower', 3, '5:07', 34, [-609, 18, -9]), (1, 'tower', 3, '6:13', 22, [-605, 16, -4]), (1, 'tower', 1, '6:38', 24, [-607, 16, -3]), (1, 'out', 2, '8:33', 28, [-611, 24, -49]), (2, 'out', 3, '5:49', 57, [-610, 23, -47]), (2, 'out', 1, '5:47', 69, [-612, 24, -49]), (2, 'out', 4, '5:46', 72, [-612, 25, -47]), (4, 'out', 1, '7:34', 111, [-613, 25, -49])]

### Against the bar, four players
- Finished 4 of 4: met.
- Nobody put at the goal: NOT met, 5 times (3 in `tower`, all in seed 1; 2 in `out`).
- 10 to 14 minutes: NOT met in 3 of 4 (9:00, 9:44, 15:59).
- Downs 2 to 4.5: NOT met, 1.7 (30 downs: 24 in `tower`, 4 in `out`, 2 in `queue`; one game had none).
- Longest quiet 15 s in a dangerous act: NOT met in `out` (37 s). `queue` 10 s, `tower` 11 s.

### `rain` with four
No stretch over 20 s standing still (longest 8 s), nobody put at the goal, no restart, no down.

### Does a game with four stay in `tower` more than five minutes?
Yes, 2 of 4: seed 1 for 9:19 (put at the goal three times, one restart, 13 downs) and seed 3 for 5:29. Seeds 2 and 4: 1:54 and 2:38.

### Seconds to look at, four players (13-bus-loop)
- seed 4, 7:34: `out`, player 1 stands 111 s at (-613, 25, -49) without firing; put at the goal at 9:21.
- seed 2, 5:46: `out`, players 1, 3 and 4 stand 57 to 72 s around (-611, 24, -48); put at the goal at 8:26.
- seed 1, 8:33: `out`, player 2 stands 28 s at the same place.
- seed 1, 7:19, 9:35, 11:37: put at the goal in `tower`; 9:13 restart.
- seed 1, 4:15 to 7:39: `tower`, players stand 21 to 34 s near (-580, 14, -65) and (-606, 16, -4).
- seed 1, 9:22: `out`, 37 s of quiet.

## Clocks
Restarts and "put at the goal" are counted from the start of the game. Down, stretch and quiet times come from the mission's own clock, which goes back after a restart: in alone seeds 2, 3, 8 and four-player seed 1 the two differ after the first restart.

## Left out, and why
- No game left out, none crashed, none repeated for a better number.
- Why players stand at the spot in `out`, and whether they are stuck on the ground there, is not established: these counts only say that they do not move and (mostly) do not fire. My wrapper also failed to sample enemies nearby, so that column of the raw files is empty (zero means not measured).
- The lab's player is not a person: standing still here may be the lab player failing where a person would not.
- Twelve games. 8 alone and 4 with four are few, especially for how often `tower` runs long.
