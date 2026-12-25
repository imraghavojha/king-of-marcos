# garage-13

1. **Order 1 (65fd6b6b) does not hold:** somebody was put at the goal in `out` in 4 of 8 games alone and 2 of 4 with four players, two players stood still for more than 20 s in `tower` and one in `out` (four players, seed 1), and the longest quiet alone was 103 s; only `tower` under five minutes with four holds (2:06 to 2:32).
2. **Order 2 holds: take the hurt man.** With him `across` had 0 downs (2 without) and averaged 20 s (32 s without); with two downs in all this proves little, but nothing speaks against him.
3. **Order 3 does not hold:** `rain` was found alone in 3 of 3, `store` in 1 of 3 and `gun` in 1 of 3 (one stranger never got to `gun`); the hurt man was not part of the question (both runs are on b238868b, which has him).
4. **Order 4 holds:** `ride` and `duel` were played in 5 of 5 for each of the 11 disobedient players and all 56 games finished, but the lab's invincible finisher takes over after the three minutes of disobedience: every `duel` was played by it, and so was most or all of the `ride`, except for `speedrunner` seeds 2, 3 and 5, whose `ride` was over within their own three minutes.

The hurt man does not repair order 1: on b238868b alone, somebody was put at the goal in `out` in 5 of 8 games, and the longest quiet was 32 s.

Pack: cloud-inputs-1224-1715 (core, meshes), arba cloud-inputs-1224-1145; city index 6c0f61d8. Same for both commits. 4 processors, lab lanes 3, one count at a time.

## Order 1, table (65fd6b6b)

### 65fd6b6b alone

| act | | seed 1 | seed 2 | seed 3 | seed 4 | seed 5 | seed 6 | seed 7 | seed 8 | longest quiet |
|---|---|---|---|---|---|---|---|---|---|---|
| rain | seconds | 45 | 51 | 58 | 43 | 118 | 56 | 57 | 41 | 6 s, seed 1 at 0:06 |
| | downs | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | |
| | quiet s | 6 | 6 | 6 | 6 | 6 | 6 | 6 | 6 | |
| queue | seconds | 227 | 208 | 218 | 191 | 210 | 184 | 197 | 218 | 9 s, seed 5 at 4:27 |
| | downs | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | |
| | quiet s | 1 | 4 | 5 | 2 | 9 | 3 | 2 | 5 | |
| tower | seconds | 117 | 182 | 142 | 169 | 136 | 135 | 155 | 108 | 20 s, seed 7 at 4:51 |
| | downs | 0 | 2 | 0 | 0 | 0 | 1 | 0 | 0 | |
| | quiet s | 16 | 12 | 15 | 19 | 6 | 15 | 20 | 19 | |
| out | seconds | 200 | 105 | 217 | 103 | 120 | 207 | 98 | 242 | 103 s, seed 6 at 7:58 |
| | downs | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | |
| | quiet s | 38 | 18 | 19 | 21 | 10 | 103 | 14 | 18 | |
| put at goal | | out 9:18 | - | out 10:10 | - | - | out 8:41, counted 9:41 | - | out 9:09, counted 10:09 | |

### 65fd6b6b four players

| act | | seed 1 | seed 2 | seed 3 | seed 4 | longest quiet |
|---|---|---|---|---|---|---|
| rain | seconds | 42 | 55 | 45 | 49 | 6 s, seed 1 at 0:00 |
| | downs | 0 | 0 | 0 | 0 | |
| | quiet s | 6 | 6 | 6 | 6 | |
| queue | seconds | 191 | 199 | 227 | 240 | 14 s, seed 4 at 3:25 |
| | downs | 0 | 1 | 1 | 2 | |
| | quiet s | 1 | 0 | 5 | 14 | |
| tower | seconds | 134 | 126 | 152 | 152 | 14 s, seed 2 at 4:51 |
| | downs | 0 | 2 | 2 | 0 | |
| | quiet s | 3 | 14 | 0 | 9 | |
| out | seconds | 219 | 99 | 203 | 94 | 12 s, seed 4 at 7:24 |
| | downs | 1 | 0 | 2 | 0 | |
| | quiet s | 5 | 10 | 6 | 12 | |
| put at goal | | out 8:46, counted 9:46 | - | out 9:24 | - | |

## Order 2, table (b238868b, the hurt man, against 65fd6b6b)

`across` is the step of that name inside the act `tower`. It is measured by replaying the lab games with my own script (own-steps.ts.txt); every replay ends at the same second as the lab game.

