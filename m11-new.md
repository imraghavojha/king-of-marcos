# Mission 11 after the repair for playing alone

c6c73111 of `cloud/try-11-12`, clean checkout, `setup.sh --no-check`. The before is b588af37. Nothing was repaired.

## In short
- **Tests:** 66 of 67 pass. One in `wagons-11` fails, and it passes without the repair.
- **As asked: alone 2.6 downs in ten minutes** (4.0 before, goal 1 to 2.5), **with four 0.8** (goal 2 to 4.5). All games finished. `run` lasts 7:34 alone and 6:40 with four, not 3 to 4 minutes.
- **But in all of these games the lab skips the chase:** it steps into the truck in the second it is stolen. **With a chase it is 3.3 alone (5.1 before), and two of eight games do not finish in 20 minutes** (section 4). There `hunt`, the riders of the engine, are again the largest cause in `run`: 11 of 17 downs.
- The lab does not play it like a person: it runs the chase on foot, and gets out of the car when Mrs. Ybarra is taken, so it is probably harder for it.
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
- **`run` is about twice as long as it should be, before and now.** No game is inside of 3 to 4 minutes. **But a part of that is the lab:** in all twenty games there is no chase. Since 40a6aa55 its player gets into a car the marker stands on, and 0.4 s (seed 4, tick by tick) after the thieves have started the truck nobody sits at its wheel, the game offers "drive", and he takes it. `chase` is done one tick later, and `run` begins at the Square with the whole drive still ahead. Before that change of the lab the chase took over a minute. A person who presses the key in that second can do the same, so this is a hole in the mission as well (`crew.ts`, `theft()`: `car.held` ends when they drive off). Section 4 has the same games with a chase.
- Not in the bar, but in the table: the lab had to put the players further in 5 of 8, 10 times alone.

### By act and cause
The cause is whoever took the most health in the ten seconds before. `hunt` are the riders of the engine for whoever is outside of all regions.

