# Mission 11, the state with the rule for roads

dacea312 of `cloud/try-11-16`, clean checkout, `setup.sh --no-check`. Beside it c6c73111, the state of `m11-new.md`. Nothing was repaired.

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

| | goal | c6c73111, alone, player of before 16:00 | **dacea312, alone** | **dacea312, four** |
|---|---|---|---|---|
| games |  | 8 | 8 | 4 |
| downs for each player in ten minutes | 1 to 2.5 alone, 2 to 4.5 with four | **3.3** | **1.6** | **2.4** |
| downs |  | 41 | 14 | 48 |
| of these by `hunt` |  | 16 | 0 | 1 |
| length of `run`, mean | 3 to 4 min | **7:10** | **4:16** | **3:55** |
| length of `run`, range |  | 3:31 to 10:37 | 3:21 to 5:20 | 0:04 to 6:57 |
| length of `chase`, mean |  | 3:58 | 1:47 | 3:52 |
| whole game: wheel / bed / foot / ground |  | 28 / 4 / 68 / 1 % | 31 / 6 / 62 / 1 % | 12 / 15 / 65 / 7 % |
| only `run`: wheel / bed / foot / ground |  | 48 / 0 / 51 / 1 % | 62 / 0 / 37 / 0 % | 20 / 19 / 55 / 6 % |
| finished in 20 minutes |  | 6 of 8 | 8 of 8 | 4 of 4 |
| helped by the lab |  | 7 of 8, 17 times | 2 of 8, 4 times | 1 of 4, 1 time |
| restarts |  | 14 | 3 | 1 |
| counted as outside in `run` |  | 3403 of 3436 s | 0 of 2044 s | 0 of 940 s |
| saw the last blow coming |  | 26 of 41 | 4 of 14 | 25 of 48 |

"Bed" is every seat but the wheel.

- **Alone the mean is inside of the goal:** in six of the eight games he is between 0.9 and 2.4, in seed 4 above it with 3.6, in seed 3 he never goes down. All eight finish.
- **Nobody is hunted on the roads any more:** not one down by `hunt` alone, no horn, and not one second in which he counts as outside in `run`.
- **`run` lasts about as long as it should,** 3:21 to 5:20. About 100 s of seed 2 are the lab's: Mrs. Ybarra sits at the road, he is 62 m away beside a sedan, goes for a car only when the goal is more than 60 m away, comes one step closer, turns back to the marker, and so on. The marker was on her all that time.
- **What is left in `run` is the man on the bed of his own car,** three of four downs alone and nine of eleven with four. In all of these but one he was not in view.
- **With four the mean is inside of the goal, but only because of seed 3** (3.7). The others are at 1.9, 1.9 and 1.6. Seed 3 alone has 22 of the 48 downs, 14 of them at the wagons.
- **With four `run` is 5:12 long,** if seed 2 is left out, where it lasts four seconds.
- **With four a chase can still go on without end.** In seed 2 it lasts 10:37, and has then gone past everything that belongs to `run`. When the truck boils it slows down to 4 m/s but not further (`flight()` in `crew.ts`, `Math.max(4, …)`), and it stalls only when nobody has been at a wheel for 30 s. Of the four, one runs after it on foot, fifty to two hundred and fifty metres behind, one on foot far behind them, and two get into cars and out of them at the Square, up to 890 m away. Each time one of them sits at a wheel the 30 s begin again.

### By act and cause
The cause is whoever took the most health in the ten seconds before.

| act and cause | c6c73111, alone, player of before 16:00 | **dacea312, alone** | **dacea312, four** |
|---|---|---|---|
| **`chase`, all** | **3** | **0** | **2** |
| `chase`: rider, lance (`hunt`, the engine's hunters) | 3 | - | - |
| `chase`: others, each once or twice | - | - | 2 |
| **`run`, all** | **17** | **4** | **11** |
| `run`: man on the bed of his own car (`pack`), blow | 2 | 3 | 9 |
| `run`: rider, lance (`hunt`, the engine's hunters) | 11 | - | - |
| `run`: others, each once or twice | 4 | 1 | 2 |
| **`wagons`, all** | **20** | **10** | **27** |
| `wagons`: crossbowmen on the wagon wall, volley | 6 | 1 | 5 |
| `wagons`: crossbowman, bolt (`wall/top`) | 2 | 1 | 3 |
| `wagons`: crossbowman, bolt (`wall`) | 1 | 3 | 2 |
| `wagons`: crossbowman, bolt (`street`) | 4 | - | - |
| `wagons`: levy, blow (`street`) | - | - | 3 |
| `wagons`: rider, lance (`hunt`, the engine's hunters) | 2 | - | 1 |
| `wagons`: others, each once or twice | 5 | 5 | 13 |
| **`bed`, all** | **1** | **0** | **8** |
| `bed`: crossbowman, bolt (`wall`) | 1 | - | 3 |
| `bed`: others, each once or twice | - | - | 5 |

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
