# The lab on cloud/next: missions 05, 07, 08, 10

next, 4 of 4 missions, WHAT LOOKS BAD: mission 7 on 8b7418c6 can be finished, but in `horse` whoever steps off the glass boat at 472,-39,165 does not get back on it (7 of 23 games, 60 to 170 s, trial 32 s at most), and at the drum (475,-44,100) most are held 10 to 27 s. Missions 5, 8, 10: nothing new that stops anybody. Lab, finished: 05: 14/16 on 53d2176c (stopped for the time, not all games played), 05: 23/25 on ea800de7, 07: 23/25 on 8b7418c6, 07: 22/25 on ea800de7, 08: 23/25 on 53d2176c, 08: 23/25 on ea800de7, 10: 23/25 on 53d2176c, 10: 23/25 on ea800de7

`npm run lab -- <mission> --seeds 2`, all games, four at a time, up to 25 minutes to finish. Finished: without the moment games. A standstill: he wants to go and stays within 1.2 m for 10 s. A fall: more than 4 m. Both are logged by a watcher beside the lab, which changes nothing.
Trial is 2e34ca2f with the pack of its own inputs.json. Between the two differ the code, the pack (next has the new ground) and the lab's player, who is newer on next.

Commits: 05, 07, 08 and 10 were first played on ea800de7, so WITHOUT the wall repair of the soldiers (170ff478). Mission 7 again on 8b7418c6, which contains 53d2176c and the finished mission 7. With the time left 10, 08 and 05 again on 53d2176c. Each heading names its commit.

## What to know before 19:30

- **Nobody but the stranger fails.** The stranger knows nothing and does not look at the marker. He runs out of time in all four missions, and on trial as well.
- **Mission 7, ordinary player (control), four seeds.** 8b7418c6: 701, 765, 748, 741 s. Trial: 676, 787, 1002, 787 s. On ea800de7 seed 1 did not get out of `water` (478, -43, 93), new since 6cd9f572; seeds 2 to 4 finished. On 8b7418c6 five others still stand at that bank, one of them (jumper 1) needs 303 s for `water`, but all get out.
- **Mission 7, `horse`, 472, -39, 165, longer than before.** Backtracker 1, driver 1 and 2, runner 1 and 2, vandal 1 and trespasser 1 stand there for 60 to 170 s. Looked at in driver 1: he steps off the glass boat onto a small floating piece (top at -39.5). The boat lies still 5 m away with nobody aboard, the goal is on the boat, he walks and jumps towards it and does not come nearer. The map blocks nothing there; what holds him was not found. The act ends by itself after about 211 s, so nobody is stuck for good, but he misses the horse. On trial and on ea800de7 nobody stands in `horse` for more than 32 s at a time. (Driver, runner and vandal with the same seed are often the same game.)
- **Mission 7, `drum`, 475, -44, 100.** Now most games are held there, on ea800de7 four, on trial three. In control 1 the bus stops beside the drum, he gets out between it and 16 men, and it takes him 30 s to the drum. The act is not longer for it: median 49 s, trial 50 s.
- **Mission 7 as a whole is not slower:** median over the 16 games played on all three builds 980 s, ea800de7 1051 s, trial 1013 s.
- **Mission 8, `death`:** 4 of 14 moment games miss a part of the big moment, on trial the same four too.
- **The pair in mission 7** (two players) needs far more computing than one player. On 8b7418c6 both its games were first cut off at 300 s of computing while this machine played a lot at once. Played again with more room both finish, seed 1 after 917 s, seed 2 after 755 s. On trial both were cut off the same way; seed 1 played again finishes after 797 s, seed 2 was not played again. Whether the pair has become heavier cannot be said from this, because the load was not the same.
- **What this does not show:** how hard it is. The players who bring a mission to its end cannot be hurt and never run out of ammunition, so a deadly fall and the effect of the wall repair on hits and downs cannot be seen here. Falls are listed with their depth for that reason. In a hang or a stand only somebody who wants to move counts.

## Mission 05 on 53d2176c: 14 of 16 finished (stopped for the time, not all games played)

