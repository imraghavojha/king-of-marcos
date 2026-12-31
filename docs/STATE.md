# State

31 December 2026, 08:10. Written by the lead, kept current, never a diary. Orders in force: [31 December](owner/2026-12-31.md): every fundamental in all 16 missions, checked by others than its makers; no creative redesign before that.

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed, nothing released. The owner's installed game is `213364adc`, broken in its fundamentals: our known-bad build.

**Now first:** all teams are merged into `37c4b1f2c`, types clean; one run of all tests for everybody is on. Driving is being reviewed independently. Nothing is independently verified yet: [matrix](VERIFICATION.md).

**Fewer hands.** The Codex account (Astra, Sol) is out of quota until 5 January; its jobs go on with Opus 5.6. The first Claude account is out until 09:10; five jobs wait for it.

## Who does what
| Part | Branch `t3/…` | State |
|---|---|---|
| Physics, driving, falling pieces, getting in and out; merging | the integrated one, lead | [audit](audit/physics-driving.md) |
| Movement, animation, clothes, weapons on bodies | `fundamentals-movement-and-animation` | ten tests red. Waits for 09:10 |
| Camera, aiming, selection | `fundamentals-camera-aiming-weapon-choice` | [audit](audit/camera-aiming.md); five tests red. Waits for 09:10 |
| Interactions, menus, screen | `fundamentals-interactions-menus-screen` | working |
| Playing with friends | `fundamentals-playing-with-friends` | open: a late guest misses the film; missions 3 to 16 with two clients. Nobody on it now |
| Missions 1 5 9 13 | `missions-1-5-9-13-…` | next: the yard of mission 1. Waits for 09:10 |
| Missions 4 8 12 16, furniture | `missions-4-8-12-16-…` | working; [audit](audit/soldiers-and-bosses.md) |
| Missions 2 6 10 14; ways of soldiers in all 16 | `missions-2-6-10-14-…` | its newest work was merged untested. Waits for 09:10 |
| Missions 3 7 11 15 | `missions-3-7-11-15-…` | working |
| What the stage draws and looks solid gets a body: 956 things had none | `whatever-the-stage-draws-…` | begun 08:08; missions 2 and 11 first |
| Reuse before our own | `reuse-…` | five fields [tried and decided](REUSE.md); finding the way is being tried |
| Were tests made easier? 161 older ones were changed | `were-tests-made-easier-…` | waits for 09:10; result: `docs/audit/tests-changed.md` |
| Blind players | none, outside the repository | [first round](evidence/blind-1.md) judged: they find faults of the way, the key and the camera, and miss clipping, films and aim |

Done and merged: [cutscenes and progression](audit/cutscenes-progression.md), [drawn-clip meter](audit/clip-meter.md), [what looks solid is solid](audit/furniture.md): 34 goals still lie in something, with the missions' teams.

## Established
- Rapier moves every body in the simulation. Severe contacts in one whole game each of 15 missions fell from 1,144 to 51 ([counts](evidence/contact-2026-12-31.md)).
- **In the picture little of that arrived:** visible clips in the same 47 recordings went from 1,300 to 1,228, most of them poses, clothes and weapons.
- Every car rolls on tyres and stands on slopes; people walk to a door, climb over the side of a boat and get out beside it, on a line of 150 ms without a pull; a crash is paid once. Until 08:00 today every kerb was a wall for a car that touched anything else. Trunks are drawn where the simulation has them, up to head height. Developer tested.

## Broken, shared
1. Limbs, clothes and weapons through things in the picture.
2. The camera in hulls, reeds, trunks, furniture and parked cars; off the player in a crowd; two jumps of a metre at the bedroom door of mission 1.
3. Contacts left in the count: 2 (10), 9 (10), 7 (9); 16 not counted. Horses hang under the stands of mission 4 after their riders are sent home.
4. Shoes that slide at a sprint and when he reverses (1 m/s); boots that slide into the standing pose (13).
5. On a line of 150 ms a car that pushes somebody corrects him by up to 0.54 m.
6. Replays that end differently in browser and Node (7, 8, 16): repaired in `01c174b0d`, not proved with new recordings.
7. A held key goes on to the neighbour when its object vanishes.

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Two or more real clients. Everything marked `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, three jobs of two workers since 07:56, and two lanes for checks under 60 s (`KOM_QUICK=1`). Pictures: two pages work, eight may be open. The processor is the limit. Only the lead changes the numbers. 32 GB of disk are free, 30 must stay.

## Next
1. The merged build's tests green, each red one with its owner.
2. Fresh blind players (Opus), first on the known-bad build, then on ours.
3. Count all 16 missions again, seed 2 and four players, bodies and picture.
4. Independent reviews of movement and camera on the merged build.
