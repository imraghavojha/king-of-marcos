final, 5 of 5, 02 cannot finish in line, 1 of 25: the marker flickers, the way is open

state: done
step: The deaf guard once more, commit 34f9499a, 32 of 32 games

<!-- unrest2 -->
## The deaf guard once more, missions 14 and 1: without > with the repair (32 of 32 games)
**The bar is met.** Mission 14 alone: 2.01 > 1.30, under 3. All 32 games reach the end, on both sides, so there is no act and no reason to name.

- **Mission 1, `armed`, with four:** not harder in these six seeds, but easier: 11 falls > 1. In the whole mission 1.09 > 0.80. `drive` is about the same (11 > 13).
- **Mission 14 with four gets harder.** That is not in the bar, but it should be known: 1.37 > 3.16, higher in all four seeds. So I played seeds 5 to 8 as well (`unrest2-without-14-four-more.jsonl`, `unrest2-with-14-four-more.jsonl`). Over all eight: **1.87 > 2.73**, higher in six of eight, everybody still finishes.
- **It is one act: `gun`** ("Turn it round"). With four, eight seeds: 11 falls > 44, and 17 minutes > 25. Alone nobody falls more there (4 > 5), but it takes nearly twice as long (12 > 21 minutes, six seeds). The other acts stay about where they were.

**What I would do:** take it in, and give `gun` to the author of 14: probably fewer men there with four. That is only a guess, I have not looked into why.

Commit 34f9499a. Without: the same commit with `src/sim` of 843a01ac (fields.ts, nerve.ts, wits.ts differ). `zz-acts.ts play`, four at a time. All lines unchanged in `unrest2-without.jsonl` and `unrest2-with.jsonl`.

| Mission, crew | Downs per ten minutes | Seed by seed | Minutes a game | Games not to the end | Pushes by the lab |
|---|---|---|---|---|---|
| 14-office-hours, alone (6 seeds) | **2.01 > 1.30** | 3.40 > 0.00, 0.00 > 0.92, 2.28 > 1.93, 2.95 > 3.74, 2.34 > 0.00, 1.79 > 0.92 | 9.1 > 10.2 | 0 > 0 | 2 > 1 |
| 14-office-hours, with four (4 seeds) | **1.37 > 3.16** | 2.62 > 3.01, 0.99 > 2.64, 0.32 > 2.51, 1.14 > 4.12 | 9.5 > 9.7 | 0 > 0 | 2 > 4 |
| 01-quiet-hours, with four (6 seeds) | **1.09 > 0.80** | 1.28 > 0.31, 0.52 > 0.00, 1.19 > 0.79, 0.72 > 0.29, 1.93 > 2.32, 0.89 > 0.86 | 8.4 > 8.9 | 0 > 0 | 2 > 1 |

Downs are per player; all seeds together are weighted by time. The same to the tick on both sides: 0 of 16 pairs.
<!-- /unrest2 -->

<!-- unrest -->
## The guard who recognises a player again: without > with the repair (64 of 64 games)
**The bar, word for word, is not met. The reason is mission 14 alone, and it is one game.**

- **Finished less often:** 14 alone, seed 1. It ran into the lab's limit of 20 minutes, 23 s into `learned`, the last act with a fight. Without the repair the same seed was through after 16.6 minutes. The lab had to push him on seven times instead of three. All other games on both sides reach the end.
- **Downs alone:** 14 goes from 2.88 to 4.36 in the two seeds asked for. Two seeds are few, so I played seeds 3 to 8 as well (`unrest-without-14-more.jsonl`, `unrest-with-14-more.jsonl`). Over all eight: **1.69 > 2.37**, under 3, and seven of eight finished instead of eight of eight.
- **It does get harder there, and that is probably the repair:** 14 falls become 22, and all eight together take 93 minutes instead of 83. The additional falls are in `store` (3 > 7) and `learned` (3 > 8). 14 is also where the repair has most to do: men who see the player but may not be sure after a shot are 10.7 % of all men near him without it, 1.9 % with it. The next is 16 with 8.6 > 3.9 %.
- **Mission 11 alone is over 3 on both sides** (5.31 > 5.13). The repair is not the reason.
- **Everywhere else:** under 3 alone and nothing lost. All eight missions, seeds 1 and 2: alone 1.83 > 2.01, with four 1.25 > 1.05. So on the whole there is no jump.

