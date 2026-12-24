# Steps that take too long

A step has 33 ms, on a small laptop too. Here is what was changed for that, one patch per point.

**Where it stands.** `build` fbde4cf7 has points 1, 2, 4 and 5 already, in the engine's own version. Left to take are 3, 6, 7, 8, 9 and 10. Each applies and
compiles by itself on fbde4cf7, and all six together are the code of this branch. All six together also apply to 03733b2b, with no new message from `tsc`. **10 mends a fault of point 2 that is in `build`: take it first.**
Points 1 to 8 below were measured on `build` 77ac5f7d, 9, 10 and "The newest build" on fbde4cf7.

`long-steps.md` says where the time went on 77ac5f7d: every step above 12 ms and the ten dearest functions. `long-steps-after.md` says the same for this branch.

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

## 2. The map after a restart — `2-restart.patch` (`src/sim/acts.ts`, `src/sim/land.ts`)

While the game runs, `grow()` already stops after 250 looks and goes on in the next step. After a checkpoint it did not: `remap()` had everything at once, up to 18,600 looks.
36 of the 163 long steps were restarts, the longest 223 ms. Now a restart takes away at once what is gone, does 250 looks and leaves the rest to the steps behind it, like any other
damage. Two cases still get the whole map at once: a save that is loaded into a fresh game, where no step is waiting, and a player who was saved on ground that the undamaged
town does not have, for example behind a wall that fell.

This is the one point where work is spread on purpose, so the game is not the same to the last digit after some restarts. With `evening.ts replay --at-once` the map is
made in one step again, and then all 50 recordings are the same.

**Can anybody tell?** `restart.ts` plays each of the 36 restarts twice from the same state on, once each way, and compares the nine seconds in which nobody attacks:

- The map is finished 0 to 74 steps later, two and a half seconds at most.
- 23 of 36 are the same to the last digit for all nine seconds.
- In the other 13 the players themselves stand in the same place at every step, to the centimetre, and the nearest enemy is as near.
- What differs there is men who take another way, and up to 14 men whom `regroup()` puts out of sight and who get another hidden place more than 35 m away. In 12 of the 13 such a
  man comes into sight during the nine seconds. He would have come from somewhere else. Two of them stood at the edge of sight one step later, one of them 94 m away; nobody did before.
- The events differ in three of the 13, by one or two hits on a soldier out of up to 18.
- Men in sight who run on the spot for a second: 549 times before, 550 now.

| what a restart costs | |
|---|---|
| before | the code of `build` |
| after | points 1 to 5 |

