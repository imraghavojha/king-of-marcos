# Where the time goes after all eight points

The same 50 recordings, 288,000 steps, measured like `long-steps.md`. 84 steps took longer than 12 ms (163 before), 14 longer than 33 ms (31 before).

| steps above | at a start, first second | the restart itself | two seconds after it | in play |
|---|---|---|---|---|
| 12 ms | 28 → 19 | 36 → 27 | 1 → 5 | 98 → 33 |
| 33 ms | 4 → 4 | 23 → 10 | 0 → 0 | 4 → 0 |

## The ten dearest functions

| function | itself | with what it calls |
|---|---:|---:|
| `go src/sim/land.ts:510` | 10.5 % | 10.5 % |
| `tick src/sim/index.ts:342` | 6.7 % | 91.1 % |
| `armyTick src/sim/army.ts:418` | 5.9 % | 34.7 % |
| `groundHeight src/sim/world.ts:475` | 2.9 % | 6.0 % |
| `ray src/sim/world.ts:580` | 2.6 % | 2.6 % |
| `blocked src/sim/world.ts:511` | 2.6 % | 3.8 % |
| `top src/shared/course.ts:430` | 2.3 % | 4.4 % |
| `takeLanes src/sim/lanes.ts:31` | 2.1 % | 2.5 % |
| `select src/sim/army.ts:243` | 1.9 % | 8.7 % |
| `placed src/shared/course.ts:355` | 1.5 % | 1.6 % |

`go` spreads the ways round every player. It is one tight loop over the map. Leaving out the test of the borders for squares well inside gained nothing (1012 → 1043 ms for the
same 21 million squares), so it stayed as it was. The rest of the list is spread thinly over everybody who moves.

## Every step above 12 ms

Functions that hold at least a third of the step, the outer ones first.

