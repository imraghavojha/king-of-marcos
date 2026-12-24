state: working
step: the old walk before the new one, four missions of sixteen

## The old walk, before the new one

`npm run lab -- curve all --crews 1,4 --seeds 2` on `build` 5a86579a, set up again, nothing of this branch in it. 4 of 16 missions.

| mission | alone: downs | minutes | finished | helped | with four: downs | minutes | finished | helped |
|---|---:|---:|---|---|---:|---:|---|---|
| 01-quiet-hours | 1.3 | 11:17, 11:02 | 2 of 2 | 1×, 2× | 2.2 | 6:49 | yes | 2× |
| 02-toll-road | 2.0 | 15:03, 9:25 | 2 of 2 | 1×, 1× | 0.0 | 7:05 | yes | no |
| 03-dine-in | 0.0 | 10:01, 10:50 | 2 of 2 | no | 0.0 | 9:32 | yes | no |
| 04-new-year | 3.9 | 14:27, 16:15 | 2 of 2 | 2×, 2× | 2.1 | 15:51 | yes | 2× |
| **the 4 so far** | 2.0 | 12.3 on average | 8 of 8 | 6 of 8 games | 1.2 | 9.8 on average | 4 of 4 | 2 of 4 games |

- Alone: two games, seeds 1 and 2, in this order. With four: one game, seed 1, as `curve` does it.
- **Downs** are for each player in ten minutes, over all games of the cell, as in the table of `curve`. **Minutes** are minutes:seconds of play, at most 20.
- **Finished** means the mission came to its end. **Helped** is how often `curve` put them at the goal, or began the next act, because nobody got nearer for two minutes. A mission can be finished and helped.
- Played one mission at a time (`curve 01`, `curve 02` …), so that every four could be pushed. The games are the same as those of `curve all`: same seeds, same crews, same 20 minutes.
- Every game so far came to its end.

## Restarts on 5a86579a

| restart | the step itself, ms | longest of the 90 behind it, ms |
|---|---|---|
| 14-office-hours.0, step 8250 | 223 → 84 | 9 → 9 |
| 01-quiet-hours.0, step 9970 | 163 → 41 | 6 → 9 |
| 14-office-hours.1, step 4861 | 156 → 75 | 5 → 11 |
| 14-office-hours.0, step 2249 | 154 → 26 | 7 → 9 |
| 16-first-day.0, step 4861 | 152 → 38 | 4 → 8 |
| 09-top-down.2, step 4861 | 141 → 32 | 5 → 7 |
| 01-quiet-hours.0, step 3969 | 136 → 16 | 3 → 12 |
| 13-bus-loop.0, step 10862 | 136 → 29 | 3 → 5 |
| 13-bus-loop.0, step 4861 | 134 → 26 | 4 → 9 |
| 16-first-day.0, step 10862 | 109 → 42 | 2 → 4 |
| 16-first-day.2, step 4861 | 101 → 41 | 2 → 7 |
| 02-toll-road.1, step 4861 | 99 → 54 | 9 → 20 |
| 11-last-mile.1, step 4861 | 95 → 27 | 2 → 5 |
| 02-toll-road.0, step 4861 | 70 → 64 | 8 → 9 |
| 15-open-gym.0, step 2772 | 58 → 22 | 13 → 12 |
| 11-last-mile.0, step 4861 | 55 → 30 | 2 → 6 |
| 03-dine-in.1, step 2488 | 54 → 29 | 5 → 7 |
| 15-open-gym.0, step 8773 | 46 → 16 | 4 → 7 |
| 06-home-court.0, step 3545 | 45 → 10 | 7 → 4 |
| 06-home-court.1, step 3232 | 41 → 9 | 3 → 4 |
| 12-quiet-floor.2, step 4861 | 39 → 40 | 4 → 3 |
| 10-epiphany.0, step 4861 | 37 → 18 | 6 → 3 |
| 07-high-water.2, step 3958 | 34 → 19 | 5 → 6 |
| 08-command-performance.0, step 10862 | 29 → 16 | 2 → 5 |
| 08-command-performance.0, step 15545 | 27 → 11 | 2 → 4 |
| 08-command-performance.0, step 4861 | 27 → 23 | 4 → 8 |
| 05-still-water.1, step 2276 | 26 → 26 | 5 → 3 |
| 03-dine-in.0, step 2751 | 26 → 37 | 1 → 4 |
| 05-still-water.0, step 2353 | 25 → 26 | 4 → 3 |
| 06-home-court.2, step 3006 | 25 → 11 | 5 → 5 |
| 03-dine-in.2, step 2712 | 24 → 81 | 5 → 9 |
| 05-still-water.1, step 8277 | 22 → 9 | 1 → 2 |
| 12-quiet-floor.1, step 4861 | 22 → 25 | 1 → 2 |
| 07-high-water.1, step 3934 | 21 → 14 | 2 → 3 |
| 07-high-water.3, step 3899 | 20 → 12 | 2 → 3 |
| 07-high-water.0, step 2976 | 18 → 23 | 2 → 9 |
| **mean of 36** | **72 → 31** | **4 → 7** |

## Take over

Nothing new to take over here. The patches of the last job are still in `tests/needs/speed/`: 3, 6, 7, 8, 9, 10.

## Needs from others

Nothing yet.