| restart | the step itself, ms | longest of the 90 behind it, ms |
|---|---|---|
| 14-office-hours.0, step 8250 | 223 → 84 | 9 → 9 |
| 01-quiet-hours.0, step 9970 | 163 → 41 | 6 → 9 |
| 14-office-hours.1, step 4861 | 156 → 75 | 5 → 11 |
| 14-office-hours.0, step 2249 | 154 → 26 | 7 → 9 |
| 16-first-day.0, step 4861 | 152 → 38 | 4 → 8 |
| 09-top-down.2, step 4861 | 141 → 32 | 5 → 7 |
| 01-quiet-hours.0, step 3969 | 136 → 16 | 3 → 12 |
| 13-bus-loop.0, step 10862 | 136 → 29 | 3 → 5 |
| 13-bus-loop.0, step 4861 | 134 → 26 | 4 → 9 |
| 16-first-day.0, step 10862 | 109 → 42 | 2 → 4 |
| 16-first-day.2, step 4861 | 101 → 41 | 2 → 7 |
| 02-toll-road.1, step 4861 | 99 → 54 | 9 → 20 |
| 11-last-mile.1, step 4861 | 95 → 27 | 2 → 5 |
| 02-toll-road.0, step 4861 | 70 → 64 | 8 → 9 |
| 15-open-gym.0, step 2772 | 58 → 22 | 13 → 12 |
| 11-last-mile.0, step 4861 | 55 → 30 | 2 → 6 |
| 03-dine-in.1, step 2488 | 54 → 29 | 5 → 7 |
| 15-open-gym.0, step 8773 | 46 → 16 | 4 → 7 |
| 06-home-court.0, step 3545 | 45 → 10 | 7 → 4 |
| 06-home-court.1, step 3232 | 41 → 9 | 3 → 4 |
| 12-quiet-floor.2, step 4861 | 39 → 40 | 4 → 3 |
| 10-epiphany.0, step 4861 | 37 → 18 | 6 → 3 |
| 07-high-water.2, step 3958 | 34 → 19 | 5 → 6 |
| 08-command-performance.0, step 10862 | 29 → 16 | 2 → 5 |
| 08-command-performance.0, step 15545 | 27 → 11 | 2 → 4 |
| 08-command-performance.0, step 4861 | 27 → 23 | 4 → 8 |
| 05-still-water.1, step 2276 | 26 → 26 | 5 → 3 |
| 03-dine-in.0, step 2751 | 26 → 37 | 1 → 4 |
| 05-still-water.0, step 2353 | 25 → 26 | 4 → 3 |
| 06-home-court.2, step 3006 | 25 → 11 | 5 → 5 |
| 03-dine-in.2, step 2712 | 24 → 81 | 5 → 9 |
| 05-still-water.1, step 8277 | 22 → 9 | 1 → 2 |
| 12-quiet-floor.1, step 4861 | 22 → 25 | 1 → 2 |
| 07-high-water.1, step 3934 | 21 → 14 | 2 → 3 |
| 07-high-water.3, step 3899 | 20 → 12 | 2 → 3 |
| 07-high-water.0, step 2976 | 18 → 23 | 2 → 9 |
| **mean of 36** | **72 → 31** | **4 → 7** |

What is left of a restart is the copy of the saved state, the squares that have to be looked at to know whether they still have a floor, and the places out of sight for men who stood close.
Much of it runs for the first time in a process, before the machine has compiled it.

## 5. The rest of a restart — `5-restart-rest.patch` (`src/sim/floors.ts`, `world.ts`, `population.ts`, `director.ts`)

- The places out of sight are only looked for if there is a man to put there. It takes up to 15,000 lines of sight.
- `hidden()` works out the direction a player looks in once and not for each of its 18 lines.
- A column of the map asks the list of numbers first whether a panel is near it at all, before it looks at the panel. 2.8 million columns in six missions, whole and with a third
  of everything broken: the same heights, about a quarter less time.

The same game to the last digit in all 50 recordings (with `--at-once`). Points 2 and 5 together, before is with points 1, 3 and 4. This pass ran on a slower hour of the machine:
missions without a restart are up to a tenth slower in it, and four of their recordings played in turns with the old code cost the same (0.754 → 0.737, 0.985 → 0.973, 1.146 → 1.152, 2.032 → 1.975 ms).

| mission | mean step, ms | longest, ms | over 12 ms | over 33 ms |
|---|---|---|---|---|
| 01-quiet-hours | 1.58 → 1.68 | 153 → 41 | 4 → 7 | 2 → 1 |
| 02-toll-road | 1.65 → 1.75 | 56 → 64 | 13 → 15 | 2 → 3 |
| 03-dine-in | 0.61 → 0.69 | 40 → 81 | 4 → 3 | 1 → 2 |
| 04-new-year | 0.52 → 0.53 | 7 → 8 | 0 → 0 | 0 → 0 |
| 05-still-water | 0.35 → 0.34 | 14 → 26 | 1 → 2 | 0 → 0 |
| 06-home-court | 1.15 → 1.19 | 21 → 14 | 6 → 2 | 0 → 0 |
| 07-high-water | 1.94 → 2.07 | 34 → 25 | 8 → 16 | 1 → 0 |
| 08-command-performance | 1.14 → 1.24 | 23 → 23 | 3 → 2 | 0 → 0 |
| 09-top-down | 1.66 → 1.78 | 97 → 35 | 10 → 18 | 1 → 1 |
| 10-epiphany | 1.46 → 1.54 | 64 → 47 | 17 → 14 | 3 → 4 |
| 11-last-mile | 0.74 → 0.78 | 67 → 30 | 2 → 2 | 2 → 0 |
| 12-quiet-floor | 0.71 → 0.78 | 35 → 40 | 2 → 4 | 1 → 1 |
| 13-bus-loop | 1.16 → 1.22 | 117 → 29 | 6 → 6 | 2 → 0 |
| 14-office-hours | 1.23 → 1.42 | 175 → 84 | 6 → 6 | 3 → 2 |
| 15-open-gym | 1.47 → 1.52 | 52 → 22 | 3 → 5 | 1 → 0 |
| 16-first-day | 0.94 → 0.99 | 126 → 42 | 4 → 6 | 3 → 3 |
| **all** | 329 s → 352 s | | 89 → 108 | 22 → 17 |