| `across`, alone | seed 1 | seed 2 | seed 3 | seed 4 | seed 5 | seed 6 | seed 7 | seed 8 | sum | mean |
|---|---|---|---|---|---|---|---|---|---|---|
| 65fd6b6b seconds | 17 | 82 | 35 | 24 | 19 | 33 | 29 | 19 | 258 | 32.2 |
| 65fd6b6b downs | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0.2 |
| 65fd6b6b `across` begins at | 5:44 | 5:35 | 5:58 | 5:51 | 7:02 | 5:23 | 5:58 | 5:24 | | |
| 65fd6b6b whole `tower`, seconds | 117 | 182 | 142 | 169 | 136 | 135 | 155 | 108 | | 143 |
| 65fd6b6b whole `tower`, downs | 0 | 2 | 0 | 0 | 0 | 1 | 0 | 0 | 3 | |
| b238868b seconds | 12 | 18 | 23 | 29 | 16 | 16 | 32 | 15 | 162 | 20.2 |
| b238868b downs | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0 |
| b238868b `across` begins at | 5:45 | 5:30 | 5:58 | 6:52 | 7:02 | 5:24 | 5:58 | 5:26 | | |
| b238868b whole `tower`, seconds | 113 | 110 | 126 | 229 | 149 | 128 | 158 | 105 | | 140 |
| b238868b whole `tower`, downs | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 1 | |

## Order 3, table (b238868b, the stranger, 3 seeds)

The lab prints only the first place a stranger is lost. All places come from replaying the six games with own-lost.ts.txt; act times agree with the lab to the second. Coordinates are x, height, z; time is the game clock. Mission 13 levels (places.ts): level 1 is 5.12, level 2 9.56, level 3 14.27, the loop 13 to 14. For mission 14 I found no storey numbers, so only the height is given.

| mission, act | bar | alone | seed 1 | seed 2 | seed 3 |
|---|---|---|---|---|---|
| 13 rain | 3 of 3 | 3 of 3 | alone 1:34 | alone 2:48 | alone 1:28 |
| 13 queue | - | 3 of 3 | alone 3:40 | alone 4:11 | alone 3:43 |
| 13 tower | say where lost | 0 of 3 | lost 10:10 at (-506.1, 5.1, -38.9), act took 7:21 | lost 14:35 at (-581.7, 13.7, -64.2), act took 10:12 | lost 9:20 at (-579.2, 13.7, -62.6), act took 6:28 |
| 13 out | - | 0 of 3 | not alone, act took 12:25 | not alone, act took 7:50 | not alone, act took 13:21 |
| 14 site | say where lost | 0 of 3 | lost 9:25 at (-808.9, 3, 278.9), act took 10:37 | lost 10:30 at (-789.1, 3, 259.6), act took 11:32 | lost 5:55 at (-797.8, 3, 299.9), act took 7:15 |
| 14 forge | - | 3 of 3 | alone 0:52 | alone 1:03 | alone 1:50 |
| 14 store | 3 of 3 | 1 of 3 | alone 3:58 | lost 16:50 at (-717.7, 9.1, 163.9), act took 12:24 | lost 13:40 at (-657.8, 6.5, 154), act took 5:04 |
| 14 gun | 3 of 3 | 1 of 3 | lost 19:30 at (-695.6, 7.1, 181.7), act took 5:27 | not reached | alone 2:45 |
| 14 learned | - | 2 of 3 | alone 2:55 | not reached | alone 3:07 |

## Order 4, table (b238868b, mission 15, alone, 5 seeds, plus the lab's control)

| player | games | finished | `ride` | `duel` | game minutes, seeds 1-5 | minute on the hill first reached, seeds 1-5 |
|---|---|---|---|---|---|---|
| backtracker | 5 | 5 | 5 | 5 | 9:44, 10:53, 11:26, 12:45, 10:54 | 6:51, 7:12, 8:22, 7:35, 8:05 |
| control | 1 | 1 | 1 | 1 | 7:05 | 5:13 |
| driver | 5 | 5 | 5 | 5 | 12:34, 13:14, 13:56, 13:40, 14:58 | 1:44, 10:12, 11:25, 9:45, 12:02 |
| jumper | 5 | 5 | 5 | 5 | 11:21, 12:05, 12:44, 10:17, 10:54 | 7:53, 8:16, 9:18, 7:52, 8:18 |
| pacifist | 5 | 5 | 5 | 5 | 12:26, 12:43, 9:25, 11:14, 9:53 | 9:41, 8:42, 6:53, 7:40, 6:29 |
| pair | 5 | 5 | 5 | 5 | 7:28, 8:07, 7:24, 7:27, 7:27 | 4:55, 5:34, 5:10, 4:41, 5:08 |
| runner | 5 | 5 | 5 | 5 | 12:34, 13:14, 13:56, 13:40, 14:58 | 1:44, 10:12, 11:25, 9:45, 12:02 |
| sitter | 5 | 5 | 5 | 5 | 10:31, 11:15, 12:43, 11:20, 11:18 | 7:53, 7:38, 8:23, 7:38, 8:19 |
| speedrunner | 5 | 5 | 5 | 5 | 9:34, 7:49, 8:34, 9:19, 8:08 | 5:48, 4:48, 4:12, 7:15, 5:18 |
| trespasser | 5 | 5 | 5 | 5 | 11:54, 12:01, 11:35, 13:13, 10:46 | 0:48, 8:28, 8:01, 1:09, 1:13 |
| vandal | 5 | 5 | 5 | 5 | 12:34, 12:34, 13:56, 11:26, 14:58 | 1:44, 10:15, 11:25, 8:38, 12:02 |
| wanderer | 5 | 5 | 5 | 5 | 11:17, 12:08, 11:04, 11:04, 11:54 | 8:54, 8:31, 8:28, 1:51, 8:28 |

