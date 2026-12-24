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
