# State

31 December 2026, 01:00. Written by the lead, kept current, never a diary. Orders of the owner in force: [31 December](owner/2026-12-31.md), and before it "a complete gameplay fundamentals overhaul across all 16 missions … no creative mission redesign until the game is fundamentally dependable first".

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed, nothing released. The installed game of the owner is `213364adc`, broken in its fundamentals; it is our known-bad build.

**Now first:** shared systems. Mission teams have rotated out and come back with what reviewers find. Nothing is independently verified yet: [matrix](VERIFICATION.md).

## Who does what
| Part | Branch | State |
|---|---|---|
| Physics, driving, getting in and out; merging | the integrated branch, lead | cars with tyres, doors, falling: being finished |
| Movement, animation, clothes and weapons on bodies | `t3/fundamentals-movement-and-animation` | at work |
| Camera, aiming, selection | `t3/fundamentals-camera-aiming-weapon-choice` | first part ready to merge, going on |
| Interactions, menus, screen | `t3/fundamentals-interactions-menus-screen` | at work |
| Cutscenes, progression | `t3/fundamentals-cutscenes-and-progression` | first part ready to merge, going on |
| Drawn-clip meter `tools/clip` | `t3/a-clip-meter-that-measures-what-is-drawn` | is being tested against built-in faults |
| Missions 4 8 12 16, 1 5 9 13 | `t3/missions-…-make-the-way-forward` | handed in, to be merged, paused |
| Missions 2 6 10 14, 3 7 11 15 | the same | finishing |
| Independent reviewers | – | first round on the unmarked known-bad build is being prepared |

## Established
- Rapier moves every body in the simulation. Severe contacts of bodies in whole games fell from about 1,100 to 73 ([counts](evidence/contact-2026-12-30.md)).
- **In the picture little of that arrived:** in the same 47 recordings visible clips went from 1,300 to 1,228. Most of them come from poses, clothes and weapons, which the simulation does not know.

## Broken, shared
1. Drawn clipping of limbs, clothes, weapons (movement and animation).
2. A standing man 0.4 m deep in a panel is not lifted out (mission 16, wall). Somebody pinned by a turning piece stays in it (4, bowl). A let-go car thrown out of solid pieces at hundreds of m/s (11, garage). One jump of 12.66 m by the engine's own hand (13, tower), before `c90f76f22`, to be looked for again. Physics.
3. Dirt bike, horse and golf cart brake, reverse and climb as nothing real does. Driving.
4. Camera in hulls, reeds, trunks and furniture; heads and walls in the first picture after a film.
5. Soldiers turn half round in one step; somebody who falls less than a storey goes on running in the air. Movement.
6. Nothing says "Get out" can wait, or that a car can be used; prompts without a word.
7. Replays of recordings diverge between browser and Node in missions 7, 8 and 16.

## Never tested
Whole games by anybody who does not know the way. Passages between missions. Real-time feel, sound with picture. Two or more real clients. Everything marked `·` in the matrix.

## The Mac
One line for tests (`tools/heavy.sh`, now three jobs of at most two workers, by `/tmp/king-of-marcos-cpu.jobs`), one page on the graphics chip. Measured with that: 36 % of the processor idle, 16 GB free, 35 GB of disk. Only the lead changes the numbers, down as soon as swap grows.

## Next
1. Finish and commit cars, doors, falls; merge the ready branches; types and tests.
2. Known-bad build in a folder of its own; three fresh reviewers play it blind; sealed list beside it; judge them.
3. Repair 2 and 3 of the list above, with tests that fail before.
4. Recount all 16 missions on the merged build, bodies and picture.
5. First independent reviews of the merged build: driving, movement, camera.
