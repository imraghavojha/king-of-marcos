# swords-8 (tester-c)

Commit 2d7a7f1e, mission 08-command-performance, alone and with four, seeds 1 to 8. Pack as in tools/cloud/inputs.json: core and meshes `cloud-inputs-1224-1715`, arba and models `1224-1145`, audio `1224-1021`, army and vehicles `1224-0802`, blender `1223-1917`. index.json 6c0f61d8.
The `acts` command is not in this commit. I put two files from 993f1e0f into the checkout, both uncommitted: `tools/lab/acts.ts` (new) and `tools/lab/curve.ts` (differs from this commit only by the `each` hook the counter needs). Games were called from the same wrapper as plaza-13 (plaza-13-wrapper.ts.txt, with one sampling fix).

## Answer
| | downs in 10 min of one player | bar (at most) | downs | of them in `swords` | `herald` | `battle` |
|---|---|---|---|---|---|---|
| alone | 1.6 | 2.5: met | 12 | 12 | 0 | 0 |
| four players | 1.7 | 4.5: met | 47 | 25 | 21 | 1 |

In `swords` alone: 9.8 downs in ten minutes of that act; with four: 7.9. With four, 1.7 is under the lower bar of 2 that the counter itself applies.
Twelve downs alone is few: the true value alone can easily be a third higher or lower, or more.

## Alone
## 08-command-performance, alone, 8 games (seed 1, 2, 3, 4, 5, 6, 7, 8)
finished 8 of 8; 8:43 to 11:03 minutes; downs in ten minutes 1.6 (bar 1 to 2.5: ok); longest quiet 16 s in wood at 2:56 (seed 6); put at the goal 1x: swords 6:08 (seed 6)

| act | games | length | near | attacks | longest quiet | health a minute | downs in 10 min |
|---|---|---|---|---|---|---|---|
| queue | 8 | 0:11 to 0:18 | 54% | 0% | 3 s at 0:00 (seed 2) | 0 | 0.0 |
| wardrobe | 8 | 0:14 to 0:24 | 100% | 0% | 6 s at 0:29 (seed 8) | 0 | 0.0 |
| call | 8 | 0:07 to 0:11 | 100% | 0% | 4 s at 0:31 (seed 2) | 0 | 0.0 |
| play | 8 | 0:04 to 0:32 | 100% | 0% | 5 s at 1:07 (seed 4) | 0 | 0.0 |
| storm | 8 | 0:50 to 1:02 | 100% | 0% | 16 s at 1:37 (seed 7) | 9 | 0.0 |
| wood | 8 | 0:56 to 0:58 | 100% | 0% | 16 s at 2:56 (seed 6) | 5 | 0.0 |
| battle | 8 | 0:47 to 0:55 | 79% | 0% | 9 s at 3:51 (seed 6) | 15 | 0.0 |
| swords | 8 | 0:50 to 2:34 | 99% | 62% | 4 s at 4:03 (seed 6) | 120 | 9.8 |
| death | 8 | 0:45 to 0:52 | 100% | 0% | 0 s at 0:00 (seed 1) | 7 | 0.0 |
| herald | 8 | 1:02 to 2:16 | 100% | 21% | 0 s at 0:00 (seed 1) | 56 | 0.0 |
| fall | 8 | 0:48 to 0:58 | 100% | 0% | 0 s at 0:00 (seed 1) | 5 | 0.0 |
| bridge | 8 | 0:31 to 1:00 | 82% | 6% | 5 s at 8:36 (seed 1) | 12 | 0.0 |
| page | 8 | 0:14 | 0% | 0% | 7 s at 8:41 (seed 1) | 0 | 0.0 |

### The act `swords`, game by game