| recording | step | ms | where the time goes |
|---|---:|---:|---|
| 14-office-hours.1 | 4861 | 108 | restore index 55 %, mapTick acts 48 %, remap acts 48 %, refresh land 36 % |
| 02-toll-road.0 | 4861 | 75 | mapTick acts 33 % |
| 14-office-hours.0 | 8250 | 64 | regroup population 51 %, retryAct acts 51 %, hidden director 48 %, ray world 39 %, places population 33 % |
| 10-epiphany.0 | 0 | 59 | actTick acts 63 %, when 10-epiphany/index 62 % |
| 10-epiphany.2 | 0 | 58 | actTick acts 58 %, when 10-epiphany/index 55 % |
| 16-first-day.0 | 4861 | 47 | restore index 64 %, mapTick acts 63 %, remap acts 55 %, refresh land 32 % |
| 12-quiet-floor.2 | 4861 | 44 | restore index 40 %, retryAct acts 36 %, regroup population 35 %, places population 33 % |
| 09-top-down.2 | 4861 | 43 | restore index 59 %, mapTick acts 50 %, remap acts 50 %, refresh land 30 % |
| 10-epiphany.3 | 0 | 40 | actTick acts 58 %, when 10-epiphany/index 53 % |
| 13-bus-loop.0 | 10862 | 37 | restore index 70 %, remap acts 58 %, mapTick acts 44 %, refresh land 32 % |
| 01-quiet-hours.0 | 3969 | 37 | restore index 33 % |
| 01-quiet-hours.0 | 9970 | 35 | restore index 55 %, remap acts 48 %, mapTick acts 48 %, refresh land 39 % |
| 03-dine-in.2 | 2712 | 33 | retryAct acts 66 %, regroup population 65 %, places population 65 %, hidden director 62 %, ray world 30 % |
| 09-top-down.1 | 0 | 33 | actTick acts 41 %, when 09-top-down/index 35 % |
| 08-command-performance.0 | 4861 | 33 | nothing above a third |
| 10-epiphany.1 | 0 | 31 | actTick acts 44 %, when 10-epiphany/index 40 % |
| 02-toll-road.1 | 4861 | 31 | retryAct acts 39 %, regroup population 37 % |
| 15-open-gym.0 | 2772 | 29 | nothing above a third |
| 16-first-day.2 | 4861 | 28 | restore index 67 %, remap acts 66 %, mapTick acts 65 %, refresh land 33 % |
| 07-high-water.0 | 2976 | 28 | restore index 55 %, mapTick acts 55 %, remap acts 50 %, grow land 50 %, settle land 50 %, passes land 47 % |
| 09-top-down.1 | 2483 | 26 | actTick acts 89 %, when 09-top-down/index 88 %, finale 09-top-down/tower 67 %, anonymous 09-top-down/index 67 %, drop 09-top-down/tower 67 %, fall 09-top-down/tower 67 % |
| 03-dine-in.1 | 2488 | 26 | retryAct acts 59 %, regroup population 58 %, places population 57 %, hidden director 33 % |
| 11-last-mile.0 | 4861 | 26 | mapTick acts 55 %, restore index 53 %, remap acts 51 % |
| 09-top-down.0 | 2463 | 26 | when 09-top-down/index 85 %, actTick acts 85 %, anonymous 09-top-down/index 58 %, finale 09-top-down/tower 57 %, drop 09-top-down/tower 57 %, fall 09-top-down/tower 57 % |
| 14-office-hours.0 | 2249 | 25 | mapTick acts 32 % |
| 16-first-day.0 | 10862 | 24 | restore index 91 %, remap acts 81 %, mapTick acts 81 %, refresh land 57 %, get floors 42 % |
| 09-top-down.3 | 0 | 24 | actTick acts 38 %, when 09-top-down/index 32 % |
| 09-top-down.0 | 0 | 23 | actTick acts 33 % |
| 03-dine-in.0 | 2751 | 23 | retryAct acts 54 %, regroup population 53 %, places population 51 %, hidden director 40 %, ray world 34 % |
| 13-bus-loop.0 | 4861 | 23 | restore index 73 %, remap acts 61 %, mapTick acts 52 % |
| 12-quiet-floor.1 | 4861 | 22 | restore index 48 %, remap acts 46 %, mapTick acts 42 % |
| 07-high-water.0 | 2591 | 21 | moment 07-high-water/moment 67 %, when 07-high-water/index 67 %, actTick acts 67 %, calm 07-high-water/dam 40 % |
| 13-bus-loop.0 | 778 | 20 | ranks population 93 %, place population 93 %, populate population 93 %, watch population 93 %, actTick acts 93 %, ray world 92 % |
| 08-command-performance.0 | 15545 | 19 | restore index 60 %, mapTick acts 56 %, remap acts 46 %, refresh land 42 %, get floors 32 % |
| 10-epiphany.1 | 30 | 18 | actTick acts 82 %, listen 10-epiphany/trial 80 %, trial 10-epiphany/trial 80 %, when 10-epiphany/index 80 %, scatter 10-epiphany/crowd 77 %, stop 10-epiphany/trial 77 % |
| 10-epiphany.0 | 4861 | 18 | mapTick acts 60 %, settle land 53 %, grow land 52 %, restore index 47 %, remap acts 44 %, passes land 42 % |
| 15-open-gym.0 | 8773 | 18 | restore index 54 %, mapTick acts 35 % |
| 09-top-down.2 | 10532 | 18 | when 09-top-down/index 96 %, actTick acts 96 %, anonymous 09-top-down/index 52 %, finale 09-top-down/tower 52 %, drop 09-top-down/tower 51 %, fall 09-top-down/tower 51 % |
| 11-last-mile.1 | 4861 | 17 | restore index 66 %, mapTick acts 61 %, remap acts 57 %, refresh land 34 % |
| 06-home-court.1 | 3232 | 17 | mapTick acts 80 %, restore index 73 %, remap acts 69 %, grow land 56 %, settle land 56 %, passes land 52 % |
| 16-first-day.0 | 0 | 17 | nothing above a third |
| 01-quiet-hours.1 | 15 | 17 | act runtime 77 %, run runtime 77 %, actTick acts 77 %, spawn army 66 %, dress armour 35 % |
| 02-toll-road.0 | 545 | 17 | mapTick acts 73 %, settle land 60 %, grow land 53 %, reach land 39 % |
| 02-toll-road.1 | 4865 | 16 | grow land 40 %, settle land 40 %, mapTick acts 40 %, habitsTick habits 36 %, around habits 35 % |
| 10-epiphany.3 | 180 | 16 | when 10-epiphany/index 66 %, actTick acts 66 %, trial 10-epiphany/trial 62 %, stop 10-epiphany/trial 60 %, listen 10-epiphany/trial 60 %, scatter 10-epiphany/crowd 58 % |
| 01-quiet-hours.0 | 2511 | 16 | mapTick acts 73 %, grow land 69 %, settle land 69 %, passes land 46 %, blocked world 38 % |
| 14-office-hours.0 | 995 | 16 | hidden director 74 %, free population 74 %, ranks population 74 %, place population 74 %, populate population 74 %, watch population 74 % |
| 07-high-water.3 | 9 | 15 | when 07-high-water/index 64 %, actTick acts 64 %, bed 07-high-water/bed 49 % |
| 01-quiet-hours.1 | 0 | 15 | actTick acts 38 % |
| 01-quiet-hours.2 | 861 | 15 | actTick acts 86 %, enterAct acts 85 %, act runtime 84 %, run runtime 84 %, sendPerson errands 77 %, route land 48 % |
| 16-first-day.0 | 3 | 15 | watch population 92 %, actTick acts 92 %, walk population 48 %, populate population 32 %, plan population 31 %, place population 31 % |
| 15-open-gym.2 | 1536 | 14 | fire players 51 %, playerTick players 51 %, shoot combat 45 %, markStale world 40 %, changed world 40 %, damage world 40 % |
| 16-first-day.0 | 949 | 14 | hazards combat 40 % |
| 10-epiphany.0 | 668 | 14 | actTick acts 70 %, when 10-epiphany/index 68 %, flood 10-epiphany/crowd 64 %, field 10-epiphany/crowd 59 %, way 10-epiphany/crowd 59 % |
| 09-top-down.1 | 2 | 14 | mapTick acts 35 %, grow land 34 %, settle land 34 % |
| 06-home-court.2 | 1283 | 14 | mapTick acts 57 %, grow land 52 %, settle land 52 %, passes land 34 %, top course 31 % |
| 10-epiphany.2 | 2 | 14 | settle land 52 %, mapTick acts 52 %, grow land 51 %, passes land 44 % |
| 10-epiphany.1 | 729 | 14 | armyTick army 34 %, actTick acts 34 % |
| 01-quiet-hours.0 | 4514 | 14 | press director 65 %, demanded director 59 %, post choice 47 %, aim choice 47 %, place choice 47 %, compose choice 47 % |
| 10-epiphany.3 | 1429 | 13 | mapTick acts 48 %, settle land 37 %, grow land 36 % |
| 09-top-down.1 | 14 | 13 | actTick acts 79 %, when 09-top-down/index 75 %, lies 09-top-down/life 65 %, boots 09-top-down/life 65 %, life 09-top-down/life 65 % |
| 02-toll-road.0 | 4862 | 13 | mapTick acts 41 %, grow land 39 %, settle land 39 % |
| 10-epiphany.2 | 195 | 13 | actTick acts 74 %, populate population 73 %, watch population 73 %, place population 56 %, hidden director 54 %, free population 54 % |
| 09-top-down.1 | 5 | 13 | when 09-top-down/index 65 %, actTick acts 65 %, follow 09-top-down/tower 49 %, armyTick army 33 % |
| 02-toll-road.1 | 2732 | 13 | actTick acts 71 %, watch population 63 %, anonymous population 34 %, populate population 34 %, fill population 31 % |
| 09-top-down.2 | 4865 | 13 | actTick acts 40 %, when 09-top-down/index 37 % |
| 01-quiet-hours.0 | 1893 | 13 | actTick acts 93 %, enterAct acts 93 %, act runtime 93 %, run runtime 93 %, sendPerson errands 78 %, route land 47 % |
| 10-epiphany.3 | 1600 | 13 | when 10-epiphany/index 94 %, actTick acts 94 %, moment 10-epiphany/moment 92 %, open 10-epiphany/moment 55 %, breakIn 10-epiphany/moment 54 % |
| 02-toll-road.0 | 57 | 13 | actTick acts 92 %, anonymous population 86 %, populate population 86 %, watch population 86 %, fill population 78 % |
| 12-quiet-floor.1 | 796 | 13 | mapTick acts 67 %, grow land 53 %, settle land 53 %, go land 33 %, fill land 33 %, onLand navigation 33 % |
| 10-epiphany.1 | 791 | 13 | when 10-epiphany/index 70 %, actTick acts 70 %, way 10-epiphany/crowd 67 %, flood 10-epiphany/crowd 67 %, field 10-epiphany/crowd 64 % |
| 09-top-down.1 | 1728 | 13 | nothing above a third |
| 09-top-down.2 | 1814 | 13 | walk movement 79 %, stepMovement movement 79 %, anonymous players 79 %, playerTick players 79 % |
| 16-first-day.0 | 1384 | 12 | playerTick players 56 %, fire players 54 % |
| 08-command-performance.1 | 29 | 12 | mapTick acts 73 %, grow land 57 %, settle land 57 %, passes land 50 % |
| 02-toll-road.1 | 4862 | 12 | grow land 66 %, settle land 66 %, mapTick acts 66 %, passes land 61 %, groundHeight world 56 %, top course 42 % |
| 07-high-water.4 | 8 | 12 | nothing above a third |
| 07-high-water.0 | 464 | 12 | press director 75 %, post choice 61 %, aim choice 61 %, place choice 61 %, compose choice 61 %, way land 51 % |
| 15-open-gym.1 | 2160 | 12 | watch population 85 %, actTick acts 85 %, plan population 78 %, walk population 78 %, spread land 69 % |
| 13-bus-loop.0 | 9947 | 12 | walk population 77 %, watch population 77 %, actTick acts 77 %, spread land 74 %, plan population 74 % |
| 12-quiet-floor.2 | 652 | 12 | press director 55 %, compose choice 37 %, place choice 35 % |
| 01-quiet-hours.0 | 9978 | 12 | grow land 35 %, settle land 35 %, mapTick acts 35 % |
| 09-top-down.3 | 1 | 12 | press director 81 %, anonymous director 41 %, feel director 40 % |
| 02-toll-road.0 | 5833 | 12 | armyTick army 41 %, freePosition movement 39 % |
