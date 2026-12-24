next, 5 of 5 missions, what looks bad: 02 alone 0.4 too easy; 02 with four 0.4 too easy; 03 alone 0.2 too easy; 03 with four 0.1 too easy; 05 alone 0.0 too easy; 05 with four 0.1 too easy; 06 alone 0.0 too easy; 06 with four 0.0 too easy; 07 with four 0.3 too easy

# Downs on cloud/next: missions 02, 03, 05, 06, 07

The values in the first line: 02 on 53d2176c, 03 on 53d2176c, 05 on 53d2176c, 06 on 53d2176c, 07 on 8b7418c6. The row with the commit asked for comes first for each mission; "earlier commit" are the games on ea800de7, before the soldiers' wall repair and before mission 07 was finished.
A clean checkout for each commit, tools/cloud/setup.sh --no-check, tools/lab/zz-acts.ts from cloud/unrest-2 laid on it, new walk, regular. Alone seeds 1 to 4, four players seeds 1 and 2, twenty minutes at most. 30 of 30 games on the new commits played. Nothing repaired.
Goals: alone 1 to 2.5, with four 2 to 4.5 downs in ten minutes **for each player**.

| mission | commit | players | downs in ten minutes for each player (downs of all players, game by game) | length, game by game | finished | the act that costs most |
|---|---|---|---|---|---|---|
| 02 | 53d2176c | 1 | **0.4** too easy (0, 0, 2, 0 downs) | 11:36, 11:41, 11:11, 10:52 | 4 of 4, helped on 2× | `stall`: 2 of 2 downs in 0:57 a game |
| 02 | 53d2176c | 4 | **0.4** too easy (1, 3 downs) | 10:59, 11:27 | 2 of 2, helped on 1× | `batteries`: 3 of 4 downs in 2:11 a game |
| 02 | ea800de7 (earlier commit) | 1 | **0.8** too easy (0, 0, 2, 2 downs) | 10:48, 11:04, 12:10, 14:24 | 4 of 4, helped on 3× | `batteries`: 2 of 4 downs in 2:25 a game |
| 02 | ea800de7 (earlier commit) | 4 | **0.2** too easy (0, 2 downs) | 11:39, 11:09 | 2 of 2, helped on 2× | `batteries`: 1 of 2 downs in 1:55 a game |
| 03 | 53d2176c | 1 | **0.2** too easy (0, 0, 1, 0 downs) | 10:17, 11:30, 10:37, 11:28 | 4 of 4 | `home`: 1 of 1 downs in 0:32 a game |
| 03 | 53d2176c | 4 | **0.1** too easy (0, 1 downs) | 9:52, 10:12 | 2 of 2 | `supper`: 1 of 1 downs in 1:28 a game |
| 03 | ea800de7 (earlier commit) | 1 | **0.4** too easy (0, 0, 1, 1 downs) | 10:52, 10:58, 11:24, 11:43 | 4 of 4 | `lane`: 1 of 2 downs in 1:38 a game |
| 03 | ea800de7 (earlier commit) | 4 | **0.1** too easy (0, 1 downs) | 10:13, 10:19 | 2 of 2 | `supper`: 1 of 1 downs in 1:22 a game |
| 05 | 53d2176c | 1 | **0.0** too easy (0, 0, 0, 0 downs) | 11:13, 14:25, 11:46, 10:37 | 4 of 4, helped on 2× | `lake`: no downs, 17 health a player and game |
| 05 | 53d2176c | 4 | **0.1** too easy (1, 0 downs) | 8:45, 9:31 | 2 of 2 | `sky`: 1 of 1 downs in 0:45 a game |
| 05 | ea800de7 (earlier commit) | 1 | **0.0** too easy (0, 0, 0, 0 downs) | 13:04, 10:53, 11:46, 11:35 | 4 of 4 | `lake`: no downs, 26 health a player and game |
| 05 | ea800de7 (earlier commit) | 4 | **0.3** too easy (0, 2 downs) | 9:16, 9:47 | 2 of 2 | `ride`: 2 of 2 downs in 2:02 a game |
| 06 | 53d2176c | 1 | **0.0** too easy (0, 0, 0, 0 downs) | 9:51, 10:56, 11:13, 10:08 | 4 of 4 | `keys`: no downs, 26 health a player and game |
| 06 | 53d2176c | 4 | **0.0** too easy (0, 0 downs) | 8:55, 9:05 | 2 of 2 | `pens`: no downs, 6 health a player and game |
| 06 | ea800de7 (earlier commit) | 1 | **0.0** too easy (0, 0, 0, 0 downs) | 9:51, 10:56, 11:13, 10:08 | 4 of 4 | `keys`: no downs, 26 health a player and game |
| 06 | ea800de7 (earlier commit) | 4 | **0.0** too easy (0, 0 downs) | 9:08, 9:05 | 2 of 2 | `pens`: no downs, 6 health a player and game |
| 07 | 8b7418c6 | 1 | **1.3** in the goal (4, 0, 1, 3 downs) | 17:41, 13:18, 15:22, 16:49 | 4 of 4, helped on 1× | `dam`: 7 of 8 downs in 2:47 a game |
| 07 | 8b7418c6 | 4 | **0.3** too easy (0, 3 downs) | 14:16, 13:27 | 2 of 2, helped on 1× | `dam`: 2 of 3 downs in 1:45 a game |
| 07 | ea800de7 (earlier commit) | 1 | **0.8** too easy (0, 1, 3, 1 downs) | 12:43, 16:12, 17:46, 13:03 | 4 of 4, helped on 1× | `dam`: 3 of 5 downs in 1:50 a game |
| 07 | ea800de7 (earlier commit) | 4 | **0.0** too easy (0, 0 downs) | 11:58, 13:53 | 2 of 2, helped on 2× | `bed`: no downs, 34 health a player and game |