| seed | swords: length | downs in swords (player at mission time) | health lost, all players | attacks | near |
|---|---|---|---|---|---|
| 1 | 1:11 | 1 p1 4:24 | 122 | 62% | 100% |
| 2 | 0:50 | 1 p1 4:20 | 134 | 59% | 100% |
| 3 | 1:30 | 0  | 106 | 73% | 100% |
| 4 | 1:30 | 1 p1 5:15 | 182 | 71% | 98% |
| 5 | 1:46 | 4 p1 4:14, p1 4:25, p1 4:14, p1 4:19 | 321 | 51% | 100% |
| 6 | 2:34 | 2 p1 5:23, p1 5:39 | 276 | 58% | 98% |
| 7 | 1:42 | 3 p1 4:03, p1 4:23, p1 4:11 | 262 | 62% | 97% |
| 8 | 1:05 | 0  | 55 | 58% | 98% |

### Each game

| seed | minutes | finished | downs of each player | put at the goal (time, act) | restarts (time, act) | downs (time, act, player) |
|---|---|---|---|---|---|---|
| 1 | 8:55 | yes | 1 | - | - | 4:24 swords p1 |
| 2 | 8:43 | yes | 1 | - | - | 4:20 swords p1 |
| 3 | 9:47 | yes | 0 | - | - | - |
| 4 | 9:33 | yes | 1 | - | - | 5:15 swords p1 |
| 5 | 9:45 | yes | 4 | - | 4:27 swords, 4:57 swords | 4:14 swords p1, 4:25 swords p1, 4:14 swords p1, 4:19 swords p1 |
| 6 | 11:03 | yes | 2 | 6:08 swords | 5:41 swords | 5:23 swords p1, 5:39 swords p1 |
| 7 | 9:20 | yes | 3 | - | 4:25 swords | 4:03 swords p1, 4:23 swords p1, 4:11 swords p1 |
| 8 | 9:37 | yes | 0 | - | - | - |

## Four players
## 08-command-performance, 4 players, 8 games (seed 1, 2, 3, 4, 5, 6, 7, 8)
finished 8 of 8; 8:00 to 9:42 minutes; downs in ten minutes 1.7 (bar 2 to 4.5: TOO FEW); longest quiet 16 s in wood at 2:42 (seed 3); put at the goal 0x

| act | games | length | near | attacks | longest quiet | health a minute | downs in 10 min |
|---|---|---|---|---|---|---|---|
| queue | 8 | 0:11 to 0:15 | 54% | 0% | 2 s at 0:00 (seed 2) | 0 | 0.0 |
| wardrobe | 8 | 0:13 to 0:32 | 94% | 2% | 3 s at 0:28 (seed 7) | 10 | 0.0 |
| call | 8 | 0:19 to 0:40 | 86% | 0% | 5 s at 0:30 (seed 5) | 0 | 0.0 |
| play | 8 | 0:03 to 0:15 | 91% | 0% | 5 s at 1:12 (seed 7) | 0 | 0.0 |
| storm | 8 | 0:33 to 0:47 | 85% | 0% | 5 s at 1:39 (seed 2) | 21 | 0.0 |
| wood | 8 | 0:55 to 1:00 | 63% | 0% | 16 s at 2:42 (seed 3) | 6 | 0.0 |
| battle | 8 | 0:28 to 1:07 | 84% | 8% | 4 s at 3:07 (seed 3) | 49 | 0.4 |
| swords | 8 | 0:49 to 1:35 | 100% | 42% | 2 s at 4:40 (seed 3) | 73 | 7.9 |
| death | 8 | 0:45 to 1:04 | 100% | 0% | 0 s at 0:00 (seed 1) | 3 | 0.0 |
| herald | 8 | 1:23 to 1:47 | 100% | 29% | 0 s at 0:00 (seed 1) | 52 | 4.1 |
| fall | 8 | 0:48 to 0:59 | 100% | 0% | 0 s at 0:00 (seed 1) | 12 | 0.0 |
| bridge | 8 | 0:24 to 0:36 | 74% | 5% | 6 s at 8:41 (seed 8) | 0 | 0.0 |
| page | 8 | 0:14 | 0% | 0% | 7 s at 7:45 (seed 1) | 0 | 0.0 |

