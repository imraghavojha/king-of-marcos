**Only part 1 fails** (mission 13): four players, seed 4, somebody put at the goal in `out` at 8:51; alone, `out` quiet 17 s (bar 15 s) in seeds 3 and 6. Mission 14 moments, mission 15 and mission 14 whole games hold.

# after-repairs-13-15, commit 848d9849a

City index 95284147; packs of tools/cloud/inputs.json in that commit (cloud-inputs-1223-1917, -1224-0802, -1224-2101, -1224-2211, -1224-2228). 4 processors, one count at a time.

## Part 1: mission 13, whole games (bar: fails)

| crew | seed | finished | minutes | downs | restarts | put at goal | longest quiet in `out` (bar 15 s) |
|---|---|---|---|---|---|---|---|
| alone | 1 | yes | 8:09 | 0 | 0 | nobody | 14.8 s at 7:00 |
| alone | 2 | yes | 8:01 | 0 | 0 | nobody | 9.4 s at 6:16 |
| alone | 3 | yes | 7:57 | 0 | 0 | nobody | 17.2 s at 5:56 **over** |
| alone | 4 | yes | 7:46 | 0 | 0 | nobody | 10.6 s at 6:15 |
| alone | 5 | yes | 8:05 | 0 | 0 | nobody | 14.6 s at 6:36 |
| alone | 6 | yes | 8:28 | 0 | 0 | nobody | 17.4 s at 6:50 **over** |
| alone | 7 | yes | 9:12 | 0 | 0 | nobody | 7.6 s at 7:20 |
| alone | 8 | yes | 7:51 | 1 | 0 | nobody | 11.0 s at 6:43 |
| four | 1 | yes | 7:58 | 0 | 0 | nobody | 8.8 s at 6:26 |
| four | 2 | yes | 8:08 | 2 | 0 | nobody | 11.6 s at 6:36 |
| four | 3 | yes | 7:45 | 2 | 0 | nobody | 12.4 s at 6:07 |
| four | 4 | yes | 9:58 | 13 | 0 | tower 7:51, out 8:51 | 0.0 s at 0:00 |

Alone: 8 of 8 finished, nobody put at the goal, 0.2 downs in ten minutes (1 down; bar 1 to 2.5, report only). `out` quiet is over 15 s in seeds 3 and 6.
Four: 4 of 4 finished, put at the goal in `tower` and in `out` (both seed 4), `out` quiet at most 12.4 s, 1.3 downs in ten minutes (17 downs; bar 2 to 4.5, report only).
Seed 4 with four had 13 downs in the one act `tower` (299 s): with that game 1.3 downs in ten minutes (17), without it 0.4 (4). Its `out` lasted 66 s with no quiet at all.
With 1 and 17 downs the rates prove little.

## Part 2: mission 14, moments --draw, seeds 3 (bar: holds)

`in` was seen by 7 of 7 in seeds 1, 2 and 3 (first hit and finish too: `out` and `in` 7/7/7). The known miss is there: seed 3, `runs back` has `street` in sight for 50% of 4.6 s. Seeds 1, 2, 3 otherwise: hook, out, round, rope, quiet 7/7/7, street 7/7/6.
Also from the lab, report only: something within 1.5 m of the lens is over its limit in 1 of 7 steps (`quiet`: 6%, 6%, 4% blocked; a parapet of house 37).

## Part 3: mission 15, disobedient players, alone, 5 seeds (bar: holds)

