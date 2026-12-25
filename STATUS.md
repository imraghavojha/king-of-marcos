state: handoff
step: the look through the lens is finished and has run once for missions 4, 6, 9, 13 and 16
## Take over
Up to commit `ad4475df` (four commits after `2ba2a275`; they belong together, take them in one go):
- `tools/lab/view.ts`, `tools/lab/moments.ts`, `tests/lab/lens.test.ts` (new), the row about moments in `tools/lab/README.md`, section 1 of `docs/TESTERS.md` (120 lines, as before)

`npm run lab -- moments 06` now ends with what stood within 1.5 m of the lens, step by step, bar under 5 % of a step's pictures. It only reports: exit code and all older lines are as they were (compared line by line: mission 4 with three seeds, mission 6 with seed 2). `lens` in `--out` has every step, kind of player and thing.
## Tested
- `npx tsc --noEmit`: clean. `tests/lab/lens.test.ts` 12 of 12; moments, blocked, witness, bystanders, judge and `tests/missions/dine-in.test.ts`: all green. The whole test run was not done here.
- Cost in processor time: mission 4 with three seeds 104 s before, 119 s now (+14 %; a later run took 132 s, with a type check and tests running beside it); mission 6 with one seed 217 s before, 220 s now (+1 %). Allowed was a quarter.
- One run of the five missions, three seeds, all seven kinds of player. **Three steps of 32 are over the bar: `snaps` in 6, `meet` and `hand` in 16.** `falls` in 13 is just under it (3.6, 4.8, 3.8).

### What stood in the way
Blocked: percent of the pictures in seed 1 / 2 / 3, all kinds of player together; **bold** is over the bar (5 % or more in two of three seeds). "By what": share over all seeds, name, where the ray met it (world metres, for a piece its own), what it hides, then the worst picture. Only what makes at least 0.4 %. "In picture": percent of the pictures that have the thing that matters in them.

| mission | step | blocked | worst for (%) | by what | in picture |
|---|---|---|---|---|---|
| 04-new-year | midnight | 0 / 0 / 0 |  | – | 100 |
| 04-new-year | mast | 0 / 0 / 0 |  | – | 95 |
| 04-new-year | tips | 0 / 0 / 0 |  | – | 99 |
| 04-new-year | thousands | 0 / 12 / 2 | shoots elsewhere 26, stays behind 4 | 4 % manAtArms, at 1251.9 -34.7 -172.7, hides the thing; shoots elsewhere, seed 2, 0:32.9, player 1253.0 -35.8 -171.2 | 72 |
| 04-new-year | tunnel | 1 / 1 / 0 | stays behind 2 | 1 % raghav, at 1274.9 -35.1 -172.8, hides the player; stays behind, seed 1, 0:42.2, player 1276.1 -36.0 -173.1 | 100 |
| 04-new-year | look back | 0 / 0 / 0 |  | – | 94 |
| 06-home-court | brake | 0 / 0 / 0 |  | – | 97 |
| 06-home-court | **snaps** | 2 / 8 / 12 | goes down 23, plays along 20 | 7 % wall (steelColumn) of house 5 (strahan), panel 211, storey 0, 60 x 1.8 x 0.37 m, at 597.9 -22.6 81.5, hides the thing; stays behind, seed 1, 1:22.0, player 598.5 -25.6 81.3 | 100 |
| 06-home-court | drops | 0 / 0 / 0 |  | – | 91 |
| 06-home-court | runs | 1 / 1 / 1 | stays behind 3, looks away 1 | – | 88 |
| 06-home-court | shuts | 0 / 0 / 0 | shoots elsewhere 1 | – | 95 |
| 06-home-court | quiet | 1 / 0 / 0 | shoots elsewhere 1 | – | 92 |
| 09-top-down | splits | 0 / 1 / 1 | stays behind 2 | – | 96 |
| 09-top-down | slides | 2 / 2 / 2 | runs back 12, plays along 4 | 1 % floor (slab) of house 75 (jc-kellam), panel 1205, storey 7, 4.36 x 0.24 x 3.2 m, at 139.3 -7.6 64.2, hides the thing; runs back, seed 3, 0:34.2, player 140.0 -9.4 64.7<br>1 % neighbour (person:mason), at 138.0 -5.8 63.0, hides both; plays along, seed 2, 0:23.7, player 138.7 -7.4 63.2 | 98 |
| 09-top-down | hangs and falls | 2 / 2 / 1 | runs back 4, plays along 3 | 1 % neighbour (person:mason), at 136.5 -6.0 62.3, hides both; runs back, seed 1, 0:44.8, player 138.5 -7.4 64.9 | 97 |
| 13-bus-loop | street | 0 / 0 / 0 |  | – | 85 |
| 13-bus-loop | comes | 1 / 0 / 0 | stays behind 2 | – | 81 |
| 13-bus-loop | rams | 2 / 0 / 1 | stays behind 2, runs back 1 | 1 % aadin, at -605.1 26.4 -38.8, hides both; stays behind, seed 1, 1:23.2, player -605.3 24.9 -39.5 | 95 |
| 13-bus-loop | across | 0 / 0 / 0 |  | – | 88 |
| 13-bus-loop | taut | 0 / 0 / 0 |  | – | 92 |
| 13-bus-loop | tips | 0 / 0 / 0 |  | – | 99 |
| 13-bus-loop | falls | 4 / 5 / 4 | shoots elsewhere 10, plays along 8 | 4 % floor (slab) of house 51 (lbj-garage), panel 753, storey 3, 5.51 x 0.29 x 7.01 m, at -611.7 24.6 -45.9, hides the thing; shoots elsewhere, seed 3, 2:41.3, player -610.8 22.9 -47.6 | 95 |
| 13-bus-loop | look back | 0 / 1 / 2 | plays along 7 | 1 % floor (slab) of house 51 (lbj-garage), panel 753, storey 3, 5.51 x 0.29 x 7.01 m, at -610.7 24.9 -46.5, hides the thing; plays along, seed 3, 2:48.9, player -610.8 23.2 -47.7 | 96 |
| 16-first-day | light | 0 / 2 / 1 | plays along 3, runs back 1 | – | 95 |
| 16-first-day | goes | 0 / 0 / 0 |  | – | 100 |
| 16-first-day | silence | 1 / 0 / 1 | shoots elsewhere 2, plays along 1 | 1 % rail (railing) of house 5393 (quad-grounds), panel 283, storey 0, 2.6 x 4.96 x 0.06 m, at -323.2 -5.0 44.1, hides the player; shoots elsewhere, seed 1, 0:35.4, player -322.3 -6.4 45.0 | 96 |
| 16-first-day | **meet** | 4 / 7 / 11 | looks away 25, stops 23 | 3 % prisoner (ours/10), at -331.3 -3.3 43.0, hides the thing; looks away, seed 1, 0:27.4, player -327.8 -5.4 43.4<br>2 % neighbour (ours/11), at -329.7 -3.5 44.1, hides the thing; stays behind, seed 1, 0:39.4, player -327.5 -5.4 43.7<br>1 % student (ours/4), at -329.6 -3.5 44.0, hides both; stays behind, seed 1, 0:39.3, player -327.5 -5.4 43.7 | 97 |
| 16-first-day | crush | 0 / 1 / 2 | looks away 2, stops 2 | – | 100 |
| 16-first-day | **hand** | 12 / 12 / 14 | stays behind 27, stops 25 | 4 % student (ours/0), at -316.1 -6.2 39.1, hides the player; stays behind, seed 1, 0:48.7, player -314.8 -7.7 40.4<br>2 % prisoner (ours/10), at -317.1 -5.9 43.7, hides the thing; stops, seed 2, 0:45.8, player -314.8 -7.7 42.6<br>2 % rail (railing) of house 5393 (quad-grounds), panel 271, storey 0, 2.6 x 3.93 x 0.06 m, at -317.7 -6.1 43.4, hides the thing; stops, seed 1, 0:39.8, player -314.8 -7.7 42.6 | 100 |
| 16-first-day | hold | 1 / 2 / 0 | runs back 4, shoots elsewhere 4 | – | 94 |
| 16-first-day | turns | 0 / 0 / 0 |  | – | 89 |
| 16-first-day | look | 3 / 2 / 1 | goes down 3, looks away 3 | 2 % column (steelColumn) of house 82 (quad-derrick), panel 2307, storey 0, 4.1 x 0.95 x 2.3 m, at -304.7 -6.2 36.6, hides the player; stays behind, seed 1, 1:36.2, player -301.8 -7.5 36.2 | 93 |