Not finished:

- stranger 1: time was up, in `coats` after 1500 s. On trial: not finished either, in `coats`
- stranger 2: time was up, in `coats` after 1500 s. On trial: not finished either, in `coats`

Standstills and hanging: 1 place

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `house` | 637, -40, -381 | wanderer 1 | 1x, up to 14 s | not there, 1 of these 1 games played |

Falls: 3 places

| act | lands at | who (seed) | how deep | on trial |
|---|---|---|---|---|
| `call` | 597, -37, -176 | backtracker 1, control 1, driver 1, jumper 1+2, pacifist 1, pair 1, runner 1, sitter 1, speedrunner 1, trespasser 1, vandal 1, wanderer 1+2 | 15x, 6 to 6 m | there too: pacifist 2, trespasser 2, wanderer 1 |
| `hall` | 857, -38, -538 | backtracker 1, control 1, jumper 1+2, sitter 2, trespasser 1, vandal 2 | 7x, 6 to 8 m | there too: pacifist 2, wanderer 1 |
| `hall` | 860, -40, -533 | wanderer 1 | 1x, 6 to 6 m | not there, 1 of these 1 games played |

Moment games without a miss: 7 of 7.

## Mission 05 on ea800de7: 23 of 25 finished

Not finished:

- stranger 1: time was up, in `coats` after 1500 s. On trial: not finished either, in `coats`
- stranger 2: time was up, in `coats` after 1500 s. On trial: not finished either, in `coats`

Standstills and hanging: 3 places

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `coats` | 870, -34, -565 | pacifist 2, trespasser 2 | 3x, up to 33 s | there too: trespasser 2 |
| `hall` | 845, -30, -550 | moment, runs back 1 | 1x, up to 12 s | not played |
| `house` | 637, -40, -381 | wanderer 1 | 1x, up to 14 s | not there, 1 of these 1 games played |

Falls: 3 places

| act | lands at | who (seed) | how deep | on trial |
|---|---|---|---|---|
| `call` | 597, -37, -176 | backtracker 1+2, control 1, driver 1+2, jumper 1+2, pacifist 1+2, pair 1+2, runner 1+2, sitter 1+2, speedrunner 1+2, trespasser 1+2, vandal 1+2, wanderer 1+2 | 25x, 6 to 6 m | there too: pacifist 2, trespasser 2, wanderer 1 |
| `hall` | 857, -38, -538 | backtracker 1, control 1, jumper 1+2, pacifist 2, sitter 2, speedrunner 2, trespasser 1, vandal 2 | 9x, 5 to 8 m | there too: pacifist 2, wanderer 1 |
| `hall` | 860, -40, -533 | wanderer 1 | 1x, 6 to 6 m | not there, 1 of these 1 games played |

Moment games without a miss: 7 of 7.

## Mission 07 on 8b7418c6: 23 of 25 finished

Not finished:

- stranger 2: time was up, in `drum` after 1500 s. On trial: not finished either, in `drum`
- stranger 1: time was up, in `drum` after 1500 s. On trial: not finished either, in `drum`

