# Mission 11 after the repair for playing alone

c6c73111 of `cloud/try-11-12`, clean checkout, `setup.sh --no-check`. The before is b588af37. Nothing was repaired.

## In short
- **Tests:** 66 of 67 pass. One in `wagons-11` fails, and it passes without the repair.
- **As asked: alone 2.6 downs in ten minutes** (4.0 before, goal 1 to 2.5), **with four 0.8** (goal 2 to 4.5). All games finished. `run` lasts 7:34 alone and 6:40 with four, not 3 to 4 minutes.
- **But in all of these games the lab skips the chase** (it steps into the truck in the second it is stolen). **With a chase it is 3.6 alone, and three of eight games do not finish in 20 minutes** (section 4). The cause is again `hunt`, the riders of the engine: 29 of 32 downs in `run`.
- **The 32 m are not the reason:** 0 of 1289 seconds. In three of eight games Mrs. Ybarra stands stuck at a wreck on the Square, and he waits for her (section 3).

## 1. The tests

| file | tests | pass | fail |
|---|---|---|---|
| `last-mile.test.ts` | 23 | 23 | 0 |
| `life-11.test.ts` | 21 | 21 | 0 |
| `wagons-11.test.ts` | 23 | 22 | **1** |

**"whoever stands about in a garden is told of a way in, and whoever goes on hears nothing"**, `tests/missions/wagons-11.test.ts:348`: `Expected values to be strictly equal: 3 !== 2`.

On b588af37 the same file passes, 23 of 23, so it comes with the repair. The test counts lines with "Not the yards" or "all the way through" in the first 26 s in a garden and wants two; now there are three. New are the line that `wall.ts` says three seconds after the drum, "They watch the street. Not the yards.", and the one use for each of the two `hints` in `wagons.ts`. Whether three is one too many or the test counts the old way is for the author.

## 2. The games

| | goal | before, alone (b588af37) | **new, alone** | **new, with four** |
|---|---|---|---|---|
| games | | 8 | 8 | 4 |
| downs for each player in ten minutes | 1 to 2.5 alone, 2 to 4.5 with four | 4.0 | **2.6** | **0.8** |
| downs | | 43 | 26 | 13 |
| length of `run`, mean and range | 3 to 4 min | 7:46, 6:26 to 9:43 | **7:34**, 5:23 to 9:38 | **6:40**, 5:35 to 9:18 |
| whole game: wheel / bed / foot / ground | | 49 / 5 / 45 / 1 % | 44 / 5 / 50 / 1 % | 19 / 38 / 42 / 1 % |
| only `run`: wheel / bed / foot / ground | | 74 / 0 / 25 / 0 % | 64 / 0 / 35 / 1 % | 26 / 37 / 37 / 1 % |
| finished | | 8 of 8 | 8 of 8 | 4 of 4 |
| helped by the lab | | 5 of 8, 10 times | 5 of 8, 10 times | 1 of 4, 1 time |
| restarts | | 11 | 6 | 1 |
| saw the last blow coming | | 15 of 43 | 10 of 26 | 3 of 13 |

"Bed" is every seat but the wheel, so also beside the driver.

- **Alone the repair works, and just misses the bar:** 4.0 before, 2.6 now, the bar ends at 2.5. In five of the eight games he is inside of 1 to 2.5 or below, in three above (seeds 1, 4 and 8). `gold` costs nothing any more (6 before), and the wagons 12 instead of 28. `run` costs more than before: 11 instead of 7, in the same time.
- **With four it is far too easy:** 0.8, and the bar begins at 2. Nobody goes down in seed 3.
- **`run` is about twice as long as it should be, before and now.** No game is inside of 3 to 4 minutes. **But a part of that is the lab:** in all twenty games there is no chase. Since 40a6aa55 its player gets into a car the marker stands on, and 0.4 s (seed 4, tick by tick) after the thieves have started the truck nobody sits at its wheel, the game offers "drive", and he takes it. `chase` is done one tick later, and `run` begins at the Square with the whole drive still ahead. Before that change of the lab the chase took over a minute. A person who presses the key in that second can do the same, so this is a hole in the mission as well (`crew.ts`, `theft()`: `car.held` ends when they drive off). Section 4 has the length of `run` with a chase.
- Not in the bar, but in the table: the lab had to put the players further in 5 of 8, 10 times alone.

### By act and cause
The cause is whoever took the most health in the ten seconds before. `hunt` are the riders of the engine for whoever is outside of all regions.