Where to look, from the most to the least:
1. **16, `hand` and `meet`: our own people.** `ours()` in `src/client/stage/missions/16-first-day.ts:71` puts them there; together they make 9.3 of 12.8 % in `hand` and 6.8 of 7.1 % in `meet`. In `hand` they already step 1.3 m aside if they stand in front of whoever hangs there, and it is not enough: worst for "stays behind" (27 %) and "stops" (25 %). In `meet` it is "looks away" (25 %) and "stops" (23 %), who stand still; probably the crowd walks past them through the lens. Besides them in `hand`: the railing of quad-grounds (1.9 %) and the piece `heap` (1.2 %).
2. **6, `snaps`: one beam.** Panel 211 of house 5 (`tools/city/heroes/strahan`), 60 m long, 1.8 m high, lower edge at -23.4, right above the gallery on which the player stands. It makes nearly all of it (116 of 120 pictures) and hides about a third of the thing.
3. **13, `falls`: one ceiling.** Panel 753 of house 51 (`tools/city/heroes/lbj-garage`), nearly all of it. Under the bar.
4. 4, `thousands`, seed 2 only: a man-at-arms before the lens of the one who shoots elsewhere. 9: nothing to repair.

How to read it: only 1.5 m from the lens are counted, as ordered. What stands further away and hides the player is in `npm run lab -- blocked`. Only what the simulation knows is counted, and the people of the mission's stage script. Things that are only drawn (ropes, curtains, dust, smoke, flags) are not in these numbers, so a 0 does not prove a clear picture.
## Pictures, please
Two, to see whether the numbers are what a player sees. Any player standing there will do, camera as the game has it:
- mission 6, step `snaps`, player at 598.5 -25.6 81.3, looking at the hanging board: is there a dark beam across it?
- mission 16, step `hand`, player at -314.8 -7.7 40.4 (the one who stands still): is somebody's back in the picture?
## Needs from others
Nothing.
## Open
- Choices of mine: rays count only if they end inside the picture; the bar is over all seven kinds of player together, the worst kinds are named beside it; "stays behind" counts two players.
- A block with `look: 'none'` counts and is marked in the report. Whether a model is drawn there the lab does not know.
- Somebody's scene camera during a film is not known here, as for all other numbers of `moments`.
