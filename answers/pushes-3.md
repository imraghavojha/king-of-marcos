# pushes-3: soldiers and players who push each other

Part 1, 13-bus-loop, 4 players: **downs hold, "as many finished" does not** (10 finished with the pushes, 11 before; one game in twelve, which proves nothing either way).
Part 2, 13-bus-loop, 1 player: **holds** (0.79 downs in ten minutes against 0.80, 12 of 12 finished both ways). Nine downs on each side, so this proves little: the true value of each can be anything from half to twice as much.
Part 3, 11-last-mile, 4 players: **holds** (1.99 downs in ten minutes against 1.78, 12 finished with the pushes, 11 before).

| mission | players | games each | minutes played before / with | downs of one player in ten minutes before / with | raw downs before / with | finished before / with | restarts before / with | put at the goal before / with | health lost a minute, one player, before / with |
|---|---|---|---|---|---|---|---|---|---|
| 13-bus-loop | 4 | 12 | 126.9 / 128.4 | 2.19 / 2.12 (with is 0.97 of before; bar 2.73) | 111 / 109 | 11 / 10 | 5 / 5 | 0 / 2 | 29.2 / 29.1 |
| 13-bus-loop | 1 | 12 | 113.1 / 114.6 | 0.80 / 0.79 (with is 0.99 of before; bar 1.00) | 9 / 9 | 12 / 12 | 0 / 1 | 0 / 0 | 24.2 / 21.2 |
| 11-last-mile | 4 | 12 | 148.7 / 139.7 | 1.78 / 1.99 (with is 1.12 of before; bar 2.23) | 106 / 111 | 11 / 12 | 7 / 3 | 1 / 0 | 21.9 / 24.1 |

## How sure
- 13-bus-loop, 4 players: the difference in downs (with minus before) is between -0.6 and +0.4 per ten minutes, the ratio between 0.74 and 1.18 (95 %, resampling the 12 seeds 20,000 times). The whole range is under the bar of 1.25. A seed stops being the same game after the first push, so the pairs are only paired at the start. Three of the 12 pairs (seeds 6, 10, 11) came out identical in every number the row has.

- 13-bus-loop, 1 player: difference -0.26 to +0.21 per ten minutes, ratio 0.67 to 1.29. The top of the range is just over the bar. Six of the 12 pairs (seeds 1, 2, 4, 7, 10, 11) came out identical.
- 11-last-mile, 4 players: difference -0.09 to +0.52 per ten minutes, ratio 0.95 to 1.28. The measured 1.12 is under the bar, but the top of the range is just over 1.25.
- Restarts and games finished are too few to compare anywhere.

## Seconds to look at (13-bus-loop, 4 players)
Times are minute:second of the whole game, from the act lengths in the row (rounded to 0.1 min). The row does not say when inside an act somebody went down.
- seed 7, with: act tower from 4:48 to about 10:12 ends "stuck" with 19 downs (before: done, 16 downs, 7.2 min). Not finished.
- seed 8, with: act tower from 4:00 to about 9:06 ends "stuck", 10 downs (before: done, 9 downs). Not finished.
- seed 9, before: act out from 8:06 to the 20 minute limit, 16 downs (with: done in 9.7 min, 2 downs). The only game "before" did not finish.
- seed 5, with: act out from 7:00 to 15:30, 8 downs (before: 1.8 min, none).
- seed 4, with: act tower from 4:30 to 9:30, 9 downs (before: 2.4 min, 4 downs).


## Seconds to look at (13-bus-loop, 1 player)
- seed 5, with: act tower takes 4.1 min with 2 downs and one restart (before: 2.3 min, 1 down). It differs most; the other seeds differ by one down at most.

## Seconds to look at (11-last-mile, 4 players)
- seed 4, with: act wagons from 6:06 to 9:12, 9 downs, then act gold from 10:18 to 11:36, 3 downs (before: wagons 6:24 to 12:48, 8 downs; none in gold).
- seed 1, before: act wagons, 5 downs in 1.7 min (with: 3). The game with 9 downs before and 6 with.
- seed 11, with: act wagons from 9:24 to 12:36, 7 downs (before: from 10:24 to 12:00, 4 downs).
- seed 7, with: act wagons from 6:42 to 14:30, 16 downs (before: from 11:36 to 16:06, 15 downs). The heaviest act of both.
- seed 2, before: act wagons from 6:24 to 11:18 ends "stuck" (with: done in 1.7 min). The only game of this mission that did not finish.

## How it was counted
- Before 39fb8d6b7, with cc7d4dcb3, a clean worktree each, `tools/cloud/setup.sh --no-check`. Packs: core cloud-inputs-1224-2228, meshes and arba cloud-inputs-1224-2101; buildings index 95284147 in both.
- `tools/lab/zz-pushes.ts <mission> <players> <first> <last> 20`, seeds 1-3, 4-6, 7-9, 10-12, four processes side by side on one 4-processor machine, before and with next to each other. Raw ROW lines: answers/pushes-3-raw/.
- Downs in ten minutes = downs x 10 / (players x minutes). Health lost = hurt / (players x minutes).
- "Put at the goal": the row has no such number (its `helped` is players picked up). I counted acts that did not end "done" and after which the lab went on to the next act.

## Left out
No game left out, none repeated, no crash and no game cut for computing time: 72 of 72.
