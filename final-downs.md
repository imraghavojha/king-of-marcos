final, 6 of 6, what looks bad: 04 with four 0.3 too easy; 05 alone 0.2 too easy; 05 with four 0.0 too easy; 07 with four 1.2 too easy; 10 alone 2.8 too hard (2.5 with eight seeds); 15 with four 1.4 too easy; nobody gets on for two minutes: 04 bowl, 07 dam, horse and drift, 08 herald

# Downs on cloud/next, fff68294: missions 04, 05, 07, 10, 15, 08

A clean checkout, tools/cloud/setup.sh --no-check, tools/lab/zz-acts.ts from cloud/unrest-2 laid on it, new walk, regular. Alone seeds 1 to 4, four players seeds 1 and 2, twenty minutes at most. 36 of 36 games played. Nothing repaired.
Goals: alone 1 to 2.5, with four 2 to 4.5 downs in ten minutes **for each player**.

| mission | players | downs in ten minutes for each player (downs of all players, game by game) | length, game by game | finished | the act that costs most |
|---|---|---|---|---|---|
| 04 | 1 | **1.3** in the goal (1, 5, 2, 0 downs) | 15:14, 18:01, 13:14, 14:15 | 4 of 4, helped on 2× | `The bowl`: 8 of 8 downs in 8:23 a game |
| 04 | 4 | **0.3** too easy (1, 2 downs) | 12:09, 12:53 | 2 of 2 | `The bowl`: 1 of 3 downs in 6:45 a game |
| 05 | 1 | **0.2** too easy (0, 0, 1, 0 downs) | 10:12, 10:58, 11:39, 11:08 | 4 of 4 | `lake`: 1 of 1 downs in 1:00 a game |
| 05 | 4 | **0.0** too easy (0, 0 downs) | 9:12, 8:18 | 2 of 2 | `lake`: no downs, 4 health a player and game |
| 07 | 1 | **1.8** in the goal (2, 2, 3, 3 downs) | 13:44, 13:24, 17:52, 11:30 | 4 of 4, helped on 1× | `drum`: 4 of 10 downs in 0:52 a game |
| 07 | 4 | **1.2** too easy (0, 13 downs) | 10:32, 16:34 | 2 of 2, helped on 3× | `drift`: 7 of 13 downs in 2:46 a game |
| 10 | 1 | **2.8** too hard (5, 5, 2, 3 downs) | 12:32, 13:16, 12:29, 14:32 | 4 of 4 | `houses`: 10 of 15 downs in 1:46 a game |
| 10 | 4 | **2.1** in the goal (15, 4 downs) | 12:19, 10:30 | 2 of 2 | `court`: 16 of 19 downs in 0:40 a game |
| 15 | 1 | **1.2** in the goal (1, 1, 0, 2 downs) | 8:28, 9:17, 7:43, 8:05 | 4 of 4 | `duel`: 3 of 4 downs in 1:21 a game |
| 15 | 4 | **1.4** too easy (2, 9 downs) | 9:26, 9:57 | 2 of 2 | `duel`: 8 of 11 downs in 1:50 a game |
| 08 | 1 | **1.0** in the goal (1, 1, 1, 1 downs) | 8:39, 8:51, 9:10, 11:39 | 4 of 4 | `swords`: 3 of 4 downs in 1:15 a game |
| 08 | 4 | **2.7** in the goal (15, 8 downs) | 10:16, 11:01 | 2 of 2, helped on 3× | `herald`: 16 of 23 downs in 3:51 a game |

"Helped on": nobody got nearer to the goal for two minutes, so the lab put the players there, or into the next act. The act that costs most is the one with the most downs in all games together, and among equals the one with the most health lost.
Few games: with five downs in all, the true value can be anything from half to twice as much. With four players it is two games only.
The new camera is played with. The new way he moves is not in these numbers: it changes nothing in src/sim or src/shared, so the lab does not notice it.

## Extra seeds, not asked for: how firm are the values near an edge

| mission | players | extra seeds | extra games alone | all games together | the act that costs most in all games |
|---|---|---|---|---|---|
| 07 | 4 | 3, 4 | 0.8 (1, 8 downs) | 1.0 (22) too easy | `lake`: 9 of 22 |
| 08 | 4 | 3, 4 | 2.7 (15, 7 downs) | 2.7 (45) in the goal | `herald`: 26 of 45 |
| 10 | 1 | 5 to 8 | 2.1 (1, 3, 4, 3 downs) | 2.5 (26) at the upper edge | `court`: 14 of 26, `houses` close behind in seeds 1 to 4 |
| 10 | 4 | 3, 4 | 1.8 (7, 11 downs) | 1.9 (37) just below the goal | `court`: 28 of 37, in 0:39 a game |
| 15 | 4 | 3, 4 | 1.1 (5, 3 downs) | 1.3 (19) too easy | `duel`: 9 of 19 |

All of them were finished.

## Where nobody got on and the lab helped (seeds of the first table, played a second time, same games to the second)

- 04 alone, seeds 1 and 4: near the end of `The bowl`, after 8:37 and 7:28 of it.
- 07 alone, seed 3: `dam`, after 2:49. With four, seed 2: `horse` twice, after 2:26 and 3:26, and `drift`, after 2:36.
- 08 with four, seeds 1 and 2: `herald`, after 3:38, and after 2:59 and 3:59. In seed 1 the act also began again once, because all were down.

