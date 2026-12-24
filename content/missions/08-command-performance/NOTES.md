# Command Performance · January 4

What it is and why is in PLAN.md. This is what somebody needs who changes it.

- **`show.ts` is the evening.** It runs every tick in every act through the beat `always`, and asks only what is true now. All of its state is in counters, so a checkpoint or a late joiner finds the same evening.
- **The hall decides.** Only what happens between the stage and the last row can stop the play (`inHall`, `onBoards`). The first shot there gets applause.
- **Machines.** Ropes, crank and lever work from the first tick. `works` lists what can still hurt the Herald, `hit` counts, `allowed` says how often one machine may get him. The beacon and the shouted hints come from the same list.
- **The four** have ids `cast0` to `cast3`. During the play they are placed by `perform`, later they wait in `rooms`, and in the last act `escape` runs them to the bus wherever it stands. If they have been stuck for eleven seconds and nobody is looking, they go on from the next door.
- **The audience** leaves along the rows and out by the side doors, one behind the other, and is retired there.
- **Client.** `src/client/stage/missions/08.ts`, and the two scenes in `film/scenes/command-performance.ts`. The closing scene is in the frame of the bus, read again in every frame, and goes black at 13 s while the bus still rolls.
- **Fit.** Bars 524, 526 and 528 and traps 487 and 507 come from the theatre model. The raked seats can not be reached on foot.

`node --test --experimental-strip-types tests/missions/command.test.ts` says whether it is still the same evening, `npm run lab -- 08` whether it can be finished.
- **The bus** stands just west of the long sign wall. Its old place was inside that wall, so it never drove off. The spare one waits further along the road, and `HOME` starts at whatever point lies ahead of the bus. Nobody can step out during `page`.
- **The closing scene** waits 0.2 s, because the film system starts nothing while somebody hostile is within 12 m, and `depart` clears the bank first.
- **Fire** is the note model `blaze`: the combat effects burn it for as long as the score asks. The low tier has eight fires, so the score never asks for more.
- **Signals named `moment/<id>`** are also heard by the morning of mission 1. Do not reuse `lights`, `dogs`, `power` or `horn`.