Standstills and hanging: 13 places

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `drum` | 475, -44, 100 | backtracker 1+2, control 1, driver 1, jumper 1+2, pacifist 1, pair 1, runner 1, speedrunner 2, trespasser 1, vandal 1+2, wanderer 1+2 | 18x, up to 27 s, 1x to the end of the act or game | there too: control 3, pacifist 1, sitter 2 |
| `water` | 478, -43, 93 | driver 1, jumper 1, runner 1, vandal 1+2 | 10x, up to 23 s, 5x to the end of the act or game | there too: pacifist 1, speedrunner 1 |
| `horse` | 457, -41, 141 | backtracker 2, pacifist 1+2, sitter 2, speedrunner 1+2, trespasser 2, vandal 2 | 9x, up to 31 s | there too: speedrunner 1, wanderer 1+2 |
| `horse` | 472, -39, 165 | backtracker 1, driver 1+2, runner 1+2, trespasser 1, vandal 1 | 8x, up to 170 s | there too: driver 2, runner 2 |
| `dam` | 458, -43, 46 | pacifist 2, pair 2, sitter 2, speedrunner 1, wanderer 1+2 | 7x, up to 13 s | there too: trespasser 1 |
| `dam` | 455, -42, 34 | pair 1, speedrunner 1+2, trespasser 2 | 4x, up to 30 s, 2x to the end of the act or game | not there, 3 of these 4 games played |
| `lake` | 433, -41, 94 | backtracker 2, sitter 2, trespasser 2, wanderer 2 | 4x, up to 16 s | not there, 3 of these 4 games played |
| `water` | 476, -44, 100 | pacifist 1, speedrunner 2, trespasser 2 | 3x, up to 14 s | not there, 2 of these 3 games played |
| `horse` | 453, -41, 134 | pair 1 | 2x, up to 12 s | not there, 1 of these 1 games played |
| `horse` | 427, -41, 123 | pair 1 | 2x, up to 11 s | there too: pair 1 |
| `bed` | 419, -42, 156 | stranger 1 | 1x, up to 14 s | not there, 1 of these 1 games played |
| `water` | 463, -43, 52 | pair 1 | 1x, up to 25 s | not there, 1 of these 1 games played |
| `after` | 328, -44, 211 | trespasser 1 | 1x, up to 14 s | not there, 1 of these 1 games played |

Falls: none

The lab's own list:

- stranger lost, `dam`, 2x, stranger 1, stranger 2: 81 s without getting nearer, still 56 m to go. Followed light "torchLight" 11x, light "fireLight" 10x, light "basketFire" 4x. At the goal there is light "basketFire" and light "wedgeLight", but it did (494, -41, 81)
- stranger lost, `bed`, 1x, stranger 1: 81 s without getting nearer, still 171 m to go. Followed light "torchLight" 18x, light "fireLight" 8x, light "bridgeLight" 8x. At the goal there is light "basketFire" and light "wedgeLight", but it di (427, -43, 193)
- stranger lost, `drum`, 1x, stranger 1: 81 s without getting nearer, still 119 m to go. Followed light "fireLight" 22x, light "bridgeLight" 9x, light "wagonLight" 6x. At the goal there is light "wagonLight", but it did not draw him (430, -43, 193)

Moment games without a miss: 7 of 7.

## Mission 07 on ea800de7: 22 of 25 finished

Not finished:

- control 1: no end, in `water` after 480 s. On trial: finished after 676 s
- stranger 2: time was up, in `dam` after 1500 s. On trial: not finished either, in `drum`
- stranger 1: time was up, in `drum` after 1500 s. On trial: not finished either, in `drum`

Standstills and hanging: 10 places

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `horse` | 475, -40, 162 | backtracker 2, jumper 2, pacifist 1, pair 1+2, speedrunner 1+2, trespasser 1 | 14x, up to 25 s | there too: driver 2, runner 2 |
| `tide` | 445, -41, 208 | driver 1, pacifist 2, pair 1, runner 1, trespasser 1, vandal 1 | 6x, up to 18 s | there too: backtracker 1, control 4, pacifist 2, pair 2, speedrunner 2 |
| `horse` | 457, -41, 141 | backtracker 1, driver 1, runner 1, vandal 1, wanderer 2 | 5x, up to 31 s | there too: speedrunner 1, wanderer 1+2 |
| `drum` | 475, -43, 100 | jumper 2, pair 1, vandal 2, wanderer 1 | 4x, up to 20 s, 1x to the end of the act or game | there too: control 3, pacifist 1, sitter 2 |
| `water` | 478, -42, 93 | control 1, wanderer 1 | 2x, up to 21 s | there too: pacifist 1, speedrunner 1 |
| `after` | 328, -44, 211 | driver 2, runner 2 | 2x, up to 14 s | not there, 2 of these 2 games played |
| `lake` | 420, -41, 170 | sitter 1 | 1x, up to 13 s | not there, 1 of these 1 games played |
| `tide` | 452, -41, 198 | trespasser 1 | 1x, up to 10 s | not there, 1 of these 1 games played |
| `lake` | 429, -41, 89 | sitter 2 | 1x, up to 12 s | not there, 1 of these 1 games played |
| `dam` | 454, -42, 38 | speedrunner 2 | 1x, up to 15 s | not there, 1 of these 1 games played |

