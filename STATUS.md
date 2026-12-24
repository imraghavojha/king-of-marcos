state: working
step: the old walk before the new one, eight missions of sixteen

## The old walk, before the new one

`npm run lab -- curve all --crews 1,4 --seeds 2` on `build` 5a86579a, set up again, nothing of this branch in it. 8 of 16 missions.

| mission | alone: downs | minutes | finished | helped | with four: downs | minutes | finished | helped |
|---|---:|---:|---|---|---:|---:|---|---|
| 01-quiet-hours | 1.3 | 11:17, 11:02 | 2 of 2 | 1×, 2× | 2.2 | 6:49 | yes | 2× |
| 02-toll-road | 2.0 | 15:03, 9:25 | 2 of 2 | 1×, 1× | 0.0 | 7:05 | yes | no |
| 03-dine-in | 0.0 | 10:01, 10:50 | 2 of 2 | no | 0.0 | 9:32 | yes | no |
| 04-new-year | 3.9 | 14:27, 16:15 | 2 of 2 | 2×, 2× | 2.1 | 15:51 | yes | 2× |
| 05-still-water | 0.0 | 10:13, 10:03 | 2 of 2 | no | 0.5 | 5:10 | no | no |
| 06-home-court | 0.0 | 9:41, 9:23 | 2 of 2 | no | 0.0 | 7:03 | yes | no |
| 07-high-water | 0.7 | 16:33, 12:47 | 2 of 2 | no | 0.0 | 9:49 | yes | no |
| 08-command-performance | 3.8 | 11:41, 12:05 | 2 of 2 | 1×, no | 2.7 | 10:04 | yes | no |
| **the 8 so far** | 1.6 | 11.9 on average | 16 of 16 | 7 of 16 games | 1.1 | 8.9 on average | 7 of 8 | 2 of 8 games |

- Alone: two games, seeds 1 and 2, in this order. With four: one game, seed 1, as `curve` does it.
- **Downs** are for each player in ten minutes, over all games of the cell, as in the table of `curve`. **Minutes** are minutes:seconds of play, at most 20.
- **Finished** means the mission came to its end. **Helped** is how often `curve` put them at the goal, or began the next act, because nobody got nearer for two minutes. A mission can be finished and helped.
- Played one mission at a time (`curve 01`, `curve 02` …), so that every four could be pushed. The games are the same as those of `curve all`: same seeds, same crews, same 20 minutes.
- Not to the end: 05-still-water, 4 players, seed 1 (stopped at 5:10).

## Restarts on 5a86579a

Next, after the table above: `every-1` to `every-8`, `restart.ts`, every checkpoint of all sixteen missions loaded twice.

## Take over

Nothing new to take over here. The patches of the last job are still in `tests/needs/speed/`: 3, 6, 7, 8, 9, 10.

## Needs from others

Nothing yet.