On the hill before the ride (the hill = the areas `blanco` and `heights` of places.ts, read from the lab's track of the player twice a second):

| player, seed | on the hill at | `ride` ends | `duel` ends | game over at |
|---|---|---|---|---|
| trespasser 1 | 0:48 | 7:17 | 8:32 | 11:54 |
| trespasser 4 | 1:09 | 6:55 | 8:14 | 13:13 |
| trespasser 5 | 1:13 | 6:26 | 7:40 | 10:46 |
| driver 1 | 1:44 | 8:39 | 9:52 | 12:34 |
| runner 1 | 1:44 | 8:39 | 9:52 | 12:34 |
| vandal 1 | 1:44 | 8:39 | 9:52 | 12:34 |
| wanderer 4 | 1:51 | 6:39 | 7:54 | 11:04 |

`duel` lasted 1:48 to 1:50 in 11 of 56 games: backtracker 5, driver 3, driver 5, jumper 3, pacifist 1, pacifist 2, runner 3, runner 5, sitter 3, vandal 3, vandal 5.

## Seconds to look at
| mission, act | game | minute:second | what happens |
|---|---|---|---|
| 13 `out` | 65fd6b6b, alone, seed 6 | 7:58 | 103 s without an enemy near, a wound, a new sentence or a signal |
| 13 `out` | 65fd6b6b, alone, seeds 1, 3, 6, 8 | 9:18, 10:10, 8:41, 9:09 | put at the goal |
| 13 `out` | 65fd6b6b, four, seeds 1, 3 | 8:46, 9:24 | put at the goal |
| 13 `tower` | 65fd6b6b, four, seed 1 | 3:55 to 4:24 | players 1 and 2 do not move from (-580, 14, -82) |
| 13 `out` | 65fd6b6b, four, seed 1 | 8:28 to 8:50 | player 1 does not move from (-637, 11, -97) |
| 13 `out` | b238868b, alone, seed 6 | 6:12 to 6:36 | the player does not move from (-611, 23, -48) |
| 13 `tower` | stranger, seeds 1, 2, 3 | 10:10, 14:35, 9:20 | lost, places in the table of order 3 |
| 14 `site` | stranger, seeds 1, 2, 3 | 9:25, 10:30, 5:55 | lost |
| 14 `store` | stranger, seeds 2, 3 | 16:50, 13:40 | lost |
| 14 `gun` | stranger, seed 1 | 19:30 | lost |
| 15 before `ride` | trespasser, seed 1 | 0:48 | on the hill, more than six minutes before the ride ends |

## Left out, and why
- b238868b with four players: not ordered.
- The act `counted` (1 s long) is not in the tables. The lab also reports somebody put at the goal there (65fd6b6b: alone seeds 6 and 8, four players seed 1).
- "Still" is my reading: a player on their feet, not in a vehicle, who does not get more than 1.5 m from one spot (the measure of the author's zz-off.ts). The lab table does not count it; own-steps.ts does, on replays of the same games.
- "Quiet" is the lab's column, which is not the same as standing still.
- Order 4: the games are not all different. `runner` and `driver` have the same times in all five seeds, and `vandal` in seeds 1, 3 and 5, so 55 games are fewer than 55 samples.
- Order 4 ran as `--share 1/1`, so that each game's track and acts are kept: 4 games side by side, up to 300 s of computing each; none was cut off.
- A `duel` of 1:48 to 1:50 fits the captain's own limit of 100 s plus the ending (field.ts), so I take it that nobody beat him there; I did not check it in the games.
- No pictures, no judging of how anything looks or feels.
