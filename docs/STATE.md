# State

31 December 2026, 11:05. Written by the lead, kept current, never a diary. Orders in force: [31 December](owner/2026-12-31.md): every fundamental in all 16 missions, checked by others than its makers; no creative redesign before that.

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed, nothing released. The owner's installed game is `213364adc`, broken in its fundamentals: our known-bad build.

**Now first:** a second independent review of driving, begun 11:20. The first [refused it](evidence/review-driving-1.md); what it found in the simulation is repaired, horses included, and filmed by its maker. Seven teams are merged into `9bc579104`, types clean; the tests they touched run now. Nothing is independently verified yet: [matrix](VERIFICATION.md).

**Fewer hands.** Only one account works. Codex is out until 5 January, the second Claude account until 3 January, 15:00. Two mission teams wait for a free place (below).

## Who does what
| Part | Branch `t3/…` | State |
|---|---|---|
| Physics, driving, falling pieces, getting in and out; merging | the integrated one, lead | refused once, repaired; second review since 11:20; [audit](audit/physics-driving.md) |
| Movement, animation, clothes, weapons on bodies | `fundamentals-movement-and-animation` | drawn body and physical body are one when he is knocked down; a list of tests still red; working |
| Camera, aiming, selection | `fundamentals-camera-aiming-weapon-choice` | [audit](audit/camera-aiming.md); fights at walls done; review next |
| Interactions, menus, screen | `fundamentals-interactions-menus-screen` | working |
| Playing with friends | `fundamentals-playing-with-friends` | a late guest sees the film now; open: missions 3 to 16 with two clients |
| Missions 1 5 9 13 | `missions-1-5-9-13-…` | **waits**, three files not committed |
| Missions 4 8 12 16, furniture | `missions-4-8-12-16-…` | working; [audit](audit/soldiers-and-bosses.md) |
| Missions 2 6 10 14; ways of soldiers in all 16 | `missions-2-6-10-14-…` | **waits**, two files not committed |
| Missions 3 7 11 15 | `missions-3-7-11-15-…` | working |
| What the stage draws and looks solid gets a body: 956 things had none | `whatever-the-stage-draws-…` | missions 2 and 11 done, not merged; the others in work |
| Reuse before our own | `reuse-…` | six fields [tried and decided](REUSE.md) |
| Were tests made easier? 161 older ones were changed | `were-tests-made-easier-…` | [37 had been made easier](audit/tests-changed.md): the lead's, the lens and the vaults measure the old limits again, the rest is with its teams |
| Blind players | none, outside the repository | [first round](evidence/blind-1.md) judged. Second round on: two players, first the known-bad build, then ours (3, 5, 6, 9) |

Done and merged: [cutscenes and progression](audit/cutscenes-progression.md), [drawn-clip meter](audit/clip-meter.md), [what looks solid is solid](audit/furniture.md): 34 goals still lie in something, with the missions' teams.

## Established
- Rapier moves every body in the simulation. Severe contacts in one whole game each of 15 missions fell from 1,144 to 51 ([counts](evidence/contact-2026-12-31.md)).
- **In the picture little of that arrived:** visible clips in the same 47 recordings went from 1,300 to 1,228, most of them poses, clothes and weapons.
- Every car rolls on tyres and stands on slopes; people walk to a door, climb over the side of a boat and get out beside it, on a line of 150 ms without a pull; a crash is paid once, by the driver too; a boat's hull stops people. Trunks are drawn where the simulation has them, up to head height. Developer tested.

## Broken, shared
1. Limbs, clothes and weapons through things in the picture.
2. The camera in hulls, reeds, trunks, furniture and parked cars; off the player in a crowd; two jumps of a metre at the bedroom door of mission 1.
3. Contacts left in the count: 2 (10), 9 (10), 7 (9); 16 not counted.
4. Shoes that slide at a sprint and when he reverses (1 m/s); boots that slide into the standing pose (13, `hand.test.ts` red).
5. On a line of 150 ms a car that begins to push somebody corrects him by up to 0.54 m, at 3 m/s and no longer at 7.
6. Replays that end differently in browser and Node (7, 8, 16): repaired in `01c174b0d`, not proved with new recordings.
7. The wreck of a dirt bike stands upright.

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Everything marked `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, three jobs of two workers since 07:56, and two lanes for checks under 60 s (`KOM_QUICK=1`). Pictures: two pages work, eight may be open. The processor is the limit. Only the lead changes the numbers. 30 GB of disk are free, and must stay.

## Next
1. The merged build's tests green.
2. Second blind round: judge it, then players for the missions nobody has played.
3. Count all 16 missions again, seed 2 and four players, bodies and picture.
4. Independent reviews of movement and camera on the merged build.
