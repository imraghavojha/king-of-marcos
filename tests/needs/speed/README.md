# Steps that take too long

A step has 33 ms, on a small laptop too. Here is what was changed for that, one patch per point, each to be taken by itself or in this order.
`long-steps.md` says where the time went on `build` 77ac5f7d: every step above 12 ms and the ten dearest functions.

**How it is measured.** `evening.ts` has recorded all sixteen missions with four players, ten minutes each. Two want to finish, two break whatever they see, and
the game goes back to its checkpoint behind every big moment and in the middle of things. 50 recordings, 288,000 steps. Each state of the code plays all of them again. Every
15 steps the whole state is compared, and with it everything the players hear and are told. A step's time is the lesser of two plays, so it is the code and not the machine.
The recordings are 11 MB and not in the repository. `evening.ts record <mission> --into <folder>` makes them again in about ten minutes.

**Does it notice?** With one number in `lanes.ts` changed from 0.12 to 0.121 the three recordings tried came apart after 45, 375 and 2235 steps.

## 1. The first wall that falls — `1-first-wall.patch` (`src/sim/land.ts`)

The rectangles of `mapTick` are already merged on `build`, each square is looked at once. What was left: the first thing that broke in a mission had `refresh()` copy the
whole undamaged map, a `Map` with up to 100,000 entries included. 21 of the 163 long steps were that one. Now the copy is made while the mission loads, and the `Map` is not
copied at all: new squares lie on top of the old ones and are taken off again. Which squares have been looked at is a number per square instead of a `Set`.

The same game to the last digit in all 50 recordings.

| mission | mean step, ms | longest, ms | over 12 ms | over 33 ms |
|---|---|---|---|---|
| 01-quiet-hours | 1.61 → 1.64 | 163 → 222 | 7 → 7 | 2 → 2 |
| 02-toll-road | 2.23 → 1.95 | 99 → 100 | 40 → 28 | 4 → 3 |
| 03-dine-in | 0.61 → 0.57 | 54 → 39 | 5 → 3 | 1 → 2 |
| 04-new-year | 0.51 → 0.53 | 22 → 10 | 1 → 0 | 0 → 0 |
| 05-still-water | 0.41 → 0.41 | 26 → 14 | 9 → 4 | 0 → 0 |
| 06-home-court | 1.49 → 1.40 | 45 → 40 | 7 → 4 | 2 → 1 |
| 07-high-water | 1.90 → 1.91 | 34 → 32 | 17 → 9 | 1 → 0 |
| 08-command-performance | 1.20 → 1.21 | 29 → 26 | 5 → 3 | 0 → 0 |
| 09-top-down | 1.86 → 1.86 | 141 → 128 | 10 → 13 | 1 → 1 |
| 10-epiphany | 1.66 → 1.59 | 50 → 50 | 24 → 26 | 6 → 5 |
| 11-last-mile | 0.86 → 0.78 | 95 → 51 | 2 → 2 | 2 → 2 |
| 12-quiet-floor | 0.89 → 0.74 | 39 → 35 | 7 → 3 | 1 → 1 |
| 13-bus-loop | 1.17 → 1.23 | 136 → 125 | 9 → 8 | 2 → 2 |
| 14-office-hours | 1.41 → 1.30 | 223 → 173 | 8 → 8 | 3 → 3 |
| 15-open-gym | 1.53 → 1.55 | 58 → 44 | 6 → 4 | 3 → 1 |
| 16-first-day | 1.00 → 0.99 | 152 → 116 | 6 → 5 | 3 → 3 |
| **all** | 366 s → 354 s | | 163 → 127 | 31 → 26 |

The steps that were slow because of it: 13 to 38 ms before; 2 to 4 ms after in most, 7 to 19 ms in missions 02, 05, 12 and 14, where the ways round the hole are the rest (point 2).

## 3. Pieces that move — `3-course.patch` (`src/shared/course.ts`)

`loose()` is mended on `build` already: one more tick costs 9 µs at most, a whole minute worked out anew 8 ms (the 23 things of mission 9). Nothing is left to do there.

What still cost much is `overlap()`, the question whether a body is in a piece. `blocked()` asks it for every step a man or the map tries, and next to a piece it made four
lists per block and height. Now each block knows the upright box around it, whoever is outside it is not asked further, and nothing is allocated. The same for `top()`, and a
piece whose place depends only on its start is not worked out again for the same tick.

The same game to the last digit in all 50 recordings. `course.ts` in this folder asks the old and the new code five million questions about the pieces of every mission, moving
ones as well: every answer the same bit for bit.

Before is with point 1:

