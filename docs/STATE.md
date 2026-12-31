# State

31 December 2026, 06:15. Written by the lead, kept current, never a diary. Orders of the owner in force: [31 December](owner/2026-12-31.md), and before it "a complete gameplay fundamentals overhaul across all 16 missions … no creative mission redesign until the game is fundamentally dependable first".

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed, nothing released. The installed game of the owner is `213364adc`, broken in its fundamentals; it is our known-bad build.

**Now first:** shared systems, and the test of the testers. Nothing is independently verified yet: [matrix](VERIFICATION.md).

## Who does what
| Part | Branch | State |
|---|---|---|
| Physics, driving, getting in and out; merging | the integrated branch, lead | cars with tyres, one step height, falling pieces, boat view: in; [audit](audit/physics-driving.md). Each vehicle on film: pickup, bus, horse, boat, golf cart, dirt bike done; suburban, sedan open. Falling pieces kill soldiers under them, nobody is beamed in sight (`d91cb9c28`): to be counted in whole games (`heave/crushed`, `sim/buried`, `sim/wedged`) |
| Movement, animation, clothes and weapons on bodies | `t3/fundamentals-movement-and-animation` | merged `f19b6176c`: quiet feet, soldiers on floors and seats, guns from the saddle. Seen in play only on the horse of 15. Next: blows and throws nobody can read, the pool of 1, feet in floors |
| Camera, aiming, selection | `t3/fundamentals-camera-aiming-weapon-choice` | merged to `0ca58d06d`; [audit](audit/camera-aiming.md). Red camera tests; no new special cases before experiment C |
| Interactions, menus, screen | `t3/fundamentals-interactions-menus-screen` | merged to `96b4b0ea5`, playing missions 5 to 16 |
| Cutscenes, progression | `t3/fundamentals-cutscenes-and-progression` | done, merged `bc12aafe7`; [audit](audit/cutscenes-progression.md) |
| What looks solid is solid | `t3/furniture-what-looks-solid-is-solid` | rooms and the shelters of 4 merged to `ef2e4b5ee`; [audit](audit/furniture.md). Now the set pieces of the other missions, walls nobody sees |
| Drawn-clip meter `tools/clip` | `t3/a-clip-meter-that-measures-what-is-drawn` | done, merged `b63f39748`; [what it finds and misses](audit/clip-meter.md) |
| Missions 1 5 9 13 | `t3/missions-1-5-9-13-…` | merged to `c54ede597`; second round: every act played with keys, films looked at |
| Missions 4 8 12 16 | `t3/missions-4-8-12-16-…` | merged to `f938ad003`; [audit](audit/soldiers-and-bosses.md); second round as above |
| Missions 2 6 10 14; and how soldiers and frightened people find their way (`land`, `errands`, `entrance`, `recovery`), for all 16 | `t3/missions-2-6-10-14-…` | merged to `371fab071`, at work: mantlets that are built (14), the slab of 2, a frightened one who runs between two exits for ever (10) |
| Missions 3 7 11 15 | the same | at work, nothing merged yet |
| Playing with friends | `t3/fundamentals-playing-with-friends` | merged to `31c74cf70`; a tool for two and more real clients, then what each screen shows |
| Reuse before our own: three experiments, by people who did not write ours | `t3/reuse-a-…`, `-b-…`, `-c-…` | since 05:35: A walking and vehicles, B animation, C camera and interactions; [rule and results](REUSE.md). Until they report, no new substantial system in these five; repairs go on |
| Were tests made easier? 161 older test files were changed | `t3/were-tests-made-easier-…` | since 05:50, by somebody who wrote none of them; result in `docs/audit/tests-changed.md` |
| Blind players Anna and Boris | none, in a folder outside the repository | playing the unmarked known-bad build |

## Established
- Rapier moves every body in the simulation. Severe contacts of bodies in whole games fell from about 1,100 to 73 ([counts](evidence/contact-2026-12-30.md)), on a build of 30 December. Not counted again since.
- **In the picture little of that arrived:** in the same 47 recordings visible clips went from 1,300 to 1,228. Most of them come from poses, clothes and weapons, which the simulation does not know. The meter missed some: the true number may be higher.
- Every car rolls on tyres. People walk to a door to get in. A crash is paid once, and nothing leaves it faster than it came. [Numbers](../src/shared/CAR.md). Developer tested.

## Broken, shared
1. Drawn clipping of limbs, clothes, weapons (movement and animation).
2. The 12.66 m jump (13, tower) and the jumps in 15 and 3 did not come back in the recount of build `dafb87fa6`, one seed, solo. Left there: 7 (18 contacts), 16 (12, eight of them false: a siege tower and its own axle), 2, 9. Mission teams.
3. Missions 3 and 11 were written for the old cars: a ride beside riders, three chases. Mission team.
4. Camera in hulls, reeds, trunks and furniture.
5. Feet: a shoe on the ground still slides at a sprint and when he reverses (1 m/s). Soldiers who turned half round in a step and ran on in the air: repaired by movement, tests only, not seen by others.
6. On a line of 150 ms the walk to a car door begins with a correction of up to 0.35 m. Riders' hands look empty. In 15 the 44 loose horses are only drawn: one walks and rides through them.
7. Replays of recordings diverged between browser and Node (7, 8, 16): the browser's own save restarted the engine, repaired in `01c174b0d`. Not yet proved with new recordings. A recording made with a bot that uses the game's own path search does not match its replay either. The same 1,020 inputs without that search do: all 34 marks in Node, and no difference in the browser up to step 940 (reported by the team of 1 5 9 13, mission 13, not checked by anybody else).
8. The untracked room files of Arba (`tools/city/heroes/arba-props/*.bin`) were missing in every worktree: rooms were empty in our pictures, not in the owner's game. The dev server fetches them now or refuses to start (`tools/whole.ts`).

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Two or more real clients. Everything marked `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, two jobs of at most two workers (`/tmp/king-of-marcos-cpu.jobs`), and two lanes for checks under 60 s (`KOM_QUICK=1`): since 05:55, when 25 short checks stood in one line. Waiting there cost four cores until `72a5e1c2b`; whoever has an older `tools/heavy.sh` takes the new one. Pictures: two pages work at a time (`/tmp/king-of-marcos-gpu.jobs`), eight may be open (`/tmp/king-of-marcos-pages.jobs`, raised from six at 05:47 with 23 GB in browsers and no pressure): twelve of them brought the Mac to its memory limit at 05:17 and everything stood still. Nobody keeps more than one. Measured with that: load 20 to 23 on ten cores, swap steady at 2.3 GB, 34 GB of disk. The processor is full: no more agents that compute. Only the lead changes the numbers.

## Next
1. Judge the blind round: found, met but missed, never met, false alarms. Then fresh players for missions 6, 9, 10, 13, 14, 15, 16.
2. Get the tests of the merged build green or explained; repair 2 and 3 of the list above, with tests that fail before.
3. Recount all 16 missions on the merged build, seed 2 and four players, bodies and picture.
4. First independent reviews of the merged build: driving, movement, camera.
