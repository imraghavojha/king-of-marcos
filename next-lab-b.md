# The lab on cloud/next, ea800de7: missions 05, 07, 08, 10

next, 1 of 4 missions (lab 05, 07, 08, 10 on ea800de7), finished 05: 23/25, 07: 20/23. WHAT LOOKS BAD: MISSION 7, the ordinary player with seed 1 does not finish; with seed 2 he does (965 s), seeds 3 and 4 are playing. The game is not shut: in `water` he hops for 30 s at a bank at 478,-43,93, then gets into a vehicle there and pushes it for minutes against something near 472,-43,87 instead of getting out. Trial, seed 1: 676 s. Mission 5: nothing new

`npm run lab -- <mission> --seeds 2`, all games, four at a time, up to 25 minutes to finish. Finished: without the moment games. A standstill: he wants to go and stays within 1.2 m for 10 s. A fall: more than 4 m. Both are logged by a watcher beside the lab, which changes nothing.
Trial is 2e34ca2f with the pack of its own inputs.json. Between the two differ the code, the pack (next has the new ground) and the lab's player, who is newer on next.

## Mission 05: 23 of 25 finished

Not finished:

- stranger 1: time was up, in `coats` after 1500 s. On trial: not finished either, in `coats`
- stranger 2: time was up, in `coats` after 1500 s. On trial: not finished either, in `coats`

Standstills and hanging: 3 places

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `coats` | 870, -34, -565 | pacifist 2, trespasser 2 | 3x, up to 33 s | there too: trespasser 2 |
| `hall` | 845, -30, -550 | moment, runs back 1 | 1x, up to 12 s | not played |
| `house` | 637, -40, -381 | wanderer 1 | 1x, up to 14 s | not there, 1 same games played |

Falls: 3 places

| act | lands at | who (seed) | how deep |
|---|---|---|---|
| `call` | 597, -37, -176 | backtracker 1+2, control 1, driver 1+2, jumper 1+2, pacifist 1+2, pair 1+2, runner 1+2, sitter 1+2, speedrunner 1+2, trespasser 1+2, vandal 1+2, wanderer 1+2 | 25x, 6 to 6 m |
| `hall` | 857, -38, -538 | backtracker 1, control 1, jumper 1+2, pacifist 2, sitter 2, speedrunner 2, trespasser 1, vandal 2 | 9x, 5 to 8 m |
| `hall` | 860, -40, -533 | wanderer 1 | 1x, 6 to 6 m |

Moment games without a miss: 7 of 7.

## Mission 07: 20 of 23 finished (still playing)

Not finished:

- control 1: no end, in `water` after 480 s. On trial: not played
- stranger 2: time was up, in `dam` after 1500 s. On trial: not played
- stranger 1: time was up, in `drum` after 1500 s. On trial: not played

Standstills and hanging: 10 places

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `horse` | 475, -40, 162 | backtracker 2, jumper 2, pacifist 1, pair 1, speedrunner 1+2, trespasser 1 | 11x, up to 25 s | not played |
| `tide` | 445, -41, 208 | driver 1, pacifist 2, pair 1, runner 1, trespasser 1, vandal 1 | 6x, up to 18 s | not played |
| `horse` | 457, -41, 141 | backtracker 1, driver 1, runner 1, vandal 1, wanderer 2 | 5x, up to 31 s | not played |
| `drum` | 475, -43, 100 | jumper 2, pair 1, vandal 2, wanderer 1 | 4x, up to 20 s, 1x to the end of the act or game | not played |
| `water` | 478, -42, 93 | control 1, wanderer 1 | 2x, up to 21 s | not played |
| `after` | 328, -44, 211 | driver 2, runner 2 | 2x, up to 14 s | not played |
| `lake` | 420, -41, 170 | sitter 1 | 1x, up to 13 s | not played |
| `tide` | 452, -41, 198 | trespasser 1 | 1x, up to 10 s | not played |
| `lake` | 429, -41, 89 | sitter 2 | 1x, up to 12 s | not played |
| `dam` | 454, -42, 38 | speedrunner 2 | 1x, up to 15 s | not played |

Falls: none

The lab's own list:

- soldiers stacked, `rain`, 2x, driver 2, runner 2: two men in one place for 3 s (637, -41, 94)
- stranger lost, `dam`, 1x, stranger 1: 81 s without getting nearer, still 179 m to go. Followed light "torchLight" 17x, light "fireLight" 10x, light "basketFire" 8x. At the goal there is light "basketFire" and light "wedgeLight", but it di (430, -44, 199)
- cannot finish, `water`, 1x, control 1: left at "rain", nothing new for 4 minutes in "water" (479, -42, 78)
- soldiers stacked, `water`, 1x, pair 1: two men in one place for 3 s (442, -42, 187)

Moment games without a miss: 7 of 7.
