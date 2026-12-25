# seven-eight (commit 28c721a35)

**Holds: mission 7 moments; mission 8 `bridge` (over 60 s in 2 of 16 games); every step of mission 8 `death` and `fall`. Does not hold: mission 7 whole games (four players, seed 2: 123 s of quiet in `lake`); and, by mission 7's rule, runs back misses the first hit of `death` (`king`, seed 1) and of `fall` (`sparks`, all three seeds).**

Fresh worktree of 28c721a35; packs core 1224-2228, models 1224-2211, meshes, arba, audio 1224-2101, army and vehicles 1224-0802, blender 1223-1917; md5sum of buildings/index.json 1bb26d05. 4 processors.

## Part 1a: `acts 07 --seeds 1,2,3 --crews 1,4`

| | alone | four | older, c1bee71e (tester-k) alone / four |
|---|---|---|---|
| finished | 3 of 3 | 3 of 3 | 3 / 3 |
| minutes | 14:36 to 15:21 | 9:42 to 20:53 | 12:18-17:27 / 11:36-16:02 |
| downs in ten minutes | 1.8 | 1.2 (lab's bar 2 to 4.5) | 1.6 / 0.8 |
| put at the goal in `lake`, `horse`, `drift` | 0 | 0 | 0 / 3 |
| put at the goal elsewhere | 0 (seed 3 `dam`, known before: gone) | 1: `dam`, seed 2, 9:10 | 1 / 0 |
| longest quiet in `lake` | 32 s (seed 1) | **123 s** (seed 2, 13:14) | 43 s / 74 s |
| longest quiet in `horse` / `drift` | 16 / 18 s | 16 / 38 s | |

Three games a crew are very few.

The one bad game is four players, seed 2 (traced in `seven-eight.trace07-four-seed2.txt`):
- `lake`, 13:14 to about 15:20: player 1 drives to (433, -39, 86) at about 13:40 and stays there. The other three stand at (468, -41, 161) until about 14:10, then walk to about (420, -41, 175) and stand there. The goal shown is (416, -39, 177).
- `dam`, put at the goal at 9:10: from about 7:00 the players are spread 30 to 150 m from the goal (464, -41, 46) and mostly go no nearer; one was at it at 7:00.

## Part 1b: `moments 07 --draw --seeds 3`

Players (of 7) who saw the step, seeds 1/2/3. Holds: every step 6 of 7 or more, first hit and finish (`bridge`) missed by nobody.

| | pin | gives | run | swept | bridge | lookback |
|---|---|---|---|---|---|---|
| now, 28c721a35 | 7/7/7 | 7/7/7 | 7/7/6 | 7/7/7 | 7/7/7 | 7/7/7 |
| a06459f2 (tester-m) | 7/7/7 | 7/7/7 | 7/7/6 | 7/7/7 | 7/7/7 | 7/6/7 |
| 825dee30 (tester-i), c1bee71e (tester-k) | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 |

The one miss: runs back, seed 3, `run` 49 % of 3.0 s. Near the lens: under 5 % in every step in two of three seeds (`run` 6 % in seed 1).

## Seconds to look at
- 07 four, seed 2, 13:14 to 15:20, `lake`: 123 s with nothing
- 07 four, seed 2, about 7:00 to 9:10, `dam`: nobody gets on, put at the goal
- 07 alone, seed 1, 9:06, `lake`: 32 s quiet

## Left out
Nothing in part 1. Only the one bad game was traced.

## Part 2a: `acts 08 --seeds 9-24 --crews 1`, with and without the audience that eats

| 16 games, alone | with (28c721a35) | without (5366b4994) |
|---|---|---|
| finished | 16 | 16 |
| `bridge` lasted over 60 s | **2** (seed 18: 121 s, seed 20: 78 s) | 2 (seed 13: 73 s, seed 19: 154 s) |
| `bridge` length, shortest to longest | 0:25 to 2:01 | 0:27 to 2:34 |
| game length | 9:19 to 12:22, mean 10:34 | 9:17 to 12:09, mean 10:26 |
| downs, all games | 56 (3.3 in ten minutes) | 47 (2.8 in ten minutes) |
| lab's bar for downs, 1 to 2.5 | too many | too many |
| put at the goal | 7 | 6 |
| health a minute in `bridge` / downs in ten minutes there | 25 / 1.7 | 64 / 4.8 |

I read "`bridge` over 60 s" as the act lasting longer than 60 s (its longest quiet is 10 s in both).
Downs and length: the length is the same. The downs differ by 9, which counts of this size can do by chance, so I cannot say they are either the same or different.
Put at the goal (the lab names the act that runs in that second; in mission 1 it was the end of the act before): with, `swords` in seeds 9, 13, 16, 17, 22 and `death` in 13, 16; without, `swords` in 11, 17, 22, 24, `herald` in 16, `bridge` in 19. Not traced.

## Part 2b: `moments 08 --draw --seeds 3` (28c721a35)
The lab plays both big acts, `death` and `fall`. The order gives no bar here; I used the one for mission 7.

| `death` | king | first | second | fall | cut | rise | theirs |
|---|---|---|---|---|---|---|---|
| seen by, seeds 1/2/3 | 6/7/7 | 7/6/7 | 7/6/6 | 7/7/6 | 6/7/5 | 7/7/7 | 7/7/7 |

| `fall` | sparks | mast | trees | castle | grid | look back |
|---|---|---|---|---|---|---|
| seen by, seeds 1/2/3 | 6/6/6 | 7/7/6 | 7/7/7 | 7/7/7 | 7/7/7 | 7/7/7 |

All steps hold (6 of 7 in two of three seeds). `death`: in seed 3 `shoots elsewhere` was not played to `second`, `fall` and `cut`. Near the lens: under 5 % everywhere.

## Seconds to look at, mission 8 (from the start of the lab's recording of the act to where the miss ends)
| act | seed | time | player | step, share in sight |
|---|---|---|---|---|
| death | 1 | 0:16 | runs back | `king` (first hit) 18 % |
| death | 1 | 0:42 | runs back | `cut` 2 % |
| death | 2 | 0:23 | runs back | `first` 48 % |
| death | 2 | 0:26 | shoots elsewhere | `second` 42 % |
| death | 3 | 0:44 | runs back | `cut` 45 % |
| fall | 1, 2, 3 | 0:14 | runs back | `sparks` (first hit) 43, 43, 49 % |
| fall | 3 | 0:26 | runs back | `mast` 1 % |

Whole games, `bridge` over 60 s: with the audience that eats, seed 18 (121 s) and seed 20 (78 s).

## Left out
Part 2: the games where somebody was put at the goal (7 with, 6 without) were not traced. With three seeds, one player decides a step's pass in a seed.