### The act `swords`, game by game

| seed | swords: length | downs in swords (player at mission time) | health lost, all players | attacks | near |
|---|---|---|---|---|---|
| 1 | 0:54 | 3 p2 3:20, p4 3:28, p1 3:36 | 361 | 45% | 100% |
| 2 | 0:52 | 4 p1 3:54, p4 3:59, p2 4:13, p1 4:33 | 197 | 40% | 100% |
| 3 | 1:35 | 8 p3 4:03, p4 4:23, p2 4:24, p3 4:39, p1 4:39, p1 4:18, p4 4:27, p2 4:29 | 671 | 40% | 100% |
| 4 | 0:49 | 2 p1 4:48, p3 5:05 | 111 | 37% | 100% |
| 5 | 0:54 | 1 p1 4:01 | 216 | 47% | 100% |
| 6 | 1:07 | 2 p1 3:50, p3 4:00 | 264 | 41% | 100% |
| 7 | 0:49 | 3 p4 4:01, p2 4:04, p1 4:10 | 293 | 47% | 100% |
| 8 | 0:53 | 2 p4 4:41, p1 4:48 | 200 | 40% | 100% |

### Each game

| seed | minutes | finished | downs of each player | put at the goal (time, act) | restarts (time, act) | downs (time, act, player) |
|---|---|---|---|---|---|---|
| 1 | 8:00 | yes | 1/1/1/2 | - | - | 3:20 swords p2, 3:28 swords p4, 3:36 swords p1, 5:47 herald p4, 6:21 herald p3 |
| 2 | 8:48 | yes | 3/3/2/2 | - | - | 3:54 swords p1, 3:59 swords p4, 4:13 swords p2, 4:33 swords p1, 5:56 herald p2, 6:36 herald p3, 6:43 herald p1, 7:00 herald p4, 7:08 herald p2, 7:10 herald p3 |
| 3 | 9:42 | yes | 2/2/3/2 | - | 4:41 swords | 4:03 swords p3, 4:23 swords p4, 4:24 swords p2, 4:39 swords p3, 4:39 swords p1, 4:18 swords p1, 4:27 swords p4, 4:29 swords p2, 6:08 herald p3 |
| 4 | 9:29 | yes | 2/3/2/0 | - | - | 3:52 battle p2, 4:48 swords p1, 5:05 swords p3, 6:08 herald p1, 6:45 herald p2, 7:01 herald p3, 7:36 herald p2 |
| 5 | 8:39 | yes | 2/1/0/1 | - | - | 4:01 swords p1, 5:55 herald p2, 6:00 herald p4, 6:04 herald p1 |
| 6 | 8:21 | yes | 1/0/2/0 | - | - | 3:50 swords p1, 4:00 swords p3, 5:31 herald p3 |
| 7 | 8:56 | yes | 2/1/1/1 | - | - | 4:01 swords p4, 4:04 swords p2, 4:10 swords p1, 6:20 herald p3, 6:45 herald p1 |
| 8 | 9:05 | yes | 2/0/0/2 | - | - | 4:41 swords p4, 4:48 swords p1, 6:54 herald p4, 7:02 herald p1 |

## Seconds to look at (08, mission clock)
- alone seed 5, 4:14 to 4:25: `swords`, four downs, two restarts.
- alone seed 7, 4:04 to 4:23: `swords`, three downs.
- alone seed 6, 6:08 (game clock): put at the goal in `swords`.
- four, seed 3, 4:04 to 4:40: `swords`, eight downs, one restart.
- four, seed 2, 5:57 to 7:11: `herald`, six downs.

## Clocks
Restarts and "put at the goal" are counted from the start of the game; down times come from the mission's clock, which goes back after a restart (alone seeds 5, 6, 7, four-player seed 3).

## Left out, and why
- No game left out, none crashed, none repeated.
- 10 to 14 minutes was not asked here; the games took 8:00 to 11:03.