Falls: none

The lab's own list:

- soldiers stacked, `rain`, 2x, driver 2, runner 2: two men in one place for 3 s (637, -41, 94)
- stranger lost, `dam`, 1x, stranger 1: 81 s without getting nearer, still 179 m to go. Followed light "torchLight" 17x, light "fireLight" 10x, light "basketFire" 8x. At the goal there is light "basketFire" and light "wedgeLight", but it di (430, -44, 199)
- cannot finish, `water`, 1x, control 1: left at "rain", nothing new for 4 minutes in "water" (479, -42, 78)
- soldiers stacked, `water`, 1x, pair 1: two men in one place for 3 s (442, -42, 187)

Moment games without a miss: 7 of 7.

## Mission 08 on 53d2176c: 23 of 25 finished

Not finished:

- stranger 2: time was up, in `herald` after 1500 s. On trial: not finished either, in `death`
- stranger 1: time was up, in `battle` after 1500 s. On trial: not finished either, in `herald`

Standstills and hanging: 1 place

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `bridge` | 151, -38, 290 | speedrunner 2 | 1x, up to 10 s | not there, 1 of these 1 games played |

Falls: 9 places

| act | lands at | who (seed) | how deep | on trial |
|---|---|---|---|---|
| `queue` | 96, -38, 266 | jumper 1+2 | 3x, 4 to 4 m | there too: speedrunner 2 |
| `herald` | 154, -35, 248 | jumper 2, vandal 2 | 3x, 5 to 6 m | not played |
| `queue` | 9, -16, 48 | trespasser 2, wanderer 2 | 2x, 5 to 5 m | not played |
| `storm` | 147, -35, 249 | stranger 1 | 1x, 6 to 6 m | there too: stranger 1 |
| `battle` | 97, -38, 270 | stranger 1 | 1x, 4 to 4 m | not there, 1 of these 1 games played |
| `swords` | 154, -35, 249 | control 1 | 1x, 6 to 6 m | not played |
| `herald` | 141, -34, 261 | stranger 2 | 1x, 5 to 5 m | there too: stranger 1 |
| `fall` | 148, -35, 250 | jumper 2 | 1x, 6 to 6 m | not played |
| `bridge` | 136, -35, 247 | vandal 2 | 1x, 6 to 6 m | not played |

The lab's own list:

- moment missed, `death` second, 4x, moment goes down 1, moment plays along 1, moment shoots elsewhere 1, moment stays behind 1: stays behind: "second" in sight for 23% of the 8.5 s, more than half is needed (147, -34, 259)
- moment missed, `death` theirs, 4x, moment goes down 1, moment plays along 1, moment shoots elsewhere 1, moment stays behind 1: stays behind: "theirs" in sight for 14% of the 6.0 s, more than half is needed (144, -34, 261)
- moment missed, `death` fall, 3x, moment goes down 1, moment plays along 1, moment stays behind 1: stays behind: "fall" in sight for 1% of the 3.5 s, more than half is needed (145, -34, 258)
- moment missed, `death` rise, 3x, moment goes down 1, moment plays along 1, moment stays behind 1: stays behind: "rise" in sight for 49% of the 6.5 s, more than half is needed (143, -34, 262)
- moment missed, `death` first, 3x, moment goes down 1, moment plays along 1, moment shoots elsewhere 1: plays along: "first" in sight for 43% of the 6.0 s, more than half is needed (144, -34, 259)
- moment missed, `death` cut, 2x, moment plays along 1, moment stays behind 1: stays behind: "cut" in sight for 30% of the 9.0 s, more than half is needed (145, -34, 259)
- moment missed, `death` king, 1x, moment shoots elsewhere 1: shoots elsewhere: "king" in sight for 38% of the 14.6 s, more than half is needed (144, -34, 260)

