# pushes-3

Part 1 (16-first-day, 4 players): the bar HOLDS: downs x1.14 (limit x1.25), finished 12 of 12 against 12 of 12; not settled: the range crosses 1.25 (24% of resamples are over it).  
Part 2 (16-first-day, 1 player): the bar HOLDS: downs x0.96 (limit x1.25), finished 12 of 12 against 12 of 12; the whole range is under the bar.  
Part 3 (14-office-hours, 4 players): not finished yet.  

| mission | players | variant | games | minutes played | downs | downs of one player in 10 min | finished | restarts | acts skipped | health lost a minute, each player | crashed / cut |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 16-first-day | 4 | before | 12 | 134.8 | 135 | 2.50 | 12 | 3 | 0 | 25.7 | 0 / 0 |
| 16-first-day | 4 | with | 12 | 141.7 | 162 | 2.86 | 12 | 4 | 0 | 28.2 | 0 / 0 |
| 16-first-day | 1 | before | 12 | 147.1 | 35 | 2.38 | 12 | 11 | 0 | 33.7 | 0 / 0 |
| 16-first-day | 1 | with | 12 | 144.5 | 33 | 2.28 | 12 | 9 | 0 | 35.6 | 0 / 0 |

## How sure

95 % range from 20 000 resamples of the 12 seeds (before and with of a seed kept together).

| part | difference in the rate (with − before) | range | ratio | range |
|---|---|---|---|---|
| 1 | +0.35 | -0.36 to +1.00 | x1.14 | x0.87 to x1.48 |
| 2 | -0.10 | -0.27 to +0.03 | x0.96 | x0.87 to x1.01 |

## Seeds that differ most

- Part 1: rate higher with pushes in 7 of 12 seeds. Most different: seed 1: 3 downs in 9.8 min before, 17 in 11 with; seed 2: 25 downs in 14.1 min before, 9 in 9.5 with; seed 5: 12 downs in 12.1 min before, 19 in 12.7 with; seed 7: 18 downs in 12.3 min before, 23 in 12.8 with.
- Part 2: rate higher with pushes in 2 of 12 seeds. Most different: seed 3: 2 downs in 10.4 min before, 1 in 10.4 with; seed 2: 5 downs in 14.2 min before, 4 in 12.3 with; seed 1: 6 downs in 13.3 min before, 6 in 14 with; seed 5: 2 downs in 12.4 min before, 2 in 11.5 with.

## Downs by act

- Part 1 (downs / minutes, before then with): wall 43/40.7 → 40/39.3, breach 37/23.3 → 42/22.6, quad 32/20.4 → 53/31.5, hill 23/17.1 → 27/14.5, king 0/27.9 → 0/27.7, class 0/5.9 → 0/6.2
- Part 2 (downs / minutes, before then with): wall 16/45.7 → 13/43.3, breach 5/20.4 → 7/21.3, quad 10/33.8 → 10/34.7, hill 4/12.4 → 3/10.5, king 0/28.1 → 0/27.9, class 0/7.1 → 0/7.3


## What was run and what was left out

- before 39fb8d6b7, with cc7d4dcb3, each in its own worktree, `tools/cloud/setup.sh --no-check`, same `inputs.json` in both: core 1224-2228, models 1224-2211, three packs 1224-2101, two 1224-0802, one 1223-1917 (all cloud-inputs-); `buildings/index.json` 95284147.
- `zz-pushes.ts <mission> <players> <seed> <seed> 20`, one process and one output file for each game, 4 side by side on 4 processors, before and with interleaved. No game repeated for its result or left out.
- "Put at the goal" is not something this script records (its `helped` is revivals). "Acts skipped" counts the acts that ended lost, stuck or late, after which the lab begins the next one.
- Raw lines: `answers/pushes-3-rows.txt`.