## 6. How high the ground is — `6-ground.patch` (`src/shared/height.ts`, `src/sim/world.ts`)

Ramps, stairs, kerbs and dams are kept in squares of 16 m. Whoever asked for the height of a point tried everything in his square, up to 292 pieces in mission 7. Now there is a
list for every two metres with only what can lie over it, made when somebody asks there for the first time. `ground.ts` asks both for two million points in the whole city,
corners and edges included, six answers each: every one the same bit for bit, 7.5 → 2.5 s. Whoever calls `nearby()` as before gets what he always got.

The same game to the last digit in all 50 recordings, together with point 7.

## 7. The same way again — `7-same-way.patch` (`src/sim/land.ts`, `choice.ts`, `population.ts`)

Up to six ideas in one step ask where on the players' way men could wait for them, and each searched the same way through half the city again. `Land.way()` keeps the last one
until the map changes. Every change to a link counts up `revision` or `cuts`, so it is never an old one. In `population.ts` only the type of `along()` changes.

Points 6 and 7 together. In whole passes the machine's own noise is larger than the gain, so here eight recordings were played in turns with the old and the new code, three
times each, and a step counts with its least time.

| recording | mean step, ms | longest, ms | over 12 ms | over 33 ms |
|---|---|---|---|---|
| 01-quiet-hours.0 | 1.59 → 1.57 | 44 → 47 | 4 → 4 | 2 → 1 |
| 02-toll-road.0 | 1.53 → 1.44 | 54 → 41 | 5 → 3 | 1 → 1 |
| 02-toll-road.1 | 1.54 → 1.47 | 49 → 38 | 4 → 2 | 1 → 1 |
| 07-high-water.0 | 1.67 → 1.50 | 28 → 25 | 3 → 3 | 0 → 0 |
| 07-high-water.3 | 1.54 → 1.42 | 29 → 24 | 2 → 2 | 0 → 0 |
| 10-epiphany.0 | 1.32 → 1.30 | 46 → 48 | 5 → 4 | 1 → 1 |
| 13-bus-loop.0 | 1.20 → 1.13 | 36 → 32 | 7 → 4 | 1 → 0 |
| 14-office-hours.1 | 1.29 → 1.28 | 53 → 51 | 3 → 2 | 1 → 1 |

Steps in which somebody looks for a post: 22 → 4, 18 → 5, 17 → 5 (mission 13), 15 → 4 (mission 10), 15 → 9 (mission 14) ms.

## 8. Room among the fallen — `8-slots.patch` (`src/sim/slots.ts`)

Once a quarter of the army's slots is taken, a new group gets those of men who fell long ago where nobody looks. `open()` drew the lines of sight to every one of them, up to
72 each, also where there was no room for the whole group anyway. Now everything cheap is asked first, and the lines of sight only where enough lie side by side, from the last one
on. `slots.ts` asks both 4000 times with armies fallen anywhere: always the same slots, 9.0 → 1.0 million lines of sight in mission 2, 14.2 → 0.9 in mission 14. (In mission 4
it says nothing: its ground is too small for anybody to be far enough away.)

The same game to the last digit in all 50 recordings. Three recordings played in turns, three times each, a step counts with its least time:

