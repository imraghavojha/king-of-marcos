# garage-11: mission 11 with the `garage` act

**Not every bar holds:** the big moment passes and all 10 games finish, but downs are over the bar alone (2.7, bar 1 to 2.5) and under it with four (1.3, bar 2 to 4.5), two games alone needed somebody put at the goal (both in `wagons`), and `run` is shorter than 150 s in 8 of 10 games.

Commit 8e1af43f. Pack: core+meshes cloud-inputs-1224-1715, arba+models 1224-1145 (tools/cloud/inputs.json of that commit); buildings index 6c0f61d8. 4 processors, default lanes (3), one count at a time.

## The bars

| bar | measured | holds |
|---|---|---|
| each step seen by 6 of 7 in two of three seeds | all nine steps (`falls` had only 5 of 7 in seed 1) | yes |
| `first` and `leap` missed by nobody | 7/7/7 and 7/7/7 | yes, but see below |
| all games finish | 6 of 6 alone, 4 of 4 with four | yes |
| nobody put at the goal | alone 2, four 0 | **no** |
| downs of one player in ten minutes, alone 1 to 2.5 | 2.72 (16 downs, 6 games) | **no** |
| with four 2 to 4.5 | 1.26 (22 downs, 4 games) | **no** |
| `chase` under 300 s | alone 173 to 297, four 172 to 264 | yes (seed 1 alone only just) |
| `run` 150 to 280 s | alone 102 to 155 (1 of 6 inside), four 118 to 247 (1 of 4 inside) | **no** |
| `garage` about 58 s without a down | alone 57 to 58, four 63; no downs | yes |

Readings I chose: the time bars apply to each game (by the average, `run` with four is 157 s and inside, alone 115 s and outside). `first` is the step named `first`. The lab's own last line calls `in` the first hit: `in` is missed by `runs back` in all three seeds (in sight 45 to 46%). If you meant that one, that bar fails.

## Part 1: moments (seeds 1, 2, 3; 7 kinds of player), seen by, seed 1/2/3

| step | in | up | first | higher | second | light | leap | falls | look |
|---|---|---|---|---|---|---|---|---|---|
| of 7 | 6/6/6 | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 | 6/7/7 | 7/7/7 | 5/6/7 | 6/6/6 |

## Part 2: alone, seeds 1 to 6. Before = 0a474031, seeds 1 to 8

| act | seconds of each game | before (no garage) | downs (in 10 min) | before | health lost a minute | before | longest quiet | before |
|---|---|---|---|---|---|---|---|---|
| load | 16, 17, 16, 16, 16, 17 | 16, 17, 16, 16, 16, 17, 16, 16 | 0 (0.0) | 0 (0.0) | 44 | 44 | 6 s, seed 1, 0:05 | 6 s, seed 1, 0:05 |
| chase | 297, 182, 181, 190, 182, 173 | 77, 85, 81, 107, 73, 74, 85, 78 | 0 (0.0) | 0 (0.0) | 12 | 8 | 50 s, seed 1, 2:42 | 31 s, seed 7, 1:02 |
| garage | 57, 58, 58, 57, 58, 57 | - | 0 (0.0) | - | 15 | - | 2 s, seed 2, 3:18 | - |
| run | 118, 107, 102, 102, 155, 106 | 281, 177, 211, 175, 175, 181, 171, 210 | 5 (4.4) | 1 (0.4) | 29 | 15 | 15 s, seed 5, 6:24 | 15 s, seed 2, 3:52 |
| wagons | 136, 89, 88, 162, 79, 67 | 94, 200, 232, 94, 130, 210, 84, 95 | 10 (9.7) | 9 (4.7) | 66 | 29 | 54 s, seed 4, 6:51 | 33 s, seed 5, 5:48 |
| bed | 24, 31, 25, 21, 29, 17 | 22, 21, 23, 28, 21, 22, 25, 21 | 1 (4.1) | 0 (0.0) | 5 | 5 | 17 s, seed 5, 8:21 | 15 s, seed 7, 6:06 |
| ride | 41, 39, 39, 41, 39, 41 | 41, 39, 39, 41, 41, 41, 41, 41 | 0 (0.0) | 0 (0.0) | 38 | 61 | 6 s, seed 4, 8:41 | 7 s, seed 1, 8:45 |
| gold | 28, 28, 28, 27, 28, 28 | 27, 27, 28, 27, 27, 27, 27, 27 | 0 (0.0) | 0 (0.0) | 73 | 50 | 4 s, seed 6, 8:08 | 4 s, seed 1, 8:56 |
| porch | 3, 3, 3, 3, 3, 3 | 3, 3, 3, 3, 3, 3, 3, 3 | 0 (0.0) | 0 (0.0) | 0 | 0 | 3 s, seed 1, 10:56 | 3 s, seed 1, 9:19 |

