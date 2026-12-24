# The lab on cloud/next, ea800de7: missions 05, 07, 08, 10

next, 3 of 4 missions (lab 05, 07, 08, 10 on ea800de7), finished 05: 23/25, 07: 22/25, 08: 23/25. WHAT LOOKS BAD: MISSION 7, the ordinary player with seed 1 does not finish; with seed 2 he does (965 s), seeds 3 and 4 are playing. The game is not shut: in `water` he hops for 30 s at a bank at 478,-43,93, then gets into a vehicle there and pushes it for minutes against something near 472,-43,87 instead of getting out. Trial, seed 1: 676 s. Mission 5: nothing new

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

## Mission 07: 22 of 25 finished

Not finished:

- control 1: no end, in `water` after 480 s. On trial: not played
- stranger 2: time was up, in `dam` after 1500 s. On trial: not played
- stranger 1: time was up, in `drum` after 1500 s. On trial: not played

Standstills and hanging: 10 places

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `horse` | 475, -40, 162 | backtracker 2, jumper 2, pacifist 1, pair 1+2, speedrunner 1+2, trespasser 1 | 14x, up to 25 s | there too: driver 2 |
| `tide` | 445, -41, 208 | driver 1, pacifist 2, pair 1, runner 1, trespasser 1, vandal 1 | 6x, up to 18 s | there too: backtracker 1 |
| `horse` | 457, -41, 141 | backtracker 1, driver 1, runner 1, vandal 1, wanderer 2 | 5x, up to 31 s | there too: wanderer 1 |
| `drum` | 475, -43, 100 | jumper 2, pair 1, vandal 2, wanderer 1 | 4x, up to 20 s, 1x to the end of the act or game | not there, 2 same games played |
| `water` | 478, -42, 93 | control 1, wanderer 1 | 2x, up to 21 s | there too: speedrunner 1 |
| `after` | 328, -44, 211 | driver 2, runner 2 | 2x, up to 14 s | not there, 1 same games played |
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

## Mission 08: 23 of 25 finished

Not finished:

- stranger 2: time was up, in `fall` after 1500 s. On trial: not played
- stranger 1: time was up, in `herald` after 1500 s. On trial: not played

Standstills and hanging: 1 places

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `bridge` | 151, -38, 290 | speedrunner 2 | 1x, up to 10 s | not played |

Falls: 10 places

| act | lands at | who (seed) | how deep |
|---|---|---|---|
| `herald` | 141, -34, 262 | pacifist 2, stranger 1+2 | 5x, 4 to 5 m |
| `queue` | 96, -38, 266 | jumper 1+2 | 3x, 4 to 4 m |
| `herald` | 154, -35, 248 | jumper 2, vandal 2 | 3x, 5 to 6 m |
| `queue` | 9, -16, 48 | trespasser 2, wanderer 2 | 2x, 5 to 5 m |
| `storm` | 435, -44, 188 | driver 2, runner 2 | 2x, 5 to 5 m |
| `swords` | 154, -35, 249 | control 1 | 1x, 6 to 6 m |
| `herald` | 134, -35, 256 | pacifist 1 | 1x, 5 to 5 m |
| `herald` | 144, -35, 250 | jumper 2 | 1x, 6 to 6 m |
| `fall` | 152, -34, 261 | jumper 2 | 1x, 4 to 4 m |
| `bridge` | 136, -35, 247 | vandal 2 | 1x, 6 to 6 m |

The lab's own list:

- stranger lost, `battle`, 1x, stranger 1: 243 s, most of them with enemies about, without getting nearer, still 36 m to go. Followed light "tieLamp" 3x, light "barfly/" 3x, light "footlight" 2x. At the goal there is light "footlight" and ligh (147, -37, 231)
- moment missed, `death` second, 4x, moment goes down 1, moment plays along 1, moment shoots elsewhere 1, moment stays behind 1: stays behind: "second" in sight for 23% of the 8.5 s, more than half is needed (147, -34, 259)
- moment missed, `death` theirs, 4x, moment goes down 1, moment plays along 1, moment shoots elsewhere 1, moment stays behind 1: stays behind: "theirs" in sight for 14% of the 6.0 s, more than half is needed (144, -34, 261)
- moment missed, `death` fall, 3x, moment goes down 1, moment plays along 1, moment stays behind 1: stays behind: "fall" in sight for 1% of the 3.5 s, more than half is needed (145, -34, 258)
- moment missed, `death` rise, 3x, moment goes down 1, moment plays along 1, moment stays behind 1: stays behind: "rise" in sight for 49% of the 6.5 s, more than half is needed (143, -34, 262)
- moment missed, `death` first, 3x, moment goes down 1, moment plays along 1, moment shoots elsewhere 1: plays along: "first" in sight for 43% of the 6.0 s, more than half is needed (144, -34, 259)
- moment missed, `death` cut, 2x, moment plays along 1, moment stays behind 1: stays behind: "cut" in sight for 30% of the 9.0 s, more than half is needed (145, -34, 259)
- moment missed, `death` king, 1x, moment shoots elsewhere 1: shoots elsewhere: "king" in sight for 38% of the 14.6 s, more than half is needed (144, -34, 260)

Moment games without a miss: 10 of 14.