Moment games without a miss: 10 of 14.

## Mission 08 on ea800de7: 23 of 25 finished

Not finished:

- stranger 2: time was up, in `fall` after 1500 s. On trial: not finished either, in `death`
- stranger 1: time was up, in `herald` after 1500 s. On trial: not finished either, in `herald`

Standstills and hanging: 1 place

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `bridge` | 151, -38, 290 | speedrunner 2 | 1x, up to 10 s | not there, 1 of these 1 games played |

Falls: 10 places

| act | lands at | who (seed) | how deep | on trial |
|---|---|---|---|---|
| `herald` | 141, -34, 262 | pacifist 2, stranger 1+2 | 5x, 4 to 5 m | there too: stranger 1 |
| `queue` | 96, -38, 266 | jumper 1+2 | 3x, 4 to 4 m | there too: speedrunner 2 |
| `herald` | 154, -35, 248 | jumper 2, vandal 2 | 3x, 5 to 6 m | not played |
| `queue` | 9, -16, 48 | trespasser 2, wanderer 2 | 2x, 5 to 5 m | not played |
| `storm` | 435, -44, 188 | driver 2, runner 2 | 2x, 5 to 5 m | not played |
| `swords` | 154, -35, 249 | control 1 | 1x, 6 to 6 m | not played |
| `herald` | 134, -35, 256 | pacifist 1 | 1x, 5 to 5 m | not played |
| `herald` | 144, -35, 250 | jumper 2 | 1x, 6 to 6 m | not played |
| `fall` | 152, -34, 261 | jumper 2 | 1x, 4 to 4 m | not played |
| `bridge` | 136, -35, 247 | vandal 2 | 1x, 6 to 6 m | not played |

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

## Mission 10 on 53d2176c: 23 of 25 finished

Not finished:

- stranger 2: time was up, in `court` after 1500 s. On trial: not finished either, in `power`
- stranger 1: time was up, in `star` after 1500 s. On trial: not finished either, in `court`

Standstills and hanging: 4 places

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `star` | -159, -26, 647 | moment, stays behind 1 | 2x, up to 13 s | not played |
| `star` | -143, -25, 666 | stranger 1 | 1x, up to 19 s | not there, 1 of these 1 games played |
| `star` | -190, -24, 660 | stranger 1 | 1x, up to 11 s | not there, 1 of these 1 games played |
| `two` | -157, -26, 655 | pacifist 2 | 1x, up to 10 s | not there, 1 of these 1 games played |

Falls: 32 places

