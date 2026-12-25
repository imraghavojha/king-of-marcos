**Result: MISSES the bar. On e0750b1cc six missions miss a step or a first hit/finish (09, 10, 12, 13, 14, 16); what is new against 28c721a35: mission 9 "slides", mission 10 never begins for "stays behind" in 2 of 3 seeds, mission 12 "beam", mission 14 "quiet" (wall before the lens). 11 has no big moment, 15 passes except a horse before the lens that was there before.**

Order 1. `moments <mission> --draw --seeds 3` for 09 to 16 on e0750b1cc; every mission with a miss or a lens step over 5 % once more on 28c721a35 (09, 10, 12, 13, 14, 15, 16). No crash, nothing left out, nothing repeated to get a better number. One exception to say: a first start of mission 9 was cut off by the change of order and started again (same seeds).
Packs: core cloud-inputs-1224-2228, meshes and arba cloud-inputs-1224-2101, models cloud-inputs-1224-2211; assets/built/city/buildings/index.json 95284147 (same on both).

**Reading of the bar.** A step passes as the tool and docs/SETPIECES.md count it: six of seven, and the one who may miss is "runs back", in two of three seeds. Counted literally ("any six of seven") every step on both commits would pass, and only the first hit/finish and the lens rule would fail. First hit and finish: missed by nobody, "runs back" included.

| mission | steps, e0750b1cc | first hit / finish, e0750b1cc | lens over 5 %, e0750b1cc | the same on 28c721a35 | new with this commit |
|---|---|---|---|---|---|
| 09 top-down | NO: slides 5,6,7 | slides missed by 3 | none | all pass | **slides** |
| 10 epiphany | NO: all 7 steps 6,7,6 (down 6,6,6) | whistle, planks missed by stays behind (2 seeds) | planks 11,12,14 | steps and hit/finish pass; planks 9,8,7 | **never begins (stays behind)**; planks was there |
| 11 last mile | no big moment yet (nothing counted) | | | | |
| 12 quiet floor | all pass | beam missed by runs back (seed 3) | nods 9,7,7; rows 9,13,7 | steps, hit/finish pass; only smoke 5,3,6 over | **beam, nods, rows** |
| 13 bus loop | all pass | falls missed by runs back (seed 1) | none | falls missed by runs back (1) and looks away (2) | nothing (was there) |
| 14 office hours | NO: quiet 6,4,6 | in missed by runs back (seed 2) | quiet 15,20,11 | quiet passes, 5,6,4; in missed by runs back (2) | **quiet missed**; lens on quiet much worse |
| 15 open gym | all pass | pass | sun 17,18,15 | sun 16,20,17 | nothing (was there) |
| 16 first day | NO: light 6,5,6 | pass | none | NO: light 7,6,6; turns missed by runs back | light was already NO; two of its four misses are new |

## Each miss on e0750b1cc ("near" = share of that player's pictures of the step with something within 1.5 m)
| who (seed) | step | act | time | what stands before the lens | new / before |
|---|---|---|---|---|---|
| looks away (1) | 09 slides, in sight 34 % | lean | 0:21.6 | nothing near (0 %) | new |
| stops (1) | 09 slides, 40 % | lean | 0:21.6 | nothing near (0 %) | new |
| stays behind, 2nd player (2) | 09 slides, 50 % | lean | 0:22.7 | near 2 %: a neighbour, levy | new |
| stays behind (1, 3) | 10 the moment never begins: 240 s of play, stood in "platform" 5 s and 1 s | star | to 4:00 | not a lens matter: nothing began | new |
| runs back (2) | 10 down, 42 % (the one allowed; no step fails by it) | star | 2:53.4 | near 11 %: the boss, a brick partition of the courthouse | new |
| runs back (3) | 12 beam (first hit/finish), 49 % | fire | 0:37.8 | near 2 %: partition of house 26 (alkek) | new |
| runs back (1) | 13 falls (finish), 8 % | tower | 2:40.3 | nothing near; in the picture only 31 % of the time | before |
| stops (1, 2, 3) | 14 quiet, 33 % each | site | 1:33.6, 1:38.4, 1:32.9 | **near 62 %: brick wall of house 37 (landmark-ingram)** | new |
| looks away (2) | 14 quiet, 32 % | site | 1:40.8 | near 55 %: the same wall, partly its parapet | new |
| runs back (2) | 14 quiet, 30 % | site | 1:48.7 | near 27 %: parapet of house 37 | new |
| runs back (2) | 14 in (finish), 32 % | site | 1:43.1 | nothing near | before |
| plays along (1) | 16 light, 39 % | breach | 0:14.4 | near 3 %: a stair, a wood post | new |
| goes down (2) | 16 light after the fall, 49 % | breach | 0:12.7 | near 1 % | new |
| shoots elsewhere (2) | 16 light, 4 % | breach | 0:24.4 | near 1 % | before |
| stays behind (3) | 16 light, 46 % | breach | 0:19.5 | near 2 % | before (44 %) |

## Lens steps over 5 %, where to look
| mission, step | seed, time | what | new / before |
|---|---|---|---|
| 10 planks | seed 1, 1:29.8 (looks away) | wood floor of house 328 (courthouse), storey 4 | before |
| 12 nods | seed 1, 0:01.3 (stays behind) | the other player (raghav), 6 % of all pictures | new |
| 12 rows | seed 1, 0:54.6 (goes down) | the surgeon hides what matters | new (old: 8,3,4, under) |
| 14 quiet | seed 1, 1:39.9 (stays behind) | brick wall of house 37, then its metal parapet (1:26.2) | over before (5,6,4), now about three times as much |
| 15 sun | seed 1, 0:48.0 (plays along) | a horse | before |

## How far this carries
Three seeds and one game per kind of player: a single "missed" is one game, and the games run differently on the two commits from the first moment the walk differs. "New" means the same seed and player did not miss it on 28c721a35, not that the lens is shown to be the cause (the commit also has the new walk and getting up). The repeated ones (14 quiet: 3 seeds of "stops", same wall; 10 never begins: 2 seeds; 09 slides: 3 players) are the firmest.

Raw: evening-lens-<commit>-<mission>.log (full tool output), evening-lens-near-lens-of-missed-looks.txt.