I have not looked for the cause: it can be the mission or the lab's player. In the extra games 07 with four was helped on twice more, where is not looked up.

## Against the last build (number of downs in brackets, same seeds)

| mission | players | before | fff68294 |
|---|---|---|---|
| 05 | 1 | 0.0 (0) on 53d2176c | 0.2 (1) |
| 05 | 4 | 0.1 (1) on 53d2176c | 0.0 (0) |
| 07 | 1 | 1.3 (8) on 8b7418c6 | 1.8 (10) |
| 07 | 4 | 0.3 (3) on 8b7418c6 | 1.2 (13) |

## Act by act: downs of all players in all games / length of the act in a game / health lost for each player and game

- 04, alone: Below 0 / 1:25 / 1, The bowl 8 / 8:23 / 775, The tower 0 / 1:00 / 4, Out 0 / 0:36 / 2, The road 0 / 3:45 / 0
- 04, with four: Below 0 / 0:47 / 0, The bowl 1 / 6:45 / 353, The tower 0 / 1:03 / 4, Out 1 / 0:27 / 25, The road 1 / 3:26 / 20
- 05, alone: shore 0 / 0:11 / 0, coats 0 / 1:41 / 0, hall 0 / 0:50 / 0, lake 1 / 1:00 / 50, sky 0 / 0:28 / 17, house 0 / 2:27 / 0, reeds 0 / 1:11 / 0, far 0 / 0:22 / 0, ride 0 / 1:46 / 0, call 0 / 0:50 / 0, lamp 0 / 0:08 / 0
- 05, with four: shore 0 / 0:12 / 0, coats 0 / 1:35 / 0, hall 0 / 0:53 / 0, lake 0 / 0:51 / 4, sky 0 / 0:30 / 4, house 0 / 1:12 / 0, reeds 0 / 1:08 / 0, far 0 / 0:21 / 0, ride 0 / 1:43 / 0, call 0 / 0:15 / 0, lamp 0 / 0:01 / 0
- 07, alone: rain 0 / 0:19 / 8, bed 1 / 1:42 / 64, dam 4 / 2:05 / 76, drum 4 / 0:52 / 76, water 0 / 1:21 / 17, tide 0 / 1:33 / 30, lake 1 / 1:32 / 57, horse 0 / 1:20 / 0, drift 0 / 3:01 / 0, after 0 / 0:19 / 0
- 07, with four: rain 0 / 0:22 / 0, bed 0 / 1:52 / 13, dam 0 / 0:46 / 8, drum 2 / 1:06 / 45, water 0 / 1:07 / 11, tide 1 / 1:34 / 24, lake 3 / 1:16 / 33, horse 0 / 2:20 / 0, drift 7 / 2:46 / 68, after 0 / 0:19 / 0
- 10, alone: market 0 / 1:15 / 0, reader 0 / 0:33 / 0, place 0 / 0:09 / 0, shot 0 / 0:30 / 0, houses 10 / 1:46 / 224, list 0 / 0:26 / 0, two 0 / 0:39 / 0, one 0 / 0:21 / 0, wire 0 / 1:40 / 0, drag 0 / 1:22 / 26, power 0 / 1:01 / 0, star 0 / 1:44 / 0, court 5 / 0:54 / 233, names 0 / 0:46 / 0
- 10, with four: market 0 / 1:07 / 0, reader 0 / 0:21 / 0, place 0 / 0:05 / 0, shot 0 / 0:20 / 0, houses 2 / 1:27 / 52, list 0 / 0:40 / 0, two 0 / 0:27 / 5, one 0 / 0:22 / 0, wire 0 / 1:20 / 5, drag 0 / 1:42 / 21, power 0 / 0:28 / 0, star 1 / 1:38 / 9, court 16 / 0:40 / 233, names 0 / 0:41 / 0
- 15, alone: stable 0 / 0:23 / 0, ready 0 / 1:17 / 8, stampede 0 / 0:47 / 28, ride 0 / 0:57 / 0, field 0 / 0:40 / 27, duel 3 / 1:21 / 63, officers 1 / 2:31 / 64, ridge 0 / 0:22 / 0, last 0 / 0:00 / 0
- 15, with four: stable 0 / 0:19 / 0, ready 2 / 1:32 / 29, stampede 0 / 0:37 / 18, ride 0 / 1:11 / 0, field 0 / 0:47 / 12, duel 8 / 1:50 / 74, officers 1 / 3:00 / 35, ridge 0 / 0:22 / 0, last 0 / 0:00 / 0
- 08, alone: queue 0 / 0:14 / 0, wardrobe 0 / 0:16 / 0, call 0 / 0:09 / 0, play 0 / 0:16 / 0, storm 0 / 0:57 / 7, wood 0 / 0:57 / 3, battle 0 / 0:50 / 11, swords 3 / 1:15 / 136, death 0 / 0:52 / 8, herald 1 / 1:45 / 122, fall 0 / 0:53 / 16, bridge 0 / 0:51 / 3, page 0 / 0:14 / 0
- 08, with four: queue 0 / 0:12 / 0, wardrobe 0 / 0:15 / 4, call 0 / 0:29 / 0, play 0 / 0:06 / 0, storm 0 / 0:38 / 8, wood 0 / 0:57 / 7, battle 0 / 0:44 / 34, swords 7 / 0:53 / 70, death 0 / 0:51 / 3, herald 16 / 3:51 / 193, fall 0 / 0:53 / 18, bridge 0 / 0:29 / 4, page 0 / 0:14 / 0
