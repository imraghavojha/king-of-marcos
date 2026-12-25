**Result: on 7b0babef2 all four misses are still there. 14 "quiet" is worse (5,4,5 of 7), 10 "stays behind" still never begins in seed 3, 09 "slides" is unchanged, 12 "beam" is unchanged. And a correction for 10: it is not new with e0750b1cc; on 28c721a35 the first try from "star" also fails in seeds 1 and 2, and the tool's second try hid it.**

`moments <mission> --draw --seeds 3`, 14, 10, 09, 12, on 7b0babef2 (origin/cloud/evening-2), own folder, same packs and index.json 95284147 as before. No crash, nothing left out. Same bar and reading as evening-lens.md.

| mission, step | 28c721a35 | e0750b1cc | 7b0babef2 | still there? | seconds to look at |
|---|---|---|---|---|---|
| 14 quiet, seen of 7 | 7,7,7 | 6,4,6 | **5,4,5** | yes, worse: "looks away" now misses in all 3 seeds | stops 1:35, 1:38, 1:37; looks away 1:37, 1:41, 1:39 |
| 14 quiet, lens over 5 % | 5,6,4 | 15,20,11 | **28,32,22** | yes, worse; "in" is now over too (8,6,6) | |
| 10 whistle / planks (stays behind) | 7,7,7 | 6,7,6 | **7,6,6** | yes: seed 3 never begins; seed 2 only "light" is seen | seed 3: all of 4:00 |
| 10 falls | 7,7,7 | 6,7,6 | **7,5,6** | NO (also "goes down", seed 2, 49 %) | 1:14 |
| 09 slides | 7,7,7 | 5,6,7 | **5,6,7** | yes, same shares (34, 40, 50 %) | 0:21, 0:21, 0:22 |
| 12 beam (runs back, seed 3) | 7,7,7 | 7,7,6 | **7,7,6** | yes, 49 % | 0:37 |

12 lens steps over 5 %: now 5 of 13 (nods 9,8,7; slide 5,6,5; smoke 7,4,8; rows 9,14,2; sheet 7,5,5), 2 on e0750b1cc.

## Why, one line each
- **14 quiet:** the brick wall of house 37 (panel 246) hides what matters, never the player (stops: 37 of 60 pictures, all "matter"); by its commit message walk-9 thins a wall between lens and *player*, so this one is not that case.
- **10 stays behind:** he is not pushed and does not stop short: he paces to and fro in the street, following a marker that jumps between three points; when he does get up, he stands a few seconds on the platform and walks off its west edge (details below).
- **09 slides:** nothing is near the lens (0 to 2 %); on the way down the slope (0:05 to 0:07 of the step) the view looks on along their way instead of back at the torn half (on 28c721a35 it is in view there), and where they then stop only 56 % of the rays arrive, 60 % are needed (traced for "looks away" and "stays behind"; "stays behind" has 56 % on 28c721a35 too).

## Mission 10, his way
Who is who: "stays behind" is the **second** player (aadin), who never moves. The one walking is the first (raghav). The platform waits for both; the game has to fetch the second one.
The tool first starts in act "star". If nothing begins in 4:00 it starts again from the act before, and reports only the game that counts. My trace shows both.

| seed | first try (from "star"), 28c721a35 | first try, 7b0babef2 | second try, 7b0babef2 |
|---|---|---|---|
| 1 | never begins: in the yard 234 of 240 s | never begins: up at 3:14, off the edge at 3:20 | begins, all seen |
| 2 | never begins | never begins | begins at 6:50; the lab stops every game at 7:00, so only "light" is seen (28c721a35: second try begins in time) |
| 3 | **begins** (at about 3:29) | never begins: in the yard 235 of 240 s | never begins |

- **The yard** (street level, x -164 to -154, z 637 to 668): the marker alternates between (-155.3, 661.6), (-156.9, 649.0) and (-162.6, 639.4), 67 changes in 4:00 (seed 3, new). He walks after it. No push or knock-down in the trace.
- **Where the two ways part, seed 3:** more than 1 m apart from 0:20, more than 5 m from 0:28, but both pace in the same yard until 1:11. Then on 28c721a35 the marker switches to the ladder (-186.1, 661.2) and he goes: there at 1:38, up at 1:58. On 7b0babef2 it never switches.
- **Off the platform** (seed 1, new): 3:14 up, 3:15 to 3:17 stands at (-180.8, -16.7, 657.3), marker points straight up; 3:18 walks west; 3:21 is down at y -24. The platform ends at x -186.4. 28c721a35 does the same in seed 3 at 2:11, but comes back up and it begins.

## How far this carries
One game per seed and kind of player. I did not test why the marker flips or why the view differs (lens or walk). "Off the edge" is read from his places, not from a picture. The traces are a copy of moments.ts that prints places (not committed); they hold one line a second: evening-lens-2-walk10-<commit>-seed<n>.txt. Full tool output: evening-lens-2-7b0babef2-<mission>.log.
