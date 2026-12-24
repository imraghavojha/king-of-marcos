# Mission 11, the state with the rule for roads

dacea312 of `cloud/try-11-16`, clean checkout, `setup.sh --no-check`. Beside it c6c73111, the state of `m11-new.md`. Nothing was repaired.

## In short
- **Alone it is inside of the goal now: 1.6 downs in ten minutes** (goal 1 to 2.5). c6c73111 with the same lab player has 4.3. All eight games finish, `run` lasts 4:16 instead of 7:48 (goal 3 to 4).
- **With four 2.4** (goal 2 to 4.5), c6c73111 2.2. The mean is inside, but three of the four games are below 2, and 22 of the 48 downs are one game. One chase lasts 10:37.
- **Nobody is hunted on the roads of the mission any more.** What is left in `run` is the man on the bed of his own car, behind him and out of view, and that more often than before.
- **Tests:** 74 of 75 pass. The one that fails is a fault of the test: there is no wagon in its world.
- **The death at (-1068, 12) does not repeat itself:** three restarts in `wagons` alone, and no down after any of them.
- **Mrs. Ybarra did not get stuck in any game, but the fault is still there.** Put into the wreck directly, she does not get out in 19 of 64 positions; it was 34. The car that is sent saves her in the other 15.

## 1. The tests

| file | tests | pass | fail |
|---|---|---|---|
| `tests/missions/last-mile.test.ts` | 25 | 24 | **1** |
| `tests/missions/life-11.test.ts` | 21 | 21 | 0 |
| `tests/missions/wagons-11.test.ts` | 23 | 23 | 0 |
| `tests/sim/roads.test.ts` | 6 | 6 | 0 |

**"half a wagon in the street stops nobody for long"**, `tests/missions/last-mile.test.ts:276`: `The expression evaluated to a falsy value: assert.ok(g.world.hp[w] > 0)`. It also fails when it runs alone.

The fault is in the test and not in the mission: `start()` in the test file builds its little world with `structures: []`, so there is no wagon in it, at none of the eleven places. In the real level all eleven stand, each with 130. On a copy of the test with `structures: mile.structures` it passes, so the wagon does give way as it should.

The one in `wagons-11` that failed on c6c73111 passes.

## 2. The games, with a chase
Played as in section 4 of `m11-new.md`: the lab's player does not step into the truck in the second it is stolen (the rule of 40a6aa55 switched off in `load` and `chase`, in a scratch copy). Without that he still does so on dacea312, 0.4 s after the theft, and there is no chase.

**The lab's player is another one since 24 December, 16:00:** he steps aside when hit, leaves his cover after a few shots and does not stand about. dacea312 has him, c6c73111 has the one before. So that the table compares the mission and not the lab, c6c73111 is played with the player of dacea312 as well (`person.ts` and `players.ts`).

| | goal | c6c73111, alone, player of before 16:00 | c6c73111, alone | **dacea312, alone** | c6c73111, four | **dacea312, four** |
|---|---|---|---|---|---|---|
| games |  | 8 | 8 | 8 | 4 | 4 |
| downs for each player in ten minutes | 1 to 2.5 alone, 2 to 4.5 with four | **3.3** | **4.3** | **1.6** | **2.2** | **2.4** |
| downs |  | 41 | 51 | 14 | 45 | 48 |
| of these by `hunt` |  | 16 | 23 | 0 | 16 | 1 |
| length of `run`, mean | 3 to 4 min | **7:10** | **7:48** | **4:16** | **5:50** | **3:55** |
| length of `run`, range |  | 3:31 to 10:37 | 5:35 to 14:28 | 3:21 to 5:20 | 3:43 to 7:23 | 0:04 to 6:57 |
| length of `chase`, mean |  | 3:58 | 2:29 | 1:47 | 4:26 | 3:52 |
| whole game: wheel / bed / foot / ground |  | 28 / 4 / 68 / 1 % | 27 / 4 / 67 / 1 % | 31 / 6 / 62 / 1 % | 12 / 22 / 61 / 5 % | 12 / 15 / 65 / 7 % |
| only `run`: wheel / bed / foot / ground |  | 48 / 0 / 51 / 1 % | 42 / 0 / 57 / 1 % | 62 / 0 / 37 / 0 % | 15 / 27 / 54 / 4 % | 20 / 19 / 55 / 6 % |
| finished in 20 minutes |  | 6 of 8 | 7 of 8 | 8 of 8 | 3 of 4 | 4 of 4 |
| helped by the lab |  | 7 of 8, 17 times | 3 of 8, 5 times | 2 of 8, 4 times | 1 of 4, 3 times | 1 of 4, 1 time |
| restarts |  | 14 | 19 | 3 | 1 | 1 |
| counted as outside in `run` |  | 3403 of 3436 s | 3702 of 3741 s | 0 of 2044 s | 1393 of 1402 s | 0 of 940 s |
| saw the last blow coming |  | 26 of 41 | 28 of 51 | 4 of 14 | 19 of 45 | 25 of 48 |

"Bed" is every seat but the wheel.

- **Alone the mean is inside of the goal:** in six of the eight games he is between 0.9 and 2.4, in seed 4 above it with 3.6, in seed 3 he never goes down. All eight finish.
- **Beside c6c73111 with the same player:** 14 downs instead of 51 alone, 3 restarts instead of 19. With four the number stays, but what does it is different: 16 of 45 were the riders of `hunt`, now it is 1 of 48. The man on the bed has 9 instead of 5, and in `bed` there are 8 instead of 1.
- **Nobody is hunted on the roads any more:** not one down by `hunt` alone, no horn, and not one second in which he counts as outside in `run`.
- **`run` lasts about as long as it should,** 3:21 to 5:20. About 100 s of seed 2 are the lab's: Mrs. Ybarra sits at the road, he is 62 m away beside a sedan, goes for a car only when the goal is more than 60 m away, comes one step closer, turns back to the marker, and so on. The marker was on her all that time.
- **What is left in `run` is the man on the bed of his own car,** three of four downs alone and nine of eleven with four. In all of these but one he was not in view.
- **With four the mean is inside of the goal, but only because of seed 3** (3.7). The others are at 1.9, 1.9 and 1.6. Seed 3 alone has 22 of the 48 downs, 14 of them at the wagons.
- **With four `run` is 5:12 long,** if seed 2 is left out, where it lasts four seconds.
- **With four a chase can still go on without end.** In seed 2 it lasts 10:37, and has then gone past everything that belongs to `run`. When the truck boils it slows down to 4 m/s but not further (`flight()` in `crew.ts`, `Math.max(4, …)`), and it stalls only when nobody has been at a wheel for 30 s. Of the four, one runs after it on foot, fifty to two hundred and fifty metres behind, one on foot far behind them, and two get into cars and out of them at the Square, up to 890 m away. Each time one of them sits at a wheel the 30 s begin again.

### By act and cause
The cause is whoever took the most health in the ten seconds before.