| act | lands at | who (seed) | how deep | on trial |
|---|---|---|---|---|
| `shot` | -189, -24, 660 | driver 2, runner 2, stranger 2, trespasser 2, vandal 2 | 18x, 5 to 10 m | there too: stranger 1 |
| `star` | -178, -25, 726 | driver 1, jumper 1+2, pacifist 2, pair 2, runner 1, sitter 2, speedrunner 2, trespasser 1+2, vandal 1+2, wanderer 1 | 13x, 4 to 10 m | not there, 1 of these 13 games played |
| `wire` | -154, -26, 667 | driver 2, jumper 2, pair 1, runner 2, sitter 2, speedrunner 2, trespasser 1+2 | 8x, 5 to 6 m | there too: pacifist 2, stranger 2 |
| `shot` | -198, -24, 672 | backtracker 2, driver 2, runner 2, stranger 1+2, trespasser 2, vandal 2 | 7x, 8 to 8 m | there too: stranger 1+2 |
| `houses` | -187, -24, 657 | stranger 1+2 | 6x, 7 to 10 m | there too: stranger 1 |
| `one` | -187, -24, 658 | stranger 1+2 | 4x, 8 to 11 m | there too: stranger 2 |
| `power` | -186, -24, 658 | stranger 1+2 | 4x, 8 to 10 m | there too: stranger 1 |
| `star` | -187, -24, 660 | pair 2, stranger 1 | 3x, 9 to 10 m | not there, 1 of these 2 games played |
| `wire` | -158, -26, 648 | pair 2, vandal 2 | 3x, 4 to 4 m | not played |
| `place` | -216, -24, 673 | stranger 1+2 | 2x, 9 to 9 m | there too: stranger 1+2 |
| `houses` | -166, -26, 666 | stranger 1+2 | 2x, 6 to 6 m | there too: stranger 1+2 |
| `houses` | -190, -19, 659 | stranger 2 | 2x, 5 to 5 m | not there, 1 of these 1 games played |
| `houses` | -193, -24, 670 | stranger 1+2 | 2x, 8 to 9 m | not there, 2 of these 2 games played |
| `wire` | -162, -25, 640 | control 1, speedrunner 1 | 2x, 5 to 6 m | not played |
| `power` | -198, -24, 672 | stranger 1+2 | 2x, 8 to 8 m | not there, 2 of these 2 games played |
| `star` | -190, -19, 659 | stranger 1 | 2x, 4 to 5 m | not there, 1 of these 1 games played |
| `market` | -204, -24, 643 | jumper 2 | 2x, 6 to 7 m | not played |
| `list` | -158, -26, 667 | stranger 1 | 1x, 5 to 5 m | there too: stranger 2 |
| `two` | -198, -24, 672 | stranger 1 | 1x, 8 to 8 m | not there, 1 of these 1 games played |
| `one` | -198, -24, 672 | stranger 2 | 1x, 8 to 8 m | not there, 1 of these 1 games played |
| `drag` | -187, -24, 658 | stranger 2 | 1x, 8 to 8 m | there too: stranger 1+2 |
| `drag` | -198, -24, 672 | stranger 2 | 1x, 8 to 8 m | not there, 1 of these 1 games played |
| `drag` | -174, -25, 667 | stranger 1 | 1x, 9 to 9 m | not there, 1 of these 1 games played |
| `star` | -170, -21, 660 | moment, runs back 1 | 1x, 5 to 5 m | not played |
| `market` | -190, -25, 629 | jumper 1 | 1x, 6 to 6 m | not played |
| `market` | -190, -24, 659 | pacifist 1 | 1x, 10 to 10 m | not played |
| `drag` | -162, -26, 640 | pacifist 1 | 1x, 5 to 5 m | not played |
| `market` | -215, -24, 642 | pair 2 | 1x, 8 to 8 m | not played |
| `wire` | -139, -26, 662 | backtracker 2 | 1x, 10 to 10 m | not played |
| `drag` | -160, -26, 666 | speedrunner 2 | 1x, 6 to 6 m | there too: stranger 1 |
| `drag` | -149, -26, 664 | pacifist 2 | 1x, 10 to 10 m | not there, 1 of these 1 games played |
| `power` | -175, -25, 667 | pair 2 | 1x, 9 to 9 m | not played |

The lab's own list:

- stranger lost, `houses`, 2x, stranger 1, stranger 2: 81 s without getting nearer, still 79 m to go. Followed light "droppedLight" 11x, light "bulbOut" 11x, light "candleIn" 6x. At the goal there is voice "held: Hello? Is it our turn?" and light "bulbOut (-176, -25, 727)
- stranger lost, `one`, 2x, stranger 1, stranger 2: 81 s without getting nearer, still 16 m to go. Followed light "bulbOut" 5x, light "engineLight" 2x, light "evening" 2x. At the goal there is light "bulbIn" and light "starLight", but it did not draw h (-183, -25, 673)
- stranger lost, `wire`, 2x, stranger 1, stranger 2: 81 s without getting nearer, still 44 m to go. Followed light "bulbOut" 11x, light "bulbIn" 9x, light "taperLight" 9x. At the goal there is light "herTorch" and light "bulbOut", but it did not draw hi (-189, -25, 685)
- stranger lost, `drag`, 2x, stranger 1, stranger 2: 81 s without getting nearer, still 45 m to go. Followed light "bulbIn" 3x, light "evening" 3x, light "bulbOut" 2x. At the goal there is light "bulbIn" and light "bulbOut", but it did not draw him (-186, -25, 697)
- stranger lost, `power`, 2x, stranger 1, stranger 2: 81 s without getting nearer, still 27 m to go. Followed light "bulbOut" 11x, light "bulbIn" 8x, light "evening" 4x. At the goal there is light "engineLight" and light "bulbOut", but it did not draw hi (-190, -14, 660)
- stranger lost, `two`, 1x, stranger 1: 81 s without getting nearer, still 63 m to go. Followed light "drillLampfire" 8x, light "bulbIn" 7x, voice "luis: Can I have my drill back?". At the goal there is light "candleIn", but it did not draw (-181, -25, 687)