| act and cause | before, alone | new, alone | new, four |
|---|---|---|---|
| **`run`, all** | **7** | **11** | **6** |
| `run`: rider, lance (`hunt`, the engine's hunters) | 4 | 4 | 5 |
| `run`: rider, lance (`pack`) | - | 4 | - |
| `run`: crossbowman, bolt (`street`) | - | 1 | - |
| `run`: levy, blow (`street`) | 1 | - | - |
| `run`: rider, lance (`director: horn/kill`) | - | 1 | - |
| `run`: crossbowman, bolt (`director: corner/burn`) | 1 | - | - |
| `run`: crossbowman, bolt (`director: boars/burn`) | - | - | 1 |
| `run`: sergeant, blow (`street`) | - | 1 | - |
| `run`: crossbowman, bolt (`director: mob/kill`) | 1 | - | - |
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

## 4. The same with a chase
The same eight games alone, but the lab's player does not step into the truck in the second it is stolen: in a scratch copy the rule of 40a6aa55 (`meant`, `tools/lab/players.ts:437`) was switched off in `load` and `chase`, and only there. Both commits were played like that. I was not asked for these games; they belong here because the numbers of section 2 rest on the skipped chase.

| | goal | before (b588af37), with a chase | new, with a chase | new, chase skipped (section 2) |
|---|---|---|---|---|
| downs in ten minutes | 1 to 2.5 | 5.1 | **3.3** | 2.6 |
| downs | | 57 | 41 | 26 |
| of these by `hunt` | | 16 | 16 | 5 |
| length of `chase`, mean and range | | 1:18, 1:04 to 1:31 | 3:58, 1:44 to 7:54 | none |
| `chase`: wheel / bed / foot / ground | | 0 / 0 / 100 / 0 % | 0 / 0 / 100 / 0 % | none |
| length of `run`, mean and range | 3 to 4 min | 6:59, 5:16 to 8:50 | **7:10**, 3:31 to 10:37 | 7:34, 5:23 to 9:38 |
| `run`: wheel / bed / foot / ground | | 32 / 0 / 67 / 1 % | 48 / 0 / 51 / 1 % | 64 / 0 / 35 / 1 % |
| finished in 20 minutes | | 7 of 8 | **6 of 8** | 8 of 8 |
| helped by the lab | | 5 of 8, 5 times | 7 of 8, 17 times | 5 of 8, 10 times |
| restarts | | 16 | 14 | 6 |
| saw the last blow coming | | 24 of 57 | 26 of 41 | 10 of 26 |

**The repair helps here too, but not enough.** `gold` costs nothing any more (12 before), and the man on the bed of his own car 2 downs in `run` instead of 9. What stays is `hunt`, the riders of the engine: 11 of the 17 downs in `run` and all three in `chase`. He counts as outside for 3403 of 3436 seconds of `run`. `alone.ts` stops the director when he is on foot, but the engine calls `hunt()` (`src/sim/director.ts:547`) by itself, and it does not ask `director.enabled`. The wagons have more downs with a chase than before the repair, 20 instead of 16. Seed 4 is still in `wagons` after 20 minutes, seed 6 in `ride`.

**The chase has become three times as long,** 3:58 instead of 1:18. That number is the lab's and not a person's: he runs after the truck on foot from the first to the last second, before the repair as well. He only goes for a car when the goal is more than 60 m away, and the marker on the street is, in `run` at least, nearly always within about 40 m of him. So he waits until the truck stalls. The likely reason for the three times is `flight()` in `crew.ts`: the truck now stalls after 30 s without anybody driving after it, instead of 12 s. I did not try that out by itself.

**The 32 m again, with a chase** (seeds 1 to 4, tick by tick): 2 of 1239 seconds on foot in `run`. Here a rider has Mrs. Ybarra for 563 of them and she stands on the road for 673.

**So neither set is a person:** in section 2 he skips the chase, here he runs it on foot. A lab player who takes a car for the chase, and who stays at the wheel when Mrs. Ybarra is taken, would tell more about the bar than any further change of the mission. That is a repair of the lab, and I have not made it.

| seed | length | downs | in ten min | `run` | wheel | bed | foot | ground | finished | helped | restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 17:30 | 6 | 3.4 | 9:33 | 24 % | 4 % | 71 % | 1 % | yes | 3 | 2 |
| 2 | 15:15 | 7 | 4.6 | 7:50 | 25 % | 5 % | 69 % | 2 % | yes | 1 | 3 |
| 3 | 16:06 | 2 | 1.2 | 7:43 | 35 % | 4 % | 60 % | 0 % | yes | 3 | - |
| 4 | 20:00 | 6 | 3.0 | 10:37 | 23 % | 0 % | 76 % | 1 % | NO, in wagons | 1 | 3 |
| 5 | 10:30 | 4 | 3.8 | 4:56 | 44 % | 7 % | 49 % | 1 % | yes | - | - |
| 6 | 20:00 | 9 | 4.5 | 7:42 | 24 % | 2 % | 73 % | 2 % | NO, in ride | 3 | 3 |
| 7 | 12:45 | 4 | 3.1 | 5:24 | 31 % | 5 % | 62 % | 1 % | yes | 2 | 2 |
| 8 | 14:03 | 3 | 2.1 | 3:31 | 23 % | 5 % | 71 % | 1 % | yes | 4 | 1 |

| act and cause | before | new |
|---|---|---|
| `chase`: rider, lance (`hunt`, the engine's hunters) | - | 3 |
| `chase`: crossbowman, bolt (`chase/street`) | 1 | - |
| `run`: rider, lance (`hunt`, the engine's hunters) | 13 | 11 |
| `run`: man on the bed of his own car (`pack`), blow | 9 | 2 |
| `run`: rider, lance (`pack`) | 1 | 2 |
| `run`: spearman, spear (`street`) | 1 | 1 |
| `run`: dog, bite (`street`) | - | 1 |
| `wagons`: crossbowmen on the wagon wall, volley | 9 | 6 |
| `wagons`: crossbowman, bolt (`street`) | 3 | 4 |
| `wagons`: crossbowman, bolt (`wall/top`) | 1 | 2 |
| `wagons`: rider, lance (`hunt`, the engine's hunters) | - | 2 |
| `wagons`: crossbowman, bolt (`wall`) | 1 | 1 |
| `wagons`: spearman, spear (`wagons/street`) | 2 | - |
| `wagons`: spearman, spear (`wall`) | - | 1 |
| `wagons`: spearman, spear (`street`) | - | 1 |
| `wagons`: levy, blow (`run/street`) | - | 1 |
| `wagons`: manAtArms, arrow (`director: boars/kill`) | - | 1 |
| `wagons`: spearman, spear (`run/street`) | - | 1 |
| `bed`: spearman, spear (`wagons/street`) | 2 | - |
| `bed`: crossbowman, bolt (`camp/watch`) | 1 | - |
| `bed`: manAtArms, blow (`run/street`) | 1 | - |
| `bed`: crossbowman, bolt (`wall`) | - | 1 |
| `gold`: man on the bed of his own car (`pack`), blow | 5 | - |
| `gold`: rider, lance (`camp/meet`) | 3 | - |
| `gold`: rider, lance (`hunt`, the engine's hunters) | 3 | - |
| `gold`: rider, lance (`pack`) | 1 | - |

### Every down, new, alone, with a chase
| seed | act, second | place (x, z) | by what, health taken in the ten seconds before | last blow | saw it coming | he was |
|---|---|---|---|---|---|---|
| 1 | `run` 159 | road `river`, 1559 m along, 15 m beside it (36, -221) | dog, bite (`street`) 1 | dog, bite (`street`), 1.0 m | no, last 8 s before | on foot, 63 s after he got out |
| 1 | `run` 237 | road `river`, 2040 m along (-412, -318) | man on the bed of his own car (`pack`), blow 7; rider, lance (`hunt`, the engine's hunters) 29 | rider, lance (`hunt`, the engine's hunters), 2.7 m | yes | on foot, 6 s after he got out |
| 1 | `run` 331 | road `river`, 2421 m along (-733, -191) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.9 m | yes | on foot, 4 s after he got out |
| 1 | `run` 539 | road `river`, 2421 m along (-733, -189) | rider, lance (`hunt`, the engine's hunters) 40 + 5 + 40 + 5 + 10 | rider, lance (`hunt`, the engine's hunters), 1.0 m | yes | on foot, 18 s after he got out |
| 1 | `wagons` 51 | at the wagon wall (-1113, -1) | levy, blow (`run/street`) 17 + 17; dog, bite (`street`) 12 + 11 | dog, bite (`street`), 1.2 m | yes | on foot, 26 s after he got out |
| 1 | `wagons` 75 | at the wagon wall (-1113, 0) | crossbowmen on the wagon wall, volley 14 + 14; rider, lance (`hunt`, the engine's hunters) 17; spearman, spear (`wall`) 25 + 10; crossbowman, bolt (`wall/top`) 20 | spearman, spear (`wall`), 3.4 m | yes | on foot, 51 s after he got out |
| 2 | `run` 33 | road `river`, 590 m along (121, 380) | rider, lance (`hunt`, the engine's hunters) 34 | rider, lance (`hunt`, the engine's hunters), 2.9 m | yes | driving, 0 km/h |
| 2 | `run` 107 | road `river`, 591 m along (121, 372) | rider, lance (`hunt`, the engine's hunters) 12 | rider, lance (`hunt`, the engine's hunters), 1.9 m | no, last 2 s before | on foot, 74 s after he went down in his car |
| 2 | `wagons` 7 | road `hill`, 1679 m along (-1064, 9) | crossbowman, bolt (`street`) 34 + 10 | crossbowman, bolt (`street`), 13.4 m | no, last 7 s before | driving, 0 km/h |
| 2 | `wagons` 28 | road `hill`, 1679 m along (-1064, 9) | crossbowman, bolt (`street`) 34 + 23 | crossbowman, bolt (`street`), 4.1 m | no, last 3 s before | driving, 0 km/h |
| 2 | `wagons` 49 | at the wagon wall (-1086, 17) | crossbowman, bolt (`street`) 34 + 34 + 32 | crossbowman, bolt (`street`), 24.1 m | no, never | on foot, 2 s after he got out |
| 2 | `wagons` 55 | at the wagon wall (-1087, 17) | crossbowman, bolt (`street`) 32 + 34; spearman, spear (`run/street`) 11; sergeant, blow (`run/street`) 12 | sergeant, blow (`run/street`), 2.0 m | yes | on foot, 8 s after he got out, up again by himself for 4 s |
| 2 | `wagons` 212 | at the wagon wall (-1121, 9) | manAtArms, arrow (`director: boars/kill`) 17 + 17; crossbowman, bolt (`director: boars/kill`) 21 | crossbowman, bolt (`director: boars/kill`), 17.5 m | only 0.0 s before | on foot, 139 s after he got out |
| 3 | `run` 207 | road `river`, 1961 m along (-340, -287) | rider, lance (`hunt`, the engine's hunters) 6 | rider, lance (`hunt`, the engine's hunters), 2.2 m | only 0.4 s before | on foot, 112 s after he got out |
| 3 | `run` 419 | road `river`, 2418 m along (-730, -192) | spearman, spear (`street`) 23 | spearman, spear (`street`), 3.0 m | yes | driving, 0 km/h |
| 4 | `chase` 176 | road `river`, 307 m along (-26, 524) | rider, lance (`hunt`, the engine's hunters) 40 + 40 + 8 | rider, lance (`hunt`, the engine's hunters), 3.9 m | yes | on foot |
| 4 | `chase` 204 | road `river`, 304 m along (-30, 525) | rider, lance (`hunt`, the engine's hunters) 40 + 5 + 12 | rider, lance (`hunt`, the engine's hunters), 2.6 m | yes | on foot |
| 4 | `run` 264 | road `river`, 2341 m along (-676, -246) | rider, lance (`hunt`, the engine's hunters) 32 | rider, lance (`hunt`, the engine's hunters), 1.9 m | yes | on foot, 167 s after he got out |
| 4 | `run` 349 | road `hill`, 1629 m along (-1023, -18) | man on the bed of his own car (`pack`), blow 7 + 7 + 3 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 58 km/h |
| 4 | `run` 463 | road `river`, 2200 m along, 12 m beside it (-567, -318) | rider, lance (`hunt`, the engine's hunters) 32 | rider, lance (`hunt`, the engine's hunters), 2.8 m | yes | on foot, 71 s after he got out |
| 4 | `run` 526 | road `river`, 2348 m along, 26 m beside it (-666, -230) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 1.7 m | no, last 37 s before | on foot, 134 s after he got out |
| 5 | `run` 210 | road `river`, 2076 m along (-447, -324) | rider, lance (`hunt`, the engine's hunters) 20 | rider, lance (`hunt`, the engine's hunters), 3.0 m | yes | on foot, 42 s after his car broke |
| 5 | `run` 265 | road `river`, 2476 m along (-773, -154) | man on the bed of his own car (`pack`), blow 7 + 7; rider, lance (`pack`) 29 | rider, lance (`pack`), 3.4 m | yes | on foot, 5 s after he got out |
| 5 | `wagons` 48 | at the wagon wall (-1110, 10) | crossbowmen on the wagon wall, volley 3 | crossbowmen on the wagon wall, volley, 11.4 m | yes | on foot, 20 s after his car broke |
| 5 | `bed` 14 | at the wagon wall (-1129, -1) | crossbowman, bolt (`wall`) 34; crossbowman, crossbow (`wall/top`) 1; spearman, spear (`wagons/street`) 8 | spearman, spear (`wagons/street`), 2.8 m | no, last 2 s before | on foot, 50 s after his car broke |
| 6 | `chase` 239 | road `river`, 367 m along, 28 m beside it (-46, 482) | rider, lance (`hunt`, the engine's hunters) 40 + 1 | rider, lance (`hunt`, the engine's hunters), 4.0 m | yes | on foot |
| 6 | `run` 162 | road `river`, 1638 m along (-38, -258) | rider, lance (`pack`) 40 + 17 | rider, lance (`pack`), 2.9 m | yes | on foot, 1 s after he got out |
| 6 | `run` 205 | road `river`, 2012 m along (-387, -306) | man on the bed of his own car (`pack`), blow 7 + 7 + 3 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 57 km/h |
| 6 | `run` 363 | road `river`, 2073 m along (-443, -337) | rider, lance (`hunt`, the engine's hunters) 40 + 4 | rider, lance (`hunt`, the engine's hunters), 0.6 m | yes | on foot, 102 s after he got out |
| 6 | `wagons` 43 | at the wagon wall (-1086, 17) | rider, lance (`hunt`, the engine's hunters) 22 | rider, lance (`hunt`, the engine's hunters), 3.3 m | yes | on foot, 8 s after he got out |
| 6 | `wagons` 64 | at the wagon wall (-1112, -2) | spearman, spear (`run/street`) 25; levy, blow (`run/street`) 17; rider, lance (`hunt`, the engine's hunters) 15 | rider, lance (`hunt`, the engine's hunters), 0.9 m | yes | on foot, 29 s after he got out |
| 6 | `wagons` 106 | at the wagon wall (-1103, 24) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 14 + 2 | crossbowmen on the wagon wall, volley, 22.3 m | no, last 3 s before | on foot, 23 s after he got out |
| 6 | `wagons` 118 | at the wagon wall (-1109, 21) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 1 | crossbowmen on the wagon wall, volley, 20.2 m | yes | on foot, 34 s after he got out, up again by himself for 10 s |
| 6 | `wagons` 160 | at the wagon wall (-1109, 13) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 14 + 14 + 14 + 2 | crossbowmen on the wagon wall, volley, 13.6 m | no, last 23 s before | on foot, 23 s after he got out |
| 7 | `wagons` 30 | at the wagon wall (-1112, 2) | crossbowman, bolt (`wall`) 24; levy, blow (`run/street`) 17; crossbowman, bolt (`wall/top`) 34; spearman, spear (`run/street`) 11; levy, pressed (`street`) 3; spearman, spear (`street`) 11 | spearman, spear (`street`), 2.9 m | no, last 31 s before | on foot, 22 s after he got out |
| 7 | `wagons` 45 | at the wagon wall (-1113, -1) | sergeant, pressed (`run/street`) 3 + 3; spearman, spear (`street`) 11 | spearman, spear (`street`), 1.7 m | yes | on foot, 37 s after he got out, up again by himself for 13 s |
| 7 | `wagons` 83 | at the wagon wall (-1114, 11) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 14 + 2 | crossbowmen on the wagon wall, volley, 11.2 m | no, last 23 s before | on foot, 23 s after he got out |
| 7 | `wagons` 111 | at the wagon wall (-1112, 20) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 2 | crossbowmen on the wagon wall, volley, 22.4 m | yes | on foot, 51 s after he got out |
| 8 | `wagons` 29 | at the wagon wall (-1112, 2) | rider, lance (`hunt`, the engine's hunters) 40 + 13 | rider, lance (`hunt`, the engine's hunters), 1.0 m | yes | on foot, 26 s after he got out |
| 8 | `wagons` 102 | road `round`, 2 m along (-1081, 28) | spearman, spear (`wall`) 25; crossbowman, bolt (`wall/top`) 34; crossbowman, bolt (`wall`) 27 | crossbowman, bolt (`wall`), 7.6 m | yes | on foot, 99 s after he got out |
| 8 | `wagons` 108 | at the wagon wall (-1084, 29) | crossbowman, bolt (`wall`) 27 + 28; levy, blow (`street`) 17; spearman, pressed (`camp/watch`) 3; spearman, spear (`wall`) 9 | spearman, spear (`wall`), 2.7 m | yes | on foot, 105 s after he got out, up again by himself for 4 s |

### Every game, before, alone, with a chase
| seed | length | downs | in ten min | `run` | wheel | bed | foot | ground | finished | helped | restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 11:11 | 6 | 5.4 | 5:16 | 12 % | 6 % | 80 % | 2 % | yes | - | 2 |
| 2 | 12:27 | 5 | 4.0 | 5:59 | 35 % | 6 % | 58 % | 1 % | yes | 1 | 2 |
| 3 | 15:08 | 9 | 5.9 | 8:50 | 19 % | 5 % | 75 % | 2 % | yes | 1 | 3 |
| 4 | 14:15 | 9 | 6.3 | 7:10 | 27 % | 5 % | 66 % | 2 % | yes | 1 | 2 |
| 5 | 13:07 | 5 | 3.8 | 7:48 | 22 % | 5 % | 72 % | 1 % | yes | - | - |
| 6 | 12:07 | 6 | 5.0 | 7:32 | 23 % | 6 % | 70 % | 2 % | yes | - | 1 |
| 7 | 20:00 | 13 | 6.5 | 7:04 | 17 % | 3 % | 77 % | 2 % | NO, in gold | 1 | 5 |
| 8 | 13:32 | 4 | 3.0 | 6:13 | 29 % | 5 % | 65 % | 1 % | yes | 1 | 1 |

### Every down, before, alone, with a chase
| seed | act, second | place (x, z) | by what, health taken in the ten seconds before | last blow | saw it coming | he was |
|---|---|---|---|---|---|---|
| 1 | `run` 176 | road `river`, 1166 m along, 22 m beside it (364, -32) | rider, lance (`hunt`, the engine's hunters) 30 | rider, lance (`hunt`, the engine's hunters), 2.1 m | yes | on foot, 123 s after he got out |
| 1 | `run` 308 | road `river`, 1568 m along, 16 m beside it (30, -228) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 2.3 m | yes | on foot, 254 s after he got out |
| 1 | `run` 313 | road `river`, 1566 m along, 17 m beside it (33, -228) | rider, lance (`hunt`, the engine's hunters) 17 + 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.0 m | no, last 2 s before | on foot, 260 s after he got out, up again by himself for 4 s |
| 1 | `bed` 6 | at the wagon wall (-1127, 10) | spearman, spear (`wagons/street`) 2 | spearman, spear (`wagons/street`), 2.4 m | no, last 4 s before | on foot |
| 1 | `bed` 39 | at the wagon wall (-1137, 7) | crossbowman, bolt (`camp/watch`) 23 | crossbowman, bolt (`camp/watch`), 10.3 m | yes | on foot |
| 1 | `gold` 24 | road `out`, 592 m along (-1488, -160) | man on the bed of his own car (`pack`), blow 7 + 5 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 57 km/h |
| 2 | `run` 301 | road `river`, 2460 m along (-759, -162) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 1 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 58 km/h |
| 2 | `wagons` 27 | at the wagon wall (-1104, 14) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 1 | crossbowmen on the wagon wall, volley, 8.2 m | no, last 3 s before | on foot, 14 s after he got out |
| 2 | `wagons` 48 | at the wagon wall (-1110, 11) | levy, blow (`run/street`) 17 + 13; crossbowmen on the wagon wall, volley 14 + 14 + 14; spearman, spear (`wall`) 25; levy, pressed (`camp`) 3 | levy, blow (`run/street`), 0.9 m | yes | on foot, 35 s after he got out |
| 2 | `wagons` 154 | at the wagon wall (-1119, 6) | spearman, pressed (`wagons/street`) 3; spearman, spear (`wagons/street`) 25; sergeant, blow (`wagons/street`) 23; spearman, spear (`camp/watch`) 9 | spearman, spear (`camp/watch`), 3.3 m | yes | on foot, 84 s after his car broke |
| 2 | `wagons` 158 | at the wagon wall (-1118, 5) | spearman, spear (`wagons/street`) 25 + 25; sergeant, blow (`wagons/street`) 23 + 20; spearman, spear (`camp/watch`) 9 + 12 | spearman, spear (`camp/watch`), 3.4 m | yes | on foot, 88 s after his car broke, up again by himself for 3 s |
| 3 | `run` 196 | road `river`, 1402 m along (170, -156) | rider, lance (`hunt`, the engine's hunters) 7 | rider, lance (`hunt`, the engine's hunters), 1.5 m | yes | on foot, 3 s after he got out |
| 3 | `run` 239 | road `river`, 1755 m along (-149, -227) | man on the bed of his own car (`pack`), blow 7 + 7 + 3 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 57 km/h |
| 3 | `run` 300 | road `river`, 2220 m along (-589, -323) | rider, lance (`pack`) 22 | rider, lance (`pack`), 4.0 m | yes | on foot, 10 s after he got out |
| 3 | `run` 448 | road `river`, 2132 m along (-503, -335) | rider, lance (`hunt`, the engine's hunters) 40 + 32 | rider, lance (`hunt`, the engine's hunters), 2.4 m | no, last 4 s before | on foot, 128 s after he got out |
| 3 | `run` 528 | road `river`, 2558 m along (-845, -114) | man on the bed of his own car (`pack`), blow 7 + 7 + 3 | man on the bed of his own car (`pack`), blow, 2.2 m | no, last 10 s before | driving, 58 km/h |
| 3 | `wagons` 25 | at the wagon wall (-1102, 16) | crossbowmen on the wagon wall, volley 14 + 14; crossbowman, bolt (`wall/top`) 34; crossbowman, bolt (`wall`) 10 | crossbowman, bolt (`wall`), 27.7 m | no, never | on foot |
| 3 | `wagons` 44 | at the wagon wall (-1104, 21) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 1 | crossbowmen on the wagon wall, volley, 27.9 m | yes | on foot |
| 3 | `wagons` 70 | at the wagon wall (-1106, 14) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14; crossbowman, bolt (`wall/top`) 16 | crossbowman, bolt (`wall/top`), 13.2 m | no, last 6 s before | on foot |
| 3 | `gold` 22 | road `out`, 555 m along (-1465, -130) | man on the bed of his own car (`pack`), blow 2 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 57 km/h |
| 4 | `chase` 89 | road `river`, 203 m along (-129, 544) | crossbowman, bolt (`chase/street`) 34 + 3 | crossbowman, bolt (`chase/street`), 27.7 m | no, never | on foot |
| 4 | `run` 198 | road `river`, 1320 m along (248, -129) | rider, lance (`hunt`, the engine's hunters) 20 | rider, lance (`hunt`, the engine's hunters), 1.7 m | yes | on foot, 144 s after he got out |
| 4 | `run` 245 | road `river`, 1664 m along (-64, -247) | man on the bed of his own car (`pack`), blow 7 + 7 + 3 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 57 km/h |
| 4 | `run` 387 | road `river`, 2513 m along (-804, -135) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 1 | man on the bed of his own car (`pack`), blow, 2.2 m | no, last 12 s before | driving, 58 km/h |
| 4 | `wagons` 11 | road `hill`, 1679 m along (-1064, 9) | crossbowman, bolt (`street`) 34; rider, lance (`hunt`, the engine's hunters) 23 | rider, lance (`hunt`, the engine's hunters), 2.4 m | yes | driving, 0 km/h |
| 4 | `wagons` 37 | at the wagon wall (-1111, 8) | crossbowmen on the wagon wall, volley 14 + 9 | crossbowmen on the wagon wall, volley, 11.1 m | yes | on foot, 26 s after he went down in his car |
| 4 | `wagons` 72 | at the wagon wall (-1087, 18) | crossbowman, bolt (`street`) 34 + 32 | crossbowman, bolt (`street`), 17.2 m | yes | on foot, 24 s after he got out |
| 4 | `wagons` 108 | at the wagon wall (-1105, 13) | crossbowmen on the wagon wall, volley 14 + 9 | crossbowmen on the wagon wall, volley, 17.6 m | yes | on foot, 61 s after he got out |
| 4 | `wagons` 186 | at the wagon wall (-1112, 8) | crossbowmen on the wagon wall, volley 14 + 12 | crossbowmen on the wagon wall, volley, 10.1 m | yes | on foot, 44 s after his car broke |
| 5 | `run` 247 | road `river`, 1454 m along (119, -168) | rider, lance (`hunt`, the engine's hunters) 9 | rider, lance (`hunt`, the engine's hunters), 0.8 m | yes | driving, 0 km/h |
| 5 | `run` 304 | road `river`, 1828 m along (-220, -234) | man on the bed of his own car (`pack`), blow 7 + 7 + 3 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 58 km/h |
| 5 | `run` 434 | road `river`, 2608 m along (-892, -103) | rider, lance (`hunt`, the engine's hunters) 22 | rider, lance (`hunt`, the engine's hunters), 3.5 m | no, never | driving, 1 km/h |
| 5 | `wagons` 25 | at the wagon wall (-1115, 11) | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14; spearman, spear (`run/street`) 17 + 15; dog, bite (`street`) 12 | spearman, spear (`run/street`), 2.7 m | yes | on foot, 22 s after he got out |
| 5 | `gold` 13 | road `out`, 407 m along (-1374, -15) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 2.6 m | no, last 18 s before | driving, 58 km/h |
| 6 | `run` 246 | road `river`, 1365 m along (204, -143) | rider, lance (`hunt`, the engine's hunters) 40 + 8 | rider, lance (`hunt`, the engine's hunters), 1.6 m | no, last 2 s before | on foot, 6 s after he got out |
| 6 | `run` 370 | road `river`, 2012 m along (-386, -310) | rider, lance (`hunt`, the engine's hunters) 22 | rider, lance (`hunt`, the engine's hunters), 3.6 m | yes | on foot, 63 s after he got out |
| 6 | `run` 449 | road `hill`, 1664 m along (-1051, 3) | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 1 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 58 km/h |
| 6 | `bed` 16 | at the wagon wall (-1114, 5) | manAtArms, blow (`run/street`) 21; spearman, spear (`run/street`) 8 | spearman, spear (`run/street`), 3.0 m | no, last 4 s before | on foot, 41 s after he got out |
| 6 | `bed` 37 | at the wagon wall (-1108, 8) | spearman, spear (`wagons/street`) 25; spearman, spear (`camp/watch`) 20; crossbowman, bolt (`wall/top`) 9 | crossbowman, bolt (`wall/top`), 21.2 m | yes | on foot, 62 s after he got out |
| 6 | `gold` 24 | her house on Holland (-1493, -161) | man on the bed of his own car (`pack`), blow 7 + 5 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 57 km/h |
| 7 | `run` 257 | road `river`, 1802 m along (-194, -231) | man on the bed of his own car (`pack`), blow 7 + 1 | man on the bed of his own car (`pack`), blow, 1.2 m | no, never | driving, 57 km/h |
| 7 | `run` 363 | road `river`, 2483 m along (-778, -147) | rider, lance (`hunt`, the engine's hunters) 22 | rider, lance (`hunt`, the engine's hunters), 1.2 m | only 0.4 s before | on foot, 56 s after he got out |
| 7 | `run` 378 | road `river`, 2528 m along (-820, -130) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.8 m | no, last 56 s before | on foot, 71 s after he got out, up again by himself for 13 s |
| 7 | `wagons` 11 | road `hill`, 1676 m along (-1058, 15) | crossbowman, bolt (`street`) 34 + 34 + 32 | crossbowman, bolt (`street`), 11.8 m | yes | on foot, 4 s after his car broke |
| 7 | `wagons` 67 | at the wagon wall (-1110, 31) | crossbowmen on the wagon wall, volley 14 + 14; sergeant, blow (`street`) 23; sergeant, blow (`run/street`) 6 | sergeant, blow (`run/street`), 1.3 m | no, last 2 s before | on foot, 60 s after his car broke |
| 7 | `gold` 3 | road `out`, 257 m along (-1274, 95) | man on the bed of his own car (`pack`), blow 2 | man on the bed of his own car (`pack`), blow, 2.2 m | no, last 8 s before | driving, 57 km/h |
| 7 | `gold` 79 | road `out`, 261 m along (-1273, 90) | rider, lance (`camp/meet`) 17 | rider, lance (`camp/meet`), 2.4 m | no, last 2 s before | on foot, 76 s after he went down in his car |
| 7 | `gold` 148 | road `round`, 474 m along (-1258, 108) | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 3.6 m | only 0.0 s before | on foot, 145 s after he went down in his car |
| 7 | `gold` 179 | road `out`, 245 m along (-1262, 103) | rider, lance (`camp/meet`) 12 | rider, lance (`camp/meet`), 2.2 m | only 0.2 s before | on foot, 176 s after he went down in his car |
| 7 | `gold` 298 | road `out`, 567 m along (-1474, -138) | man on the bed of his own car (`pack`), blow 7; rider, lance (`pack`) 40 + 25 | rider, lance (`pack`), 3.7 m | no, never | on foot, 6 s after he got out |
| 7 | `gold` 312 | road `out`, 562 m along (-1471, -135) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.0 m | yes | on foot, 21 s after he got out, up again by himself for 12 s |
| 7 | `gold` 433 | road `out`, 600 m along, 40 m beside it (-1523, -131) | rider, lance (`hunt`, the engine's hunters) 20 | rider, lance (`hunt`, the engine's hunters), 4.2 m | yes | on foot |
| 7 | `gold` 449 | road `out`, 594 m along, 32 m beside it (-1513, -134) | rider, lance (`camp/meet`) 40 + 17 | rider, lance (`camp/meet`), 4.1 m | yes | on foot, up again by himself for 14 s |
| 8 | `run` 243 | road `river`, 1686 m along (-82, -243) | man on the bed of his own car (`pack`), blow 7 + 7; spearman, spear (`street`) 25 + 20 + 15 | spearman, spear (`street`), 1.3 m | yes | on foot, 6 s after he got out |
| 8 | `run` 350 | road `river`, 2318 m along (-664, -267) | man on the bed of his own car (`pack`), blow 7 + 7 + 3 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 54 km/h |
| 8 | `run` 371 | road `river`, 2342 m along (-679, -248) | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.1 m | no, last 3 s before | on foot, 22 s after he went down in his car |
| 8 | `wagons` 76 | at the wagon wall (-1113, 7) | crossbowman, bolt (`wall`) 34; crossbowmen on the wagon wall, volley 8 | crossbowmen on the wagon wall, volley, 8.4 m | no, last 39 s before | on foot |
