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

Next, after the table above: `every-1` to `every-8`, `restart.ts`, every checkpoint of all sixteen missions loaded twice.

## Take over

Nothing new to take over here. The patches of the last job are still in `tests/needs/speed/`: 3, 6, 7, 8, 9, 10.

## Needs from others

Nothing yet.