Moment games without a miss: 7 of 7.

## Mission 10 on ea800de7: 23 of 25 finished

Not finished:

- stranger 2: time was up, in `court` after 1500 s. On trial: not finished either, in `power`
- stranger 1: time was up, in `court` after 1500 s. On trial: not finished either, in `court`

Standstills and hanging: 3 places

| act | place | who (seed) | how long | on trial |
|---|---|---|---|---|
| `star` | -159, -26, 647 | moment, stays behind 1 | 2x, up to 13 s | not played |
| `court` | -185, -17, 660 | stranger 2 | 1x, hangs in the air | not there, 1 of these 1 games played |
| `two` | -157, -26, 655 | pacifist 2 | 1x, up to 10 s | not there, 1 of these 1 games played |

Falls: 36 places

| act | lands at | who (seed) | how deep | on trial |
|---|---|---|---|---|
| `shot` | -189, -24, 660 | driver 2, runner 2, stranger 2, trespasser 2, vandal 2 | 18x, 5 to 10 m | there too: stranger 1 |
| `wire` | -152, -26, 666 | driver 2, pair 1+2, runner 2, speedrunner 2, trespasser 1+2, wanderer 1 | 10x, 6 to 6 m | there too: pacifist 2, stranger 2 |
| `star` | -177, -25, 726 | control 1, moment, runs back 1, pacifist 2, pair 2, speedrunner 2, stranger 1+2, wanderer 1+2 | 9x, 5 to 10 m | not there, 3 of these 9 games played |
| `power` | -186, -24, 659 | stranger 1+2 | 8x, 8 to 10 m | there too: stranger 1 |
| `shot` | -198, -24, 672 | backtracker 2, driver 2, runner 2, stranger 1+2, trespasser 2, vandal 2 | 7x, 8 to 8 m | there too: stranger 1+2 |
| `houses` | -185, -24, 668 | stranger 2 | 3x, 8 to 8 m | there too: stranger 2 |
| `two` | -186, -24, 659 | stranger 1 | 3x, 7 to 10 m | not there, 1 of these 1 games played |
| `place` | -216, -24, 673 | stranger 1+2 | 2x, 9 to 9 m | there too: stranger 1+2 |
| `houses` | -187, -24, 657 | stranger 1 | 2x, 8 to 9 m | there too: stranger 1 |
| `houses` | -193, -24, 670 | stranger 1+2 | 2x, 8 to 9 m | not there, 2 of these 2 games played |
| `list` | -158, -26, 667 | stranger 1+2 | 2x, 5 to 5 m | there too: stranger 2 |
| `list` | -185, -24, 668 | stranger 2 | 2x, 8 to 8 m | not there, 1 of these 1 games played |
| `drag` | -186, -24, 660 | stranger 2 | 2x, 8 to 8 m | there too: stranger 1+2 |
| `power` | -189, -24, 668 | stranger 1+2 | 2x, 10 to 10 m | there too: stranger 1 |
| `drag` | -164, -25, 666 | backtracker 1, speedrunner 2 | 2x, 6 to 6 m | there too: stranger 1 |
| `market` | -204, -24, 643 | jumper 2 | 2x, 6 to 7 m | not played |
| `wire` | -158, -26, 645 | jumper 2, vandal 2 | 2x, 4 to 5 m | not played |
| `drag` | -149, -26, 664 | pacifist 2, sitter 2 | 2x, 10 to 11 m | not there, 1 of these 2 games played |
| `houses` | -171, -25, 667 | stranger 1 | 1x, 6 to 6 m | there too: stranger 1 |
| `two` | -190, -19, 659 | stranger 1 | 1x, 5 to 5 m | not there, 1 of these 1 games played |
| `one` | -187, -24, 658 | stranger 1 | 1x, 8 to 8 m | there too: stranger 2 |
| `one` | -198, -24, 672 | stranger 1 | 1x, 8 to 8 m | not there, 1 of these 1 games played |
| `wire` | -162, -25, 640 | control 1 | 1x, 5 to 5 m | not played |
| `drag` | -185, -24, 668 | stranger 2 | 1x, 8 to 8 m | there too: stranger 1+2 |
| `drag` | -198, -24, 672 | stranger 2 | 1x, 8 to 8 m | not there, 1 of these 1 games played |
| `power` | -198, -24, 672 | stranger 1 | 1x, 8 to 8 m | not there, 1 of these 1 games played |
| `star` | -173, -21, 659 | moment, runs back 1 | 1x, 5 to 5 m | not played |
| `court` | -182, -20, 659 | stranger 2 | 1x, 4 to 4 m | not there, 1 of these 1 games played |
| `market` | -190, -25, 629 | jumper 1 | 1x, 6 to 6 m | not played |
| `drag` | -162, -21, 660 | backtracker 1 | 1x, 5 to 5 m | not played |
| `market` | -190, -24, 659 | pacifist 1 | 1x, 10 to 10 m | not played |
| `drag` | -162, -26, 640 | pacifist 1 | 1x, 5 to 5 m | not played |
| `star` | -188, -24, 660 | pair 1 | 1x, 9 to 9 m | not played |
| `wire` | -139, -26, 662 | backtracker 2 | 1x, 10 to 10 m | not played |
| `star` | -179, -16, 726 | backtracker 2 | 1x, 4 to 4 m | not played |
| `market` | -215, -24, 642 | pair 2 | 1x, 8 to 8 m | not played |

