FAILS: mission 1 downs (alone 0.0, bar 1 to 2.5; four 1.1, bar 2 to 4.5); mission 1 moment steps "wing" (5, 7, 5 of 7) and, by the lab's rule, "front" (6, 6, 6); strangers on mission 1 do not reliably find the way (court to shutter 1 of 3, to the truck 1 of 3); mission 11 step "falls" (5, 5, 7). Mission 11 whole games pass.

# after-repairs-01-11

Commit 848d9849a. Packs: core cloud-inputs-1224-2228; meshes, arba, audio 1224-2101; models 1224-2211; army, vehicles 1224-0802; blender 1223-1917. index.json 95284147. 4 processors, one count at a time.

| part | what | bar | found | holds |
|---|---|---|---|---|
| 1 | mission 1 alone, seeds 1-8, finished | all | 8 of 8 (7:39 to 9:49 minutes) | yes |
| 1 | mission 1 alone, downs in ten minutes | 1 to 2.5 | 0.00 (0 downs) | NO |
| 1 | mission 1 alone, put at the goal | nobody (seed 6 twice known) | 0, also seed 6 | yes |
| 1 | mission 1 four, seeds 1-4, finished | all | 4 of 4 (6:00 to 9:35) | yes |
| 1 | mission 1 four, downs in ten minutes | 2 to 4.5 | 1.1 (14 downs: armed 7, drive 7) | NO |
| 1 | mission 1 four, put at the goal | nobody | 0 | yes |
| 2 | mission 1 moments, steps corner, slab, lot, quiet | 6 of 7 in two of three seeds | corner 7/7/6, slab 7/7/7, lot 7/7/7, quiet 6/5/6 | yes |
| 2 | mission 1 moments, step front | the same | 6/6/6 of 7; the lab says NO | NO (see below) |
| 2 | mission 1 moments, step wing | the same | 5/7/5 of 7 | NO |
| 4 | mission 11 moments, steps in, up, first, higher, second, light, leap, look | 6 of 7 in two of three seeds | in 6/6/6, up 7/7/7, first 7/7/7, higher 7/7/7, second 7/7/7, light 6/7/7, leap 7/7/7, look 6/6/6 | yes |
| 4 | mission 11 moments, step falls | the same | 5/5/7 of 7 | NO |
| 4 | mission 11 four, seeds 5-8, finished | all | 4 of 4 (9:33 to 13:18) | yes |
| 4 | mission 11 four, put at the goal | nobody | 0 | yes |
| 3 | mission 1 strangers alone, act run (court to the shutter), seeds 1-3 | finds the way | 1 of 3 found it alone (seed 2, 1:46); seeds 1 and 3 did not (10:25, 10:37) | NO |
| 3 | mission 1 strangers alone, act armed (cables, towards the truck) | finds the way | 1 of 3 (seed 3, 3:11); seeds 1 and 2 did not (12:46, 11:03) | NO |
| 3 | mission 1 strangers alone, act truck (at the truck) | finds the way | seed 3 found it (1:41), seed 2 did not (10:40), seed 1 never got there | NO |

Restarts: 0 in all 12 games of mission 1; mission 11 had 1 (seed 8). Mission 11 downs, not in the order's bar: 1.3 in ten minutes (22 downs: run 11, wagons 11). With four, 14 downs are too few to fix the value closely, but it is about half the lower bar.

Readings for part 2: "front" reaches the plain count of 6, but the lab only lets the impatient player ("runs back") be the one who misses; here each time it is somebody else, so I report the lab's NO. The lab also lists, under "first hit and finish, which nobody may miss": corner missed by shoots elsewhere (seed 3); quiet missed by runs back (seeds 1, 2, 3) and shoots elsewhere (seed 2).

Mission 11, "first hit and finish": "in" is missed only by runs back (all three seeds).

Readings for part 3: "court to the shutter" is act `run`, "to the truck" is acts `armed` and `truck`. The order gives no bar, so "finds the way" means the lab says "alone". After a stranger is lost the marker leads him. Strangers 1 and 2 did not finish: their times add up to about the lab's 25 minute limit. A first run with the lab's default budget of 55 s played only the control game and no stranger, so it was run again with --budget 3600; that second run is the one reported.

## Seconds to look at
- 1, home, seed 2, 1:43 (alone): 38 s with no enemy near, no wound and nothing new
- 1, run, seed 4, 1:38 (alone): 29 s of the same
- 1, home, seed 3, 1:55 (four): 42 s of the same

Moments (the counter gives no game clock, only the step; in sight = share of the step's length, more than half is needed):
- 1, front, seed 1, shoots elsewhere: 44% of 9.8 s
- 1, front, seed 2, stays behind: 28% of 15.2 s
- 1, front, seed 3, goes down: after the fall in "corner", 45% of 9.9 s
- 1, wing, seed 1, plays along: 50% of 8.7 s; stays behind: 47% of 8.7 s
- 1, wing, seed 3, runs back: 44% of 8.7 s; shoots elsewhere: 40% of 8.7 s
- 11, falls, seed 1, runs back: 23% of 7.0 s; stays behind: 27% of 7.0 s
- 11, falls, seed 2, runs back: 34% of 7.0 s; stays behind: 39% of 7.0 s
- 11, run, seed 7, 6:56 (four): 33 s with no enemy near, no wound and nothing new

Strangers (mission 1, alone):
- run, seed 1, 8:45: lost 243 s, still 198 m to go, at (3741, -38, -339). He followed the gaze of the runner (2x) and of a neighbour; the light "courtLamp" at the goal did not draw him
- armed, seed 2, 12:40: lost 243 s, still 82 m to go, at (3578, -32, -346). He followed light "back/light" (12x), "lotGlow" (7x), "fire/glowhazard" (4x); the light "loungeLamp" at the goal did not draw him

## Left out, and how much this proves
Every game that was played is in the raw files. Three strangers, four games with four and three moment seeds are few. Mission 1's strangers did not play in the first try (see part 3).