| mission | mean step, ms | longest, ms | over 12 ms | over 33 ms |
|---|---|---|---|---|
| 01-quiet-hours | 1.64 → 1.59 | 222 → 165 | 7 → 6 | 2 → 2 |
| 02-toll-road | 1.95 → 1.68 | 100 → 87 | 28 → 13 | 3 → 2 |
| 03-dine-in | 0.57 → 0.59 | 39 → 34 | 3 → 3 | 2 → 1 |
| 04-new-year | 0.53 → 0.54 | 10 → 8 | 0 → 0 | 0 → 0 |
| 05-still-water | 0.41 → 0.33 | 14 → 11 | 4 → 0 | 0 → 0 |
| 06-home-court | 1.40 → 1.15 | 40 → 33 | 4 → 7 | 1 → 0 |
| 07-high-water | 1.91 → 1.94 | 32 → 45 | 9 → 8 | 0 → 1 |
| 08-command-performance | 1.21 → 1.15 | 26 → 30 | 3 → 3 | 0 → 0 |
| 09-top-down | 1.86 → 1.65 | 128 → 107 | 13 → 12 | 1 → 1 |
| 10-epiphany | 1.59 → 1.45 | 50 → 62 | 26 → 18 | 5 → 4 |
| 11-last-mile | 0.78 → 0.74 | 51 → 43 | 2 → 2 | 2 → 1 |
| 12-quiet-floor | 0.74 → 0.70 | 35 → 28 | 3 → 4 | 1 → 0 |
| 13-bus-loop | 1.23 → 1.18 | 125 → 123 | 8 → 7 | 2 → 2 |
| 14-office-hours | 1.30 → 1.24 | 173 → 145 | 8 → 6 | 3 → 3 |
| 15-open-gym | 1.55 → 1.45 | 44 → 25 | 4 → 4 | 1 → 0 |
| 16-first-day | 0.99 → 0.95 | 116 → 112 | 5 → 6 | 3 → 3 |
| **all** | 354 s → 330 s | | 127 → 99 | 26 → 20 |

Steps that were slow because of it: 10-epiphany.2 at 2202 42 → 10 ms, 02-toll-road.1 at 5736 49 → 8 ms.

## 4. Men who are led to different places — `4-ways.patch` (`src/sim/navigation.ts`, `src/sim/lure.ts`, two lines elsewhere)

Four flows for everybody, and each new place throws a way out. In the recordings up to nine of ten ways that `stepTo()` worked out were ones it had just thrown away. More flows
would change who walks which way, because a flow also decides when it looks again. So the four stay, and ask for a new way exactly when they did before, but the last sixteen
ways are kept, and whoever is led to the same point over the same ground gets the one that is there. `Land.cuts` tells it that a mission has changed the map by hand: mission 9
does that for its rubble, one line in `people.ts`.

The same game to the last digit in all 50 recordings. `ways.ts` leads twelve men to twelve places while walls fall: the same next square for each of them in every step.

| twelve men, twelve places | mean, ms per step | longest, ms |
|---|---|---|
| 02-toll-road | 1.57 → 0.11 | 2.7 → 3.3 |
| 09-top-down | 1.36 → 0.20 | 2.8 → 2.2 |
| 14-office-hours | 2.03 → 0.17 | 4.4 → 3.3 |

Over whole evenings it is little, because nobody leads that many yet (0.2 s of 330). Before is with points 1 and 3:

| mission | mean step, ms | longest, ms | over 12 ms | over 33 ms |
|---|---|---|---|---|
| 01-quiet-hours | 1.59 → 1.58 | 165 → 153 | 6 → 4 | 2 → 2 |
| 02-toll-road | 1.68 → 1.65 | 87 → 56 | 13 → 13 | 2 → 2 |
| 03-dine-in | 0.59 → 0.61 | 34 → 40 | 3 → 4 | 1 → 1 |
| 04-new-year | 0.54 → 0.52 | 8 → 7 | 0 → 0 | 0 → 0 |
| 05-still-water | 0.33 → 0.35 | 11 → 14 | 0 → 1 | 0 → 0 |
| 06-home-court | 1.15 → 1.15 | 33 → 21 | 7 → 6 | 0 → 0 |
| 07-high-water | 1.94 → 1.94 | 45 → 34 | 8 → 8 | 1 → 1 |
| 08-command-performance | 1.15 → 1.14 | 30 → 23 | 3 → 3 | 0 → 0 |
| 09-top-down | 1.65 → 1.66 | 107 → 97 | 12 → 10 | 1 → 1 |
| 10-epiphany | 1.45 → 1.46 | 62 → 64 | 18 → 17 | 4 → 3 |
| 11-last-mile | 0.74 → 0.74 | 43 → 67 | 2 → 2 | 1 → 2 |
| 12-quiet-floor | 0.70 → 0.71 | 28 → 35 | 4 → 2 | 0 → 1 |
| 13-bus-loop | 1.18 → 1.16 | 123 → 117 | 7 → 6 | 2 → 2 |
| 14-office-hours | 1.24 → 1.23 | 145 → 175 | 6 → 6 | 3 → 3 |
| 15-open-gym | 1.45 → 1.47 | 25 → 52 | 4 → 3 | 0 → 1 |
| 16-first-day | 0.95 → 0.94 | 112 → 126 | 6 → 4 | 3 → 3 |
| **all** | 330 s → 329 s | | 99 → 89 | 20 → 22 |