| act and cause | before, alone | new, alone | new, four |
|---|---|---|---|
| **`run`, all** | **7** | **11** | **6** |
| `run`: rider, lance (`hunt`, the engine's hunters) | 4 | 4 | 5 |
| `run`: rider, lance (`pack`) | - | 4 | - |
| `run`: crossbowman, bolt (`director: mob/kill`) | 1 | - | - |
| `run`: crossbowman, bolt (`director: corner/burn`) | 1 | - | - |
| `run`: crossbowman, bolt (`director: boars/burn`) | - | - | 1 |
| `run`: crossbowman, bolt (`street`) | - | 1 | - |
| `run`: levy, blow (`street`) | 1 | - | - |
| `run`: rider, lance (`director: horn/kill`) | - | 1 | - |
| `run`: sergeant, blow (`street`) | - | 1 | - |
| **`wagons`, all** | **28** | **12** | **6** |
| `wagons`: crossbowmen on the wagon wall, volley | 11 | 3 | 3 |
| `wagons`: rider, lance (`hunt`, the engine's hunters) | 6 | 1 | - |
| `wagons`: crossbowman, bolt (`wall`) | 1 | 5 | - |
| `wagons`: crossbowman, bolt (`wall/top`) | 2 | 2 | 1 |
| `wagons`: spearman, spear (`wall`) | 4 | - | - |
| `wagons`: pavise, bolt (`street`) | 3 | - | - |
| `wagons`: crossbowman, bolt (`director: boars/kill`) | 1 | - | 1 |
| `wagons`: crossbowman, bolt (`camp/watch`) | - | - | 1 |
| `wagons`: spearman, spear (`run/street`) | - | 1 | - |
| **`bed`, all** | **2** | **3** | **0** |
| `bed`: rider, lance (`hunt`, the engine's hunters) | 2 | - | - |
| `bed`: crossbowman, bolt (`wall/top`) | - | 2 | - |
| `bed`: crossbowman, bolt (`director: boars/kill`) | - | 1 | - |
| **`ride`, all** | **0** | **0** | **1** |
| `ride`: man on the bed of his own car (`pack`), blow | - | - | 1 |
| **`gold`, all** | **6** | **0** | **0** |
| `gold`: man on the bed of his own car (`pack`), blow | 5 | - | - |
| `gold`: thief on their car, bolt (`pack`) | 1 | - | - |

### Every game, new, alone
| seed | length | downs | in ten min | `run` | wheel | bed | foot | ground | finished | helped | restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 14:08 | 7 | 5.0 | 9:38 | 50 % | 5 % | 44 % | 2 % | yes | - | 3 |
| 2 | 13:48 | 3 | 2.2 | 9:20 | 62 % | 5 % | 32 % | 1 % | yes | 1 | - |
| 3 | 9:48 | 1 | 1.0 | 5:23 | 25 % | 7 % | 67 % | 0 % | yes | 2 | - |
| 4 | 10:24 | 4 | 3.8 | 5:53 | 58 % | 6 % | 35 % | 1 % | yes | - | 1 |
| 5 | 14:11 | 3 | 2.1 | 7:00 | 41 % | 5 % | 53 % | 1 % | yes | 3 | 1 |
| 6 | 13:22 | 3 | 2.2 | 9:02 | 24 % | 5 % | 70 % | 1 % | yes | 2 | - |
| 7 | 12:11 | 1 | 0.8 | 7:03 | 30 % | 6 % | 64 % | 0 % | yes | 2 | - |
| 8 | 11:27 | 4 | 3.5 | 7:14 | 61 % | 6 % | 32 % | 1 % | yes | - | 1 |

### Every game, new, with four
| seed | length | downs | in ten min | `run` | wheel | bed | foot | ground | finished | helped | restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 12:35 | 5 (1, 1, 2, 1) | 1.0 | 9:18 | 16 % | 41 % | 41 % | 2 % | yes | - | 1 |
| 2 | 8:52 | 2 (2, 0, 0, 0) | 0.6 | 5:50 | 19 % | 37 % | 44 % | 1 % | yes | - | - |
| 3 | 8:59 | 0 (0, 0, 0, 0) | 0.0 | 5:59 | 26 % | 29 % | 46 % | 0 % | yes | - | - |
| 4 | 9:46 | 6 (1, 1, 2, 2) | 1.5 | 5:35 | 18 % | 41 % | 37 % | 3 % | yes | 1 | - |

### Every game, before, alone
| seed | length | downs | in ten min | `run` | wheel | bed | foot | ground | finished | helped | restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 13:01 | 6 | 4.6 | 7:03 | 56 % | 5 % | 37 % | 2 % | yes | - | 2 |
| 2 | 13:22 | 8 | 6.0 | 8:44 | 46 % | 5 % | 47 % | 2 % | yes | 1 | 2 |
| 3 | 11:33 | 2 | 1.7 | 6:47 | 58 % | 6 % | 35 % | 1 % | yes | - | - |
| 4 | 14:27 | 8 | 5.5 | 9:43 | 45 % | 5 % | 48 % | 2 % | yes | 2 | 2 |
| 5 | 12:59 | 7 | 5.4 | 6:26 | 50 % | 5 % | 43 % | 2 % | yes | 1 | 2 |
| 6 | 11:36 | 2 | 1.7 | 6:44 | 57 % | 6 % | 37 % | 1 % | yes | - | - |
| 7 | 15:46 | 6 | 3.8 | 7:09 | 43 % | 4 % | 51 % | 1 % | yes | 3 | 2 |
| 8 | 15:14 | 4 | 2.6 | 9:29 | 40 % | 5 % | 55 % | 1 % | yes | 3 | 1 |

### Every down, new, alone
"yes": the one who struck was in the picture, uncovered, for at least half a second and not more than 1.5 s before the blow.

| seed | act, second | place (x, z) | by what, health taken in the ten seconds before | last blow | saw it coming | he was |
|---|---|---|---|---|---|---|
| 1 | `run` 154 | road `river`, 210 m along (-121, 548) | rider, lance (`hunt`, the engine's hunters) 40 + 34 | rider, lance (`hunt`, the engine's hunters), 1.9 m | no, last 9 s before | driving, 7 km/h |
| 1 | `run` 192 | road `river`, 484 m along (17, 400) | crossbowman, bolt (`street`) 34 + 23 | crossbowman, bolt (`street`), 43.1 m | no, last 2 s before | on foot, 10 s after his car broke |
| 1 | `run` 217 | road `river`, 472 m along (6, 401) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.1 m | yes | on foot, 34 s after his car broke |
| 1 | `run` 342 | road `river`, 1436 m along (141, -174) | sergeant, blow (`street`) 23 + 15 | sergeant, blow (`street`), 1.9 m | no, last 12 s before | on foot, 52 s after he got out |
| 1 | `run` 445 | road `river`, 1536 m along (42, -196) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 3.4 m | yes | on foot, 156 s after he got out |
| 1 | `bed` 3 | at the wagon wall (-1124, 9) | crossbowman, bolt (`wall/top`) 32 | crossbowman, bolt (`wall/top`), 6.2 m | no, last 2 s before | on foot, 73 s after his car broke |
| 1 | `bed` 26 | at the wagon wall (-1139, -6) | crossbowman, bolt (`wall/top`) 32 | crossbowman, bolt (`wall/top`), 23.9 m | no, last 10 s before | on foot, 95 s after his car broke |
| 2 | `run` 342 | road `river`, 210 m along (-121, 548) | rider, lance (`pack`) 34 | rider, lance (`pack`), 1.8 m | yes | driving, 0 km/h |
| 2 | `run` 385 | road `river`, 207 m along (-124, 548) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 3.5 m | only 0.4 s before | on foot, 29 s after his car broke |
| 2 | `wagons` 104 | at the wagon wall (-1116, 8) | crossbowman, bolt (`wall`) 32 | crossbowman, bolt (`wall`), 20.4 m | no, last 3 s before | on foot, 101 s after he got out |
| 3 | `wagons` 38 | at the wagon wall (-1105, 9) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 6 | crossbowmen on the wagon wall, volley, 22.5 m | no, last 15 s before | on foot, 56 s after he got out |
| 4 | `run` 141 | the Square (-138, 667) | rider, lance (`pack`) 40 + 27 | rider, lance (`pack`), 2.4 m | yes | driving, 0 km/h |
| 4 | `wagons` 15 | road `hill`, 1679 m along (-1064, 8) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 1.9 m | yes | driving, 0 km/h |
| 4 | `wagons` 103 | at the wagon wall (-1113, 11) | spearman, spear (`run/street`) 25 + 25; manAtArms, blow (`run/street`) 20; crossbowmen on the wagon wall, volley 3 | crossbowmen on the wagon wall, volley, 15.3 m | no, last 28 s before | on foot, 88 s after he went down in his car |
| 4 | `wagons` 121 | at the wagon wall (-1123, 27) | crossbowman, bolt (`wall/top`) 34; spearman, spear (`run/street`) 23 | spearman, spear (`run/street`), 1.8 m | no, last 3 s before | on foot, 106 s after he went down in his car |
| 5 | `wagons` 29 | at the wagon wall (-1109, 7) | crossbowmen on the wagon wall, volley 6 | crossbowmen on the wagon wall, volley, 20.5 m | no, last 8 s before | on foot, 25 s after he got out |
| 5 | `wagons` 59 | at the wagon wall (-1113, 17) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 2 | crossbowmen on the wagon wall, volley, 13.7 m | no, never | on foot, 55 s after he got out |
| 5 | `wagons` 129 | at the wagon wall (-1091, 17) | crossbowman, bolt (`wall`) 32 | crossbowman, bolt (`wall`), 25.7 m | yes | on foot, 65 s after he got out |
| 6 | `run` 167 | the Square (-139, 668) | rider, lance (`director: horn/kill`) 40 + 34 | rider, lance (`director: horn/kill`), 3.7 m | no, last 4 s before | driving, 18 km/h |
| 6 | `wagons` 87 | at the wagon wall (-1113, 4) | crossbowman, bolt (`wall/top`) 24 + 14 | crossbowman, bolt (`wall/top`), 26.5 m | no, last 20 s before | on foot, 117 s after he got out |
| 6 | `wagons` 135 | at the wagon wall (-1114, 0) | crossbowman, bolt (`wall`) 23 | crossbowman, bolt (`wall`), 18.3 m | no, last 13 s before | on foot, 165 s after he got out |
| 7 | `bed` 27 | at the wagon wall (-1107, 4) | crossbowman, bolt (`director: boars/kill`) 20 | crossbowman, bolt (`director: boars/kill`), 30.7 m | yes | on foot, 201 s after he got out |
| 8 | `run` 226 | road `river`, 210 m along (-121, 549) | rider, lance (`pack`) 40 + 34 | rider, lance (`pack`), 2.9 m | yes | driving, 0 km/h |
| 8 | `run` 257 | road `river`, 215 m along (-116, 547) | rider, lance (`pack`) 40; rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 4.6 m | yes | driving, 6 km/h |
| 8 | `wagons` 30 | at the wagon wall (-1084, 16) | crossbowman, bolt (`wall`) 34 + 23 | crossbowman, bolt (`wall`), 33.7 m | yes | on foot, 27 s after he got out |
| 8 | `wagons` 53 | at the wagon wall (-1094, 15) | crossbowman, bolt (`wall`) 34 + 23 | crossbowman, bolt (`wall`), 34.7 m | no, never | on foot, 50 s after he got out |

### Every down, new, with four
| seed | act, second | place (x, z) | by what, health taken in the ten seconds before | last blow | saw it coming | he was |
|---|---|---|---|---|---|---|
| 1, player 3 | `run` 259 | road `river`, 1404 m along (166, -152) | rider, lance (`hunt`, the engine's hunters) 5 | rider, lance (`hunt`, the engine's hunters), 1.2 m | no, never | driving, 16 km/h |
| 1, player 4 | `run` 377 | road `river`, 1416 m along (153, -151) | rider, lance (`hunt`, the engine's hunters) 40 + 34 | rider, lance (`hunt`, the engine's hunters), 0.6 m | only 0.1 s before | on foot, 112 s after his car broke |
| 1, player 2 | `run` 379 | road `river`, 1413 m along (155, -149) | rider, lance (`hunt`, the engine's hunters) 40 + 14 | rider, lance (`hunt`, the engine's hunters), 2.4 m | no, last 3 s before | on foot, 20 s after he got out |
| 1, player 1 | `run` 381 | road `river`, 1413 m along (155, -147) | rider, lance (`hunt`, the engine's hunters) 14 | rider, lance (`hunt`, the engine's hunters), 2.2 m | no, last 2 s before | on foot, 9 s after he got out, dragging 1 |
| 1, player 3 | `run` 387 | road `river`, 1430 m along, 18 m beside it (135, -145) | rider, lance (`hunt`, the engine's hunters) 5 | rider, lance (`hunt`, the engine's hunters), 1.7 m | no, last 2 s before | on foot, 128 s after he went down in his car |
| 2, player 1 | `wagons` 42 | at the wagon wall (-1108, 10) | crossbowmen on the wagon wall, volley 14 + 4 | crossbowmen on the wagon wall, volley, 25.2 m | no, last 6 s before | on foot, 32 s after he got out |
| 2, player 1 | `ride` 28 | road `round`, 334 m along (-1234, -21) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 7 + 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 1.3 m | no, never | driving, 34 km/h |
| 4, player 4 | `run` 45 | the Square (-141, 669) | crossbowman, bolt (`director: boars/burn`) 18 | crossbowman, bolt (`director: boars/burn`), 29.5 m | no, never | driving, 21 km/h |
| 4, player 3 | `wagons` 31 | at the wagon wall (-1112, 8) | crossbowman, bolt (`camp/watch`) 24; crossbowmen on the wagon wall, volley 14 | crossbowmen on the wagon wall, volley, 23.3 m | no, last 2 s before | on foot, 9 s after he got out |
| 4, player 4 | `wagons` 33 | at the wagon wall (-1113, 4) | crossbowman, bolt (`wall/top`) 34 + 11; crossbowman, bolt (`camp/watch`) 24; crossbowman, bolt (`wall`) 31 | crossbowman, bolt (`wall`), 25.4 m | yes | on foot, 5 s after he got out |
| 4, player 2 | `wagons` 40 | at the wagon wall (-1114, 11) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 8; crossbowman, bolt (`camp/watch`) 24 | crossbowmen on the wagon wall, volley, 21.1 m | yes | on foot, 15 s after he got out |
| 4, player 1 | `wagons` 89 | at the wagon wall (-1111, 23) | crossbowmen on the wagon wall, volley 14 + 6 | crossbowmen on the wagon wall, volley, 12.6 m | yes | on foot, 71 s after he got out |
| 4, player 3 | `wagons` 144 | at the wagon wall (-1112, 0) | crossbowman, bolt (`director: boars/kill`) 7 | crossbowman, bolt (`director: boars/kill`), 38.0 m | no, last 2 s before | on foot, 12 s after he got out |

### Every down, before, alone
| seed | act, second | place (x, z) | by what, health taken in the ten seconds before | last blow | saw it coming | he was |
|---|---|---|---|---|---|---|
| 1 | `wagons` 11 | road `hill`, 1679 m along (-1064, 9) | rider, lance (`hunt`, the engine's hunters) 40 + 5 + 8 | rider, lance (`hunt`, the engine's hunters), 3.1 m | yes | driving, 0 km/h |
| 1 | `wagons` 72 | road `hill`, 1668 m along (-1057, 3) | rider, lance (`hunt`, the engine's hunters) 23 | rider, lance (`hunt`, the engine's hunters), 1.5 m | yes | on foot, 61 s after he went down in his car |
| 1 | `wagons` 96 | road `hill`, 1656 m along (-1045, -1) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 3.6 m | yes | on foot, 85 s after he went down in his car |
| 1 | `wagons` 166 | at the wagon wall (-1123, 19) | crossbowmen on the wagon wall, volley 14 + 14; levy, blow (`wagons/street`) 4 | levy, blow (`wagons/street`), 1.4 m | yes | on foot |
| 1 | `gold` 3 | road `out`, 257 m along (-1274, 95) | man on the bed of his own car (`pack`), blow 2 | man on the bed of his own car (`pack`), blow, 2.2 m | no, last 8 s before | driving, 57 km/h |
| 1 | `gold` 47 | road `out`, 245 m along (-1274, 108) | thief on their car, bolt (`pack`) 7 + 5 | thief on their car, bolt (`pack`), 38.1 m | no, last 16 s before | on foot, 44 s after he went down in his car |
| 2 | `run` 122 | the Square (-139, 667) | crossbowman, bolt (`director: corner/burn`) 34 + 33 | crossbowman, bolt (`director: corner/burn`), 3.1 m | yes | driving, 0 km/h |
| 2 | `run` 328 | road `south`, 680 m along (-537, 346) | rider, lance (`hunt`, the engine's hunters) 20 | rider, lance (`hunt`, the engine's hunters), 2.1 m | no, last 42 s before | driving, 0 km/h |
| 2 | `run` 412 | road `south`, 680 m along (-537, 346) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 1.3 m | no, last 11 s before | driving, 0 km/h |
| 2 | `wagons` 10 | at the wagon wall (-1096, 20) | crossbowmen on the wagon wall, volley 14 + 3 | crossbowmen on the wagon wall, volley, 25.0 m | no, last 5 s before | on foot, 6 s after he got out |
| 2 | `wagons` 19 | at the wagon wall (-1102, 21) | crossbowmen on the wagon wall, volley 14 + 3 + 14 + 14 + 14 + 14 + 1 | crossbowmen on the wagon wall, volley, 19.9 m | yes | on foot, 15 s after he got out, up again by himself for 8 s |
| 2 | `wagons` 51 | at the wagon wall (-1106, 18) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 2 | crossbowmen on the wagon wall, volley, 20.0 m | no, last 29 s before | on foot, 26 s after he got out |
| 2 | `wagons` 65 | at the wagon wall (-1115, 24) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 1 | crossbowmen on the wagon wall, volley, 10.3 m | no, last 4 s before | on foot, 40 s after he got out, up again by himself for 12 s |
| 2 | `wagons` 88 | at the wagon wall (-1106, 18) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 14 + 2 | crossbowmen on the wagon wall, volley, 21.0 m | no, never | on foot, 17 s after he got out |
| 3 | `wagons` 130 | road `hill`, 1679 m along (-1065, 7) | crossbowman, bolt (`director: boars/kill`) 32 | crossbowman, bolt (`director: boars/kill`), 20.6 m | yes | on foot, 103 s after his car broke |
| 3 | `gold` 21 | road `out`, 543 m along (-1457, -122) | man on the bed of his own car (`pack`), blow 7 + 2 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 59 km/h |
| 4 | `run` 193 | road `river`, 210 m along (-121, 548) | levy, blow (`street`) 15 | levy, blow (`street`), 1.5 m | no, last 32 s before | driving, 3 km/h |
| 4 | `run` 356 | road `river`, 1204 m along (350, -73) | rider, lance (`hunt`, the engine's hunters) 22 | rider, lance (`hunt`, the engine's hunters), 2.3 m | yes | on foot, 97 s after he got out |
| 4 | `run` 435 | road `river`, 1414 m along (156, -153) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.1 m | yes | on foot, 18 s after he got out |
| 4 | `wagons` 5 | road `hill`, 1674 m along (-1061, 7) | pavise, bolt (`street`) 34 + 23 | pavise, bolt (`street`), 14.1 m | no, last 5 s before | driving, 16 km/h |
| 4 | `wagons` 29 | at the wagon wall (-1107, 12) | crossbowmen on the wagon wall, volley 14 + 9 | crossbowmen on the wagon wall, volley, 10.4 m | yes | on foot, 9 s after he got out |
| 4 | `wagons` 54 | road `hill`, 1676 m along (-1063, 8) | pavise, bolt (`street`) 32 | pavise, bolt (`street`), 15.4 m | no, never | driving, 27 km/h |
| 4 | `wagons` 66 | road `hill`, 1691 m along (-1077, 7) | pavise, bolt (`street`) 34 + 23 | pavise, bolt (`street`), 28.6 m | no, never | on foot, 12 s after he went down in his car, up again by himself for 10 s |
| 4 | `gold` 21 | road `out`, 555 m along (-1465, -130) | man on the bed of his own car (`pack`), blow 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 2.6 m | no, never | driving, 58 km/h |
| 5 | `run` 198 | road `hill`, 49 m along (-134, 668) | crossbowman, bolt (`director: mob/kill`) 34 + 26; rider, lance (`pack`) 40 | crossbowman, bolt (`director: mob/kill`), 31.1 m | only 0.2 s before | on foot, 11 s after his car broke |
| 5 | `wagons` 12 | road `hill`, 1679 m along (-1064, 8) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.1 m | no, last 14 s before | driving, 1 km/h |
| 5 | `wagons` 85 | road `hill`, 1675 m along (-1061, 8) | spearman, spear (`wall`) 8 | spearman, spear (`wall`), 1.1 m | no, last 4 s before | on foot, 74 s after he went down in his car |
| 5 | `wagons` 108 | road `hill`, 1693 m along (-1078, 11) | manAtArms, pressed (`camp`) 3 + 3; crossbowman, bolt (`wall`) 34; spearman, spear (`wall`) 11; spearman, spear (`camp/watch`) 6 | spearman, spear (`camp/watch`), 2.2 m | yes | on foot, 97 s after he went down in his car |
| 5 | `wagons` 251 | at the wagon wall (-1123, 15) | spearman, spear (`wall`) 25 + 14; manAtArms, pressed (`camp`) 3 | spearman, spear (`wall`), 3.0 m | only 0.0 s before | on foot |
| 5 | `wagons` 258 | at the wagon wall (-1123, 14) | spearman, spear (`wall`) 25 + 14 + 25 + 11; manAtArms, pressed (`camp`) 3; manAtArms, blow (`camp`) 21 | spearman, spear (`wall`), 3.0 m | no, last 4 s before | on foot, up again by himself for 4 s |
| 5 | `wagons` 267 | at the wagon wall (-1123, 14) | spearman, spear (`wall`) 11 + 25 + 12; manAtArms, pressed (`camp`) 3; levy, blow (`camp`) 17 | spearman, spear (`wall`), 2.9 m | no, last 4 s before | on foot, up again by himself for 8 s |
| 6 | `wagons` 19 | road `hill`, 1679 m along (-1064, 8) | rider, lance (`hunt`, the engine's hunters) 40 + 20 | rider, lance (`hunt`, the engine's hunters), 4.1 m | yes | driving, 0 km/h |
| 6 | `gold` 14 | road `out`, 431 m along (-1389, -34) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 2.2 m | no, last 19 s before | driving, 57 km/h |
| 7 | `wagons` 17 | at the wagon wall (-1102, 13) | crossbowmen on the wagon wall, volley 14; crossbowman, bolt (`wall`) 6 | crossbowman, bolt (`wall`), 19.1 m | no, never | on foot, 14 s after he got out |
| 7 | `wagons` 52 | at the wagon wall (-1110, 11) | crossbowmen on the wagon wall, volley 14 + 12 | crossbowmen on the wagon wall, volley, 10.4 m | no, never | on foot, 50 s after he got out |
| 7 | `wagons` 81 | at the wagon wall (-1113, 9) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 2 | crossbowmen on the wagon wall, volley, 11.2 m | no, last 3 s before | on foot, 24 s after he got out |
| 7 | `wagons` 143 | at the wagon wall (-1123, 29) | rider, lance (`hunt`, the engine's hunters) 10 | rider, lance (`hunt`, the engine's hunters), 1.7 m | yes | on foot, 86 s after he got out |
| 7 | `bed` 29 | at the wagon wall (-1118, -12) | rider, lance (`hunt`, the engine's hunters) 40 + 40 + 13; levy, blow (`street`) 7 | rider, lance (`hunt`, the engine's hunters), 2.5 m | yes | on foot, 158 s after he got out |
| 7 | `bed` 35 | at the wagon wall (-1118, -12) | rider, lance (`hunt`, the engine's hunters) 40 + 13 + 40; levy, blow (`street`) 7; spearman, spear (`wagons/street`) 17 | spearman, spear (`wagons/street`), 2.7 m | no, last 48 s before | on foot, 164 s after he got out, up again by himself for 4 s |
| 8 | `wagons` 73 | road `hill`, 1678 m along, 34 m beside it (-1042, 42) | crossbowman, bolt (`wall/top`) 34 + 18 | crossbowman, bolt (`wall/top`), 34.3 m | no, last 11 s before | on foot, 74 s after he got out |
| 8 | `wagons` 107 | road `south`, 1392 m along, 30 m beside it (-1042, 53) | crossbowman, bolt (`wall/top`) 34; sergeant, blow (`wagons/street`) 23 | sergeant, blow (`wagons/street`), 1.0 m | yes | on foot, 108 s after he got out |
| 8 | `wagons` 126 | at the wagon wall (-1109, 17) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 2 | crossbowmen on the wagon wall, volley, 24.8 m | no, never | on foot |
| 8 | `gold` 16 | road `out`, 440 m along (-1394, -42) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 2.2 m | no, last 21 s before | driving, 57 km/h |

### How
`ROOT=<checkout> node --experimental-strip-types --no-warnings tools/lab/m11-downs.ts 11-last-mile <crew> <seed>`, one line of JSON for a game, twenty minutes at most. All twenty ended with exit 0.

## 3. The question: is it the rule about enemies within 32 m?
**No: in the eight games alone that rule keeps him from a car for 0 of the 1289 seconds he is on foot in `run`, because he only goes for a car when the goal is more than 60 m away, and on foot in `run` it never is.**

He is also not mostly on foot there any more: 35 % of `run`, 64 % at the wheel. (And beyond 25 m the radius is 15 m with the new walk, not 32.)

What it is instead: for 1136 of the 1289 seconds (88 %) Mrs. Ybarra stands on the road, for 146 a rider has her. While she stands there the marker is on the nearest car (`toward()` in `guest.ts`). He gets in, the marker is now 0.6 m away, and the lab's player gets out of a car as soon as the goal is nearer than 5 m (`steer()` in `tools/lab/players.ts`). In seed 6 he does that fifteen times.

**Behind it is a fault of the game: she cannot come.** In seeds 3, 6 and 7, which make 813 of the 1289 seconds, she stands at the same place on the Square, about (-135, 669), in mode `follow`, and does not move for as long as I looked, up to 100 s, with the car 8 to 11 m away and him beside it or beside her. In seeds 3 and 7 I looked closer: her place is `blocked()`, and there are wrecks 1.8 m and 0.6 m from her. It looks as if she gets out of a broken car into the wreck of it or of another one. After four seconds `guest.ts` puts her on `kerb(c, p.position)`, and she is still at the same place. It ends when the lab puts the players further, which it does twice in each of the three. A person can get her by driving to within 7 m of her, if he comes upon that. Seeds 3, 6 and 7 : from second 156, 203 and 255 of the game.

Counted in each tick by a listener in a scratch copy of c6c73111; its eight games have the same length and the same downs as those above.

## 4. With a chase it looks different, and worse
The same eight games alone, but the lab's player does not step into the truck in the second it is stolen: only the word `meant` in `tools/lab/players.ts:437` was taken out, in a scratch copy. That is how the lab played until 40a6aa55, and how a person plays who does not press the key in that second. I was not asked for these games. They belong here because the numbers of section 2 rest on the skipped chase.

| | goal | new, with a chase | new, chase skipped (section 2) |
|---|---|---|---|
| downs in ten minutes | 1 to 2.5 | **3.6** | 2.6 |
| downs | | 50 | 26 |
| of these by `hunt` | | 35 | 5 |
| length of `chase`, mean and range | | 3:58, 1:44 to 7:54 | none |
| length of `run`, mean and range | 3 to 4 min | **9:49**, 6:02 to 14:42 | 7:34, 5:23 to 9:38 |
| `run`: wheel / bed / foot / ground | | 38 / 0 / 60 / 1 % | 64 / 0 / 35 / 1 % |
| finished in 20 minutes | | **5 of 8** | 8 of 8 |
| helped by the lab | | 6 of 8, 14 times | 5 of 8, 10 times |
| restarts | | 19 | 6 |
| saw the last blow coming | | 30 of 50 | 10 of 26 |

**The riders of the engine are back:** 29 of the 32 downs in `run` are `hunt`, and he counts as outside for 4645 of 4709 seconds. `alone.ts` stops the director for whoever is on foot, but `hunt()` in `src/sim/director.ts` is called on its own by the engine, and does not ask `director.enabled`. When the chase is skipped he drives most of `run`; with a chase he is on foot for 60 % of it. Seeds 3 and 8 are still in `wagons` after 20 minutes, seed 4 in `bed`.

| seed | length | downs | in ten min | `run` | wheel | bed | foot | ground | finished | helped | restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 13:29 | 6 | 4.4 | 7:12 | 18 % | 5 % | 75 % | 1 % | yes | 2 | 2 |
| 2 | 18:27 | 7 | 3.8 | 11:33 | 22 % | 3 % | 73 % | 1 % | yes | - | 2 |
| 3 | 20:00 | 7 | 3.5 | 14:42 | 19 % | 0 % | 80 % | 1 % | NO, in wagons | 3 | 3 |
| 4 | 20:00 | 8 | 4.0 | 9:34 | 25 % | 0 % | 74 % | 1 % | NO, in bed | 1 | 4 |
| 5 | 13:59 | 4 | 2.9 | 6:43 | 35 % | 5 % | 60 % | 1 % | yes | - | 1 |
| 6 | 18:32 | 6 | 3.2 | 8:05 | 24 % | 4 % | 71 % | 1 % | yes | 4 | 2 |
| 7 | 13:33 | 4 | 3.0 | 6:02 | 29 % | 5 % | 65 % | 1 % | yes | 1 | 1 |
| 8 | 20:00 | 8 | 4.0 | 14:38 | 31 % | 0 % | 68 % | 1 % | NO, in wagons | 3 | 4 |

| act and cause | new |
|---|---|
| `chase`: rider, lance (`hunt`, the engine's hunters) | 3 |
| `run`: rider, lance (`hunt`, the engine's hunters) | 29 |
| `run`: spearman, spear (`street`) | 1 |
| `run`: crossbowman, bolt (`street`) | 1 |
| `run`: dog, bite (`street`) | 1 |
| `wagons`: rider, lance (`hunt`, the engine's hunters) | 3 |
| `wagons`: crossbowmen on the wagon wall, volley | 3 |
| `wagons`: rider, lance (`pack`) | 1 |
| `wagons`: crossbowman, bolt (`wall/top`) | 1 |
| `wagons`: spearman, spear (`street`) | 1 |
| `wagons`: sergeant, blow (`run/street`) | 1 |
| `bed`: spearman, spear (`wall`) | 1 |
| `bed`: crossbowman, bolt (`camp/watch`) | 1 |
| `bed`: spearman, spear (`wagons/street`) | 1 |
| `ride`: man on the bed of his own car (`pack`), blow | 1 |
| `gold`: rider, lance (`camp/meet`) | 1 |

### Every down, new, alone, with a chase
| seed | act, second | place (x, z) | by what, health taken in the ten seconds before | last blow | saw it coming | he was |
|---|---|---|---|---|---|---|
| 1 | `run` 159 | road `river`, 1559 m along, 15 m beside it (36, -221) | dog, bite (`street`) 1 | dog, bite (`street`), 1.0 m | no, last 8 s before | on foot, 63 s after he got out |
| 1 | `run` 208 | road `river`, 1638 m along (-37, -261) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 4.2 m | yes | on foot, 112 s after he got out |
| 1 | `run` 404 | road `river`, 945 m along (346, 132) | rider, lance (`hunt`, the engine's hunters) 27 | rider, lance (`hunt`, the engine's hunters), 2.3 m | no, last 10 s before | on foot, 156 s after he got out |
| 1 | `bed` 9 | at the wagon wall (-1124, 6) | spearman, spear (`camp/watch`) 25; spearman, spear (`wall`) 20 + 12 | spearman, spear (`wall`), 2.8 m | no, last 3 s before | on foot, 240 s after he got out |
| 1 | `bed` 26 | at the wagon wall (-1134, -9) | spearman, spear (`wagons/street`) 25 + 7 | spearman, spear (`wagons/street`), 2.3 m | no, last 2 s before | on foot, 257 s after he got out |
| 1 | `bed` 86 | at the wagon wall (-1125, 12) | crossbowman, bolt (`camp/watch`) 25 | crossbowman, bolt (`camp/watch`), 18.3 m | yes | on foot |
| 2 | `run` 33 | road `river`, 590 m along (121, 380) | rider, lance (`hunt`, the engine's hunters) 34 | rider, lance (`hunt`, the engine's hunters), 2.9 m | yes | driving, 0 km/h |
| 2 | `run` 107 | road `river`, 591 m along (121, 372) | rider, lance (`hunt`, the engine's hunters) 12 | rider, lance (`hunt`, the engine's hunters), 1.9 m | no, last 2 s before | on foot, 74 s after he went down in his car |
| 2 | `run` 299 | road `river`, 1245 m along (317, -101) | rider, lance (`hunt`, the engine's hunters) 40 + 40 + 20 | rider, lance (`hunt`, the engine's hunters), 2.1 m | yes | on foot, 164 s after he got out |
| 2 | `run` 385 | road `river`, 1639 m along (-38, -261) | spearman, spear (`street`) 25 + 4 | spearman, spear (`street`), 2.5 m | yes | on foot, 28 s after he got out |
| 2 | `run` 413 | road `river`, 1639 m along (-38, -261) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 1.1 m | no, last 4 s before | on foot, 56 s after he got out |
| 2 | `ride` 38 | road `round`, 432 m along (-1248, 71) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 1.1 m | no, never | driving, 34 km/h |
| 2 | `gold` 18 | road `round`, 461 m along (-1247, 99) | rider, lance (`camp/meet`) 40 + 25 | rider, lance (`camp/meet`), 1.1 m | yes | on foot, 32 s after he went down in his car |
| 3 | `run` 280 | road `river`, 1639 m along (-39, -261) | rider, lance (`hunt`, the engine's hunters) 40 + 6 | rider, lance (`hunt`, the engine's hunters), 1.9 m | yes | on foot, 192 s after he got out |
| 3 | `run` 314 | road `river`, 1638 m along (-37, -261) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.7 m | yes | on foot, 226 s after he got out |
| 3 | `run` 469 | road `river`, 1789 m along (-181, -231) | rider, lance (`hunt`, the engine's hunters) 4 | rider, lance (`hunt`, the engine's hunters), 1.6 m | yes | on foot, 84 s after he got out |
| 3 | `run` 594 | road `river`, 1796 m along (-189, -232) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 4.0 m | yes | on foot, 209 s after he got out |
| 3 | `run` 832 | road `river`, 2420 m along (-732, -191) | crossbowman, bolt (`street`) 34 + 10 | crossbowman, bolt (`street`), 9.7 m | yes | on foot, 21 s after he got out |
| 3 | `wagons` 21 | at the wagon wall (-1104, 12) | crossbowmen on the wagon wall, volley 14 + 9 | crossbowmen on the wagon wall, volley, 6.1 m | yes | on foot, 12 s after he got out |
| 3 | `wagons` 43 | at the wagon wall (-1114, 4) | crossbowmen on the wagon wall, volley 14; crossbowman, bolt (`camp/watch`) 24; rider, lance (`hunt`, the engine's hunters) 40; sergeant, blow (`run/street`) 22 | sergeant, blow (`run/street`), 1.8 m | yes | on foot, 34 s after he got out |
| 4 | `chase` 176 | road `river`, 307 m along (-26, 524) | rider, lance (`hunt`, the engine's hunters) 40 + 40 + 8 | rider, lance (`hunt`, the engine's hunters), 3.9 m | yes | on foot |
| 4 | `chase` 204 | road `river`, 304 m along (-30, 525) | rider, lance (`hunt`, the engine's hunters) 40 + 5 + 12 | rider, lance (`hunt`, the engine's hunters), 2.6 m | yes | on foot |
| 4 | `run` 264 | road `river`, 2341 m along (-676, -246) | rider, lance (`hunt`, the engine's hunters) 32 | rider, lance (`hunt`, the engine's hunters), 1.9 m | yes | on foot, 167 s after he got out |
| 4 | `run` 307 | road `river`, 2421 m along (-733, -190) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 4.0 m | only 0.2 s before | on foot, 209 s after he got out |
| 4 | `run` 432 | road `river`, 2225 m along, 26 m beside it (-586, -298) | rider, lance (`hunt`, the engine's hunters) 32 | rider, lance (`hunt`, the engine's hunters), 3.8 m | only 0.4 s before | on foot, 82 s after he got out |
| 4 | `run` 462 | road `river`, 2277 m along, 14 m beside it (-632, -287) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 2.8 m | yes | on foot, 113 s after he got out |
| 4 | `wagons` 12 | road `hill`, 1679 m along (-1064, 8) | rider, lance (`hunt`, the engine's hunters) 32 | rider, lance (`hunt`, the engine's hunters), 3.4 m | no, last 7 s before | driving, 4 km/h |
| 4 | `wagons` 20 | road `hill`, 1677 m along (-1062, 10) | rider, lance (`hunt`, the engine's hunters) 32 + 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.6 m | no, last 5 s before | on foot, 8 s after he went down in his car, up again by himself for 6 s |
| 5 | `run` 210 | road `river`, 2076 m along (-447, -324) | rider, lance (`hunt`, the engine's hunters) 20 | rider, lance (`hunt`, the engine's hunters), 3.0 m | yes | on foot, 42 s after his car broke |
| 5 | `run` 242 | road `river`, 2057 m along (-429, -320) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 1.9 m | yes | on foot, 74 s after his car broke |
| 5 | `run` 376 | road `river`, 2469 m along (-764, -152) | rider, lance (`hunt`, the engine's hunters) 20 | rider, lance (`hunt`, the engine's hunters), 2.6 m | yes | on foot, 106 s after he got out |
| 5 | `wagons` 45 | road `hill`, 1676 m along (-1063, 8) | rider, lance (`pack`) 40; rider, lance (`hunt`, the engine's hunters) 5; spearman, spear (`run/street`) 12 | spearman, spear (`run/street`), 2.0 m | yes | on foot, 2 s after his car broke |
| 6 | `chase` 239 | road `river`, 367 m along, 28 m beside it (-46, 482) | rider, lance (`hunt`, the engine's hunters) 40 + 1 | rider, lance (`hunt`, the engine's hunters), 4.0 m | yes | on foot |
| 6 | `run` 162 | road `river`, 1454 m along (120, -169) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 1.4 m | only 0.1 s before | driving, 8 km/h |
| 6 | `run` 233 | road `river`, 1638 m along (-38, -259) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.2 m | yes | on foot, 16 s after he got out |
| 6 | `run` 249 | road `river`, 1639 m along (-40, -262) | rider, lance (`hunt`, the engine's hunters) 40 + 5 + 12 | rider, lance (`hunt`, the engine's hunters), 3.8 m | yes | on foot, 33 s after he got out, up again by himself for 14 s |
| 6 | `wagons` 27 | at the wagon wall (-1102, 20) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 4 | crossbowmen on the wagon wall, volley, 23.0 m | no, last 2 s before | on foot, 24 s after he got out |
| 6 | `wagons` 41 | at the wagon wall (-1114, 22) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 1 | crossbowmen on the wagon wall, volley, 11.1 m | no, last 7 s before | on foot, 38 s after he got out, up again by himself for 12 s |
| 7 | `run` 316 | road `river`, 2417 m along (-731, -193) | rider, lance (`hunt`, the engine's hunters) 20 | rider, lance (`hunt`, the engine's hunters), 2.0 m | yes | on foot, 154 s after he got out |
| 7 | `wagons` 11 | road `hill`, 1679 m along (-1064, 9) | spearman, spear (`street`) 17 | spearman, spear (`street`), 1.2 m | no, last 2 s before | driving, 0 km/h |
| 7 | `wagons` 43 | at the wagon wall (-1115, 16) | sergeant, blow (`run/street`) 23 + 23; crossbowman, bolt (`wall`) 22; levy, blow (`run/street`) 17; sergeant, pressed (`run/street`) 3 + 3; crossbowmen on the wagon wall, volley 9 | crossbowmen on the wagon wall, volley, 11.1 m | no, last 19 s before | on foot, 32 s after he went down in his car |
| 7 | `wagons` 201 | at the wagon wall (-1114, 5) | crossbowman, bolt (`wall/top`) 18 | crossbowman, bolt (`wall/top`), 23.9 m | only 0.4 s before | on foot, 135 s after he got out |
| 8 | `run` 133 | road `river`, 1396 m along (174, -150) | rider, lance (`hunt`, the engine's hunters) 13 | rider, lance (`hunt`, the engine's hunters), 1.4 m | no, last 41 s before | on foot, 58 s after he got out |
| 8 | `run` 215 | road `river`, 1638 m along (-38, -259) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.4 m | yes | on foot, 140 s after he got out |
| 8 | `run` 318 | road `river`, 1190 m along (358, -62) | rider, lance (`hunt`, the engine's hunters) 40 + 32 | rider, lance (`hunt`, the engine's hunters), 2.3 m | yes | on foot, 76 s after he got out |
| 8 | `run` 358 | road `river`, 1192 m along (358, -65) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 2.2 m | no, last 15 s before | on foot, 116 s after he got out |
| 8 | `run` 554 | road `river`, 1774 m along (-167, -229) | rider, lance (`hunt`, the engine's hunters) 30 | rider, lance (`hunt`, the engine's hunters), 3.7 m | yes | on foot, 76 s after his car broke |
| 8 | `run` 603 | road `river`, 1775 m along (-168, -230) | rider, lance (`hunt`, the engine's hunters) 12 | rider, lance (`hunt`, the engine's hunters), 2.6 m | no, last 2 s before | on foot, 125 s after his car broke |
| 8 | `run` 747 | road `river`, 2385 m along, 25 m beside it (-688, -202) | rider, lance (`hunt`, the engine's hunters) 32 | rider, lance (`hunt`, the engine's hunters), 2.3 m | yes | on foot, 78 s after he got out |
| 8 | `run` 763 | road `river`, 2381 m along, 24 m beside it (-686, -207) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 1.8 m | yes | on foot, 94 s after he got out, up again by himself for 14 s |
