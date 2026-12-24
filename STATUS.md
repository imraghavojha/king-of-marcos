state: working
step: the old walk is measured; restarts on 5a86579a are measured, the patches are being tried on all checkpoints

## The old walk, before the new one

`npm run lab -- curve all --crews 1,4 --seeds 2` on `build` 5a86579a, set up again, nothing of this branch in it. 16 of 16 missions.

| mission | alone: downs | minutes | finished | helped | with four: downs | minutes | finished | helped |
|---|---:|---:|---|---|---:|---:|---|---|
| 01-quiet-hours | 1.3 | 11:17, 11:02 | 2 of 2 | 1×, 2× | 2.2 | 6:49 | yes | 2× |
| 02-toll-road | 2.0 | 15:03, 9:25 | 2 of 2 | 1×, 1× | 0.0 | 7:05 | yes | no |
| 03-dine-in | 0.0 | 10:01, 10:50 | 2 of 2 | no | 0.0 | 9:32 | yes | no |
| 04-new-year | 3.9 | 14:27, 16:15 | 2 of 2 | 2×, 2× | 2.1 | 15:51 | yes | 2× |
| 05-still-water † | 0.0 | 10:13, 10:03 | 2 of 2 | no | 0.3 | 8:54 | yes | no |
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
| **all sixteen** | 1.7 | 10.7 on average | 32 of 32 | 11 of 32 games | 1.1 | 9.2 on average | 16 of 16 | 3 of 16 games |

- Alone: two games, seeds 1 and 2, in this order. With four: one game, seed 1, as `curve` does it.
- **Downs** are for each player in ten minutes, over all games of the cell, as in the table of `curve`. **Minutes** are minutes:seconds of play, at most 20.
- **Finished** means the mission came to its end. **Helped** is how often `curve` put them at the goal, or began the next act, because nobody got nearer for two minutes. A mission can be finished and helped.
- Played one mission at a time (`curve 01`, `curve 02` …), so that every four could be pushed. The games are the same as those of `curve all`: same seeds, same crews, same 20 minutes.
- **† Mission 5 with four was played to its end outside the command.** `curve` stops a game after 420 s of computing (`enough` in `tools/lab/curve.ts`), and there it said "5:10, not to the end", 0.5 downs. That was the limit, not the game: played with `enough` at infinity, same seed, it is finished after 8:54, with one down. Twice, with the same result. It took 34 minutes of computing, almost all of it `tools/lab/route.ts`, where the players of the lab look for their way under water. All other 47 games are the command's own.
- **For north-halls:** whatever says "not to the end" before 20:00 was cut off in the same way, and may not be with you if your machine is faster. `play(turn, level, Infinity)` from `curve.ts` plays it to the end. Take the same for mission 5 with four.

## Restarts on 5a86579a

**The four repairs hold: nothing found that they were meant to mend. Four other things outlive a restart.** None of the four is new with points 2 and 5.

| mission | `every`: loaded twice | checkpoints | the same twice | the same forwards and backwards | what outlives a restart | restarts in `restart.ts` | the same, at once and spread |
|---|---|---:|---:|---:|---|---:|---:|
| 01-quiet-hours | pass | 12 | 12 | 12 |  | 2 | 2 |
| 02-toll-road | pass | 13 | 13 | 13 |  | 3 | 2 |
| 03-dine-in | pass | 12 | 12 | 9 | `Land.kind()` | 2 | 1 |
| 04-new-year | pass | 13 | 13 | 13 |  | 0 | 0 |
| 05-still-water | pass | 12 | 12 | 12 |  | 2 | 2 |
| 06-home-court | pass | 9 | 9 | 9 |  | 2 | 0 |
| 07-high-water | pass | 14 | 12 | 11 | the lake stays in the ground | 2 | 2 |
| 08-command-performance | pass | 18 | 18 | 18 |  | 4 | 2 |
| 09-top-down | pass | 20 | 20 | 20 |  | 2 | 2 |
| 10-epiphany | pass | 21 | 21 | 21 |  | 3 | 3 |
| 11-last-mile | pass | 13 | 13 | 13 |  | 1 | 1 |
| 12-quiet-floor | pass | 15 | 15 | 11 | ways of the brothers | 1 | 1 |
| 13-bus-loop | pass | 12 | 12 | 10 | `Land.kind()` | 3 | 2 |
| 14-office-hours | pass | 18 | 18 | 17 | `Land.kind()` | 2 | 0 |
| 15-open-gym | pass | 18 | 18 | 18 | (on purpose: what has been said) | 3 | 2 |
| 16-first-day | pass | 13 | 13 | 13 |  | 2 | 2 |
| **all** | 16 of 16 | 233 | 231 | 220 | | 34 | 24 |

