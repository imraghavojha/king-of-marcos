# Where the time goes on `build` 77ac5f7d

Sixteen missions, four players, ten minutes each: 288,000 steps in 50 recordings, 366 s of simulation. 163 steps took longer than 12 ms, 31 longer than 33 ms.
A step's time is the lesser of two plays. The share of a function comes from a profile with a sample every quarter of a millisecond.

## The ten dearest functions

| function | itself | with what it calls |
|---|---:|---:|
| `go src/sim/land.ts:487` | 10.3 % | 10.3 % |
| `tick src/sim/index.ts:342` | 6.3 % | 90.8 % |
| `armyTick src/sim/army.ts:418` | 5.4 % | 33.4 % |
| `blocked src/sim/world.ts:512` | 3.2 % | 6.6 % |
| `overlap src/shared/course.ts:457` | 3.0 % | 3.6 % |
| `groundHeight src/sim/world.ts:476` | 2.8 % | 6.7 % |
| `ray src/sim/world.ts:581` | 2.5 % | 2.5 % |
| `top src/shared/course.ts:416` | 2.4 % | 4.8 % |
| `takeLanes src/sim/lanes.ts:31` | 1.9 % | 2.6 % |
| `placed src/shared/course.ts:346` | 1.9 % | 2.0 % |

## Every step above 12 ms

Functions that hold at least a third of the step, the outer ones first.

