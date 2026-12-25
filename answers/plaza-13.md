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
Running.
