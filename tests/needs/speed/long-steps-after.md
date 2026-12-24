# Where the time goes on this branch

`build` fbde4cf7 with points 3, 6, 7, 8, 9 and 10. 32 recordings, 288,000 steps. Every play in a process of its own, so that code that runs for the first time counts in full: a step has
the least time of three such plays. 167 steps took longer than 12 ms (229 without the points), 52 longer than 33 ms (56): 27 restarts and 25 in the first second of a mission. None in play.

Not to be compared with `long-steps.md`: there the second play in the same process counted, and the missions had less in them.

## The ten dearest functions

| function | itself | with what it calls |
|---|---:|---:|
| `go src/sim/land.ts:522` | 9.6 % | 9.6 % |
| `takeLanes src/sim/lanes.ts:40` | 4.3 % | 4.7 % |
| `armyTick src/sim/army.ts:438` | 4.3 % | 25.9 % |
| `tick src/sim/index.ts:366` | 4.2 % | 92.1 % |
| `check src/sim/panels.ts:38` | 3.7 % | 4.8 % |
| `groundHeight src/sim/world.ts:476` | 2.6 % | 5.2 % |
| `anonymous src/sim/index.ts:432` | 2.3 % | 28.7 % |
| `blocked src/sim/world.ts:512` | 2.3 % | 3.4 % |
| `ray src/sim/world.ts:581` | 2.1 % | 2.1 % |
| `top src/shared/course.ts:438` | 1.7 % | 3.7 % |