The lab's own list:

- stranger lost, `houses`, 2x, stranger 1, stranger 2: 81 s without getting nearer, still 48 m to go. Followed light "droppedLight" 7x, light "smallLight" 5x, light "evening" 4x. At the goal there is light "bulbOut" and light "hersIn", but it did not draw (-195, -25, 675)
- stranger lost, `drag`, 2x, stranger 1, stranger 2: 81 s without getting nearer, still 34 m to go. Followed light "musicLight" 5x, light "candleIn" 4x, light "smallLight" 4x. At the goal there is light "candleIn", but it did not draw him (-189, -25, 684)
- stranger lost, `power`, 2x, stranger 1, stranger 2: 81 s without getting nearer, still 83 m to go. Followed light "bulbOut" 8x, light "smallLight" 4x, light "mastRed" 3x. At the goal there is light "bulbOut", but it did not draw him (-175, -25, 741)
- stranger lost, `list`, 1x, stranger 2: 81 s without getting nearer, still 50 m to go. Followed light "hersIn" 10x, light "bulbOut" 7x, light "treeLight" 2x. At the goal there is light "bulbIn", but it did not draw him (-186, -17, 668)
- stranger lost, `two`, 1x, stranger 1: 81 s without getting nearer, still 37 m to go. Followed light "drillLampfire" 6x, light "bulbIn" 6x, light "candleIn" 3x. At the goal there is light "kingLampfire" and light "bulbIn", but it did not d (-190, -20, 660)
- stranger lost, `one`, 1x, stranger 1: 81 s without getting nearer, still 17 m to go. Followed light "droppedLight" 4x, light "candleIn" 3x, light "evening" 2x. At the goal there is light "kingLampfire" and light "bulbIn", but it did not d (-174, -25, 674)
- stranger lost, `wire`, 1x, stranger 1: 81 s without getting nearer, still 56 m to go. Followed light "bulbIn" 9x, light "drillLampfire" 6x, light "droppedLight" 4x. At the goal there is light "taperLight" and light "herTorch", but it did n (-180, -25, 636)

Moment games without a miss: 7 of 7.
