state: handoff
step: the hold before the fall in `board` of mission 6 is finished, tested and merged with cloud/next. Handed over in docs/handoff/command-performance.md. No act is begun.

## Take over
**Mission 6, act `board`: the hold before the fall.** Merge commit 300cc1f9 (cloud/play-06 with origin/cloud/next fb54fb29 in it). Against cloud/next it changes only: `siege.ts` (new), `index.ts` (two lines), `NOTES.md`, `SIGNALS.md` (three lines), `src/client/stage/missions/06.ts` (the split plank, three lines), `tests/missions/home-court.test.ts`. `fall.ts`, `board.ts`, `army.ts`, `06-fall.ts` and `dark` are as in cloud/next.
Tested on that commit: mission 6 77 of 77, mission 8 38 of 38, the signals test 16 of 16, `tsc`. `lab -- moments 06` on seeds 1 to 3: `brake` 7/7/7 with it and without it; `shuts` misses the bar with it (7/6/6) and without it (6/6/7).
