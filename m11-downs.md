# Mission 11 alone: where he goes down, and by what

e0ef4115, seeds 1 to 4, with the new walk and with the old one (`LAB_GAIT=1`). 31 downs and 19. Nothing was repaired.

## In short
1. **It is not the walk.** Alone it is 6.0 downs in ten minutes with the new walk and 5.2 with the old one. The bar is 1 to 2.5. The 7.3 come from seeds 1 and 2; seed 1 is the worst of all eight games.
2. **More than half of it is one rule of the engine.** 17 of 31 downs with the new walk and 12 of 19 with the old one are riders of the group `hunt`. They are not in the mission. `hunt()` in `src/sim/director.ts` sends them after anybody who has left the regions of all acts for 4 s, two at first and up to six, more each time, until he turns back. In mission 11 the regions are places and the streets between them belong to none: **with the new walk he counts as outside for 1100 of the 1122 seconds of `run`**, 346 of 486 in `chase`, 492 of 540 in `gold`, 140 of 166 in `ride`. `src/sim/MISSIONS.md` describes the rule under "Leaving". `wagons.ts` knows it and holds the riders back in its gardens (`still()`); on the streets nobody does. A lance takes 40, and whoever gets up by himself has 57: the second one is the end.
3. **He is on foot when they come, and that is partly the lab.** In all eight games a rider takes Mrs. Ybarra out of the truck in `run`, nine times in all, and every time the lab's player stands on the street 0.8 to 1.5 s later. The goal is then she, 2 to 6 m away, and `steer()` in `tools/lab/players.ts` gets out as soon as a goal is nearer than 5 m. After that he runs after a horse, up to 75 s, until she is on the road again, and is on foot for 865 of the 1122 seconds of `run`. A person would stay at the wheel. **So the number is too high for a person, and I cannot say by how much.** The riders of `hunt` would come to a driver as well: in seed 3 they take him out of a car.
4. **In `wagons` he drives up to the closed wall and is shot in the car.** Four of the eight downs there with the new walk happen in the standing car, two more on foot beside it soon after. In seed 1 it is the same death three times, 42 s apart: he starts again with 100 health at (-1068, 12), takes the sedan that stands there, drives to the wall, and goes down 17 s later in the car that stands still. Bolts go through cars. That he drives there at all is the lab again; that the sedan stands ready beside the restart is the mission.
5. **In `gold` it is first the man on his own truck,** 7 health about every 2.2 s, whatever the car still has. In all 17 such blows of both walks he was behind him and out of view. After that the player is on foot outside of the region, and `hunt` comes. Seed 1 spends five minutes and seven downs in front of her house like that, and I have not looked into why he does not get to the end there.

| seed | new walk | old walk |
|---|---|---|
| 1 | 15 in 15:52, **9.5**, 6 restarts, helped 3 | 4 in 8:50, **4.5**, 2 restarts |
| 2 | 5 in 11:35, **4.3**, 1 restart, helped 2 | 6 in 12:52, **4.7**, 2 restarts, helped 3 |
| 3 | 2 in 8:16, **2.4**, 1 restart | 5 in 7:24, **6.8**, 1 restart |
| 4 | 9 in 16:15, **5.5**, 3 restarts | 4 in 7:21, **5.4**, 1 restart |

## Every down, new walk
Act and second in the act (all tries of it together). Health: once a second for the ten seconds before, the last number is the down. What took it: everything in those ten seconds, in the order it began. In view: the one who struck was in the picture and not covered. "yes" is at least half a second long and not more than 1.5 s before the blow; "no, last 8 s before" means he had been in view then and no more since. "Outside": how long he had counted as outside when he fell. `river`, `out` and so on are the roads in `places.ts`.

**Seed 1:** 15:52, 15 downs, 6 restarts, put further by the lab at 441 s, 889 s, 949 s. 9.5 in ten minutes.