| recording | mean step, ms | the steps that place somebody, ms |
|---|---|---|
| 02-toll-road.0 | 1.44 → 1.42 | 15 → 5, 7 → 3, 7 → 4 |
| 02-toll-road.2 | 1.40 → 1.36 | 14 → 7, 7 → 3, 6 → 3 |
| 14-office-hours.0 | 1.35 → 1.29 | 8 → 5, 8 → 6 |

## All together

Build 77ac5f7d and this branch. Measured as everywhere above, the lesser of two plays in one process:

| mission | mean step, ms | longest, ms | over 12 ms | over 33 ms |
|---|---|---|---|---|
| 01-quiet-hours | 1.61 → 1.78 | 163 → 37 | 7 → 9 | 2 → 2 |
| 02-toll-road | 2.23 → 1.59 | 99 → 75 | 40 → 9 | 4 → 1 |
| 03-dine-in | 0.61 → 0.64 | 54 → 33 | 5 → 3 | 1 → 1 |
| 04-new-year | 0.51 → 0.56 | 22 → 8 | 1 → 0 | 0 → 0 |
| 05-still-water | 0.41 → 0.35 | 26 → 11 | 9 → 0 | 0 → 0 |
| 06-home-court | 1.49 → 1.21 | 45 → 17 | 7 → 2 | 2 → 0 |
| 07-high-water | 1.90 → 1.76 | 34 → 28 | 17 → 5 | 1 → 0 |
| 08-command-performance | 1.20 → 1.24 | 29 → 33 | 5 → 3 | 0 → 0 |
| 09-top-down | 1.86 → 1.69 | 141 → 43 | 10 → 14 | 1 → 2 |
| 10-epiphany | 1.66 → 1.54 | 50 → 59 | 24 → 14 | 6 → 3 |
| 11-last-mile | 0.86 → 0.71 | 95 → 26 | 2 → 2 | 2 → 0 |
| 12-quiet-floor | 0.89 → 0.72 | 39 → 44 | 7 → 4 | 1 → 1 |
| 13-bus-loop | 1.17 → 1.21 | 136 → 37 | 9 → 4 | 2 → 1 |
| 14-office-hours | 1.41 → 1.37 | 223 → 108 | 8 → 4 | 3 → 2 |
| 15-open-gym | 1.53 → 1.55 | 58 → 29 | 6 → 4 | 3 → 0 |
| 16-first-day | 1.00 → 0.96 | 152 → 47 | 6 → 7 | 3 → 1 |
| **all** | 366 s → 340 s | | 163 → 84 | 31 → 14 |

The second play finds the code compiled already. A real evening is played once. So here both states in turns, each play in a process of its own, the lesser of two:

| mission | mean step, ms | longest, ms | over 12 ms | over 33 ms |
|---|---|---|---|---|
| 01-quiet-hours | 1.77 → 1.68 | 229 → 54 | 20 → 10 | 3 → 2 |
| 02-toll-road | 2.44 → 1.86 | 192 → 53 | 83 → 29 | 7 → 3 |
| 03-dine-in | 0.78 → 0.81 | 80 → 61 | 14 → 12 | 3 → 3 |
| 04-new-year | 0.69 → 0.63 | 28 → 25 | 7 → 4 | 0 → 0 |
| 05-still-water | 0.50 → 0.41 | 54 → 23 | 18 → 6 | 3 → 0 |
| 06-home-court | 1.70 → 1.41 | 80 → 46 | 32 → 23 | 3 → 4 |
| 07-high-water | 2.32 → 1.96 | 78 → 39 | 60 → 39 | 6 → 3 |
| 08-command-performance | 1.34 → 1.18 | 63 → 64 | 11 → 7 | 2 → 1 |
| 09-top-down | 2.17 → 1.88 | 221 → 48 | 43 → 38 | 4 → 5 |
| 10-epiphany | 1.92 → 1.71 | 75 → 72 | 49 → 42 | 7 → 5 |
| 11-last-mile | 0.90 → 0.84 | 110 → 55 | 5 → 8 | 3 → 2 |
| 12-quiet-floor | 0.92 → 0.87 | 94 → 67 | 9 → 8 | 4 → 3 |
| 13-bus-loop | 1.42 → 1.28 | 187 → 36 | 15 → 10 | 2 → 1 |
| 14-office-hours | 1.61 → 1.49 | 285 → 104 | 19 → 14 | 3 → 3 |
| 15-open-gym | 1.79 → 1.63 | 78 → 62 | 17 → 8 | 3 → 2 |
| 16-first-day | 1.11 → 1.05 | 171 → 48 | 24 → 18 | 3 → 2 |
| **all** | 421 s → 373 s | | 426 → 276 | 56 → 39 |