| act and cause | c6c73111, alone, player of before 16:00 | c6c73111, alone | **dacea312, alone** | c6c73111, four | **dacea312, four** |
|---|---|---|---|---|---|
| **`chase`, all** | **3** | **2** | **0** | **7** | **2** |
| `chase`: rider, lance (`hunt`, the engine's hunters) | 3 | 2 | - | - | - |
| `chase`: crossbowman, bolt (`chase/street`) | - | - | - | 4 | - |
| `chase`: others, each once or twice | - | - | - | 3 | 2 |
| **`run`, all** | **17** | **20** | **4** | **12** | **11** |
| `run`: rider, lance (`hunt`, the engine's hunters) | 11 | 17 | - | 9 | - |
| `run`: man on the bed of his own car (`pack`), blow | 2 | 2 | 3 | 2 | 9 |
| `run`: rider, lance (`pack`) | 2 | 1 | - | - | - |
| `run`: others, each once or twice | 2 | - | 1 | 1 | 2 |
| **`wagons`, all** | **20** | **22** | **10** | **20** | **27** |
| `wagons`: crossbowmen on the wagon wall, volley | 6 | 4 | 1 | 4 | 5 |
| `wagons`: rider, lance (`hunt`, the engine's hunters) | 2 | 3 | - | 7 | 1 |
| `wagons`: crossbowman, bolt (`wall`) | 1 | 1 | 3 | 2 | 2 |
| `wagons`: crossbowman, bolt (`wall/top`) | 2 | 2 | 1 | - | 3 |
| `wagons`: spearman, spear (`run/street`) | 1 | 2 | 1 | 3 | - |
| `wagons`: crossbowman, bolt (`street`) | 4 | 2 | - | - | - |
| `wagons`: crossbowman, bolt (`camp/watch`) | - | - | 2 | 1 | - |
| `wagons`: levy, blow (`street`) | - | - | - | - | 3 |
| `wagons`: levy, blow (`run/street`) | 1 | 1 | - | 1 | - |
| `wagons`: crossbowman, bolt (`director: corner/kill`) | - | 1 | - | 1 | 1 |
| `wagons`: others, each once or twice | 3 | 6 | 2 | 1 | 12 |
| **`bed`, all** | **1** | **7** | **0** | **1** | **8** |
| `bed`: crossbowman, bolt (`wall`) | 1 | - | - | - | 3 |
| `bed`: others, each once or twice | - | 7 | - | 1 | 5 |
| **`ride`, all** | **0** | **0** | **0** | **3** | **0** |
| `ride`: man on the bed of his own car (`pack`), blow | - | - | - | 3 | - |
| **`gold`, all** | **0** | **0** | **0** | **2** | **0** |
| `gold`: others, each once or twice | - | - | - | 2 | - |

### Every game, dacea312, alone
| seed | length | downs | in ten min | `run` | wheel | bed | foot | ground | finished | helped | restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 9:31 | 1 | 1.1 | 4:26 | 32 % | 7 % | 60 % | 0 % | yes | - | - |
| 2 | 11:03 | 2 | 1.8 | 5:18 | 32 % | 6 % | 62 % | 1 % | yes | - | - |
| 3 | 10:57 | 0 | 0.0 | 3:21 | 35 % | 6 % | 58 % | 0 % | yes | 2 | - |
| 4 | 11:00 | 4 | 3.6 | 4:35 | 27 % | 6 % | 65 % | 1 % | yes | - | 1 |
| 5 | 10:33 | 1 | 0.9 | 4:16 | 31 % | 6 % | 62 % | 0 % | yes | - | - |
| 6 | 12:45 | 3 | 2.4 | 3:22 | 25 % | 5 % | 69 % | 1 % | yes | 2 | 1 |
| 7 | 10:10 | 2 | 2.0 | 3:26 | 35 % | 7 % | 58 % | 1 % | yes | - | 1 |
| 8 | 10:07 | 1 | 1.0 | 5:20 | 34 % | 7 % | 59 % | 0 % | yes | - | - |

### Every game, dacea312, with four
| seed | length | downs | in ten min | `run` | wheel | bed | foot | ground | finished | helped | restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 10:21 | 8 (2, 2, 3, 1) | 1.9 | 4:58 | 15 % | 24 % | 57 % | 4 % | yes | - | - |
| 2 | 15:26 | 12 (4, 2, 3, 3) | 1.9 | 0:04 | 15 % | 7 % | 71 % | 6 % | yes | - | - |
| 3 | 14:41 | 22 (5, 5, 6, 6) | 3.7 | 6:57 | 7 % | 13 % | 69 % | 12 % | yes | 1 | 1 |
| 4 | 9:13 | 6 (2, 1, 1, 2) | 1.6 | 3:41 | 13 % | 23 % | 59 % | 4 % | yes | - | - |

### Every game, c6c73111, alone
| seed | length | downs | in ten min | `run` | wheel | bed | foot | ground | finished | helped | restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 13:02 | 6 | 4.6 | 6:13 | 25 % | 5 % | 68 % | 2 % | yes | - | 3 |
| 2 | 12:32 | 4 | 3.2 | 5:44 | 20 % | 5 % | 73 % | 1 % | yes | 1 | 1 |
| 3 | 12:00 | 0 | 0.0 | 5:57 | 37 % | 6 % | 57 % | 0 % | yes | - | - |
| 4 | 17:38 | 8 | 4.5 | 5:35 | 17 % | 4 % | 77 % | 2 % | yes | 2 | 3 |
| 5 | 16:52 | 8 | 4.7 | 10:46 | 27 % | 4 % | 67 % | 2 % | yes | - | 3 |
| 6 | 15:27 | 8 | 5.2 | 7:51 | 35 % | 4 % | 59 % | 2 % | yes | - | 3 |
| 7 | 11:39 | 6 | 5.2 | 5:47 | 41 % | 6 % | 52 % | 2 % | yes | - | 2 |
| 8 | 20:00 | 11 | 5.5 | 14:28 | 22 % | 0 % | 76 % | 2 % | NO, in wagons | 2 | 4 |

### Every game, c6c73111, with four
| seed | length | downs | in ten min | `run` | wheel | bed | foot | ground | finished | helped | restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 8:38 | 7 (3, 1, 2, 1) | 2.0 | 3:43 | 15 % | 31 % | 51 % | 4 % | yes | - | - |
| 2 | 20:00 | 19 (8, 4, 5, 2) | 2.4 | 7:23 | 10 % | 9 % | 76 % | 6 % | NO, in wagons | 3 | - |
| 3 | 12:05 | 7 (3, 1, 1, 2) | 1.4 | 7:19 | 11 % | 33 % | 52 % | 3 % | yes | - | 1 |
| 4 | 10:59 | 12 (2, 6, 3, 1) | 2.7 | 4:57 | 13 % | 29 % | 52 % | 7 % | yes | - | - |

### Every down, dacea312, alone
"yes": the one who struck was in the picture, uncovered, for at least half a second and not more than 1.5 s before the blow. Every down of c6c73111 with the player of before 16:00 is in `m11-new.md`, section 4.

| seed | act, second | place (x, z) | by what, health taken in the ten seconds before | last blow | saw it coming | he was |
|---|---|---|---|---|---|---|
| 1 | `wagons` 78 | at the wagon wall (-1113, 8) | crossbowman, bolt (`camp/watch`) 24 + 1 | crossbowman, bolt (`camp/watch`), 19.9 m | no, last 21 s before | on foot, 70 s after he got out |
| 2 | `run` 270 | road `river`, 2321 m along (-666, -265) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 5 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 57 km/h |
| 2 | `wagons` 62 | at the wagon wall (-1113, -0) | crossbowman, bolt (`wall`) 23 | crossbowman, bolt (`wall`), 14.6 m | no, last 3 s before | on foot, 34 s after he got out |
| 4 | `run` 158 | road `river`, 1855 m along (-247, -245) | crossbowman, bolt (`street`) 19 | crossbowman, bolt (`street`), 43.8 m | no, last 12 s before | on foot, 6 s after he got out |
| 4 | `run` 267 | road `hill`, 1653 m along (-1042, -2) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 1 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 58 km/h |
| 4 | `wagons` 60 | at the wagon wall (-1113, 2) | crossbowman, bolt (`wall`) 33 | crossbowman, bolt (`wall`), 19.6 m | yes | on foot, 68 s after he went down in his car |
| 4 | `wagons` 75 | at the wagon wall (-1111, 8) | crossbowman, bolt (`wall`) 34; crossbowmen on the wagon wall, volley 11 + 12 | crossbowmen on the wagon wall, volley, 6.0 m | yes | on foot, 84 s after he went down in his car, up again by himself for 13 s |
| 5 | `wagons` 66 | at the wagon wall (-1097, 13) | crossbowmen on the wagon wall, volley 8 | crossbowmen on the wagon wall, volley, 29.2 m | no, last 10 s before | on foot, 50 s after he got out |
| 6 | `run` 149 | road `river`, 2245 m along (-611, -311) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 5 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 58 km/h |
| 6 | `wagons` 51 | at the wagon wall (-1111, 1) | crossbowman, bolt (`camp/watch`) 20 | crossbowman, bolt (`camp/watch`), 14.6 m | yes | on foot, 47 s after he got out |
| 6 | `wagons` 171 | at the wagon wall (-1121, 11) | levy, blow (`wagons/street`) 3 | levy, blow (`wagons/street`), 1.7 m | yes | on foot, 71 s after he got out |
| 7 | `wagons` 15 | road `hill`, 1679 m along (-1064, 9) | spearman, spear (`run/street`) 25 | spearman, spear (`run/street`), 1.0 m | no, last 2 s before | driving, 0 km/h |
| 7 | `wagons` 82 | road `round`, 0 m along (-1078, 28) | manAtArms, pressed (`camp`) 3; levy, blow (`camp/round`) 17 + 3 | levy, blow (`camp/round`), 0.9 m | only 0.2 s before | on foot, 67 s after he went down in his car |
| 8 | `wagons` 23 | at the wagon wall (-1110, 0) | crossbowman, bolt (`wall/top`) 32 | crossbowman, bolt (`wall/top`), 15.3 m | no, last 2 s before | on foot, 20 s after he got out |

### Every down, dacea312, with four
| seed | act, second | place (x, z) | by what, health taken in the ten seconds before | last blow | saw it coming | he was |
|---|---|---|---|---|---|---|
| 1, player 3 | `run` 131 | road `river`, 1692 m along (-87, -240) | man on the bed of his own car (`pack`), blow 14 + 6 | man on the bed of his own car (`pack`), blow, 2.4 m | no, never | driving, 57 km/h |
| 1, player 1 | `run` 135 | road `river`, 1762 m along (-155, -226) | man on the bed of his own car (`pack`), blow 14 + 14 + 14 + 4 | man on the bed of his own car (`pack`), blow, 2.1 m | no, never | driving, 57 km/h |
| 1, player 2 | `wagons` 43 | at the wagon wall (-1113, 10) | crossbowmen on the wagon wall, volley 5 | crossbowmen on the wagon wall, volley, 10.5 m | yes | on foot, 17 s after his car broke |
| 1, player 4 | `wagons` 47 | at the wagon wall (-1112, 8) | crossbowmen on the wagon wall, volley 14 + 11 | crossbowmen on the wagon wall, volley, 12.0 m | yes | on foot, 22 s after his car broke |
| 1, player 3 | `wagons` 53 | at the wagon wall (-1112, 9) | crossbowmen on the wagon wall, volley 14 + 14 + 3 | crossbowmen on the wagon wall, volley, 13.5 m | yes | on foot, 27 s after his car broke |
| 1, player 1 | `bed` 5 | at the wagon wall (-1120, 11) | spearman, spear (`wall`) 11 | spearman, spear (`wall`), 1.8 m | yes | on foot, 50 s after his car broke |
| 1, player 3 | `bed` 15 | at the wagon wall (-1113, 7) | crossbowman, bolt (`wall/top`) 34; crossbowman, bolt (`wall`) 24 + 20 | crossbowman, bolt (`wall`), 15.9 m | no, last 16 s before | on foot, 60 s after his car broke |
| 1, player 2 | `bed` 19 | at the wagon wall (-1118, 11) | crossbowman, bolt (`wall`) 8 | crossbowman, bolt (`wall`), 9.6 m | yes | on foot, 64 s after his car broke |
| 2, player 4 | `chase` 503 | road `river`, 2357 m along (-692, -238) | thief on their car, bolt (`crew`) 7 + 4 | thief on their car, bolt (`crew`), 40.3 m | yes | on foot |
| 2, player 4 | `chase` 566 | road `hill`, 1394 m along (-863, -113) | crossbowman, bolt (`street`) 11 | crossbowman, bolt (`street`), 30.4 m | yes | on foot |
| 2, player 1 | `wagons` 2 | at the wagon wall (-1102, 18) | crossbowmen on the wagon wall, volley 13 | crossbowmen on the wagon wall, volley, 18.8 m | yes | on foot, 2 s after he got out |
| 2, player 3 | `wagons` 29 | at the wagon wall (-1113, 3) | crossbowmen on the wagon wall, volley 14; spearman, spear (`camp/round`) 25; spearman, spear (`wall`) 4 | spearman, spear (`wall`), 2.9 m | yes | on foot, 3 s after he got out |
| 2, player 1 | `wagons` 53 | at the wagon wall (-1090, 20) | levy, blow (`camp/round`) 5 | levy, blow (`camp/round`), 1.8 m | yes | on foot, 54 s after he got out |
| 2, player 3 | `wagons` 63 | at the wagon wall (-1096, 9) | crossbowman, bolt (`wall/top`) 34; dog, bite (`camp`) 11 | dog, bite (`camp`), 0.9 m | no, last 3 s before | on foot, 38 s after he got out, up again by himself for 13 s |
| 2, player 2 | `wagons` 75 | at the wagon wall (-1091, 19) | dog, bite (`camp`) 12 + 12; crossbowmen on the wagon wall, volley 14; levy, blow (`run/street`) 5 | levy, blow (`run/street`), 1.4 m | no, last 3 s before | on foot, 644 s after he got out, dragging 0 |
| 2, player 4 | `wagons` 87 | road `hill`, 1682 m along (-1068, 6) | rider, lance (`hunt`, the engine's hunters) 21 | rider, lance (`hunt`, the engine's hunters), 1.8 m | no, last 2 s before | on foot |
| 2, player 1 | `wagons` 89 | at the wagon wall (-1090, 18) | dog, bite (`camp`) 12 + 12; manAtArms, blow (`camp`) 21 | manAtArms, blow (`camp`), 2.0 m | yes | on foot, 89 s after he got out, up again by himself for 11 s |
| 2, player 1 | `bed` 11 | at the wagon wall (-1108, 43) | spearman, spear (`run/street`) 25 + 22 + 7; sergeant, blow (`camp`) 23 + 23 | spearman, spear (`run/street`), 1.9 m | yes | on foot, 136 s after he got out |
| 2, player 2 | `bed` 19 | at the wagon wall (-1109, 32) | spearman, spear (`camp/round`) 2 | spearman, spear (`camp/round`), 2.9 m | no, last 13 s before | on foot, 713 s after he got out |
| 2, player 3 | `bed` 26 | at the wagon wall (-1109, 47) | levy, blow (`run/street`) 2 | levy, blow (`run/street`), 1.3 m | yes | on foot, 125 s after he got out |
| 3, player 4 | `run` 80 | road `river`, 1391 m along (178, -146) | man on the bed of his own car (`pack`), blow 7 + 4 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 58 km/h |
| 3, player 1 | `run` 103 | road `river`, 1668 m along (-65, -244) | man on the bed of his own car (`pack`), blow 7 + 7; crossbowman, bolt (`street`) 32 | crossbowman, bolt (`street`), 53.5 m | yes | on foot, 5 s after his car broke |
| 3, player 2 | `run` 114 | road `river`, 1658 m along, 15 m beside it (-58, -240) | pavise, bolt (`street`) 32 | pavise, bolt (`street`), 36.2 m | no, last 15 s before | on foot, 16 s after his car broke |
| 3, player 1 | `run` 167 | road `river`, 1970 m along (-350, -289) | man on the bed of his own car (`pack`), blow 7 + 4 | man on the bed of his own car (`pack`), blow, 1.2 m | no, never | driving, 58 km/h |
| 3, player 4 | `run` 248 | road `river`, 2228 m along (-595, -318) | man on the bed of his own car (`pack`), blow 4 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 59 km/h |
| 3, player 3 | `run` 266 | road `river`, 2311 m along (-662, -271) | man on the bed of his own car (`pack`), blow 7 + 5 | man on the bed of his own car (`pack`), blow, 1.1 m | no, never | driving, 54 km/h |
| 3, player 2 | `wagons` 20 | at the wagon wall (-1108, 3) | crossbowman, bolt (`wall/top`) 24 | crossbowman, bolt (`wall/top`), 11.6 m | yes | on foot, 35 s after his car broke |
| 3, player 4 | `wagons` 21 | at the wagon wall (-1084, 5) | crossbowman, bolt (`wall/top`) 3 | crossbowman, bolt (`wall/top`), 38.9 m | no, last 5 s before | on foot, 36 s after his car broke |
| 3, player 1 | `wagons` 48 | at the wagon wall (-1089, -2) | levy, blow (`camp`) 15 | levy, blow (`camp`), 1.2 m | yes | on foot, 63 s after his car broke |
| 3, player 2 | `wagons` 56 | at the wagon wall (-1103, 0) | crossbowman, bolt (`wall`) 34; levy, pressed (`street`) 3; levy, blow (`street`) 8 | levy, blow (`street`), 1.2 m | yes | on foot, 71 s after his car broke, up again by himself for 14 s |
| 3, player 3 | `wagons` 73 | at the wagon wall (-1088, -0) | manAtArms, pressed (`camp`) 3; levy, blow (`street`) 17 | levy, blow (`street`), 1.0 m | no, last 4 s before | on foot, 87 s after his car broke |
| 3, player 4 | `wagons` 90 | at the wagon wall (-1085, 22) | manAtArms, pressed (`camp`) 2 | manAtArms, pressed (`camp`), 1.7 m | yes | on foot, 105 s after his car broke |
| 3, player 1 | `wagons` 92 | at the wagon wall (-1091, 2) | levy, pressed (`street`) 3 + 3 + 3; levy, blow (`street`) 17 + 12; manAtArms, pressed (`street`) 3; manAtArms, blow (`camp`) 21 | levy, blow (`street`), 1.7 m | no, last 2 s before | on foot, 107 s after his car broke |
| 3, player 2 | `wagons` 121 | at the wagon wall (-1084, 3) | levy, pressed (`camp`) 3; spearman, pressed (`camp`) 3; levy, blow (`street`) 2 | levy, blow (`street`), 1.4 m | yes | on foot, 136 s after his car broke |
| 3, player 3 | `wagons` 128 | at the wagon wall (-1082, 6) | levy, blow (`street`) 17 + 17; levy, pressed (`street`) 3 + 3 | levy, pressed (`street`), 2.1 m | yes | on foot, 143 s after his car broke |
| 3, player 3 | `wagons` 159 | at the wagon wall (-1111, 6) | crossbowmen on the wagon wall, volley 14; crossbowman, bolt (`director: corner/kill`) 31 | crossbowman, bolt (`director: corner/kill`), 27.7 m | no, never | on foot, 174 s after his car broke, up again by himself for 8 s |
| 3, player 1 | `wagons` 161 | at the wagon wall (-1108, 12) | manAtArms, pressed (`camp`) 3 + 3; levy, blow (`wagons/street`) 17; levy, pressed (`camp/round`) 3 + 3; sergeant, blow (`wagons/street`) 23; crossbowmen on the wagon wall, volley 6 | crossbowmen on the wagon wall, volley, 14.1 m | no, last 6 s before | on foot, 176 s after his car broke |
| 3, player 4 | `wagons` 165 | at the wagon wall (-1104, 2) | levy, blow (`director: corner/kill`) 17; levy, pressed (`run/street`) 3; spearman, spear (`camp`) 25 | spearman, spear (`camp`), 2.6 m | yes | on foot, 180 s after his car broke |
| 3, player 2 | `wagons` 176 | at the wagon wall (-1112, -20) | spearman, spear (`camp`) 25; levy, pressed (`director: corner/kill`) 3; levy, blow (`camp`) 17 | levy, blow (`camp`), 0.8 m | no, last 3 s before | on foot, 191 s after his car broke |
| 3, player 3 | `wagons` 219 | at the wagon wall (-1100, 14) | crossbowman, bolt (`wall`) 34 + 34; crossbowmen on the wagon wall, volley 4 | crossbowmen on the wagon wall, volley, 24.0 m | no, last 16 s before | on foot |
| 3, player 4 | `bed` 1 | at the wagon wall (-1120, 9) | crossbowman, bolt (`wall`) 18 | crossbowman, bolt (`wall`), 13.9 m | no, last 12 s before | on foot |
| 3, player 3 | `bed` 3 | at the wagon wall (-1118, 5) | crossbowman, bolt (`camp`) 24 + 21 | crossbowman, bolt (`camp`), 28.7 m | no, last 15 s before | on foot |
| 4, player 2 | `run` 147 | road `river`, 1918 m along (-304, -263) | man on the bed of his own car (`pack`), blow 11 | man on the bed of his own car (`pack`), blow, 0.8 m | yes | driving, 58 km/h |
| 4, player 1 | `run` 153 | road `river`, 2008 m along (-384, -304) | man on the bed of his own car (`pack`), blow 14 + 14 + 11 | man on the bed of his own car (`pack`), blow, 0.9 m | no, last 20 s before | driving, 58 km/h |
| 4, player 3 | `run` 169 | road `river`, 2245 m along (-611, -311) | man on the bed of his own car (`pack`), blow 7 + 4 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 58 km/h |
| 4, player 4 | `wagons` 32 | at the wagon wall (-1111, 9) | levy, pressed (`camp`) 3; levy, blow (`camp`) 17; crossbowmen on the wagon wall, volley 14 + 10 | crossbowmen on the wagon wall, volley, 12.9 m | yes | on foot, 45 s after he got out |
| 4, player 1 | `wagons` 33 | at the wagon wall (-1113, 1) | manAtArms, pressed (`camp`) 3; spearman, spear (`wall`) 25 + 3 | spearman, spear (`wall`), 3.4 m | yes | on foot, 28 s after he got out |
| 4, player 4 | `wagons` 136 | at the wagon wall (-1120, 9) | crossbowman, bolt (`director: corner/hold`) 11 | crossbowman, bolt (`director: corner/hold`), 10.3 m | yes | on foot, 15 s after he got out |

### Every down, c6c73111, alone
| seed | act, second | place (x, z) | by what, health taken in the ten seconds before | last blow | saw it coming | he was |
|---|---|---|---|---|---|---|
| 1 | `wagons` 3 | road `hill`, 1679 m along (-1064, 9) | pavise, bolt (`street`) 7 | pavise, bolt (`street`), 15.5 m | no, last 3 s before | driving, 3 km/h |
| 1 | `wagons` 45 | at the wagon wall (-1111, 2) | rider, lance (`hunt`, the engine's hunters) 40 + 40 + 15; spearman, spear (`wall`) 5 | rider, lance (`hunt`, the engine's hunters), 3.8 m | yes | on foot, 42 s after he went down in his car |
| 1 | `wagons` 70 | at the wagon wall (-1082, 15) | pavise, bolt (`street`) 34 + 34 + 32 | pavise, bolt (`street`), 33.6 m | no, never | on foot, 6 s after he got out |
| 1 | `wagons` 98 | at the wagon wall (-1113, -2) | crossbowman, bolt (`wall/top`) 34; dog, bite (`director: dogs/kill`) 12 + 11 | dog, bite (`director: dogs/kill`), 0.6 m | yes | on foot, 34 s after he got out |
| 1 | `bed` 3 | at the wagon wall (-1120, 7) | crossbowman, bolt (`street`) 24; spearman, spear (`wall`) 8 | spearman, spear (`wall`), 1.8 m | yes | on foot, 44 s after he got out |
| 1 | `bed` 14 | at the wagon wall (-1118, 12) | spearman, spear (`wall`) 25; rider, lance (`pack`) 32 | rider, lance (`pack`), 2.6 m | no, last 3 s before | on foot, 55 s after he got out, up again by himself for 9 s |
| 2 | `run` 292 | road `hill`, 1557 m along (-971, -66) | rider, lance (`hunt`, the engine's hunters) 32 | rider, lance (`hunt`, the engine's hunters), 1.6 m | yes | on foot, 13 s after he got out |
| 2 | `wagons` 53 | at the wagon wall (-1119, 8) | spearman, spear (`director: corner/hold`) 25 + 20 + 25 + 10; crossbowman, bolt (`wall`) 20 | spearman, spear (`director: corner/hold`), 2.5 m | yes | on foot, 119 s after he got out |
| 2 | `wagons` 59 | at the wagon wall (-1119, 7) | spearman, spear (`director: corner/hold`) 25 + 20 + 25 + 10 + 25 + 12; crossbowman, bolt (`wall`) 20; crossbowman, bolt (`wall/top`) 20 | spearman, spear (`director: corner/hold`), 2.6 m | yes | on foot, 124 s after he got out, up again by himself for 3 s |
| 2 | `wagons` 130 | at the wagon wall (-1108, 15) | crossbowmen on the wagon wall, volley 14 + 14 + 10 | crossbowmen on the wagon wall, volley, 17.0 m | no, never | on foot |
| 4 | `chase` 211 | road `river`, 333 m along (-26, 514) | rider, lance (`hunt`, the engine's hunters) 8 | rider, lance (`hunt`, the engine's hunters), 3.7 m | yes | on foot |
| 4 | `chase` 242 | road `river`, 331 m along (-22, 516) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.9 m | yes | on foot |
| 4 | `run` 281 | road `river`, 2477 m along (-777, -159) | rider, lance (`pack`) 10 | rider, lance (`pack`), 1.8 m | only 0.1 s before | on foot, 87 s after he got out |
| 4 | `wagons` 26 | at the wagon wall (-1099, 16) | crossbowmen on the wagon wall, volley 14 + 1 | crossbowmen on the wagon wall, volley, 20.3 m | yes | on foot, 23 s after he got out |
| 4 | `wagons` 71 | at the wagon wall (-1113, -0) | spearman, spear (`wall`) 25; crossbowman, bolt (`street`) 34; rider, lance (`pack`) 27 | rider, lance (`pack`), 2.8 m | no, last 2 s before | on foot, 68 s after he got out |
| 4 | `wagons` 212 | at the wagon wall (-1120, 7) | crossbowman, bolt (`director: corner/kill`) 24 + 24 + 14 | crossbowman, bolt (`director: corner/kill`), 28.1 m | no, last 5 s before | on foot, 136 s after he got out |
| 4 | `bed` 0 | at the wagon wall (-1123, 15) | spearman, spear (`director: corner/kill`) 25 + 15; levy, blow (`street`) 17 | spearman, spear (`director: corner/kill`), 3.0 m | no, last 4 s before | on foot, 160 s after he got out |
| 4 | `bed` 5 | at the wagon wall (-1123, 15) | spearman, spear (`director: corner/kill`) 25 + 15 + 12; levy, blow (`street`) 17 + 11; crossbowman, bolt (`director: corner/kill`) 34 | spearman, spear (`director: corner/kill`), 3.4 m | yes | on foot, 165 s after he got out, up again by himself for 3 s |
| 5 | `run` 185 | road `river`, 2203 m along, 17 m beside it (-568, -314) | rider, lance (`hunt`, the engine's hunters) 32 | rider, lance (`hunt`, the engine's hunters), 3.0 m | no, last 2 s before | on foot, 56 s after he got out |
| 5 | `run` 270 | road `river`, 2456 m along (-760, -168) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 3.8 m | yes | on foot, 141 s after he got out |
| 5 | `run` 372 | road `river`, 2281 m along (-640, -292) | rider, lance (`hunt`, the engine's hunters) 25 | rider, lance (`hunt`, the engine's hunters), 3.0 m | only 0.1 s before | on foot, 79 s after he got out |
| 5 | `run` 454 | road `river`, 2484 m along (-785, -158) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 1.0 m | no, last 2 s before | on foot, 161 s after he got out |
| 5 | `run` 611 | road `hill`, 1424 m along (-891, -108) | rider, lance (`hunt`, the engine's hunters) 25 | rider, lance (`hunt`, the engine's hunters), 2.9 m | no, last 3 s before | driving, 0 km/h |
| 5 | `wagons` 51 | at the wagon wall (-1120, 19) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 2 | crossbowmen on the wagon wall, volley, 25.4 m | no, last 5 s before | on foot, 36 s after he got out |
| 5 | `wagons` 68 | at the wagon wall (-1115, 12) | manAtArms, pressed (`camp`) 3; spearman, spear (`camp/watch`) 25; crossbowmen on the wagon wall, volley 1 | crossbowmen on the wagon wall, volley, 13.0 m | no, last 5 s before | on foot, 53 s after he got out, up again by himself for 15 s |
| 5 | `wagons` 78 | at the wagon wall (-1118, 16) | spearman, spear (`camp/watch`) 25 + 9; crossbowmen on the wagon wall, volley 1 + 11; crossbowman, bolt (`wall/top`) 34; manAtArms, pressed (`camp`) 3 | spearman, spear (`camp/watch`), 3.2 m | yes | on foot, 63 s after he got out, up again by himself for 8 s |
| 6 | `run` 234 | road `river`, 2149 m along (-520, -332) | man on the bed of his own car (`pack`), blow 6 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 58 km/h |
| 6 | `run` 272 | road `river`, 2178 m along (-548, -334) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.7 m | yes | on foot, 38 s after he went down in his car |
| 6 | `wagons` 10 | road `hill`, 1675 m along (-1062, 8) | crossbowman, bolt (`street`) 32 | crossbowman, bolt (`street`), 16.6 m | no, last 10 s before | driving, 25 km/h |
| 6 | `wagons` 42 | road `hill`, 1679 m along (-1064, 9) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 1.7 m | only 0.1 s before | driving, 0 km/h |
| 6 | `wagons` 115 | at the wagon wall (-1094, 13) | crossbowman, bolt (`wall/top`) 32 | crossbowman, bolt (`wall/top`), 24.0 m | yes | on foot, 23 s after he got out |
| 6 | `wagons` 171 | at the wagon wall (-1107, 1) | levy, pressed (`camp`) 3 + 3; levy, blow (`run/street`) 17; levy, blow (`camp`) 2 | levy, blow (`camp`), 0.6 m | no, last 10 s before | on foot, 79 s after he got out |
| 6 | `wagons` 179 | at the wagon wall (-1108, 4) | levy, blow (`camp`) 2 + 17; levy, pressed (`camp`) 3; levy, pressed (`run/street`) 3; crossbowman, bolt (`wall`) 34 | crossbowman, bolt (`wall`), 5.3 m | yes | on foot, 87 s after he got out, up again by himself for 6 s |
| 6 | `bed` 9 | at the wagon wall (-1120, 6) | crossbowman, bolt (`director: boars/kill`) 24; spearman, spear (`camp/watch`) 24 | spearman, spear (`camp/watch`), 2.6 m | yes | on foot |
| 7 | `run` 178 | road `river`, 2081 m along (-453, -322) | rider, lance (`hunt`, the engine's hunters) 40 + 20 | rider, lance (`hunt`, the engine's hunters), 2.7 m | yes | on foot, 9 s after his car broke |
| 7 | `run` 260 | road `river`, 2510 m along (-806, -142) | rider, lance (`hunt`, the engine's hunters) 29 | rider, lance (`hunt`, the engine's hunters), 1.3 m | yes | on foot, 27 s after he got out |
| 7 | `run` 297 | road `river`, 2505 m along (-797, -139) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 1.2 m | yes | on foot, 64 s after he got out |
| 7 | `wagons` 38 | at the wagon wall (-1085, 9) | rider, lance (`hunt`, the engine's hunters) 15 | rider, lance (`hunt`, the engine's hunters), 2.9 m | yes | on foot, 28 s after his car broke |
| 7 | `bed` 9 | at the wagon wall (-1123, 11) | rider, lance (`hunt`, the engine's hunters) 4 | rider, lance (`hunt`, the engine's hunters), 4.1 m | no, last 2 s before | on foot, 76 s after his car broke |
| 7 | `bed` 25 | at the wagon wall (-1120, 7) | spearman, spear (`street`) 25 + 11; manAtArms, blow (`camp`) 21 | spearman, spear (`street`), 3.1 m | yes | on foot, 92 s after his car broke, up again by himself for 14 s |
| 8 | `run` 188 | road `river`, 1498 m along (81, -188) | rider, lance (`hunt`, the engine's hunters) 40 + 8 | rider, lance (`hunt`, the engine's hunters), 4.0 m | yes | on foot, 4 s after he got out |
| 8 | `run` 260 | road `river`, 1999 m along (-375, -301) | rider, lance (`hunt`, the engine's hunters) 29 | rider, lance (`hunt`, the engine's hunters), 1.1 m | yes | on foot, 27 s after he got out |
| 8 | `run` 376 | road `hill`, 1398 m along (-864, -108) | man on the bed of his own car (`pack`), blow 7 + 7 + 3 | man on the bed of his own car (`pack`), blow, 2.2 m | no, last 11 s before | driving, 57 km/h |
| 8 | `run` 469 | road `river`, 2084 m along (-455, -332) | rider, lance (`hunt`, the engine's hunters) 32 | rider, lance (`hunt`, the engine's hunters), 3.6 m | yes | on foot, 55 s after he got out |
| 8 | `run` 511 | road `river`, 2144 m along (-515, -342) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 2.0 m | no, last 8 s before | on foot, 96 s after he got out |
| 8 | `run` 601 | road `river`, 2072 m along (-444, -323) | rider, lance (`hunt`, the engine's hunters) 32 | rider, lance (`hunt`, the engine's hunters), 1.2 m | only 0.4 s before | on foot, 52 s after he got out |
| 8 | `run` 644 | road `river`, 2084 m along (-455, -330) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 1.4 m | yes | on foot, 94 s after he got out |
| 8 | `run` 832 | road `river`, 2417 m along (-731, -194) | rider, lance (`hunt`, the engine's hunters) 40 + 32 | rider, lance (`hunt`, the engine's hunters), 2.8 m | yes | on foot, 8 s after he got out |
| 8 | `wagons` 26 | at the wagon wall (-1112, 1) | spearman, spear (`run/street`) 25; levy, blow (`run/street`) 7 | levy, blow (`run/street`), 1.2 m | yes | on foot, 17 s after he got out |
| 8 | `wagons` 36 | at the wagon wall (-1099, 0) | levy, blow (`run/street`) 17; spearman, spear (`run/street`) 25 + 12; spearman, pressed (`run/street`) 3 | spearman, spear (`run/street`), 2.8 m | yes | on foot, 27 s after he got out, up again by himself for 8 s |
| 8 | `wagons` 94 | at the wagon wall (-1100, 29) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 6 | crossbowmen on the wagon wall, volley, 29.2 m | no, last 20 s before | on foot, 43 s after he got out |

### Every down, c6c73111, with four
| seed | act, second | place (x, z) | by what, health taken in the ten seconds before | last blow | saw it coming | he was |
|---|---|---|---|---|---|---|
| 1, player 1 | `run` 135 | road `river`, 1590 m along (1, -231) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 7 + 7 + 6 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 57 km/h |
| 1, player 1 | `wagons` 11 | road `hill`, 1679 m along (-1064, 9) | rider, lance (`hunt`, the engine's hunters) 40 + 5 | rider, lance (`hunt`, the engine's hunters), 2.1 m | yes | driving, 0 km/h |
| 1, player 3 | `wagons` 11 | road `hill`, 1679 m along (-1064, 9) | rider, lance (`hunt`, the engine's hunters) 13 | rider, lance (`hunt`, the engine's hunters), 3.4 m | only 0.1 s before | driving, 0 km/h |
| 1, player 4 | `wagons` 36 | at the wagon wall (-1102, 10) | crossbowman, bolt (`wall`) 34 + 10 | crossbowman, bolt (`wall`), 19.7 m | no, never | on foot, 25 s after his car broke |
| 1, player 3 | `wagons` 69 | at the wagon wall (-1114, 11) | crossbowmen on the wagon wall, volley 14 + 14 + 2; crossbowman, bolt (`wall`) 24 | crossbowmen on the wagon wall, volley, 17.8 m | no, never | on foot, 58 s after he went down in his car |
| 1, player 1 | `ride` 31 | road `round`, 383 m along (-1252, 24) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 7 + 7 + 7 + 5 | man on the bed of his own car (`pack`), blow, 1.3 m | no, never | driving, 35 km/h |
| 1, player 2 | `gold` 15 | road `out`, 436 m along (-1392, -38) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 7 + 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 2.6 m | no, never | driving, 58 km/h |
| 2, player 1 | `chase` 98 | the Square (-170, 680) | crossbowman, bolt (`chase/street`) 30 | crossbowman, bolt (`chase/street`), 6.1 m | yes | on foot |
| 2, player 1 | `chase` 158 | the Square (-144, 680) | rider, lance (`pack`) 5 | rider, lance (`pack`), 3.8 m | yes | on foot |
| 2, player 1 | `chase` 195 | road `hill`, 52 m along (-130, 678) | crossbowman, bolt (`chase/street`) 34; rider, lance (`pack`) 11 | rider, lance (`pack`), 2.6 m | yes | on foot, up again by himself for 14 s |
| 2, player 2 | `chase` 196 | the Square (-140, 664) | rider, lance (`pack`) 40 + 40 + 8 | rider, lance (`pack`), 1.3 m | yes | driving, 0 km/h |
| 2, player 1 | `chase` 284 | road `river`, 144 m along (-128, 594) | crossbowman, bolt (`chase/street`) 11 | crossbowman, bolt (`chase/street`), 31.0 m | no, last 90 s before | driving, 0 km/h |
| 2, player 3 | `chase` 364 | road `river`, 164 m along (-126, 573) | crossbowman, bolt (`chase/street`) 32 | crossbowman, bolt (`chase/street`), 31.2 m | no, never | driving, 0 km/h |
| 2, player 3 | `chase` 641 | road `river`, 1017 m along (389, 75) | pavise, bolt (`street`) 5 | pavise, bolt (`street`), 28.9 m | no, last 2 s before | on foot, 38 s after he got out |
| 2, player 4 | `run` 369 | road `hill`, 1346 m along (-844, -71) | rider, lance (`hunt`, the engine's hunters) 40 + 24 | rider, lance (`hunt`, the engine's hunters), 3.0 m | no, last 3 s before | on foot, 455 s after he got out |
| 2, player 3 | `run` 370 | road `hill`, 1333 m along, 13 m beside it (-835, -61) | rider, lance (`hunt`, the engine's hunters) 40 + 38 | rider, lance (`hunt`, the engine's hunters), 1.3 m | only 0.1 s before | on foot, 457 s after he got out |
| 2, player 1 | `run` 371 | road `river`, 896 m along, 172 m beside it (178, 66) | rider, lance (`hunt`, the engine's hunters) 4 | rider, lance (`hunt`, the engine's hunters), 0.6 m | yes | on foot, 588 s after he got out |
| 2, player 2 | `run` 383 | road `hill`, 1348 m along, 12 m beside it (-847, -75) | rider, lance (`hunt`, the engine's hunters) 29 | rider, lance (`hunt`, the engine's hunters), 2.7 m | yes | on foot, 469 s after he got out |
| 2, player 3 | `wagons` 10 | at the wagon wall (-1096, 19) | crossbowmen on the wagon wall, volley 14 + 14 | crossbowmen on the wagon wall, volley, 11.8 m | yes | on foot, 15 s after he got out |
| 2, player 2 | `wagons` 16 | at the wagon wall (-1097, 22) | levy, blow (`run/street`) 17 + 17; rider, lance (`hunt`, the engine's hunters) 28 + 38 | rider, lance (`hunt`, the engine's hunters), 1.9 m | yes | on foot, 20 s after he got out |
| 2, player 1 | `wagons` 21 | at the wagon wall (-1094, 19) | levy, pressed (`run/street`) 3; rider, lance (`hunt`, the engine's hunters) 4 | rider, lance (`hunt`, the engine's hunters), 0.7 m | no, last 8 s before | on foot, 28 s after he got out |
| 2, player 4 | `wagons` 25 | at the wagon wall (-1097, 14) | levy, pressed (`run/street`) 3; spearman, spear (`run/street`) 11 | spearman, spear (`run/street`), 1.7 m | yes | on foot, 26 s after he got out |
| 2, player 1 | `wagons` 29 | at the wagon wall (-1094, 19) | levy, pressed (`run/street`) 3; rider, lance (`hunt`, the engine's hunters) 4 + 40 + 38 | rider, lance (`hunt`, the engine's hunters), 2.1 m | only 0.2 s before | on foot, 36 s after he got out, up again by himself for 5 s |
| 2, player 3 | `wagons` 46 | at the wagon wall (-1100, 20) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 10 | crossbowmen on the wagon wall, volley, 5.8 m | no, last 2 s before | on foot, 52 s after he got out |
| 2, player 1 | `wagons` 50 | at the wagon wall (-1083, 16) | sergeant, blow (`run/street`) 8 | sergeant, blow (`run/street`), 2.0 m | no, last 3 s before | on foot, 56 s after he got out |
| 2, player 2 | `wagons` 51 | at the wagon wall (-1100, 14) | levy, blow (`camp/round`) 17; rider, lance (`hunt`, the engine's hunters) 40; crossbowmen on the wagon wall, volley 14 + 4 | crossbowmen on the wagon wall, volley, 5.6 m | no, last 2 s before | on foot, 55 s after he got out, up again by himself for 15 s |
| 3, player 4 | `run` 160 | road `river`, 1847 m along (-239, -237) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 7 + 7 + 6 | man on the bed of his own car (`pack`), blow, 2.2 m | no, last 12 s before | driving, 58 km/h |
| 3, player 1 | `run` 361 | road `hill`, 1610 m along (-1010, -31) | rider, lance (`hunt`, the engine's hunters) 26 | rider, lance (`hunt`, the engine's hunters), 3.0 m | no, last 18 s before | driving, 0 km/h |
| 3, player 3 | `run` 363 | road `hill`, 1611 m along (-1008, -28) | rider, lance (`hunt`, the engine's hunters) 34 | rider, lance (`hunt`, the engine's hunters), 2.8 m | yes | on foot, 2 s after his car broke |
| 3, player 2 | `run` 369 | road `hill`, 1607 m along (-1008, -33) | rider, lance (`hunt`, the engine's hunters) 34 | rider, lance (`hunt`, the engine's hunters), 3.0 m | no, last 3 s before | on foot, 8 s after his car broke |
| 3, player 4 | `run` 383 | road `hill`, 1611 m along (-1006, -27) | rider, lance (`hunt`, the engine's hunters) 5 | rider, lance (`hunt`, the engine's hunters), 2.7 m | yes | on foot, 22 s after his car broke |
| 3, player 1 | `wagons` 56 | at the wagon wall (-1110, 16) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 4 | crossbowmen on the wagon wall, volley, 16.0 m | no, last 21 s before | on foot, 44 s after his car broke |
| 3, player 1 | `ride` 26 | road `round`, 337 m along (-1235, -19) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 7 + 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 1.3 m | no, last 13 s before | driving, 34 km/h |
| 4, player 2 | `run` 139 | road `river`, 2102 m along (-473, -331) | man on the bed of his own car (`pack`), blow 7; pavise, bolt (`street`) 25 | pavise, bolt (`street`), 39.0 m | no, last 11 s before | on foot, 7 s after he got out |
| 4, player 2 | `run` 216 | road `river`, 2394 m along (-714, -209) | rider, lance (`hunt`, the engine's hunters) 5 | rider, lance (`hunt`, the engine's hunters), 1.6 m | yes | on foot, 29 s after his car broke |
| 4, player 3 | `wagons` 10 | at the wagon wall (-1113, 1) | crossbowman, bolt (`wall`) 4 | crossbowman, bolt (`wall`), 4.9 m | no, never | on foot, 1 s after he got out |
| 4, player 2 | `wagons` 18 | at the wagon wall (-1099, 11) | crossbowmen on the wagon wall, volley 14 + 14; levy, pressed (`run/street`) 3; manAtArms, pressed (`run/street`) 3; levy, blow (`run/street`) 17 + 17; spearman, spear (`run/street`) 10 | spearman, spear (`run/street`), 2.2 m | no, last 4 s before | on foot, 16 s after he got out |
| 4, player 3 | `wagons` 29 | at the wagon wall (-1113, -5) | crossbowman, bolt (`director: corner/kill`) 34; levy, pressed (`camp`) 3; spearman, spear (`wall`) 7 | spearman, spear (`wall`), 3.2 m | yes | on foot, 20 s after he got out |
| 4, player 2 | `wagons` 41 | at the wagon wall (-1102, 21) | rider, lance (`hunt`, the engine's hunters) 40; crossbowmen on the wagon wall, volley 14 + 14; levy, blow (`run/street`) 10 | levy, blow (`run/street`), 1.5 m | yes | on foot, 39 s after he got out, up again by himself for 12 s |
| 4, player 1 | `wagons` 42 | at the wagon wall (-1112, -4) | crossbowman, bolt (`wall/top`) 34; manAtArms, pressed (`run/street`) 3; spearman, spear (`run/street`) 25 + 20; levy, pressed (`camp`) 3; manAtArms, blow (`run/street`) 15 | manAtArms, blow (`run/street`), 1.0 m | yes | on foot, 31 s after he got out |
| 4, player 4 | `wagons` 52 | at the wagon wall (-1093, -6) | spearman, spear (`run/street`) 15 | spearman, spear (`run/street`), 3.3 m | yes | on foot, 72 s after he got out |
| 4, player 2 | `wagons` 69 | at the wagon wall (-1112, 2) | crossbowman, bolt (`camp/watch`) 34; rider, lance (`hunt`, the engine's hunters) 11 | rider, lance (`hunt`, the engine's hunters), 1.8 m | yes | on foot, 67 s after he got out, up again by himself for 6 s |
| 4, player 3 | `bed` 9 | at the wagon wall (-1104, -24) | crossbowman, bolt (`director: corner/kill`) 11 | crossbowman, bolt (`director: corner/kill`), 13.9 m | yes | on foot, 80 s after he got out |
| 4, player 1 | `ride` 34 | road `round`, 385 m along (-1252, 26) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 2.1 m | no, never | driving, 35 km/h |
| 4, player 2 | `gold` 15 | road `out`, 447 m along (-1398, -47) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 7 + 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 2.6 m | no, last 20 s before | driving, 58 km/h |

## 3. The two old deaths

**The death at (-1068, 12) in `wagons`: it did not repeat itself.** Alone there were three restarts in `wagons` (seeds 4, 6 and 7), and after none of them does he go down again before the end of the mission. On c6c73111 with the same player there were eight, and after seven of them he went down again, 23 to 139 s later. He now begins at (-1054, 3), usually at the wheel of the car, on c6c73111 as well. Of the ten downs in `wagons` alone one is still in a standing car: seed 7, 15 s into the act, at (-1064, 9), a spear. With four there was one restart (seed 3); 41 s later one of them went down at the wall, on foot.

**Mrs. Ybarra at the wreck: in the games it did not happen, but the fault is still there.**
- With a chase she never stands on the Square, on c6c73111 either, so the twelve games of section 2 say nothing about it. I therefore played the eight seeds without a chase too, as it was when she got stuck. dacea312: she is on the Square in two of eight games, 5.0 and 6.5 s, and never in a blocked place. c6c73111 with the same player: in five of eight games she stands blocked there, up to 9 s, in seeds 4 and 6 1.3 m from a wreck. (With the player of before 16:00 it was up to 100 s and more.)
- Then directly, without a player: she is put at the place where she was stuck, (-135.38, 669.42), a broken truck 1.3 or 1.8 m from her in four directions, he ten metres away in eight, 30 s, no enemies. 64 positions:

| | c6c73111 | dacea312 |
|---|---|---|
| walks out to him | 30 | 30 |
| gets into the car that is sent | - | 15 |
| **still inside of the wreck after 30 s** | **34** | **19** |

What helps is the car that `lift()` now sends when somebody stands beside her: if it stops within 8 m of her, she gets in. If it stops further away, she stays where she is. She still cannot walk out of a wreck, and `guest.ts` still puts her back to the same place after four seconds: `kerb()` gives back the place it was asked about when that is less than 5 m or more than 60 m from the middle of a road, or when it finds no free one. How often she gets into a wreck in a real game the 64 positions do not say. In 18 others, in which the truck broke with her in it, she walked away every time, on both; once it took her 8.5 s.

Without a chase the two versions are equally hard alone, 1.7 and 1.7 downs in ten minutes, and all sixteen games finish. The gain of section 2 shows only in the games with a chase.

## How
`ROOT=<checkout> node --experimental-strip-types --no-warnings --import <path>/m11-spots.ts <path>/m11-downs.ts 11-last-mile <crew> <seed>`: the downs on stdout as before, restarts and where Mrs. Ybarra stands still on stderr. `m11-wreck.ts` is the direct check. All three are in `tools/lab/` and only listen, except the last one, which puts the pieces where it wants them. All 40 games ended with exit 0.