`go` spreads the ways round every player. It is one tight loop over the map. Leaving out the test of the borders for squares well inside gained nothing (1012 → 1043 ms for the
same 21 million squares), so it stayed as it was. `check` (what the players' machines know about the walls) and `takeLanes` have grown since 77ac5f7d. Neither makes a long step.

## Every step above 12 ms

Functions that hold at least a third of the step, the outer ones first.

| recording | step | ms | where the time goes |
|---|---:|---:|---|
| 14-office-hours.0 | 2218 | 116 | retryAct acts 37 %, regroup population 37 %, places population 36 %, hidden director 35 % |
| 13-bus-loop.0 | 4861 | 95 | restore index 39 % |
| 16-first-day.1 | 4861 | 84 | restore index 48 %, remap acts 36 %, mapTick acts 33 % |
| 09-top-down.0 | 4861 | 83 | mapTick acts 56 %, restore index 43 %, grow land 36 %, settle land 36 %, remap acts 36 %, passes land 33 % |
| 10-epiphany.0 | 0 | 82 | actTick acts 59 %, when 10-epiphany/index 56 % |
| 10-epiphany.0 | 4861 | 79 | settle land 33 %, grow land 33 % |
| 12-quiet-floor.0 | 4861 | 77 | retryAct acts 43 %, regroup population 41 %, places population 38 %, hidden director 33 % |
| 13-bus-loop.0 | 8826 | 71 | restore index 42 % |
| 16-first-day.0 | 4861 | 67 | restore index 59 %, mapTick acts 56 %, remap acts 54 %, refresh land 37 % |
| 14-office-hours.1 | 2056 | 67 | restore index 39 % |
| 11-last-mile.0 | 4861 | 66 | restore index 51 %, mapTick acts 39 %, remap acts 37 % |
| 11-last-mile.1 | 4861 | 65 | restore index 35 % |
| 05-still-water.0 | 3544 | 65 | grow land 49 %, settle land 49 %, retryAct acts 46 %, regroup population 45 %, passes land 39 % |
| 02-toll-road.0 | 4861 | 64 | restore index 35 % |
| 07-high-water.0 | 4861 | 62 | restore index 39 %, mapTick acts 37 %, grow land 32 %, settle land 32 % |
| 09-top-down.2 | 0 | 62 | actTick acts 33 % |
| 12-quiet-floor.1 | 0 | 61 | actTick acts 54 %, when 12-quiet-floor/index 53 %, act runtime 36 %, ashes 12-quiet-floor/fire 34 %, students 12-quiet-floor/fire 32 %, sendPerson errands 31 % |
| 15-open-gym.0 | 4861 | 60 | restore index 45 %, mapTick acts 32 % |
| 09-top-down.1 | 4861 | 56 | restore index 51 %, mapTick acts 47 %, remap acts 39 % |
| 15-open-gym.1 | 4568 | 55 | restore index 35 %, mapTick acts 31 % |
| 09-top-down.0 | 0 | 55 | actTick acts 45 %, when 09-top-down/index 35 % |
| 09-top-down.1 | 0 | 55 | actTick acts 34 % |
| 07-high-water.0 | 0 | 55 | nothing above a third |
| 02-toll-road.0 | 15886 | 53 | nothing above a third |
| 01-quiet-hours.0 | 10126 | 52 | restore index 64 %, remap acts 42 %, mapTick acts 30 % |
| 12-quiet-floor.1 | 4861 | 50 | nothing above a third |
| 14-office-hours.1 | 3522 | 49 | restore index 51 %, mapTick acts 36 %, remap acts 34 %, refresh land 32 % |
| 01-quiet-hours.0 | 4125 | 49 | mapTick acts 44 %, restore index 41 %, grow land 40 %, settle land 40 % |
| 14-office-hours.2 | 0 | 46 | nothing above a third |
| 12-quiet-floor.2 | 0 | 46 | nothing above a third |
| 03-dine-in.0 | 0 | 42 | nothing above a third |
| 05-still-water.0 | 0 | 41 | nothing above a third |
| 12-quiet-floor.0 | 0 | 41 | actTick acts 37 %, when 12-quiet-floor/index 33 % |
| 15-open-gym.0 | 0 | 41 | actTick acts 39 %, when 15-open-gym/index 31 % |
| 13-bus-loop.0 | 0 | 41 | nothing above a third |
| 02-toll-road.1 | 0 | 40 | nothing above a third |
| 03-dine-in.0 | 4754 | 39 | mapTick acts 36 %, restore index 32 %, settle land 31 %, grow land 31 % |
| 12-quiet-floor.1 | 12 | 39 | mapTick acts 89 %, grow land 43 %, settle land 43 %, refresh land 42 %, passes land 41 % |
| 08-command-performance.0 | 4861 | 39 | restore index 42 %, mapTick acts 31 % |
| 16-first-day.1 | 0 | 39 | anonymous index 31 %, sought lost 31 % |
| 06-home-court.0 | 4861 | 38 | restore index 61 %, mapTick acts 59 %, settle land 55 %, remap acts 55 %, grow land 53 % |
| 14-office-hours.1 | 0 | 37 | nothing above a third |
| 05-still-water.1 | 0 | 36 | nothing above a third |
| 04-new-year.1 | 0 | 36 | nothing above a third |
| 14-office-hours.0 | 0 | 35 | nothing above a third |
| 06-home-court.0 | 17494 | 35 | mapTick acts 41 %, restore index 41 %, remap acts 38 % |
| 15-open-gym.1 | 0 | 35 | nothing above a third |
| 03-dine-in.0 | 10755 | 35 | restore index 31 % |
| 08-command-performance.0 | 0 | 35 | nothing above a third |
| 15-open-gym.2 | 0 | 35 | nothing above a third |
| 04-new-year.0 | 0 | 34 | nothing above a third |
| 02-toll-road.0 | 0 | 34 | nothing above a third |
| 10-epiphany.0 | 10862 | 32 | restore index 37 % |
| 16-first-day.0 | 0 | 32 | nothing above a third |
| 13-bus-loop.1 | 0 | 32 | nothing above a third |
| 11-last-mile.0 | 0 | 32 | nothing above a third |
| 09-top-down.0 | 1 | 31 | mapTick acts 68 %, grow land 36 %, settle land 36 %, refresh land 31 %, passes land 30 % |
| 03-dine-in.1 | 0 | 31 | nothing above a third |
| 01-quiet-hours.0 | 0 | 29 | nothing above a third |
| 11-last-mile.1 | 0 | 29 | nothing above a third |
| 01-quiet-hours.1 | 0 | 29 | nothing above a third |
| 09-top-down.1 | 1 | 28 | mapTick acts 61 %, settle land 33 %, grow land 33 % |
| 05-still-water.0 | 2316 | 28 | mapTick acts 83 %, settle land 62 %, grow land 61 %, passes land 53 %, blocked world 37 %, overlap course 34 % |
| 05-still-water.0 | 9545 | 28 | restore index 35 % |
| 02-toll-road.0 | 10862 | 28 | restore index 52 % |
| 06-home-court.0 | 0 | 27 | nothing above a third |
| 09-top-down.2 | 1 | 27 | mapTick acts 62 %, grow land 47 %, settle land 47 %, passes land 43 % |
| 08-command-performance.0 | 10862 | 26 | restore index 50 % |
| 07-high-water.0 | 5498 | 26 | actTick acts 91 %, when 07-high-water/index 90 %, lake 07-high-water/lake 88 %, spread 07-high-water/basin 47 % |
| 09-top-down.2 | 1232 | 25 | mapTick acts 89 %, refresh land 79 % |
| 09-top-down.0 | 4862 | 24 | actTick acts 48 %, when 09-top-down/index 45 %, grow land 39 %, settle land 39 %, mapTick acts 39 %, passes land 37 % |
| 12-quiet-floor.2 | 677 | 24 | press director 43 % |
| 09-top-down.1 | 1199 | 23 | mapTick acts 78 %, refresh land 70 %, get floors 32 % |
| 09-top-down.0 | 1303 | 23 | mapTick acts 84 %, refresh land 72 % |
| 10-epiphany.0 | 2216 | 23 | actTick acts 39 %, when 10-epiphany/index 37 %, armyTick army 32 %, anonymous index 32 %, sought lost 32 %, listen 10-epiphany/trial 32 % |
| 15-open-gym.0 | 6683 | 22 | restore index 43 % |
| 04-new-year.1 | 1882 | 21 | actTick acts 92 %, populate population 90 %, watch population 90 %, place population 89 %, ranks population 87 %, free population 76 % |
| 07-high-water.0 | 10862 | 21 | restore index 36 %, applyHeroSets hero-sets 35 %, check panels 35 % |
| 09-top-down.0 | 9720 | 20 | finale 09-top-down/tower 47 %, anonymous 09-top-down/index 47 %, when 09-top-down/index 47 %, actTick acts 47 %, damage world 44 %, drop 09-top-down/tower 44 % |
| 15-open-gym.1 | 4571 | 19 | grow land 43 %, settle land 43 %, mapTick acts 43 %, passes land 37 %, anonymous index 34 %, sought lost 34 % |
| 06-home-court.0 | 10862 | 19 | mapTick acts 37 %, settle land 33 % |
| 14-office-hours.1 | 1000 | 19 | mapTick acts 70 %, settle land 37 %, grow land 36 % |
| 01-quiet-hours.0 | 1117 | 19 | actTick acts 89 %, enterAct acts 87 %, act runtime 86 %, run runtime 86 %, sendPerson errands 84 %, spread land 59 % |
| 15-open-gym.1 | 5009 | 19 | mapTick acts 54 %, grow land 48 %, settle land 48 %, passes land 31 % |
| 12-quiet-floor.1 | 11 | 18 | mapTick acts 74 %, settle land 37 %, grow land 36 %, passes land 33 %, refresh land 32 % |
| 14-office-hours.0 | 587 | 18 | actTick acts 89 %, hidden director 88 %, free population 88 %, ranks population 88 %, place population 88 %, populate population 88 % |
| 10-epiphany.0 | 1 | 17 | mapTick acts 55 %, grow land 50 %, settle land 50 %, passes land 31 % |
| 05-still-water.0 | 2318 | 17 | mapTick acts 74 %, grow land 61 %, settle land 61 %, passes land 54 %, groundHeight world 34 % |
| 16-first-day.1 | 4862 | 17 | nothing above a third |
| 07-high-water.0 | 243 | 17 | press director 58 %, enlistResidents director 50 %, suggest choice 47 %, aim choice 43 %, post choice 38 %, way land 36 % |
| 09-top-down.0 | 5051 | 17 | mapTick acts 74 %, settle land 43 %, grow land 43 %, passes land 42 %, refresh land 31 % |
| 14-office-hours.1 | 893 | 17 | actTick acts 88 %, ranks population 87 %, place population 87 %, populate population 87 %, watch population 87 %, free population 87 % |
| 09-top-down.0 | 4967 | 17 | actTick acts 93 %, when 09-top-down/index 91 %, apart 09-top-down/people 33 % |
| 14-office-hours.0 | 923 | 17 | populate population 71 %, watch population 71 %, actTick acts 71 %, ranks population 70 %, place population 70 %, hidden director 70 % |
| 01-quiet-hours.0 | 2217 | 16 | mapTick acts 61 %, settle land 41 %, grow land 41 % |
| 03-dine-in.0 | 8315 | 16 | actTick acts 63 %, crowd 03-dine-in/ride 61 %, ride 03-dine-in/ride 61 %, when 03-dine-in/index 61 %, walk 03-dine-in/ride 57 %, flat 03-dine-in/table 34 % |
| 15-open-gym.0 | 4862 | 16 | nothing above a third |
| 04-new-year.1 | 1799 | 15 | place population 87 %, populate population 87 %, watch population 87 %, actTick acts 87 %, free population 86 %, ranks population 86 % |
| 09-top-down.1 | 5130 | 15 | anonymous 09-top-down/index 86 %, when 09-top-down/index 86 %, actTick acts 86 %, finale 09-top-down/tower 85 %, fall 09-top-down/tower 83 %, damage world 82 % |
| 16-first-day.1 | 809 | 15 | unseen under 50 % |
| 09-top-down.1 | 4770 | 15 | when 09-top-down/index 85 %, actTick acts 85 %, anonymous 09-top-down/index 84 %, finale 09-top-down/tower 84 %, fall 09-top-down/tower 83 %, drop 09-top-down/tower 82 % |
| 05-still-water.0 | 2317 | 15 | mapTick acts 60 %, grow land 49 %, settle land 49 %, passes land 47 %, groundHeight world 35 %, top course 34 % |
| 11-last-mile.0 | 6090 | 15 | hidden director 83 %, settle population 83 %, watch population 83 %, actTick acts 83 %, ray world 81 % |
| 07-high-water.0 | 464 | 15 | compose choice 75 %, press director 75 %, post choice 72 %, aim choice 72 %, place choice 72 %, way land 38 % |
| 09-top-down.0 | 9721 | 15 | mapTick acts 92 %, refresh land 79 %, get floors 42 % |
| 14-office-hours.1 | 623 | 15 | actTick acts 81 %, place population 80 %, watch population 80 %, populate population 79 %, ranks population 70 %, free population 70 % |
| 09-top-down.1 | 86 | 15 | anonymous index 65 %, sought lost 65 %, armyTick army 64 % |
| 13-bus-loop.0 | 317 | 15 | actTick acts 45 %, watch population 40 %, place population 37 %, populate population 37 %, hidden director 37 %, free population 37 % |
| 15-open-gym.1 | 3553 | 14 | mapTick acts 47 %, grow land 32 %, settle land 32 %, reach land 32 % |
| 14-office-hours.0 | 6494 | 14 | anonymous index 63 %, sought lost 63 %, armyTick army 60 %, recover recovery 49 %, find detour 46 % |
| 09-top-down.1 | 4864 | 14 | grow land 59 %, settle land 59 %, mapTick acts 59 %, passes land 55 % |
| 03-dine-in.0 | 12098 | 14 | stepTo lure 81 %, armyTick army 69 %, anonymous index 69 %, sought lost 69 %, lureTick lure 65 %, to navigation 56 % |
| 14-office-hours.1 | 1908 | 14 | actTick acts 93 %, place population 91 %, populate population 91 %, watch population 91 %, ranks population 89 %, free population 76 % |
| 15-open-gym.1 | 4573 | 14 | actTick acts 41 %, watch population 40 %, walk population 39 %, plan population 35 %, spread land 32 % |
| 09-top-down.1 | 2 | 14 | settle land 54 %, mapTick acts 54 %, grow land 53 %, passes land 45 % |
| 09-top-down.2 | 2 | 14 | grow land 58 %, settle land 58 %, mapTick acts 58 %, passes land 43 % |
| 09-top-down.0 | 2 | 14 | settle land 37 %, mapTick acts 37 %, grow land 36 %, passes land 32 % |
| 09-top-down.1 | 5131 | 14 | mapTick acts 99 %, refresh land 74 %, get floors 30 % |
| 14-office-hours.1 | 2057 | 14 | actTick acts 33 % |
| 03-dine-in.0 | 12058 | 14 | stepTo lure 85 %, walk 03-dine-in/ride 47 %, crowd 03-dine-in/ride 47 %, ride 03-dine-in/ride 47 %, when 03-dine-in/index 47 %, actTick acts 47 % |
| 03-dine-in.0 | 12096 | 14 | armyTick army 89 %, anonymous index 89 %, sought lost 89 %, stepTo lure 49 %, lureTick lure 47 %, select army 42 % |
| 15-open-gym.0 | 4863 | 13 | anonymous index 41 %, armyTick army 39 %, sought lost 39 %, recover recovery 30 %, far navigation 30 % |
| 14-office-hours.0 | 953 | 13 | actTick acts 74 %, place population 72 %, populate population 72 %, watch population 72 %, ranks population 71 %, free population 68 % |
| 14-office-hours.2 | 635 | 13 | actTick acts 71 %, watch population 69 %, place population 69 %, populate population 69 %, ranks population 67 %, free population 65 % |
| 12-quiet-floor.0 | 1184 | 13 | actTick acts 56 %, watch population 49 %, walk population 46 %, plan population 44 %, corners land 43 %, straight land 41 % |
| 03-dine-in.0 | 12099 | 13 | stepTo lure 89 %, actTick acts 56 %, walk 03-dine-in/ride 54 %, crowd 03-dine-in/ride 54 %, ride 03-dine-in/ride 54 %, when 03-dine-in/index 54 % |
| 03-dine-in.0 | 8285 | 13 | actTick acts 63 %, when 03-dine-in/index 61 %, ride 03-dine-in/ride 58 %, crowd 03-dine-in/ride 53 %, walk 03-dine-in/ride 49 %, stepTo lure 45 % |
| 15-open-gym.1 | 5031 | 13 | mapTick acts 77 %, grow land 76 %, settle land 76 %, passes land 60 % |
| 14-office-hours.0 | 3356 | 13 | mapTick acts 64 %, refresh land 41 % |
| 03-dine-in.0 | 12057 | 13 | stepTo lure 90 %, armyTick army 54 %, anonymous index 54 %, sought lost 54 %, lureTick lure 50 %, actTick acts 42 % |
| 02-toll-road.1 | 57 | 13 | actTick acts 76 %, populate population 64 %, watch population 64 %, anonymous population 64 %, fill population 57 % |
| 03-dine-in.0 | 12097 | 13 | stepTo lure 87 %, armyTick army 77 %, anonymous index 77 %, sought lost 77 %, lureTick lure 68 %, go land 45 % |
| 01-quiet-hours.0 | 6602 | 13 | playerTick players 49 % |
| 03-dine-in.0 | 12091 | 13 | stepTo lure 81 %, armyTick army 71 %, anonymous index 71 %, sought lost 71 %, lureTick lure 68 %, go land 49 % |
| 03-dine-in.0 | 12054 | 13 | lureTick lure 93 %, armyTick army 93 %, anonymous index 93 %, sought lost 93 %, stepTo lure 92 %, to navigation 63 % |
| 14-office-hours.1 | 1707 | 13 | mapTick acts 100 %, refresh land 67 %, get floors 32 % |
| 14-office-hours.0 | 2249 | 13 | actTick acts 59 %, watch population 54 %, hidden director 42 %, free population 42 %, ranks population 42 %, place population 42 % |
| 03-dine-in.0 | 12016 | 13 | stepTo lure 92 %, armyTick army 90 %, anonymous index 90 %, sought lost 90 %, lureTick lure 87 %, to navigation 85 % |
| 03-dine-in.0 | 12059 | 13 | armyTick army 76 %, anonymous index 76 %, sought lost 76 %, lureTick lure 72 %, stepTo lure 71 %, onLand navigation 55 % |
| 03-dine-in.0 | 12075 | 13 | stepTo lure 78 %, armyTick army 66 %, anonymous index 66 %, sought lost 66 %, lureTick lure 62 %, go land 51 % |
| 10-epiphany.0 | 2 | 13 | nothing above a third |
| 10-epiphany.0 | 2849 | 13 | actTick acts 79 %, when 10-epiphany/index 76 %, flood 10-epiphany/crowd 75 %, field 10-epiphany/crowd 72 %, way 10-epiphany/crowd 72 % |
| 08-command-performance.0 | 29 | 13 | mapTick acts 82 %, settle land 73 %, grow land 72 %, passes land 67 % |
| 15-open-gym.0 | 5668 | 13 | armyTick army 49 %, anonymous index 49 %, sought lost 49 % |
| 03-dine-in.0 | 12047 | 13 | stepTo lure 77 %, armyTick army 72 %, anonymous index 72 %, sought lost 72 %, lureTick lure 67 %, to navigation 54 % |
| 03-dine-in.0 | 12090 | 13 | stepTo lure 80 %, armyTick army 73 %, anonymous index 73 %, sought lost 73 %, lureTick lure 66 %, go land 62 % |
| 03-dine-in.0 | 12055 | 12 | stepTo lure 93 %, armyTick army 82 %, anonymous index 82 %, sought lost 82 %, lureTick lure 75 %, onLand navigation 75 % |
| 13-bus-loop.1 | 481 | 12 | press director 65 %, go land 36 %, spread navigation 36 %, far navigation 34 % |
| 14-office-hours.1 | 2061 | 12 | anonymous index 70 %, sought lost 70 %, armyTick army 67 %, go land 53 %, fill land 53 %, spread navigation 53 % |
| 09-top-down.1 | 4771 | 12 | mapTick acts 87 %, refresh land 72 %, get floors 31 % |
| 03-dine-in.0 | 12095 | 12 | stepTo lure 81 %, armyTick army 61 %, anonymous index 61 %, sought lost 61 %, lureTick lure 57 %, onLand navigation 47 % |
| 03-dine-in.0 | 12093 | 12 | stepTo lure 71 %, armyTick army 48 %, anonymous index 48 %, sought lost 48 %, lureTick lure 41 %, go land 40 % |
| 03-dine-in.0 | 12105 | 12 | stepTo lure 70 %, armyTick army 61 %, anonymous index 61 %, sought lost 61 %, lureTick lure 57 %, go land 54 % |
| 03-dine-in.0 | 12071 | 12 | stepTo lure 79 %, anonymous index 70 %, sought lost 70 %, lureTick lure 68 %, armyTick army 68 %, to navigation 44 % |
| 16-first-day.1 | 5910 | 12 | spread land 84 %, plan population 84 %, walk population 84 %, watch population 84 %, actTick acts 84 % |
| 03-dine-in.0 | 12062 | 12 | stepTo lure 79 %, armyTick army 72 %, anonymous index 72 %, sought lost 72 %, lureTick lure 67 %, update navigation 56 % |
| 16-first-day.1 | 2889 | 12 | press director 32 %, post choice 32 %, aim choice 32 %, suggest choice 32 %, enlistResidents director 32 % |
| 09-top-down.2 | 4 | 12 | actTick acts 41 %, when 09-top-down/index 39 %, opened 09-top-down/above 37 %, reaches 09-top-down/above 37 %, guard 09-top-down/people 37 % |
| 03-dine-in.0 | 12056 | 12 | stepTo lure 80 %, armyTick army 64 %, anonymous index 64 %, sought lost 64 %, lureTick lure 59 %, onLand navigation 48 % |
| 11-last-mile.0 | 4862 | 12 | settle land 43 %, mapTick acts 43 %, grow land 42 %, reach land 40 % |
| 03-dine-in.0 | 12088 | 12 | stepTo lure 89 %, armyTick army 80 %, anonymous index 80 %, sought lost 80 %, lureTick lure 75 %, onLand navigation 65 % |
| 03-dine-in.0 | 12094 | 12 | stepTo lure 73 %, armyTick army 67 %, anonymous index 67 %, sought lost 67 %, lureTick lure 61 %, to navigation 55 % |
| 16-first-day.1 | 4519 | 12 | actTick acts 90 %, watch population 89 %, plan population 88 %, walk population 88 %, spread land 71 % |
| 13-bus-loop.0 | 2962 | 12 | enlistResidents director 58 %, press director 58 %, suggest choice 57 %, post choice 55 %, aim choice 55 %, way land 47 % |
| 01-quiet-hours.0 | 2450 | 12 | mapTick acts 68 %, grow land 61 %, settle land 61 %, passes land 49 %, groundHeight world 31 % |
| 10-epiphany.0 | 5132 | 12 | actTick acts 86 %, when 10-epiphany/index 85 %, thin 10-epiphany/crowd 82 %, hidden director 67 %, ray world 60 % |
| 03-dine-in.0 | 12089 | 12 | armyTick army 81 %, anonymous index 81 %, sought lost 81 %, stepTo lure 77 %, lureTick lure 73 %, go land 66 % |
