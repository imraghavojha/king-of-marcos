# pushes-3

Part 1 (16-first-day, 4 players): the bar HOLDS: downs x1.14 (limit x1.25), finished 12 of 12 against 12 of 12; not settled: the range crosses 1.25 (24% of resamples are over it).  
Part 2 (16-first-day, 1 player): the bar HOLDS: downs x0.96 (limit x1.25), finished 12 of 12 against 12 of 12; the whole range is under the bar.  
Part 3 (14-office-hours, 4 players): the bar DOES NOT HOLD: downs x1.03 (limit x1.25), finished 11 of 12 against 12 of 12 (seed 10 with pushes hit the 20-minute limit in "learned"); not settled: the range crosses 1.25 (16% of resamples are over it).  

| mission | players | variant | games | minutes played | downs | downs of one player in 10 min | finished | restarts | acts skipped | health lost a minute, each player | crashed / cut |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 16-first-day | 4 | before | 12 | 134.8 | 135 | 2.50 | 12 | 3 | 0 | 25.7 | 0 / 0 |
| 16-first-day | 4 | with | 12 | 141.7 | 162 | 2.86 | 12 | 4 | 0 | 28.2 | 0 / 0 |
| 16-first-day | 1 | before | 12 | 147.1 | 35 | 2.38 | 12 | 11 | 0 | 33.7 | 0 / 0 |
| 16-first-day | 1 | with | 12 | 144.5 | 33 | 2.28 | 12 | 9 | 0 | 35.6 | 0 / 0 |
| 14-office-hours | 4 | before | 12 | 116.9 | 107 | 2.29 | 12 | 3 | 0 | 29.3 | 0 / 0 |
| 14-office-hours | 4 | with | 12 | 121.9 | 115 | 2.36 | 11 | 4 | 1 | 29.0 | 0 / 0 |

## How sure

95 % range from 20 000 resamples of the 12 seeds (before and with of a seed kept together).

| part | difference in the rate (with − before) | range | ratio | range |
|---|---|---|---|---|
| 1 | +0.35 | -0.36 to +1.00 | x1.14 | x0.87 to x1.48 |
| 2 | -0.10 | -0.27 to +0.03 | x0.96 | x0.87 to x1.01 |
| 3 | +0.07 | -0.69 to +0.99 | x1.03 | x0.72 to x1.52 |

## Seeds that differ most

- Part 1: rate higher with pushes in 7 of 12 seeds. Most different: seed 1: 3 downs in 9.8 min before, 17 in 11 with; seed 2: 25 downs in 14.1 min before, 9 in 9.5 with; seed 5: 12 downs in 12.1 min before, 19 in 12.7 with; seed 7: 18 downs in 12.3 min before, 23 in 12.8 with.
- Part 2: rate higher with pushes in 2 of 12 seeds. Most different: seed 3: 2 downs in 10.4 min before, 1 in 10.4 with; seed 2: 5 downs in 14.2 min before, 4 in 12.3 with; seed 1: 6 downs in 13.3 min before, 6 in 14 with; seed 5: 2 downs in 12.4 min before, 2 in 11.5 with.
- Part 3: rate higher with pushes in 6 of 12 seeds. Most different: seed 10: 13 downs in 11.3 min before, 41 in 20 with; seed 1: 10 downs in 10.1 min before, 4 in 8.6 with; seed 8: 22 downs in 13 min before, 14 in 11.1 with; seed 2: 21 downs in 14.6 min before, 12 in 11.1 with.

## Downs by act

- Part 1 (downs / minutes, before then with): wall 43/40.7 → 40/39.3, breach 37/23.3 → 42/22.6, quad 32/20.4 → 53/31.5, hill 23/17.1 → 27/14.5, king 0/27.9 → 0/27.7, class 0/5.9 → 0/6.2
- Part 2 (downs / minutes, before then with): wall 16/45.7 → 13/43.3, breach 5/20.4 → 7/21.3, quad 10/33.8 → 10/34.7, hill 4/12.4 → 3/10.5, king 0/28.1 → 0/27.9, class 0/7.1 → 0/7.3
- Part 3 (downs / minutes, before then with): site 0/19.5 → 0/19.5, forge 4/8.2 → 4/8.2, store 15/20.9 → 17/24.5, gun 51/42.8 → 45/39.2, learned 37/25.7 → 49/30.2, last 0/0.0 → 0/0.0

## Seconds to look at

Times are minute:second from the start of the game. The lab counts downs; nobody has watched what happens at these seconds.

| mission | act | seed | players | variant | from | what the count shows | the same game without / with pushes |
|---|---|---|---|---|---|---|---|
| 14-office-hours | learned | 10 | 4 | with | 14:45 | 7 downs within 60 s; the game ends unfinished in this act at 20:00 | before: finished in 11.3 min, 5 downs in this act against 21 |
| 14-office-hours | learned | 10 | 4 | with | 15:49 | 8 downs within 60 s | as above |
| 16-first-day | breach | 1 | 4 | with | 4:14 | 6 downs within 60 s | before: 2 downs in the whole act |
| 16-first-day | hill | 1 | 4 | with | 6:54 | 6 downs within 60 s | before: no down in the act |

These four games were played a second time with a line printed at each down (an untracked copy of the lab's script, not committed). Their ROW lines came out identical to the first run. The times of every down are in `answers/pushes-3-downs.txt`.

## What this does not show

- 14-office-hours misses the bar on one game only. Seed 10 with pushes was still playing "learned" when the 20 minutes ran out; it was not lost, stuck or crashed. Whether it would have finished with more time was not run. That seed holds 41 of the 115 downs with pushes.
- One unfinished game in 12 does not show that the pushes make games unfinished more often.


## What was run and what was left out

- before 39fb8d6b7, with cc7d4dcb3, each in its own worktree, `tools/cloud/setup.sh --no-check`, same `inputs.json` in both: core 1224-2228, models 1224-2211, three packs 1224-2101, two 1224-0802, one 1223-1917 (all cloud-inputs-); `buildings/index.json` 95284147.
- `zz-pushes.ts <mission> <players> <seed> <seed> 20`, one process and one output file for each game, 4 side by side on 4 processors, before and with interleaved. No game repeated for its result or left out.
- "Put at the goal" is not something this script records (its `helped` is revivals). "Acts skipped" counts the acts that ended lost, stuck or late, after which the lab begins the next one.
- Raw lines: `answers/pushes-3-rows.txt`.