Of the 39 that are left above 33 ms there, 23 are restarts, 14 fall in the first second of a mission, one right after a restart and one in the middle of play (34 ms, mission 12,
the director's first idea). Before there were 34 restarts, 13 at the start and 9 in play. What is left is mostly code that runs for the first time.

What is left and why: `long-steps-after.md`.

## 9. The whole map only for somebody it can help — `9-restart-nobody.patch` (`src/sim/acts.ts`, `land.ts`)

Behind a restart the whole map is still made in one step if a player stands where the undamaged town has no ground, because he may be behind a wall that fell. In 8 of the 34
restarts recorded on the new build that was so, and in all 8 for nothing: he was in the air, in the water or outside the mission's areas, and had no ground with the whole map either.
`Land.could()` asks whether there is a floor at all, inside an area. It looks at nothing but the checkpoint, so the same one always goes on in the same way.

- `behind.ts` saves somebody 568 times on ground that is only there because a wall fell, 302 times where it matters. Both versions give him ground in the same step, all but the same 2 times.
- 34 restarts played both ways (`restart.ts`): 21 the same for nine seconds to the last digit. In the other 13 the players stand where they stood, some men come another way, and
  nobody was put where he could be seen, nearer than 30 m or without a way.
- Everything between restarts stays the same to the last digit.

A nearer look that did not work: finishing only what is broken within 30 m of him left 15 of the 304 without ground for up to two seconds.

## 10. Nobody stays in full view — `10-nobody-left-in-view.patch` (`src/sim/population.ts`)

**A fault of point 2.** After a restart men who are close are put out of sight. With the map not finished yet there can be fewer such places than men, and the last ones stayed
where they were: in mission 10 (recording 10-epiphany.0, step 4862) three men stood 5, 7 and 9 m from the players in full view. The 36 restarts recorded for point 2 had no such case.
Now the men are counted first, and if there are not enough places the map is finished at once and they are looked for again. That restart is now the same to the last digit as with
the whole map. In all other recordings nothing changes.

## The newest build

32 new recordings on fbde4cf7, all sixteen missions, four players, 288,000 steps, 34 restarts. With points 3, 6, 7 and 8 all 32 are the same to the last digit, twice. With 9 and 10 as well
28 are, and four come apart exactly at a restart, as they should: 01-quiet-hours.0, 11-last-mile.1 and 13-bus-loop.0 by point 9, 10-epiphany.0 by point 10.

`build` against this branch. Each recording six times by itself, old new new old old new, every play in a process of its own, a step counts with its least time:

| mission | mean step, ms | longest, ms | over 12 ms | over 33 ms |
|---|---|---|---|---|
| 01-quiet-hours | 2.11 → 1.83 | 200 → 52 | 19 → 8 | 3 → 2 |
| 02-toll-road | 1.99 → 1.75 | 79 → 64 | 24 → 6 | 5 → 4 |
| 03-dine-in | 1.75 → 1.74 | 53 → 42 | 21 → 29 | 4 → 3 |
| 04-new-year | 1.16 → 1.12 | 37 → 36 | 4 → 4 | 2 → 2 |
| 05-still-water | 1.44 → 1.16 | 54 → 65 | 16 → 7 | 4 → 3 |
| 06-home-court | 1.20 → 1.11 | 46 → 38 | 6 → 4 | 2 → 2 |
| 07-high-water | 1.77 → 1.63 | 59 → 62 | 8 → 6 | 2 → 2 |
| 08-command-performance | 1.42 → 1.27 | 81 → 39 | 4 → 4 | 1 → 2 |
| 09-top-down | 1.90 → 1.68 | 77 → 83 | 31 → 26 | 6 → 5 |
| 10-epiphany | 1.55 → 1.62 | 66 → 82 | 13 → 8 | 2 → 2 |
| 11-last-mile | 1.62 → 1.56 | 134 → 66 | 6 → 6 | 2 → 2 |
| 12-quiet-floor | 1.33 → 1.35 | 68 → 77 | 11 → 9 | 6 → 6 |
| 13-bus-loop | 2.26 → 2.26 | 259 → 95 | 14 → 7 | 3 → 3 |
| 14-office-hours | 2.31 → 2.23 | 99 → 116 | 24 → 20 | 5 → 6 |
| 15-open-gym | 2.11 → 2.01 | 62 → 60 | 15 → 14 | 5 → 5 |
| 16-first-day | 1.94 → 1.87 | 75 → 84 | 13 → 9 | 4 → 3 |
| **all** | 501 s → 472 s | | 229 → 167 | 56 → 52 |

| steps above | at a start, first second | the restart itself | two seconds after it | in play |
|---|---|---|---|---|
| 12 ms | 43 → 44 | 34 → 34 | 22 → 11 | 130 → 78 |
| 33 ms | 27 → 25 | 28 → 27 | 0 → 0 | 1 → 0 |

The three pairs one by one: 647 → 602, 632 → 597, 635 → 607 s. 24 of the 32 recordings are faster. A restart takes 70 → 54 ms on average, the longest 259 → 116:

| restart | ms |
|---|---|
| 13-bus-loop.0, step 4861 | 259 → 95 |
| 01-quiet-hours.0, step 10126 | 200 → 52 |
| 11-last-mile.1, step 4861 | 134 → 65 |
| 01-quiet-hours.0, step 4125 | 113 → 49 |
| 11-last-mile.0, step 4861 | 103 → 66 |
| 14-office-hours.0, step 2218 | 99 → 116 |
| 08-command-performance.0, step 4861 | 81 → 39 |
| 02-toll-road.0, step 15886 | 79 → 53 |
| 09-top-down.0, step 4861 | 77 → 83 |
| 02-toll-road.0, step 4861 | 75 → 64 |
| 16-first-day.1, step 4861 | 75 → 84 |
| 16-first-day.0, step 4861 | 73 → 67 |
| 12-quiet-floor.0, step 4861 | 68 → 77 |
| 10-epiphany.0, step 4861 | 66 → 79 |
| 09-top-down.1, step 4861 | 66 → 56 |
| 15-open-gym.0, step 4861 | 62 → 60 |
| 12-quiet-floor.1, step 4861 | 61 → 50 |
| 07-high-water.0, step 4861 | 59 → 62 |
| 14-office-hours.1, step 3522 | 56 → 49 |
| 13-bus-loop.0, step 8826 | 54 → 71 |
| 05-still-water.0, step 3544 | 54 → 65 |
| 03-dine-in.0, step 4754 | 53 → 39 |
| 14-office-hours.1, step 2056 | 52 → 67 |
| 15-open-gym.1, step 4568 | 51 → 55 |
| 06-home-court.0, step 4861 | 46 → 38 |
| 02-toll-road.0, step 10862 | 43 → 28 |
| 03-dine-in.0, step 10755 | 36 → 35 |
| 06-home-court.0, step 17494 | 36 → 35 |
| 15-open-gym.0, step 6683 | 30 → 22 |
| 05-still-water.0, step 9545 | 26 → 28 |
| 06-home-court.0, step 10862 | 22 → 19 |
| 07-high-water.0, step 10862 | 21 → 21 |
| 08-command-performance.0, step 10862 | 20 → 26 |
| 10-epiphany.0, step 10862 | 19 → 32 |

**For whoever measures next:** a whole round of the same unchanged code took between 602 and 771 s here, depending on the hour. Two rounds of each state one after the other said 486 → 446 s
one time and 522 → 545 s the next, with hardly a line changed between them. Only old and new right behind each other, recording by recording, say anything about a tenth.