| whole game | now | before |
|---|---|---|
| games finished | 6 of 6 | 8 of 8 |
| minutes | 8:28 to 12:00 | 7:33 to 10:34 |
| downs in ten minutes | 2.72 | 1.41 (seeds 1 to 6 only: 1.08) |
| put at the goal | 2 | 0 |
| restarts | 3 | 3 |

## Part 3: four players, seeds 1 to 4, both sides

| act | seconds of each game | before (no garage) | downs (in 10 min) | before | health lost a minute | before | longest quiet | before |
|---|---|---|---|---|---|---|---|---|
| load | 13, 12, 12, 14 | 13, 12, 12, 14 | 0 (0.0) | 0 (0.0) | 52 | 52 | 6 s, seed 4, 0:04 | 6 s, seed 4, 0:04 |
| chase | 199, 172, 264, 228 | 277, 319, 71, 200 | 1 (0.2) | 3 (0.5) | 7 | 7 | 43 s, seed 3, 2:03 | 53 s, seed 1, 2:30 |
| garage | 63, 63, 63, 63 | - | 0 (0.0) | - | 0 | - | 7 s, seed 1, 3:32 | - |
| run | 140, 123, 118, 247 | 267, 304, 492, 249 | 8 (1.9) | 7 (0.8) | 21 | 13 | 51 s, seed 4, 7:07 | 68 s, seed 1, 6:31 |
| wagons | 76, 128, 137, 84 | 142, 135, 157, 153 | 12 (4.2) | 23 (5.9) | 25 | 39 | 12 s, seed 3, 9:16 | 12 s, seed 4, 9:05 |
| bed | 23, 20, 25, 44 | 19, 20, 20, 22 | 1 (1.3) | 0 (0.0) | 5 | 6 | 7 s, seed 1, 8:27 | 10 s, seed 2, 12:06 |
| ride | 41, 39, 41, 41 | 42, 41, 41, 41 | 0 (0.0) | 0 (0.0) | 27 | 61 | 5 s, seed 1, 9:09 | 7 s, seed 3, 11:15 |
| gold | 28, 28, 28, 27 | 27, 33, 34, 27 | 0 (0.0) | 0 (0.0) | 42 | 63 | 3 s, seed 1, 9:28 | 3 s, seed 2, 13:10 |
| porch | 3, 3, 3, 3 | 3, 3, 3, 3 | 0 (0.0) | 0 (0.0) | 0 | 0 | 3 s, seed 3, 11:28 | 3 s, seed 3, 11:57 |

| whole game | now | before |
|---|---|---|
| games finished | 4 of 4 | 4 of 4 |
| minutes | 9:47 to 12:29 | 11:49 to 14:27 |
| downs in ten minutes | 1.26 | 1.55 |
| put at the goal | 0 | 0 |
| restarts | 0 | 2 |

Seconds are listed in seed order. Downs are all players' together; the number in brackets is per player in ten minutes of that act.

**How much this proves:** rows of acts with five downs or fewer prove nearly nothing (the true value can be half to twice as much). Alone, 2.72 is close to the bar of 2.5 on 16 downs: these games do not settle which side it is on. With four, 1.26 against a floor of 2 is a wider gap, on 4 games.

## Seconds to look at

Whole games (game time):
- mission 11, `wagons`, alone, seed 1, 10:12: put at the goal
- mission 11, `wagons`, alone, seed 4, 8:43: put at the goal
- mission 11, `wagons`, alone, seed 4, 6:51: 54 s of quiet
- mission 11, `run`, four, seed 4, 7:07: 51 s of quiet
- mission 11, `chase`, alone, seed 1, 2:42: 50 s of quiet (and the 297 s game)
- mission 11, `chase`, four, seed 3, 2:03: 43 s of quiet

Moments (time from the start of act `garage`):
- seed 1, 0:08 (also seeds 2, 3): `runs back` sees `in` 46%
- seed 1, 0:45: `stays behind` sees `falls` 27%
- seed 1, 0:46: `shoots elsewhere` sees `light` 10%
- seed 1, 0:47: `runs back` sees `falls` 23%
- seed 1, 0:52: `runs back` sees `look` 0%
- seed 3, 1:03: `shoots elsewhere` sees `look` 0%

## Left out, and why
- Times of single downs: the counter gives them per act only (in the .json: downs per act and seed).
- Pictures of the real game: `moments` was run with `--draw`, as ordered.
- Why any number is as it is: not my part.

Raw beside this file: moments-11.log and .json, acts-11-1.* and acts-11-4.* (.log has the counter's own tables, with near and attack shares).
