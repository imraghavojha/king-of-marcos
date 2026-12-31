# State

31 December 2026, 03:55. Written by the lead, kept current, never a diary. Orders of the owner in force: [31 December](owner/2026-12-31.md), and before it "a complete gameplay fundamentals overhaul across all 16 missions … no creative mission redesign until the game is fundamentally dependable first".

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed, nothing released. The installed game of the owner is `213364adc`, broken in its fundamentals; it is our known-bad build.

**Now first:** shared systems, and the test of the testers. Nothing is independently verified yet: [matrix](VERIFICATION.md).

## Who does what
| Part | Branch | State |
|---|---|---|
| Physics, driving, getting in and out; merging | the integrated branch, lead | cars with tyres, one step height, falling pieces: in. Now each vehicle on film: bus and pickup done, then golf cart, horse, boat |
| Movement, animation, clothes and weapons on bodies | `t3/fundamentals-movement-and-animation` | at work, nothing merged yet |
| Camera, aiming, selection | `t3/fundamentals-camera-aiming-weapon-choice` | done, merged `151c695f3`; [audit](audit/camera-aiming.md) |
| Interactions, menus, screen | `t3/fundamentals-interactions-menus-screen` | merged to `6164a693e`, playing missions 5 to 16 |
| Cutscenes, progression | `t3/fundamentals-cutscenes-and-progression` | done, merged `bc12aafe7`; [audit](audit/cutscenes-progression.md) |
| Furniture: what looks solid is solid | `t3/furniture-what-looks-solid-is-solid` | at work: chairs, desks and cabinets of the rooms were drawn and could be walked through |
| Drawn-clip meter `tools/clip` | `t3/a-clip-meter-that-measures-what-is-drawn` | two faults of its own repaired, being tested against built-in faults |
| Missions 1 5 9 13 | `t3/missions-1-5-9-13-…` | merged to `372a00095`; more ready in its branch, playing its missions |
| Missions 4 8 12 16 | `t3/missions-4-8-12-16-…` | done, merged `6cb0cb8ce`; [audit](audit/soldiers-and-bosses.md) |
| Missions 2 6 10 14, 3 7 11 15 | the same | finishing |
| Blind players Anna and Boris | none, in a folder outside the repository | playing the unmarked known-bad build |

## Established
- Rapier moves every body in the simulation. Severe contacts of bodies in whole games fell from about 1,100 to 73 ([counts](evidence/contact-2026-12-30.md)), on a build of 30 December. Not counted again since.
- **In the picture little of that arrived:** in the same 47 recordings visible clips went from 1,300 to 1,228. Most of them come from poses, clothes and weapons, which the simulation does not know. The meter missed some: the true number may be higher.
- Every car rolls on tyres. People walk to a door to get in. A crash is paid once, and nothing leaves it faster than it came. [Numbers](../src/shared/CAR.md). Developer tested.

## Broken, shared
1. Drawn clipping of limbs, clothes, weapons (movement and animation).
2. One jump of 12.66 m by the engine's own hand (13, tower), before `c90f76f22`, to be looked for again. Jumps of riders and riderless horses (15, ride and duel; 3, ride). Physics.
3. Missions 3 and 11 were written for the old cars: a ride beside riders, three chases. Mission team.
4. Camera in hulls, reeds, trunks and furniture.
5. Soldiers turn half round in one step; somebody who falls less than a storey goes on running in the air. Movement.
6. On a line of 150 ms the walk to a car door begins with a correction of up to 0.35 m. Riders' hands look empty.
7. Replays of recordings diverged between browser and Node (7, 8, 16): the browser's own save restarted the engine, repaired in `01c174b0d`. Not yet proved with new recordings. A recording made with a bot that uses the game's own path search does not match its replay either.
8. The untracked room files of Arba (`tools/city/heroes/arba-props/*.bin`) were missing in every worktree: rooms were empty in our pictures, not in the owner's game. The dev server fetches them now or refuses to start (`tools/whole.ts`).

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Two or more real clients. Everything marked `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, three jobs of at most two workers (`/tmp/king-of-marcos-cpu.jobs`), and one lane for checks under 60 s (`KOM_QUICK=1`). Pictures: two pages at a time (`/tmp/king-of-marcos-gpu.jobs`). Measured with that: load 20 to 23 on ten cores, swap steady at 2.3 GB, 34 GB of disk. The processor is full: no more agents that compute. Only the lead changes the numbers.

## Next
1. Judge the blind round: found, met but missed, never met, false alarms. Then fresh players for missions 6, 9, 10, 13, 14, 15, 16.
2. Get the tests of the merged build green or explained; repair 2 and 3 of the list above, with tests that fail before.
3. Recount all 16 missions on the merged build, bodies and picture.
4. First independent reviews of the merged build: driving, movement, camera.