"Helped on": nobody got nearer to the goal for two minutes, so the lab put the players there, or into the next act. The act that costs most is the one with the most downs in all games together, and among equals the one with the most health lost.
Few games: with five downs in all, the true value can be anything from half to twice as much. With four players it is two games only. So a difference between two commits here is no proof that the change caused it.

## Act by act: downs of all players in all games / length of the act in a game / health lost for each player and game

- 02, 53d2176c, alone: line 0 / 0:19 / 22, strip 0 / 1:05 / 19, ines 0 / 1:34 / 26, batteries 0 / 1:56 / 18, fare 0 / 1:57 / 0, gate 0 / 1:20 / 8, stall 2 / 0:57 / 39, out 0 / 1:05 / 3, motel 0 / 1:02 / 0
- 02, 53d2176c, with four: line 0 / 0:19 / 11, strip 0 / 1:06 / 4, ines 0 / 1:02 / 0, batteries 3 / 2:11 / 58, fare 0 / 2:00 / 4, gate 0 / 1:02 / 0, stall 1 / 1:02 / 11, out 0 / 1:31 / 13, motel 0 / 0:57 / 0
- 02, ea800de7, alone: line 0 / 0:19 / 22, strip 0 / 1:05 / 19, ines 0 / 1:23 / 30, batteries 2 / 2:25 / 61, fare 0 / 1:53 / 0, gate 0 / 1:14 / 0, stall 2 / 1:08 / 39, out 0 / 1:39 / 18, motel 0 / 0:56 / 6
- 02, ea800de7, with four: line 0 / 0:19 / 11, strip 0 / 1:07 / 6, ines 0 / 1:48 / 21, batteries 1 / 1:55 / 17, fare 0 / 2:07 / 3, gate 1 / 1:06 / 9, stall 0 / 0:34 / 0, out 0 / 1:22 / 15, motel 0 / 1:03 / 0
- 03, 53d2176c, alone: among 0 / 1:37 / 0, kitchen 0 / 1:45 / 0, supper 0 / 1:46 / 0, house 0 / 1:08 / 78, keys 0 / 0:34 / 0, lane 0 / 1:13 / 38, ride 0 / 1:01 / 0, wash 0 / 0:19 / 0, hide 0 / 0:57 / 0, home 1 / 0:32 / 18
- 03, 53d2176c, with four: among 0 / 1:25 / 0, kitchen 0 / 1:25 / 0, supper 1 / 1:28 / 12, house 0 / 0:37 / 23, keys 0 / 0:33 / 0, lane 0 / 1:13 / 17, ride 0 / 0:49 / 2, wash 0 / 0:17 / 0, hide 0 / 0:55 / 0, home 0 / 1:17 / 2
- 03, ea800de7, alone: among 0 / 1:40 / 0, kitchen 0 / 1:38 / 0, supper 0 / 1:43 / 0, house 0 / 1:14 / 74, keys 0 / 0:30 / 0, lane 1 / 1:38 / 40, ride 1 / 0:58 / 9, wash 0 / 0:18 / 0, hide 0 / 0:52 / 0, home 0 / 0:40 / 0
- 03, ea800de7, with four: among 0 / 1:25 / 0, kitchen 0 / 1:25 / 0, supper 1 / 1:22 / 12, house 0 / 1:02 / 38, keys 0 / 0:20 / 0, lane 0 / 1:13 / 11, ride 0 / 0:52 / 0, wash 0 / 0:20 / 0, hide 0 / 0:55 / 0, home 0 / 1:17 / 0
- 05, 53d2176c, alone: shore 0 / 0:11 / 0, coats 0 / 2:07 / 8, hall 0 / 0:58 / 0, lake 0 / 0:55 / 17, sky 0 / 0:37 / 0, house 0 / 2:29 / 0, reeds 0 / 1:14 / 0, far 0 / 0:30 / 0, ride 0 / 1:50 / 0, call 0 / 0:54 / 0, lamp 0 / 0:09 / 0
- 05, 53d2176c, with four: shore 0 / 0:12 / 0, coats 0 / 1:33 / 0, hall 0 / 0:54 / 4, lake 0 / 0:49 / 8, sky 1 / 0:45 / 12, house 0 / 1:18 / 0, reeds 0 / 1:01 / 0, far 0 / 0:21 / 0, ride 0 / 1:41 / 0, call 0 / 0:28 / 0, lamp 0 / 0:01 / 0
- 05, ea800de7, alone: shore 0 / 0:11 / 0, coats 0 / 1:45 / 8, hall 0 / 0:50 / 0, lake 0 / 0:54 / 26, sky 0 / 0:36 / 0, house 0 / 2:57 / 0, reeds 0 / 1:07 / 0, far 0 / 0:28 / 0, ride 0 / 1:55 / 0, call 0 / 0:54 / 0, lamp 0 / 0:07 / 0
- 05, ea800de7, with four: shore 0 / 0:12 / 0, coats 0 / 1:42 / 4, hall 0 / 0:53 / 0, lake 0 / 0:51 / 0, sky 0 / 0:51 / 4, house 0 / 1:10 / 4, reeds 0 / 1:00 / 0, far 0 / 0:20 / 0, ride 2 / 2:02 / 26, call 0 / 0:21 / 0, lamp 0 / 0:05 / 4
- 06, 53d2176c, alone: yard 0 / 0:37 / 0, doors 0 / 0:27 / 10, keys 0 / 0:26 / 26, pens 0 / 0:50 / 0, out 0 / 1:07 / 0, missing 0 / 1:06 / 0, ready 0 / 1:12 / 0, board 0 / 1:30 / 8, dark 0 / 1:15 / 6, zero 0 / 0:21 / 0, roof 0 / 0:46 / 0, star 0 / 0:50 / 0
- 06, 53d2176c, with four: yard 0 / 1:08 / 4, doors 0 / 0:11 / 4, keys 0 / 0:00 / 0, pens 0 / 0:31 / 6, out 0 / 0:57 / 2, missing 0 / 0:46 / 0, ready 0 / 0:55 / 0, board 0 / 1:20 / 0, dark 0 / 1:20 / 1, zero 0 / 0:22 / 0, roof 0 / 0:36 / 0, star 0 / 0:47 / 0
- 06, ea800de7, alone: yard 0 / 0:37 / 0, doors 0 / 0:27 / 10, keys 0 / 0:26 / 26, pens 0 / 0:50 / 0, out 0 / 1:07 / 0, missing 0 / 1:06 / 0, ready 0 / 1:12 / 0, board 0 / 1:30 / 8, dark 0 / 1:15 / 6, zero 0 / 0:21 / 0, roof 0 / 0:46 / 0, star 0 / 0:50 / 0
- 06, ea800de7, with four: yard 0 / 1:08 / 0, doors 0 / 0:13 / 0, keys 0 / 0:05 / 0, pens 0 / 0:28 / 6, out 0 / 0:58 / 2, missing 0 / 0:53 / 0, ready 0 / 0:57 / 0, board 0 / 1:26 / 2, dark 0 / 1:20 / 1, zero 0 / 0:16 / 0, roof 0 / 0:36 / 0, star 0 / 0:40 / 0
- 07, 8b7418c6, alone: rain 0 / 0:19 / 0, bed 0 / 1:41 / 75, dam 7 / 2:47 / 174, drum 0 / 0:52 / 8, water 1 / 2:06 / 50, tide 0 / 1:23 / 0, lake 0 / 1:42 / 30, horse 0 / 1:33 / 0, drift 0 / 3:01 / 0, after 0 / 0:19 / 0
- 07, 8b7418c6, with four: rain 0 / 0:22 / 0, bed 0 / 0:49 / 23, dam 2 / 1:45 / 34, drum 1 / 1:11 / 12, water 0 / 1:14 / 0, tide 0 / 1:15 / 0, lake 0 / 3:18 / 4, horse 0 / 0:33 / 0, drift 0 / 3:01 / 0, after 0 / 0:19 / 0
- 07, ea800de7, alone: rain 0 / 0:29 / 7, bed 1 / 1:30 / 80, dam 3 / 1:50 / 45, drum 0 / 0:34 / 8, water 0 / 2:14 / 21, tide 0 / 1:55 / 0, lake 1 / 1:31 / 42, horse 0 / 1:29 / 0, drift 0 / 3:01 / 0, after 0 / 0:19 / 0
- 07, ea800de7, with four: rain 0 / 0:18 / 0, bed 0 / 0:56 / 34, dam 0 / 0:40 / 2, drum 0 / 0:36 / 0, water 0 / 1:09 / 0, tide 0 / 1:58 / 0, lake 0 / 3:04 / 8, horse 0 / 0:50 / 0, drift 0 / 3:01 / 0, after 0 / 0:19 / 0
