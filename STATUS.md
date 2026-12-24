state: working
step: restarts on 5a86579a: every-1 to every-8 pass, every checkpoint twice is running; one game of the old walk is still being played to its end

## The old walk, before the new one

`npm run lab -- curve all --crews 1,4 --seeds 2` on `build` 5a86579a, set up again, nothing of this branch in it. 16 of 16 missions.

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
| 09-top-down | 0.7 | 9:39, 5:18 | 2 of 2 | no | 0.0 | 8:24 | yes | no |
| 10-epiphany | 2.9 | 9:33, 11:12 | 2 of 2 | no | 0.6 | 12:56 | yes | no |
| 11-last-mile | 5.4 | 8:17, 10:06 | 2 of 2 | no | 1.3 | 11:13 | yes | no |
| 12-quiet-floor | 0.0 | 6:21, 6:07 | 2 of 2 | no | 1.8 | 6:56 | yes | no |
| 13-bus-loop | 1.3 | 11:45, 11:43 | 2 of 2 | 3×, no | 2.6 | 12:43 | yes | 2× |
| 14-office-hours | 2.4 | 7:42, 13:09 | 2 of 2 | no, 2× | 0.8 | 6:00 | yes | no |
| 15-open-gym | 0.9 | 15:39, 7:31 | 2 of 2 | 1×, no | 1.7 | 7:32 | yes | no |
| 16-first-day | 0.0 | 7:44, 9:24 | 2 of 2 | no, 1× | 0.7 | 7:04 | yes | no |
| **all sixteen** | 1.7 | 10.7 on average | 32 of 32 | 11 of 32 games | 1.2 | 9.0 on average | 15 of 16 | 3 of 16 games |

- Alone: two games, seeds 1 and 2, in this order. With four: one game, seed 1, as `curve` does it.
- **Downs** are for each player in ten minutes, over all games of the cell, as in the table of `curve`. **Minutes** are minutes:seconds of play, at most 20.
- **Finished** means the mission came to its end. **Helped** is how often `curve` put them at the goal, or began the next act, because nobody got nearer for two minutes. A mission can be finished and helped.
- Played one mission at a time (`curve 01`, `curve 02` …), so that every four could be pushed. The games are the same as those of `curve all`: same seeds, same crews, same 20 minutes.
- **Mission 5 with four is no result yet.** `curve` stops a game after 420 s of computing (`enough` in `tools/lab/curve.ts`), and this one needs more than that here. 5:10 is where the limit cut it off, not where the game got stuck. It is being played again without the limit. All other 47 games came to their end by themselves.
- **For north-halls:** whatever says "not to the end" before 20:00 was cut off in the same way. On a slower or busier machine that can hit other games.

## Restarts on 5a86579a

Done so far, the rest is running:

- `tests/missions/every-1` to `every-8`: 48 of 48 pass, none skipped, all sixteen missions. **But `every-6` also passes with all four repairs taken out again.** Mission 14 has changed since, and the place that set it off is gone. A green `every` does not show that the repairs hold.
- Every checkpoint loaded twice, `restart.ts`: running.


## Take over

Nothing new to take over here. The patches of the last job are still in `tests/needs/speed/`: 3, 6, 7, 8, 9, 10.

## Needs from others

1. Mission 12, `ears.ts` (`known`, by Land) and `life.ts` (`known`, by Land): the ways of the brothers outlive a restart. With walls broken before it, up to 12 men walk elsewhere from the same checkpoint, at most 42.7 m apart. The repair is `tests/needs/speed/kept-ways.patch`, tried: the same to the last digit afterwards.