`ride` and `duel` were played in 5 of 5 for each of the 11 players, and all 56 games finished (55 plus the lab's control), no failure reported. As in tester-o's run, the lab's invincible finisher takes over after three minutes of disobedience, so every `duel` was played by it; the `ride` was over within the player's own three minutes only for `pair` seed 4 and `speedrunner` seeds 2 and 3 (seed 5 at 3:00).

| player | games | finished | `ride` | `duel` | game minutes, seeds 1-5 | on the hill first at, seeds 1-5 |
|---|---|---|---|---|---|---|
| backtracker | 5 | 5 | 5 | 5 | 9:44, 10:53, 11:26, 12:45, 10:45 | 6:51, 7:12, 8:22, 7:35, 7:41 |
| control | 1 | 1 | 1 | 1 | 7:58 | 5:10 |
| driver | 5 | 5 | 5 | 5 | 13:07, 14:04, 13:56, 13:15, 14:58 | 1:44, 11:35, 11:25, 10:17, 12:02 |
| jumper | 5 | 5 | 5 | 5 | 11:21, 11:14, 12:44, 10:17, 10:54 | 7:53, 8:24, 9:18, 7:52, 8:18 |
| pacifist | 5 | 5 | 5 | 5 | 10:17, 9:36, 10:18, 11:14, 9:53 | 7:01, 7:15, 6:55, 7:40, 6:29 |
| pair | 5 | 5 | 5 | 5 | 7:28, 8:07, 7:24, 6:37, 7:27 | 4:55, 5:34, 5:10, 3:41, 5:08 |
| runner | 5 | 5 | 5 | 5 | 13:07, 14:04, 13:56, 13:15, 14:58 | 1:44, 11:35, 11:25, 10:17, 12:02 |
| sitter | 5 | 5 | 5 | 5 | 10:41, 11:14, 12:43, 11:20, 11:18 | 7:37, 7:58, 8:23, 7:38, 8:19 |
| speedrunner | 5 | 5 | 5 | 5 | 8:34, 7:49, 8:34, 9:19, 9:08 | 5:40, 4:48, 4:12, 7:15, 5:00 |
| trespasser | 5 | 5 | 5 | 5 | 12:28, 12:01, 12:44, 12:55, 10:46 | 0:48, 8:28, 9:00, 1:09, 1:13 |
| vandal | 5 | 5 | 5 | 5 | 13:07, 12:33, 13:56, 10:38, 14:58 | 1:44, 10:02, 11:25, 8:35, 12:02 |
| wanderer | 5 | 5 | 5 | 5 | 11:17, 12:08, 11:54, 11:04, 11:54 | 8:54, 8:31, 8:28, 1:51, 8:28 |

First up the hill (areas `blanco` and `heights` of places.ts) before the ride ended:

| player, seed | on the hill at | `ride` ends | `duel` ends | game over at (minutes of the whole game) |
|---|---|---|---|---|
| trespasser 1 | 0:48 | 7:34 | 9:10 | 12:28 |
| trespasser 4 | 1:09 | 7:17 | 9:49 | 12:55 |
| trespasser 5 | 1:13 | 6:26 | 7:40 | 10:46 |
| driver 1 | 1:44 | 8:39 | 9:52 | 13:07 |
| runner 1 | 1:44 | 8:39 | 9:52 | 13:07 |
| vandal 1 | 1:44 | 8:39 | 9:52 | 13:07 |
| wanderer 4 | 1:51 | 6:39 | 7:54 | 11:04 |

First of all: `trespasser` seed 1, on the hill at 0:48; its game lasted 12:28. `runner`, `driver` and `vandal` seed 1 have the same times, so 55 games are fewer than 55 samples. `duel` lasted 1:48 to 1:50 in 12 games.

## Part 4: mission 14, whole games, four players, seeds 1 to 4 (bar: holds)

| seed | finished | minutes | downs | restarts | put at the goal (act, time) | most downs in one act |
|---|---|---|---|---|---|---|
| 1 | yes | 8:17 | 5 | 0 | `last` 8:16 | 5 in `learned` |
| 2 | yes | 9:39 | 8 | 1 | `gun` 7:10 | 8 in `gun` |
| 3 | yes | 8:06 | 1 | 0 | nobody | 1 in `store` |
| 4 | yes | 13:37 | 23 | 1 | nobody | 12 in `gun` |

All 4 finished. Put at the goal: seed 1 in `last` (an act under a second long) at 8:16, seed 2 in `gun` at 7:10. The counter gives the act and the time, not which player or what place.
Downs in ten minutes 2.3 (37). Seed 4 had 12 downs in the one act `gun`: without that game 1.3 (14).

## Seconds to look at

| mission, act | game | minute:second | what happens |
|---|---|---|---|
| 13 `out` | four, seed 4 | 8:51 | got no further for two minutes and was put at the goal (breaks the bar) |
| 13 `tower` | four, seed 4 | 7:51 | got no further for two minutes and was put at the goal; 13 downs in this act |
| 13 `out` | alone, seed 6 | 6:50 | 17.4 s quiet (breaks the bar) |
| 13 `out` | alone, seed 3 | 5:56 | 17.2 s quiet (breaks the bar) |
| 15 before `ride` | `trespasser`, seed 1 | 0:48 | on the hill, almost seven minutes before the ride ends |
| 14 `gun` | four, seed 2 | 7:10 | put at the goal |
| 14 `last` | four, seed 1 | 8:16 | put at the goal |
| 14 `gun` | four, seed 4 | whole act (4:44 at the longest of the four) | 12 downs; the counter gives no times for downs |
| 14 moments | seed 3, `runs back` | `street` | in sight for 50% of 4.6 s (known) |

## Left out, and why
- No game left out or repeated, no crash. The labs exit 1 when a figure is outside their own bars; that is not a crash.
- Part 1: downs are report only; 1 down alone and 17 with four prove little. Parts 1 and 4 have 4 to 8 games a row, part 3 has 5 a player.
- Part 2: `--draw` draws from what the simulation knows; no pictures from the real game, and nothing was looked at by eye.
- The counter gives no seconds for downs or restarts. No pictures, no judging.

Raw files: `after-repairs-13-15-raw/`.
