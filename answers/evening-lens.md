**Hold all bars on e0750b1cc: 03, 04, 05. Miss: 01 (finish), 02 (finish; lens in two steps), 06 (first hit), 07 (lens in one step), 08 (both first hits). Every step of all eight missions passes "6 of 7 in two of three seeds". Against 28c721a35 two misses are new, both lens: 02 "hangs" and 07 "bridge".**

`moments <mission> --draw --seeds 3`, seeds 1 to 3, 7 kinds of player, 21 games a mission (42 for 08, which has two big moments). Evening: e0750b1cc. Before: 28c721a35, run for 01, 02, 06, 07, 08 only. Both with the same packs (core cloud-inputs-1224-2228; meshes, arba, audio 1224-2101; models 1224-2211; army, vehicles 1224-0802; buildings index 95284147).

How I read the bars: "seen" as the tool decides it (in a seed everybody but the one who runs back saw it). "First hit and finish": missed by no player in any seed, the one who runs back included. "Lens": 5 % or more of a step's pictures in two of three seeds. "Was there before": the same step misses the same bar on 28c721a35, whoever the player. "New" means new with the whole evening change (lens, walk, getting up): this count cannot say which of them did it.

| mission, step | bar missed | e0750b1cc | 28c721a35 | |
|---|---|---|---|---|
| 01 quiet | finish | seen 6, 5, 6 of 7 | seen 6, 5, 6 | was there before |
| 02 falls | finish | seen 7, 6, 6 | seen 7, 6, 7 | was there before |
| 02 hangs | lens | 11.6, 0.4, 8.0 % | 2, 4, 4 % | **new** |
| 02 truck | lens | 16.7, 27.5, 7.9 % (all 17.4) | 15.8, 35.4, 22.5 % (all 24.6) | was there before, less now |
| 06 brake | first hit | seen 6, 7, 7 | seen 7, 7, 6 | was there before |
| 07 bridge | lens | 6.6, 5.9, 3.6 % | 3, 4, 2 % | **new**, only just over |
| 08 "death" king | first hit | seen 6, 7, 7 | seen 6, 7, 7 | was there before |
| 08 "fall" sparks | first hit | seen 6, 6, 6 | seen 6, 6, 6 | was there before |

Only the one who runs back misses 08 king and sparks. Without that player, 01 quiet (shoots elsewhere), 02 falls (stays behind) and 06 brake (shoots elsewhere) would still be missed.

Missed on 28c721a35 and not any more: 01 "front" (seen 6, 6, 6) and 01 "wing" (5, 7, 5) failed the "seen" bar there and pass now (7, 7, 7 and 7, 7, 6); "front" fails only as the tool counts, since the one who missed it was not the one who runs back; 01 first hit "corner" (shoots elsewhere, seed 3).

## Seconds to look at (e0750b1cc)

Time is minute:second of that game. For a step not seen, "before the lens" is what stands within 1.5 m in that player's pictures of the step. "Nothing" there does not mean nothing farther away hides it.

| mission, act, seed, time | who | step | what happens | before the lens | |
|---|---|---|---|---|---|
| 01, run, 1, 1:43 | runs back | quiet | in sight 9 % of 9.0 s | nothing | was there before |
| 01, run, 2, 1:28 | runs back | quiet | 0 % | nothing | was there before |
| 01, run, 2, 1:27 | shoots elsewhere | quiet | 25 % | resident (person:parent), 12 % of the pictures | was there before |
| 01, run, 3, 1:31 | runs back | quiet | 12 % | nothing | was there before |
| 02, out, 2, 3:57 | runs back | falls | 40 % of 4.4 s | nothing | was there before |
| 02, out, 3, 2:15 | stays behind | falls | 35 % of 4.4 s | aadin, 3 % | was there before (step); this player is new |
| 02, out, 1, 1:14 | shoots elsewhere (worst, 21 %) | hangs | lens over | vehicle pickup, hides the player | **new** |
| 02, out, 3, 2:35 | runs back (stays behind is worst, 31 %) | truck | lens over | piece span (deck block 9.2 x 0.7 x 15 m), hides the player | was there before |
| 02, out, 1, 1:16 | plays along (30 %) | truck | lens over | piece ramp, hides the player | was there before |
| 06, board, 1, 0:52 | shoots elsewhere | brake | 41 % of 8.6 s | nothing | was there before (step); on 28c721a35 it was stays behind, seed 3, 1:44 |
| 07, water, 1, 1:14 | looks away (10 %; stops is worst, 12 %) | bridge | lens over | concrete wall of house 505 (river-center), panel 12, storey 0; hides what matters | **new** |
| 07, water, 2, 1:11 | stops (12 %) | bridge | lens over | piece west, floor block; hides player and what matters | **new** |
| 08, death, 1, 0:15 | runs back | king | 24 % of 6.0 s | nothing | was there before |
| 08, fall, 1, 0:14 | runs back | sparks | 43 % of 13.0 s | nothing | was there before |
| 08, fall, 2, 0:14 | runs back | sparks | 46 % of 12.5 s | nothing | was there before |
| 08, fall, 3, 0:14 | runs back | sparks | 49 % of 12.8 s | nothing | was there before |

## Read with the tables
- One miss is one game. The two commits do not play the same games second for second (the lens changes where players look), so a different player missing the same step can be chance. 07 "bridge" is only 0.9 and 1.6 points over the bar in two seeds, and about 2 to 4 points above before.
- Not played to the step, so counted neither way: 03 count, boy and knock by "shoots elsewhere" in all three seeds (boy and knock also "looks away", seed 2): 03 holds on the players who got there. 08 "death" second, fall and cut by "shoots elsewhere", seed 3.
- Under the bar but worth knowing: 03 "terms" 18 % blocked in seed 3 alone.

## Left out, and why
- Pictures from the real game: no graphics chip here. The tool's drawings of the misses are in `evening-lens/pictures/`; I did not judge them.
- 03, 04, 05 on 28c721a35: nothing missed, so not asked.
- Things that are only drawn (ropes, curtains, dust, smoke, flags) are in no number.
- No game was left out or repeated, none crashed. Exit code 1 (01 before) means a step fails, not a crash.

Raw: `evening-lens/new-*` (e0750b1cc) and `old-*` (28c721a35), the tool's log and JSON for each mission.