- **`every`**: 48 of 48 tests pass, none skipped. **But `every-6` stays green with all four repairs taken out again**: whatever set it off is no longer in mission 14. It does not guard them any more.
- **Checkpoints**: all that the game took by itself in 32 new recordings of this commit (four players, 160 minutes). `tests/needs/speed/twice.ts` loads each one twice, by the way of the game itself, once out of a whole town and once out of one with many walls gone, and compares 20 s step by step, to the last digit. Then all of them again with the last one first, in another process.
- **Does it notice?** With the map made at once and spread in turns: 4 of 13 reported. With the crowd kept over the restart: 2 of 8. So it does, but not on every checkpoint.
- **`restart.ts`**: 34 restarts, 24 the same to the last digit whether the map is made at once or spread. In the other 10 nobody stands badly because of the spreading: in mission 2 it is 11 men either way (the players were in the air or on no ground there), in mission 3 it is 10 with the map at once and 0 spread. In one restart of mission 8 a player stands 1.16 m elsewhere.

What keeps something over a restart, gone through by a program that lists every variable outside a function which a function changes, and then read:

| where | what | after a restart |
|---|---|---|
| `src/sim/land.ts`, `kind()` | whether a square is street, yard, room or roof, from the first time somebody asks | **wrong if a roof was gone then.** `habits.ts` counts "indoors" one more or less: missions 3, 13, 14. `kept-kinds.patch`, one line |
| 7, `basin.ts` `spread()` | the lake, written into the ground itself | **stays when going back to before the lake.** Men count as in the water, a player and a car stand elsewhere. In `kept-ways.patch` |
| 12, `ears.ts` and `life.ts`, `known` by Land | the ways of the brothers | **lead through walls that stand again.** Up to 12 men elsewhere, at most 42.7 m. In `kept-ways.patch` |
| 10, `crowd.ts`, `known` by Game | the ways of the crowd | **the clock test is wrong**: `time - at > 60` is below zero after a restart, so old ways stay. Could not be made visible: the same with 1889 and with 40 panels broken. In `kept-ways.patch` |
| 10, `crowd.ts`, `found` by Game | who belongs to which group | fine: they are all put there before the first step |
| 9, `above.ts`, `found` by World | which walls are his | fine: a list, not whether they stand |
| 11, `crew.ts` `passes`, `wheel.ts` `laid` | the roads | fine: never change |
| 16, `night.ts`, `palisade` | numbers of the palisade, by city | fine |
| 2 and 4, `camp.ts`, `places.ts` | things and seats, `seed`, `state` | fine: made while loading, never after |
| 7 `bed.ts`, 10 `crowd.ts`, `room` | how full each square is | fine: cleared in every step |
| 15, `words.ts`, `remember()` | what has been said, written into the checkpoint | on purpose, says so |
| 6, `nerve.ts`, `falls` by Game | how often they went down | on purpose, says so. But no mission uses the file any more |
| `src/sim/panels.ts`, `turn` | which eighth of the walls is looked at next | harmless: a message about a wall comes up to seven steps sooner or later |

- **The patches**: 31 of 32 recordings stay the same to the last digit with both, only mission 7 goes another way from step 5610 on. All checkpoints once more with them: running. Both fit 5a86579a and 09a262d8. In `ears.ts` one import is left over.

## Take over

Nothing new to take over here. The patches of the last job are still in `tests/needs/speed/`: 3, 6, 7, 8, 9, 10.

## Needs from others

1. Owner of the engine: `tests/needs/speed/kept-kinds.patch` (`src/sim/land.ts`, one line).
2. Authors of missions 7, 10 and 12: `tests/needs/speed/kept-ways.patch`. In mission 7 it puts the water there from the first step, as every screen does already. That changes the mission a little, so its author should look at it.
3. Whoever keeps `every.ts`: loading the checkpoint once out of a whole town and once out of a broken one, and in both orders, finds what it no longer finds. `twice.ts` can be the pattern.
4. Owner of the lab: `route.ts` under water, mission 5 with four, takes 34 minutes of computing for nine minutes of play.
5. `tools/cloud/setup.sh` on 5a86579a says NOT READY: 765 of 766 tests pass, "from any speed to any other he gets there, and on the way legs push no harder than they can" fails.