**What I would do:** take it in. The repair does what it should, and the lost game ran out of time; the other seven seeds get through the same places. But that is one game against the bar, so it is your decision.

Commit 67607024. Without: the same commit with `src/sim` of de81cabf (three files differ: fields.ts, nerve.ts, wits.ts). `zz-acts.ts play`, the new walk on both sides, missions 09 to 16, crews 1 and 4, seeds 1 and 2. All lines unchanged in `unrest-without.jsonl` and `unrest-with.jsonl`.

| Mission | Downs per ten minutes alone, without > with (seed 1, seed 2) | With four, without > with (seed 1, seed 2) | Minutes, alone · with four | Games not to the end |
|---|---|---|---|---|
| 09-top-down | 0.00 > 0.00 (0.00 > 0.00, 0.00 > 0.00) | 0.14 > 0.24 (0.00 > 0.25, 0.28 > 0.24) | 11.3 > 11.3 · 9.2 > 10.0 | 0 > 0 |
| 10-epiphany | 1.19 > 1.78 (1.69 > 2.72, 0.75 > 0.75) | 0.83 > 1.30 (0.60 > 1.53, 1.08 > 1.08) | 12.6 > 14.1 · 12.1 > 11.5 | 0 > 0 |
| 11-last-mile | 5.31 > 5.13 (4.61 > 3.33, 5.99 > 6.75) | 1.16 > 1.02 (2.19 > 1.65, 0.00 > 0.25) | 13.2 > 12.7 · 10.8 > 11.0 | 0 > 0 |
| 12-quiet-floor | 0.00 > 0.00 (0.00 > 0.00, 0.00 > 0.00) | 0.38 > 0.19 (0.31 > 0.31, 0.48 > 0.00) | 6.3 > 6.3 · 6.6 > 6.5 | 0 > 0 |
| 13-bus-loop | 2.03 > 1.62 (3.68 > 2.16, 0.63 > 0.93) | 2.05 > 1.52 (2.61 > 1.70, 1.72 > 1.35) | 14.8 > 12.3 · 11.6 > 9.0 | 0 > 0 |
| 14-office-hours | 2.88 > 4.36 (4.22 > 5.50, 0.00 > 2.03) | 3.03 > 2.15 (2.86 > 1.60, 3.22 > 2.55) | 12.2 > 14.9 · 9.1 > 11.1 | 0 > 1 (alone seed 1) |
| 15-open-gym | 0.58 > 0.52 (1.16 > 0.96, 0.00 > 0.00) | 0.73 > 0.85 (0.65 > 1.67, 0.79 > 0.00) | 8.6 > 9.6 · 8.6 > 7.3 | 0 > 0 |
| 16-first-day | 0.89 > 0.47 (0.00 > 0.00, 1.72 > 0.87) | 1.37 > 0.65 (1.74 > 0.54, 1.00 > 0.75) | 11.3 > 10.8 · 10.0 > 9.6 | 0 > 0 |
| **All** | 1.83 > 2.01 | 1.25 > 1.05 | | 0 > 1 |

Downs are per player. Both seeds together are weighted by time. Pushes the lab needed: 19 > 16. Games that are the same to the tick on both sides: 6 of 32 (09 alone 1, 09 alone 2, 10 alone 2, 10 four 2, 12 alone 2, 12 four 1).
<!-- /unrest -->

<!-- old walk -->
## Downs with the OLD walk, as the "before" for the new one (32 of 32 games)
Commit e0ef4115, `LAB_GAIT=1`, `zz-acts.ts play`, missions 01 to 08, crews 1 and 4, seeds 1 and 2. The switch, checked first: a player who sprints goes 7.65 m/s with it and 6.00 without. All lines unchanged in `acts-old-walk.jsonl`.