| recording | step | ms | where the time goes |
|---|---:|---:|---|
| 14-office-hours.0 | 8250 | 223 | restore index 75 %, remap acts 75 %, mapTick acts 69 %, settle land 62 %, grow land 61 %, passes land 42 % |
| 01-quiet-hours.0 | 9970 | 163 | restore index 81 %, remap acts 78 %, mapTick acts 70 %, grow land 63 %, settle land 63 %, passes land 45 % |
| 14-office-hours.1 | 4861 | 156 | restore index 90 %, remap acts 87 %, mapTick acts 82 %, settle land 69 %, grow land 68 %, passes land 46 % |
| 14-office-hours.0 | 2249 | 154 | restore index 69 %, remap acts 67 %, mapTick acts 59 %, settle land 52 %, grow land 52 %, passes land 32 % |
| 16-first-day.0 | 4861 | 152 | restore index 81 %, remap acts 79 %, mapTick acts 70 %, settle land 51 %, grow land 50 % |
| 09-top-down.2 | 4861 | 141 | restore index 74 %, remap acts 73 %, mapTick acts 72 %, settle land 55 %, grow land 55 %, passes land 38 % |
| 01-quiet-hours.0 | 3969 | 136 | restore index 57 %, remap acts 55 %, mapTick acts 40 %, grow land 35 %, settle land 35 %, passes land 33 % |
| 13-bus-loop.0 | 10862 | 136 | restore index 89 %, remap acts 86 %, mapTick acts 77 %, settle land 59 %, grow land 59 %, passes land 40 % |
| 13-bus-loop.0 | 4861 | 134 | restore index 86 %, remap acts 83 %, mapTick acts 76 %, settle land 66 %, grow land 65 %, passes land 46 % |
| 16-first-day.0 | 10862 | 109 | restore index 88 %, remap acts 87 %, mapTick acts 69 %, settle land 49 %, grow land 49 %, get floors 31 % |
| 16-first-day.2 | 4861 | 101 | restore index 88 %, remap acts 85 %, mapTick acts 76 %, settle land 64 %, grow land 63 %, passes land 32 % |
| 02-toll-road.1 | 4861 | 99 | restore index 66 %, remap acts 58 %, mapTick acts 47 %, grow land 43 %, settle land 43 %, passes land 30 % |
| 11-last-mile.1 | 4861 | 95 | restore index 59 %, remap acts 57 %, mapTick acts 54 %, settle land 39 %, grow land 39 %, retryAct acts 36 % |
| 02-toll-road.0 | 4861 | 70 | restore index 68 %, remap acts 65 %, mapTick acts 56 %, settle land 51 %, grow land 51 %, passes land 33 % |
| 02-toll-road.1 | 5736 | 58 | armyTick army 86 %, freePosition movement 82 %, blocked world 70 %, overlap course 68 % |
| 15-open-gym.0 | 2772 | 58 | restore index 54 %, remap acts 50 % |
| 11-last-mile.0 | 4861 | 55 | restore index 78 %, remap acts 69 %, mapTick acts 64 %, settle land 40 %, grow land 39 % |
| 03-dine-in.1 | 2488 | 54 | retryAct acts 42 %, regroup population 42 %, restore index 35 %, hidden director 34 %, remap acts 32 % |
| 10-epiphany.1 | 0 | 50 | actTick acts 56 %, when 10-epiphany/index 52 % |
| 10-epiphany.2 | 0 | 49 | actTick acts 66 %, when 10-epiphany/index 66 % |
| 15-open-gym.0 | 8773 | 46 | restore index 65 %, remap acts 65 %, reset land 37 % |
| 06-home-court.0 | 3545 | 45 | restore index 70 %, remap acts 68 %, mapTick acts 58 %, settle land 55 %, grow land 55 %, passes land 47 % |
| 06-home-court.1 | 3232 | 41 | restore index 70 %, remap acts 70 %, mapTick acts 67 %, grow land 64 %, settle land 64 %, passes land 56 % |
| 10-epiphany.0 | 0 | 40 | actTick acts 62 %, when 10-epiphany/index 59 % |
| 12-quiet-floor.2 | 4861 | 39 | restore index 42 %, retryAct acts 41 %, regroup population 41 %, hidden director 38 %, remap acts 33 % |
| 02-toll-road.1 | 542 | 38 | mapTick acts 93 %, refresh land 61 %, settle land 31 % |
| 10-epiphany.0 | 4861 | 37 | restore index 75 %, remap acts 72 %, mapTick acts 69 %, grow land 63 %, settle land 63 %, passes land 50 % |
| 15-open-gym.2 | 421 | 37 | mapTick acts 65 %, refresh land 61 % |
| 10-epiphany.3 | 0 | 36 | actTick acts 75 %, when 10-epiphany/index 72 % |
| 10-epiphany.2 | 2202 | 36 | mapTick acts 87 %, grow land 87 %, settle land 87 %, passes land 81 %, blocked world 78 %, overlap course 74 % |
| 07-high-water.2 | 3958 | 34 | restore index 86 %, remap acts 84 %, mapTick acts 79 %, settle land 77 %, grow land 77 %, passes land 55 % |
| 09-top-down.1 | 2483 | 30 | when 09-top-down/index 96 %, actTick acts 96 %, finale 09-top-down/tower 67 %, anonymous 09-top-down/index 67 %, drop 09-top-down/tower 50 %, fall 09-top-down/tower 50 % |
| 02-toll-road.2 | 544 | 30 | mapTick acts 69 %, refresh land 66 % |
| 08-command-performance.0 | 10862 | 29 | restore index 59 %, remap acts 57 %, mapTick acts 49 %, grow land 38 %, settle land 38 % |
| 10-epiphany.2 | 2203 | 28 | grow land 86 %, settle land 86 %, mapTick acts 86 %, passes land 80 %, blocked world 79 %, overlap course 66 % |
| 02-toll-road.0 | 4961 | 28 | armyTick army 95 %, recover recovery 90 %, find detour 89 %, blocked world 66 % |
| 08-command-performance.0 | 15545 | 27 | restore index 51 %, remap acts 40 %, mapTick acts 36 % |
| 02-toll-road.2 | 2824 | 27 | mapTick acts 61 %, grow land 58 %, settle land 58 %, passes land 49 %, actTick acts 32 %, blocked world 31 % |
| 10-epiphany.2 | 2199 | 27 | mapTick acts 80 %, settle land 63 %, grow land 63 %, passes land 60 %, blocked world 59 %, overlap course 50 % |
| 08-command-performance.0 | 4861 | 27 | restore index 62 %, remap acts 59 %, mapTick acts 56 %, grow land 46 %, settle land 46 %, passes land 38 % |
| 02-toll-road.0 | 545 | 26 | mapTick acts 65 %, settle land 54 %, grow land 52 % |
| 05-still-water.1 | 2276 | 26 | restore index 70 %, remap acts 64 %, mapTick acts 38 %, grow land 32 %, settle land 32 % |
| 03-dine-in.0 | 2751 | 26 | restore index 48 %, retryAct acts 42 %, remap acts 41 %, regroup population 40 %, mapTick acts 37 %, grow land 34 % |
| 02-toll-road.1 | 3663 | 26 | armyTick army 73 %, find detour 61 %, recover recovery 61 %, blocked world 50 % |
| 02-toll-road.0 | 539 | 26 | mapTick acts 71 %, refresh land 60 % |
| 05-still-water.0 | 2353 | 25 | restore index 75 %, remap acts 61 %, mapTick acts 34 % |
| 10-epiphany.3 | 1 | 25 | mapTick acts 50 %, settle land 36 %, grow land 36 % |
| 09-top-down.0 | 2463 | 25 | actTick acts 75 %, when 09-top-down/index 75 %, drop 09-top-down/tower 50 %, fall 09-top-down/tower 50 %, finale 09-top-down/tower 50 %, anonymous 09-top-down/index 50 % |
| 09-top-down.3 | 1 | 25 | mapTick acts 47 %, settle land 34 % |
| 06-home-court.2 | 3006 | 25 | restore index 86 %, remap acts 83 %, mapTick acts 75 %, settle land 74 %, grow land 73 %, passes land 64 % |
| 02-toll-road.0 | 5833 | 25 | armyTick army 63 %, blocked world 60 %, freePosition movement 60 %, overlap course 59 % |
| 03-dine-in.2 | 2712 | 24 | retryAct acts 49 %, regroup population 42 %, hidden director 33 %, restore index 31 % |
| 02-toll-road.1 | 2833 | 24 | mapTick acts 58 %, grow land 51 %, settle land 51 %, passes land 42 %, armyTick army 36 % |
| 01-quiet-hours.1 | 15 | 24 | act runtime 86 %, run runtime 86 %, actTick acts 86 %, spawn army 85 %, dress armour 41 % |
| 12-quiet-floor.2 | 652 | 22 | press director 49 %, compose choice 30 % |
| 05-still-water.1 | 8277 | 22 | restore index 83 %, remap acts 72 %, reset land 35 %, mapTick acts 35 % |
| 12-quiet-floor.1 | 4861 | 22 | restore index 43 %, remap acts 41 %, mapTick acts 41 % |
| 10-epiphany.2 | 2201 | 22 | settle land 80 %, mapTick acts 80 %, grow land 78 %, passes land 69 %, blocked world 67 %, overlap course 65 % |
| 04-new-year.0 | 2209 | 22 | mapTick acts 68 %, refresh land 61 % |
| 05-still-water.1 | 1053 | 22 | mapTick acts 68 %, refresh land 56 % |
| 01-quiet-hours.1 | 0 | 21 | actTick acts 40 %, act runtime 36 %, run runtime 36 %, spawn army 33 % |
| 15-open-gym.0 | 789 | 21 | mapTick acts 41 %, refresh land 33 % |
| 07-high-water.1 | 3934 | 21 | restore index 77 %, remap acts 76 %, mapTick acts 70 %, grow land 65 %, settle land 65 %, passes land 61 % |
| 16-first-day.0 | 696 | 21 | mapTick acts 49 %, refresh land 47 % |
| 09-top-down.2 | 10532 | 21 | actTick acts 91 %, when 09-top-down/index 91 %, anonymous 09-top-down/index 62 %, finale 09-top-down/tower 61 %, drop 09-top-down/tower 57 %, fall 09-top-down/tower 57 % |
| 02-toll-road.2 | 2823 | 21 | nothing above a third |
| 07-high-water.3 | 3899 | 20 | restore index 81 %, remap acts 73 %, mapTick acts 63 %, settle land 58 %, grow land 58 %, passes land 56 % |
| 05-still-water.0 | 1053 | 20 | mapTick acts 70 %, refresh land 64 % |
| 05-still-water.0 | 1170 | 20 | mapTick acts 45 %, stepMovement movement 39 %, anonymous players 39 %, playerTick players 39 %, grow land 35 %, settle land 35 % |
| 10-epiphany.1 | 30 | 19 | actTick acts 61 %, when 10-epiphany/index 58 %, stop 10-epiphany/trial 54 %, listen 10-epiphany/trial 54 %, trial 10-epiphany/trial 54 %, scatter 10-epiphany/crowd 52 % |
| 09-top-down.1 | 0 | 19 | actTick acts 40 %, when 09-top-down/index 31 % |
| 10-epiphany.1 | 1 | 19 | mapTick acts 45 % |
| 09-top-down.0 | 2 | 19 | mapTick acts 38 %, grow land 35 %, settle land 35 %, actTick acts 32 % |
| 16-first-day.2 | 869 | 19 | mapTick acts 78 %, refresh land 74 % |
| 09-top-down.2 | 0 | 19 | actTick acts 46 % |
| 13-bus-loop.1 | 804 | 19 | mapTick acts 62 %, refresh land 36 % |
| 10-epiphany.0 | 5190 | 18 | post choice 86 %, aim choice 86 %, suggest choice 86 %, enlistResidents director 86 %, press director 86 %, spread land 71 % |
| 01-quiet-hours.2 | 965 | 18 | mapTick acts 88 %, refresh land 49 %, grow land 36 %, settle land 36 %, passes land 30 % |
| 13-bus-loop.0 | 3565 | 18 | suggest choice 89 %, enlistResidents director 89 %, press director 89 %, aim choice 87 %, post choice 86 %, spread land 77 % |
| 07-high-water.0 | 2976 | 18 | restore index 58 %, remap acts 50 %, mapTick acts 43 %, grow land 41 %, settle land 41 %, passes land 35 % |
| 10-epiphany.0 | 1 | 18 | mapTick acts 67 %, settle land 55 %, grow land 54 %, passes land 49 %, groundHeight world 31 % |
| 02-toll-road.0 | 2951 | 17 | mapTick acts 81 %, grow land 77 %, settle land 77 %, passes land 53 %, blocked world 36 % |
| 02-toll-road.1 | 2744 | 17 | mapTick acts 60 %, grow land 57 %, settle land 57 %, passes land 54 % |
| 13-bus-loop.0 | 778 | 17 | actTick acts 86 %, ray world 84 %, hidden director 84 %, free population 84 %, ranks population 84 %, place population 84 % |
| 01-quiet-hours.0 | 1997 | 17 | mapTick acts 93 %, refresh land 78 % |
| 02-toll-road.1 | 2834 | 16 | mapTick acts 76 %, grow land 62 %, settle land 62 %, passes land 32 % |
| 02-toll-road.1 | 5277 | 16 | armyTick army 78 %, find detour 74 %, recover recovery 74 %, blocked world 54 % |
| 02-toll-road.0 | 230 | 16 | suggest choice 86 %, enlistResidents director 86 %, press director 86 %, aim choice 78 %, post choice 73 %, hidden director 51 % |
| 14-office-hours.2 | 45 | 16 | mapTick acts 39 %, refresh land 38 % |
| 02-toll-road.0 | 2949 | 16 | actTick acts 54 %, place population 50 %, populate population 50 %, watch population 50 %, hidden director 42 %, open slots 42 % |
| 02-toll-road.2 | 2913 | 16 | playerTick players 32 % |
| 02-toll-road.1 | 5273 | 16 | armyTick army 73 %, find detour 71 %, recover recovery 71 %, groundHeight world 47 % |
| 10-epiphany.2 | 1 | 16 | mapTick acts 49 %, grow land 42 %, settle land 42 %, passes land 31 %, actTick acts 31 % |
| 14-office-hours.0 | 995 | 16 | free population 92 %, ranks population 92 %, place population 92 %, populate population 92 %, watch population 92 %, actTick acts 92 % |
| 02-toll-road.1 | 4293 | 16 | mapTick acts 59 %, grow land 50 %, settle land 50 %, passes land 31 % |
| 10-epiphany.0 | 1769 | 16 | fuse 10-epiphany/houses 93 %, when 10-epiphany/index 93 %, actTick acts 93 %, breach 10-epiphany/breach 40 % |
| 14-office-hours.0 | 1900 | 16 | mapTick acts 91 %, refresh land 64 %, get floors 43 % |
| 07-high-water.2 | 0 | 16 | actTick acts 36 % |
| 09-top-down.0 | 0 | 15 | actTick acts 33 % |
| 13-bus-loop.0 | 3445 | 15 | enlistResidents director 94 %, press director 94 %, aim choice 93 %, suggest choice 93 %, post choice 92 %, spread land 79 % |
| 12-quiet-floor.1 | 796 | 15 | mapTick acts 74 %, refresh land 56 %, get floors 31 %, active world 31 % |
| 10-epiphany.1 | 713 | 15 | when 10-epiphany/index 77 %, actTick acts 77 %, flood 10-epiphany/crowd 75 %, field 10-epiphany/crowd 64 %, way 10-epiphany/crowd 64 % |
| 07-high-water.3 | 240 | 15 | armyTick army 68 %, nerveTick nerve 68 % |
| 10-epiphany.3 | 180 | 15 | actTick acts 64 %, when 10-epiphany/index 63 %, listen 10-epiphany/trial 57 %, trial 10-epiphany/trial 57 %, stop 10-epiphany/trial 57 %, scatter 10-epiphany/crowd 56 % |
| 02-toll-road.0 | 3040 | 15 | mapTick acts 75 %, grow land 65 %, settle land 65 %, passes land 45 %, blocked world 39 % |
| 15-open-gym.0 | 3029 | 15 | drive vehicles 34 % |
| 09-top-down.1 | 1 | 15 | mapTick acts 41 % |
| 10-epiphany.2 | 193 | 15 | actTick acts 53 %, when 10-epiphany/index 53 %, trial 10-epiphany/trial 46 %, listen 10-epiphany/trial 45 %, stop 10-epiphany/trial 44 %, scatter 10-epiphany/crowd 43 % |
| 02-toll-road.0 | 6115 | 15 | watch population 85 %, actTick acts 85 %, place population 83 %, populate population 83 %, open slots 61 %, hidden director 31 % |
| 07-high-water.1 | 257 | 14 | press director 33 % |
| 02-toll-road.0 | 497 | 14 | armyTick army 62 % |
| 08-command-performance.0 | 2303 | 14 | mapTick acts 73 %, grow land 48 %, settle land 48 %, passes land 42 %, overlap course 41 %, blocked world 41 % |
| 02-toll-road.1 | 4672 | 14 | armyTick army 100 %, recover recovery 93 %, find detour 89 %, blocked world 50 %, groundHeight world 39 % |
| 02-toll-road.1 | 2641 | 14 | mapTick acts 40 %, grow land 39 %, settle land 39 %, passes land 35 %, blocked world 33 % |
| 12-quiet-floor.1 | 652 | 14 | press director 53 %, compose choice 47 %, place choice 46 %, post choice 36 %, aim choice 36 % |
| 06-home-court.1 | 2589 | 14 | mapTick acts 68 %, grow land 40 %, settle land 40 %, passes land 36 % |
| 07-high-water.2 | 5 | 14 | nothing above a third |
| 13-bus-loop.0 | 3385 | 14 | press director 93 %, enlistResidents director 92 %, aim choice 91 %, suggest choice 91 %, post choice 90 %, spread land 60 % |
| 03-dine-in.1 | 1784 | 14 | mapTick acts 59 %, settle land 49 %, grow land 47 %, passes land 36 % |
| 13-bus-loop.0 | 872 | 14 | mapTick acts 85 %, refresh land 80 % |
| 02-toll-road.1 | 5089 | 14 | armyTick army 94 %, find detour 90 %, recover recovery 90 %, groundHeight world 54 %, blocked world 39 %, heightAt height 38 % |
| 02-toll-road.2 | 2018 | 14 | armyTick army 73 %, recover recovery 52 %, find detour 51 %, blocked world 46 %, overlap course 37 % |
| 02-toll-road.2 | 1730 | 14 | armyTick army 47 % |
| 07-high-water.2 | 1 | 14 | actTick acts 39 %, when 07-high-water/index 32 % |
| 10-epiphany.0 | 5490 | 14 | aim choice 86 %, suggest choice 86 %, enlistResidents director 86 %, press director 86 %, post choice 84 %, free choice 33 % |
| 02-toll-road.0 | 1574 | 14 | actTick acts 84 %, walk population 81 %, watch population 81 %, plan population 79 %, spread land 56 % |
| 02-toll-road.0 | 2200 | 14 | suggest choice 79 %, enlistResidents director 79 %, press director 79 %, post choice 75 %, aim choice 75 %, spread land 47 % |
| 10-epiphany.2 | 2 | 14 | grow land 91 %, settle land 91 %, mapTick acts 91 %, passes land 87 %, blocked world 61 %, placed course 59 % |
| 02-toll-road.1 | 3915 | 14 | recover recovery 80 %, armyTick army 80 %, find detour 76 %, blocked world 42 % |
| 08-command-performance.0 | 29 | 13 | mapTick acts 78 %, refresh land 42 %, grow land 31 %, settle land 31 % |
| 12-quiet-floor.2 | 637 | 13 | round 12-quiet-floor/ears 84 %, brother 12-quiet-floor/ears 84 %, ears 12-quiet-floor/ears 84 %, when 12-quiet-floor/index 84 %, actTick acts 84 %, wayTo 12-quiet-floor/ears 80 % |
| 06-home-court.3 | 348 | 13 | mapTick acts 84 %, refresh land 72 % |
| 02-toll-road.0 | 3149 | 13 | actTick acts 62 %, muster population 59 %, arrivals acts 59 %, hidden director 55 %, open slots 55 %, ray world 51 % |
| 07-high-water.3 | 2 | 13 | armyTick army 36 % |
| 06-home-court.0 | 2902 | 13 | mapTick acts 75 %, grow land 32 %, settle land 32 % |
| 07-high-water.0 | 3 | 13 | nothing above a third |
| 05-still-water.1 | 1170 | 13 | blocked world 63 %, walk movement 47 %, stepMovement movement 47 %, anonymous players 47 %, playerTick players 47 %, overlap course 47 % |
| 10-epiphany.0 | 188 | 13 | when 10-epiphany/index 50 %, actTick acts 50 %, scatter 10-epiphany/crowd 46 %, stop 10-epiphany/trial 46 %, listen 10-epiphany/trial 46 %, trial 10-epiphany/trial 46 % |
| 02-toll-road.0 | 546 | 13 | mapTick acts 60 %, grow land 56 %, settle land 56 %, passes land 46 %, armyTick army 32 %, groundHeight world 31 % |
| 02-toll-road.1 | 5787 | 13 | armyTick army 69 %, blocked world 64 %, freePosition movement 63 %, overlap course 62 % |
| 02-toll-road.2 | 3479 | 13 | takeLanes lanes 30 % |
| 07-high-water.3 | 541 | 13 | press director 91 %, compose choice 86 %, place choice 81 %, post choice 76 %, aim choice 76 %, step land 40 % |
| 15-open-gym.0 | 2795 | 13 | actTick acts 66 %, watch population 66 %, walk population 37 % |
| 06-home-court.0 | 663 | 13 | mapTick acts 57 %, refresh land 45 % |
| 01-quiet-hours.0 | 7577 | 13 | mapTick acts 69 %, grow land 54 %, settle land 54 %, get floors 39 % |
| 02-toll-road.2 | 1856 | 13 | armyTick army 65 %, recover recovery 57 %, find detour 54 %, blocked world 50 %, overlap course 48 % |
| 14-office-hours.0 | 5102 | 13 | spread land 60 %, post choice 60 %, aim choice 60 %, suggest choice 60 %, enlistResidents director 60 %, press director 60 % |
| 02-toll-road.2 | 2721 | 12 | mapTick acts 88 %, floor height 51 %, heightAt height 51 %, get floors 51 %, refresh land 47 %, grow land 41 % |
| 10-epiphany.1 | 2 | 12 | settle land 49 %, mapTick acts 49 %, grow land 43 %, passes land 43 % |
| 12-quiet-floor.0 | 652 | 12 | press director 39 % |
| 10-epiphany.0 | 729 | 12 | actTick acts 61 %, when 10-epiphany/index 60 %, flood 10-epiphany/crowd 60 %, field 10-epiphany/crowd 57 %, way 10-epiphany/crowd 57 % |
| 07-high-water.2 | 4 | 12 | takeLanes lanes 100 %, put lanes 75 %, blocked world 39 % |
| 02-toll-road.0 | 824 | 12 | actTick acts 78 %, plan population 75 %, walk population 75 %, watch population 75 %, spread land 65 % |
| 14-office-hours.0 | 455 | 12 | actTick acts 78 %, fill population 74 %, anonymous population 74 %, populate population 74 %, watch population 74 % |
| 13-bus-loop.0 | 1382 | 12 | mapTick acts 44 %, settle land 39 %, grow land 38 % |
| 07-high-water.2 | 19 | 12 | takeLanes lanes 78 %, put lanes 75 %, floor height 72 %, heightAt height 72 %, groundHeight world 72 % |
| 05-still-water.0 | 1175 | 12 | armyTick army 60 %, freePosition movement 56 %, blocked world 53 %, overlap course 45 % |
| 07-high-water.2 | 2 | 12 | actTick acts 54 %, when 07-high-water/index 42 % |
| 05-still-water.1 | 1171 | 12 | blocked world 75 %, mapTick acts 70 %, overlap course 69 %, passes land 66 %, grow land 66 %, settle land 66 % |
| 16-first-day.0 | 684 | 12 | armyTick army 43 %, playerTick players 34 % |
| 07-high-water.2 | 1266 | 12 | top course 87 %, under course 87 %, ride heave 87 %, heaveTick heave 87 % |
| 07-high-water.3 | 6 | 12 | takeLanes lanes 81 %, put lanes 47 % |