| act | second | place (x, z) | health, the ten seconds before | what took it | the last blow | in view before it | he was |
|---|---|---|---|---|---|---|---|
| `run` | 178 | road `river`, 1180 m along, 13 m beside it (359, -48) | 78 78 78 78 78 78 38 38 38 38 0 | rider, lance (`hunt`, the engine's hunters) 40 + 38 | rider, lance (`hunt`, the engine's hunters), 1.2 m | only 0.1 s before | on foot, 125 s after he got out; outside for 231 s |
| `run` | 222 | road `river`, 1240 m along, 12 m beside it (313, -80) | 57 17 17 17 17 17 17 17 17 17 0 | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.9 m | no, last 22 s before | on foot, 169 s after he got out; outside for 42 s |
| `wagons` | 21 | at the wagon wall (-1115, 11) | 27 27 27 27 27 27 27 27 27 27 0 | crossbowman, bolt (`wall/top`) 31; crossbowmen on the wagon wall, volley 14 + 13 | crossbowmen on the wagon wall, volley, 6.3 m | no, last 5 s before | driving, 0 km/h |
| `wagons` | 41 | at the wagon wall (-1110, 17) | 29 29 29 29 29 1 1 1 1 1 0 | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 1 | crossbowmen on the wagon wall, volley, 17.9 m | no, last 2 s before | on foot, 20 s after he went down in his car |
| `wagons` | 63 | at the wagon wall (-1115, 11) | 24 24 24 24 24 24 24 24 24 24 0 | crossbowmen on the wagon wall, volley 14 + 10 | crossbowmen on the wagon wall, volley, 14.7 m | no, last 2 s before | driving, 0 km/h |
| `wagons` | 83 | at the wagon wall (-1113, 23) | 29 29 29 29 29 1 1 1 1 1 0 | crossbowmen on the wagon wall, volley 14 + 14 + 14 + 14 + 1 | crossbowmen on the wagon wall, volley, 17.7 m | no, never | on foot, 20 s after he went down in his car |
| `wagons` | 105 | at the wagon wall (-1115, 11) | 24 24 24 24 24 24 24 24 24 24 0 | crossbowmen on the wagon wall, volley 14 + 10 | crossbowmen on the wagon wall, volley, 14.7 m | no, last 10 s before | driving, 0 km/h |
| `gold` | 22 | road `out`, 563 m along (-1471, -135) | 2 2 2 2 2 2 2 2 2 2 0 | man on the bed of his own car (`pack`), blow 2 | man on the bed of his own car (`pack`), blow, 2.2 m | no, never | driving, 59 km/h; outside for 18 s |
| `gold` | 67 | her house on Holland (-1500, -171) | 28 28 28 28 28 28 28 28 28 28 0 | rider, lance (`hunt`, the engine's hunters) 28 | rider, lance (`hunt`, the engine's hunters), 3.8 m | only 0.4 s before | on foot, 45 s after he went down in his car |
| `gold` | 83 | her house on Holland (-1510, -164) | 33 33 33 33 33 33 33 33 33 33 0 | rider, lance (`hunt`, the engine's hunters) 33 | rider, lance (`hunt`, the engine's hunters), 4.0 m | yes | on foot, 61 s after he went down in his car, up again by himself for 14 s; outside for 10 s |
| `gold` | 155 | road `out`, 596 m along (-1500, -152) | 3 3 3 3 3 3 3 3 3 3 0 | rider, lance (`hunt`, the engine's hunters) 3 | rider, lance (`hunt`, the engine's hunters), 2.3 m | no, last 2 s before | on foot; outside for 107 s |
| `gold` | 173 | her house on Holland (-1500, -158) | 17 17 17 17 17 17 17 17 17 17 0 | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 3.5 m | yes | on foot; outside for 16 s |
| `gold` | 201 | her house on Holland (-1510, -155) | 17 17 17 17 17 17 17 17 17 17 0 | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 3.5 m | yes | on foot; outside for 26 s |
| `gold` | 269 | road `out`, 590 m along (-1492, -152) | 48 48 48 48 48 48 48 48 48 8 0 | rider, lance (`hunt`, the engine's hunters) 40 + 8 | rider, lance (`hunt`, the engine's hunters), 2.3 m | yes | on foot; outside for 80 s |
| `gold` | 273 | road `out`, 591 m along (-1494, -153) | 48 48 48 48 48 8 0 0 57 17 0 | rider, lance (`hunt`, the engine's hunters) 40 + 8 + 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.4 m | yes | on foot, up again by himself for 2 s; outside for 2 s |

**Seed 2:** 11:35, 5 downs, 1 restart, put further by the lab at 205 s, 265 s. 4.3 in ten minutes.

| act | second | place (x, z) | health, the ten seconds before | what took it | the last blow | in view before it | he was |
|---|---|---|---|---|---|---|---|
| `chase` | 90 | road `river`, 197 m along (-134, 547) | 57 57 23 23 23 23 23 23 23 23 0 | crossbowman, bolt (`chase/street`) 34 + 23 | crossbowman, bolt (`chase/street`), 45.4 m | no, last 8 s before | on foot; outside for 46 s |
| `run` | 122 | road `river`, 1008 m along (381, 79) | 23 23 23 23 23 23 23 23 23 23 0 | rider, lance (`hunt`, the engine's hunters) 23 | rider, lance (`hunt`, the engine's hunters), 1.4 m | only 0.2 s before | on foot, 30 s after he got out; outside for 280 s |
| `run` | 162 | road `river`, 1112 m along (404, -4) | 57 57 57 57 57 57 57 57 57 17 0 | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.4 m | no, last 15 s before | on foot, 70 s after he got out; outside for 38 s |
| `run` | 216 | road `river`, 1248 m along (314, -100) | 57 57 57 57 57 57 57 57 17 17 0 | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.1 m | no, last 2 s before | on foot, 124 s after he got out; outside for 52 s |
| `bed` | 13 | at the wagon wall (-1131, -0) | 26 26 26 1 1 1 1 1 1 1 0 | spearman, spear (`wagons/street`) 25; dog, bite (`director: dogs/hold`) 1 | dog, bite (`director: dogs/hold`), 1.6 m | no, last 4 s before | on foot |

**Seed 3:** 8:16, 2 downs, 1 restart. 2.4 in ten minutes.

| act | second | place (x, z) | health, the ten seconds before | what took it | the last blow | in view before it | he was |
|---|---|---|---|---|---|---|---|
| `run` | 245 | road `river`, 1451 m along (122, -167) | 41 41 41 41 41 41 41 41 1 1 0 | rider, lance (`hunt`, the engine's hunters) 40 + 1 | rider, lance (`hunt`, the engine's hunters), 2.7 m | yes | driving, 15 km/h; outside for 277 s |
| `run` | 255 | road `river`, 1449 m along (123, -165) | 0 0 57 57 57 57 57 57 17 17 0 | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 4.0 m | yes | on foot, 10 s after he went down in his car, up again by himself for 8 s; outside for 8 s |

**Seed 4:** 16:15, 9 downs, 3 restarts. 5.5 in ten minutes.

| act | second | place (x, z) | health, the ten seconds before | what took it | the last blow | in view before it | he was |
|---|---|---|---|---|---|---|---|
| `run` | 245 | road `river`, 1903 m along (-291, -257) | 23 16 16 16 9 9 2 2 2 2 0 | man on the bed of his own car (`pack`), blow 7 + 7 + 7; rider, lance (`hunt`, the engine's hunters) 2 | rider, lance (`hunt`, the engine's hunters), 2.2 m | yes | on foot, 2 s after he got out; outside for 302 s |
| `run` | 345 | road `river`, 2267 m along, 12 m beside it (-625, -294) | 17 17 17 17 17 17 17 17 17 17 0 | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 2.5 m | yes | on foot, 103 s after he got out; outside for 98 s |
| `run` | 394 | road `river`, 2420 m along (-732, -191) | 57 57 57 57 57 57 17 17 17 17 0 | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.0 m | no, last 3 s before | on foot, 152 s after he got out; outside for 46 s |
| `run` | 421 | road `river`, 2418 m along (-731, -192) | 57 57 57 17 17 17 17 17 17 17 0 | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.5 m | yes | on foot, 179 s after he got out; outside for 25 s |
| `wagons` | 61 | at the wagon wall (-1116, 11) | 10 10 10 10 10 10 10 10 10 10 0 | crossbowmen on the wagon wall, volley 14 + 10 | crossbowmen on the wagon wall, volley, 15.6 m | no, last 3 s before | driving, 0 km/h |
| `wagons` | 71 | at the wagon wall (-1119, 13) | 0 57 57 57 57 32 12 12 12 12 0 | spearman, spear (`camp/watch`) 25; spearman, spear (`run/street`) 20 + 12 | spearman, spear (`run/street`), 1.7 m | no, last 5 s before | on foot, 11 s after he went down in his car, up again by himself for 9 s |
| `wagons` | 184 | at the wagon wall (-1120, 8) | 42 42 42 42 42 42 8 8 8 8 0 | crossbowman, bolt (`camp/watch`) 24 + 34 + 8 | crossbowman, bolt (`camp/watch`), 25.0 m | no, last 96 s before | on foot |
| `gold` | 13 | road `out`, 398 m along (-1368, -9) | 23 23 23 23 16 16 9 9 2 2 0 | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 2.6 m | no, last 18 s before | driving, 57 km/h; outside for 9 s |
| `gold` | 73 | road `out`, 452 m along, 28 m beside it (-1377, -67) | 57 57 54 54 54 54 14 14 14 14 0 | manAtArms, pressed (`pack`) 3; rider, lance (`camp/meet`) 40 + 14 | rider, lance (`camp/meet`), 3.2 m | yes | on foot, 61 s after he went down in his car; outside for 58 s |

## Every down, old walk

**Seed 1:** 8:50, 4 downs, 2 restarts. 4.5 in ten minutes.

| act | second | place (x, z) | health, the ten seconds before | what took it | the last blow | in view before it | he was |
|---|---|---|---|---|---|---|---|
| `run` | 201 | road `river`, 1448 m along (127, -173) | 21 21 21 21 21 21 21 21 21 21 0 | rider, lance (`hunt`, the engine's hunters) 21 | rider, lance (`hunt`, the engine's hunters), 4.0 m | no, last 62 s before | on foot, 148 s after he got out; outside for 232 s |
| `run` | 213 | road `river`, 1450 m along (126, -175) | 57 57 57 57 57 57 57 57 17 17 0 | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.6 m | yes | on foot, 160 s after he got out, up again by himself for 10 s; outside for 10 s |
| `gold` | 3 | road `out`, 257 m along (-1274, 95) | 3 3 3 3 3 3 3 3 3 3 0 | man on the bed of his own car (`pack`), blow 3 | man on the bed of his own car (`pack`), blow, 2.2 m | no, last 8 s before | driving, 57 km/h |
| `gold` | 55 | road `out`, 234 m along (-1270, 118) | 3 3 3 3 3 3 3 3 3 3 0 | thief on their car, bolt (`pack`) 7 + 3 | thief on their car, bolt (`pack`), 49.0 m | no, last 2 s before | on foot, 52 s after he went down in his car |

**Seed 2:** 12:52, 6 downs, 2 restarts, put further by the lab at 192 s, 315 s, 375 s. 4.7 in ten minutes.

| act | second | place (x, z) | health, the ten seconds before | what took it | the last blow | in view before it | he was |
|---|---|---|---|---|---|---|---|
| `chase` | 340 | road `hill`, 209 m along, 37 m beside it (-179, 533) | 1 1 1 1 1 1 1 1 1 1 0 | rider, lance (`hunt`, the engine's hunters) 1 | rider, lance (`hunt`, the engine's hunters), 4.1 m | yes | on foot; outside for 303 s |
| `run` | 186 | road `river`, 1639 m along (-38, -261) | 22 22 22 22 22 22 22 22 22 22 0 | rider, lance (`hunt`, the engine's hunters) 22 | rider, lance (`hunt`, the engine's hunters), 3.0 m | only 0.3 s before | on foot, 86 s after he got out; outside for 205 s |
| `run` | 190 | road `river`, 1638 m along (-38, -261) | 22 22 22 22 22 22 0 0 17 17 0 | rider, lance (`hunt`, the engine's hunters) 22 + 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.1 m | yes | on foot, 90 s after he got out, up again by himself for 2 s; outside for 2 s |
| `wagons` | 44 | at the wagon wall (-1114, 22) | 58 58 24 24 24 24 24 24 24 24 0 | crossbowman, bolt (`wall`) 34; crossbowmen on the wagon wall, volley 14 + 10 | crossbowmen on the wagon wall, volley, 23.2 m | yes | on foot, reloading |
| `gold` | 13 | road `out`, 403 m along (-1371, -12) | 23 23 23 16 16 9 9 9 2 2 0 | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 2.2 m | no, last 18 s before | driving, 57 km/h; outside for 9 s |
| `gold` | 39 | road `out`, 430 m along (-1384, -36) | 57 57 57 57 57 57 57 57 36 36 0 | manAtArms, blow (`pack`) 21; rider, lance (`hunt`, the engine's hunters) 36 | rider, lance (`hunt`, the engine's hunters), 2.8 m | yes | on foot, 26 s after he went down in his car; outside for 24 s |

**Seed 3:** 7:24, 5 downs, 1 restart. 6.8 in ten minutes.

| act | second | place (x, z) | health, the ten seconds before | what took it | the last blow | in view before it | he was |
|---|---|---|---|---|---|---|---|
| `run` | 59 | road `river`, 1035 m along (390, 53) | 71 71 71 71 71 71 31 26 26 26 0 | rider, lance (`hunt`, the engine's hunters) 40 + 5 + 26 | rider, lance (`hunt`, the engine's hunters), 3.4 m | yes | on foot, 6 s after he got out; outside for 107 s |
| `run` | 117 | road `river`, 1050 m along (416, 55) | 57 17 17 17 17 17 17 17 17 17 0 | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 3.0 m | yes | on foot, 64 s after he got out; outside for 55 s |
| `run` | 150 | road `river`, 1016 m along (382, 70) | 12 12 12 12 12 12 12 12 12 12 0 | rider, lance (`hunt`, the engine's hunters) 12 | rider, lance (`hunt`, the engine's hunters), 4.0 m | yes | on foot, 98 s after he got out; outside for 32 s |
| `bed` | 37 | at the wagon wall (-1152, -15) | 4 4 4 4 4 4 4 4 4 4 0 | crossbowman, bolt (`wall`) 4 | crossbowman, bolt (`wall`), 35.0 m | no, last 6 s before | on foot |
| `gold` | 13 | road `out`, 415 m along (-1379, -22) | 23 23 23 16 16 16 9 9 2 2 0 | man on the bed of his own car (`pack`), blow 7 + 7 + 7 + 2 | man on the bed of his own car (`pack`), blow, 2.6 m | no, last 18 s before | driving, 58 km/h; outside for 9 s |

**Seed 4:** 7:21, 4 downs, 1 restart. 5.4 in ten minutes.

| act | second | place (x, z) | health, the ten seconds before | what took it | the last blow | in view before it | he was |
|---|---|---|---|---|---|---|---|
| `run` | 145 | road `river`, 1094 m along (415, 11) | 3 3 3 3 3 3 3 3 3 3 0 | rider, lance (`hunt`, the engine's hunters) 3 | rider, lance (`hunt`, the engine's hunters), 3.4 m | no, last 2 s before | on foot, 91 s after he got out; outside for 186 s |
| `run` | 168 | road `river`, 1106 m along (416, -2) | 57 57 57 57 57 17 17 17 17 17 0 | rider, lance (`hunt`, the engine's hunters) 40 + 17 | rider, lance (`hunt`, the engine's hunters), 2.9 m | no, last 9 s before | on foot, 114 s after he got out; outside for 21 s |
| `run` | 182 | road `river`, 1108 m along (416, -4) | 17 17 17 17 17 17 17 17 17 17 0 | rider, lance (`hunt`, the engine's hunters) 17 | rider, lance (`hunt`, the engine's hunters), 4.1 m | no, last 11 s before | on foot, 128 s after he got out, up again by himself for 12 s; outside for 12 s |
| `wagons` | 60 | at the wagon wall (-1106, 26) | 20 20 20 20 20 6 6 6 6 6 0 | crossbowmen on the wagon wall, volley 14 + 6 | crossbowmen on the wagon wall, volley, 21.7 m | no, last 35 s before | on foot |

## Added up
**By act**

| act | new | old |
|---|---|---|
| `load` | 0 | 0 |
| `chase` | 1 | 1 |
| `run` | 11 | 10 |
| `wagons` | 8 | 2 |
| `bed` | 1 | 1 |
| `ride` | 0 | 0 |
| `gold` | 10 | 5 |
| `porch` | 0 | 0 |
| **all** | **31** | **19** |

**By act and cause.** The cause of a down is whoever took the most health in the ten seconds before.

| act | cause | new | old |
|---|---|---|---|
| `chase` | crossbowman, bolt (`chase/street`) | 1 | - |
| `chase` | rider with a lance, sent by the engine because he counts as outside (`hunt`) | - | 1 |
| `run` | rider with a lance, sent by the engine because he counts as outside (`hunt`) | 10 | 10 |
| `run` | man on the bed of his own car (`pack`), blow | 1 | - |
| `wagons` | crossbowmen on the wagon wall, volley | 5 | 1 |
| `wagons` | spearman, spear (`run/street`) | 1 | - |
| `wagons` | crossbowman, bolt (`wall`) | - | 1 |
| `wagons` | crossbowman, bolt (`camp/watch`) | 1 | - |
| `wagons` | crossbowman, bolt (`wall/top`) | 1 | - |
| `bed` | crossbowman, bolt (`wall`) | - | 1 |
| `bed` | spearman, spear (`wagons/street`) | 1 | - |
| `gold` | rider with a lance, sent by the engine because he counts as outside (`hunt`) | 7 | 1 |
| `gold` | man on the bed of his own car (`pack`), blow | 2 | 3 |
| `gold` | rider, lance (`camp/meet`) | 1 | - |
| `gold` | thief on their car, bolt (`pack`) | - | 1 |

**By cause**

| cause | new | old |
|---|---|---|
| rider with a lance, sent by the engine because he counts as outside (`hunt`) | 17 | 12 |
| crossbowmen on the wagon wall, volley | 5 | 1 |
| man on the bed of his own car (`pack`), blow | 3 | 3 |
| crossbowman, bolt (`wall`) | - | 2 |
| crossbowman, bolt (`wall/top`) | 1 | - |
| crossbowman, bolt (`chase/street`) | 1 | - |
| spearman, spear (`wagons/street`) | 1 | - |
| spearman, spear (`run/street`) | 1 | - |
| crossbowman, bolt (`camp/watch`) | 1 | - |
| rider, lance (`camp/meet`) | 1 | - |
| thief on their car, bolt (`pack`) | - | 1 |

**What he was doing, and whether he saw the last blow coming**

| | new | old |
|---|---|---|
| on foot | 24 | 16 |
| driving | 7 | 3 |
| carrying, dragging, being lifted up | 0 | 0 |
| in view before the last blow | 11 | 8 |
| in view for less than half a second | 3 | 1 |
| not in view | 17 | 10 |
| down again within 60 s of getting up by himself | 15 | 9 |

Alone nobody can lift him up: he gets up by himself, with 57 health, once for each checkpoint, or starts again.

## How
`tools/lab/m11-downs.ts 11-last-mile 1 <seed>` prints one line of JSON for a game, with every blow. It plays `play()` of `curve.ts` untouched and only listens. Seeds 1 and 2 are the same games as in `acts-558fd3ea.jsonl`: same length, same downs, same number of restarts. `tools/lab/m11-exits.ts <seed>` tells when he gets out of a car, when she is taken and with how much health a restart begins. The view is that of the lab's player (`person.ts`): 0.72 rad to each side, 75 m, looked at ten times a second. Four games for each walk: the difference between 6.0 and 5.2 can be chance.