| Mission | Downs alone | Downs with four | Minutes: alone · with four | Not to the end |
|---|---|---|---|---|
| 01-quiet-hours | 0.00 (0.00 / 0.00) | 1.89 (2.94 / 1.06) | 11.0 / 9.9 · 9.4 / 11.8 | 0 |
| 02-toll-road | 1.97 (1.94 / 2.01) | 0.31 (0.00 / 0.60) | 10.3 / 9.9 · 7.7 / 8.3 | 0 |
| 03-dine-in | 0.00 (0.00 / 0.00) | 0.52 (0.00 / 1.02) | 10.9 / 10.3 · 9.2 / 9.8 | 0 |
| 04-new-year | 3.56 (3.63 / 3.50) | 2.23 (3.41 / 1.27) | 19.3 / 20.0 · 16.1 / 19.7 | alone seed 2 |
| 05-still-water | 0.00 (0.00 / 0.00) | 0.48 (0.99 / 0.00) | 9.7 / 10.3 · 7.6 / 8.0 | 0 |
| 06-home-court | 1.53 (1.99 / 1.05) | 0.00 (0.00 / 0.00) | 10.0 / 9.5 · 7.6 / 8.4 | 0 |
| 07-high-water | 0.00 (0.00 / 0.00) | 0.14 (0.27 / 0.00) | 9.8 / 10.5 · 9.1 / 9.0 | 0 |
| 08-command-performance | 2.56 (3.12 / 1.88) | 1.52 (1.29 / 1.75) | 12.8 / 10.6 · 9.7 / 10.0 | 0 |

Downs are per player in ten minutes: both seeds together, weighted by time, then seed 1 / seed 2 as the lab prints them.
<!-- /old walk -->

## Take over
- `critique/12.md`, for the author of mission 12. Nothing in the mission is changed.
- `tests/needs/words/TABLE.md` and `README.md`: played again for missions 1 and 4, and for 3, 5, 9 and 11 to 15, which have changed as well (build 05868b4). README part 4 shows what the authors have gained. The patches are unchanged.

## All changes, sorted by what a player gains
| | Mission 12, act, second | Change |
|---|---|---|
| 1 | `candles`, 0:00 | The opening film holds the player for 14 s and the game runs on: the man on the steps sees him at 0.0 s and goes for the bell. He begins his round at the top instead. Tried: no bell |
| 2 | `door`, after the fire | Once it has burned, the alarmed door opens at the first push. No 75 s, no six men, nobody sent back up into the fire |
| 3 | `dark`, about 10 s in | "Don't move" comes before the first blow, and the first blow misses. Nine of eleven games: hit for 62 at once |
| 4 | `names`, the end | The names are read out. Now the mission is over 2 to 3 s after "I'll read them out" |
| 5 | `fire`, all of it | Whoever stands still for 0.3 s is put somewhere else: up to 22 times with four. 1.5 s instead |
| 6 | `fire`, the floors | "That was a floor. That was a whole floor." is left out: it is wiped away in every game by the sentence one needs |
| 7 | `quiet` | The goal is empty: "The seventh floor". A candle at the foot of each corner stair |

**Worth a look in every mission with an opening film:** does the game run on behind it, and does anybody see the player meanwhile? In 12 that decides the whole evening. I have not looked at the others.

## Tested
- Eight whole games of mission 12 (alone and with four, the lab's person and its careful one), three more up to the fire with the hands held for 14 s like in the film, change 1 as a try outside the repository. No test files run: nothing in the game has changed.
- The table: 96 games, six of each mission, and ten of each for what is never said. All patches (rule, sentences, marks) apply together on the newest build 5dd59e0a; `npx tsc --noEmit` with them lists only the five errors of `tests/sim/gait.test.ts`, which build has without them too.

## Pictures, please
None.

## Needs from others
- **Missions 2, 3, 4, 6, 8, 9, 10, 13, 15, first of all:** `tests/needs/words/must/NN.patch`, each after `lines/NN.patch`. The rule is in build and these marks are not, so a question that waits for a nod (3) or the place one has to go to can be dropped like a remark.
- **Engine:** `tests/needs/words/rule.patch`, now only a few lines: what is said about the big moment comes after the silence instead of being lost.
- **Missions 1 to 16:** `tests/needs/words/lines/NN.patch`.
- **Voices:** 48 new sentences to record.
- **The friends who are not there** (a quarter of all sentences alone, more than half in 5, 7, 12 and 15): with the lead. I change nothing.
- **Friends on the phone:** `tests/sim/crew.test.ts` fails in build since 30f4a17 or a little earlier: alone, a friend rings again after less than 90 seconds.
- **`docs/PLAYBOOK.md` does not say who the four are.** What I read out of their own sentences is in `tests/needs/words/README.md`, part 3. If it is right, it belongs in the playbook.

## Open
- In the table, missions 2, 6, 7, 8, 10 and 16 are still the games on build 1dad490. Their sentences are the same today. The opening films are not in any of the games.
- Lab people play, not testers. Conversations that want a nod or an answer are heard less often by them than by a real player, so “never said” (376 of 1310) is where to look first and not yet a verdict.
