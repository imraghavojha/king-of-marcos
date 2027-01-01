# State

31 December 2026, 21:10. Written by the lead, kept current, never a diary. Orders in force: [31 December](owner/2026-12-31.md): every fundamental in all 16 missions; no creative redesign before that.

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed, nothing released. The owner's installed game is `213364adc`, broken in its fundamentals: our known-bad build.

**Owner's order, 11:25:** the lead only coordinates, merges and reviews. One helper for physics and driving. No new helper while a message is unread. Only as many helpers as the Mac can test; [what waits for paused teams](audit/waiting.md).

**Independently verified: almost nothing:** [matrix](VERIFICATION.md). The first review of driving [refused it](evidence/review-driving-1.md); [the second too](evidence/review-driving-2.md); repaired since, a third looks now.

## Who does what
| Part | Branch `t3/…` | State |
|---|---|---|
| Coordinating, merging, reviewing, whole test runs | the integrated one, lead | |
| Physics, driving, falling pieces, getting in and out | `physics-and-driving-…` | merged, **pauses** while [it](audit/physics-driving.md) is reviewed |
| Third review of driving | none | working since 18:20 |
| Movement, animation, clothes, weapons on bodies | `fundamentals-movement-and-animation` | working, first in importance; its rulers measure the drawn body since `444604cd3`: 34 honest reds. A repair counts when one sees it on film |
| What the stage draws and looks solid gets a body: 956 things had none | `whatever-the-stage-draws-…` | working; hands over next |
| Second look at the camera | `independent-review-of-camera-…` | first half [in](evidence/review-camera-2.md): 6 refused, 1, 5, 12 accepted where filmed; second half runs |
| Blind players | outside the repository | [Cora](evidence/blind-2.md) finished three missions and refused them. Dan pauses |
| Camera, aiming, selection | `fundamentals-camera-aiming-weapon-choice` | new walking lens merged; repairs what the second look refused; [audit](audit/camera-aiming.md) |
| Interactions, menus, screen | `fundamentals-interactions-menus-screen` | merged, **pauses** while its first [review](audit/interactions-review.md) runs, since 19:25 |
| Playing with friends | `fundamentals-playing-with-friends` | **pause**, merged; two pages played 3 to 11; [table](audit/together.md) |
| Missions 4 8 12 16, furniture | `missions-4-8-12-16-…` | **pause**, merged; [audit](audit/soldiers-and-bosses.md) |
| Missions 3 7 11 15 | `missions-3-7-11-15-…` | **pause**, merged |
| Missions 1 5 9 13 | `missions-1-5-9-13-…` | the end of 9 is merged: the house falls as one body, nobody floats. Left: hands that hold nothing, a front that turns lighter, dust, no rubble. Now 1 |
| Missions 2 6 10 14, ways of soldiers | `missions-2-6-10-14-…` | **pause**, two files not committed |

Done and merged: [test audit](audit/tests-changed.md), [reuse before our own](REUSE.md), [cutscenes and progression](audit/cutscenes-progression.md), [drawn-clip meter](audit/clip-meter.md), [what looks solid is solid](audit/furniture.md): 34 goals still lie in something, with the missions' teams.

## Established
- Rapier moves every body in the simulation. Severe contacts in one whole game each of all 16 missions fell from 1,373 to 54, one bot, one seed ([counts](evidence/contact-2026-12-31.md)).
- **In the picture little of that arrived:** visible clips in the same 47 recordings went from 1,300 to 1,228; today's repairs took 2 from 344 to 323 and 3 from 241 to 241. Most are bodies, clothes, weapons.
- Cars roll on tyres and stand on slopes; people walk to a door, climb over the side of a boat and get out beside it; a crash reaches the driver; a boat's hull stops people. Developer tested.

## Broken, shared
1. Limbs, clothes and weapons through things in the picture.
2. The camera: the view no longer turns or cuts by itself. In 6 he is hidden up to 1.4 s, also while struck: pillars, lockers, weights drawn without a body, and a lens too close to a bent man.
3. Contacts left in the count: 2 (10), 9 (10), 7 (9).
4. Shoes that slide at a sprint, when he reverses and in 4, less beside a friend since `e10072f00`; boots that slide into the standing pose (13).
5. On a line of 150 ms a car's slow push corrects him by up to 0.54 m, a blow at full speed by up to 1.6 m.
6. Boats, 7: the flooded road bridge stops her at both edges; who jumps on deck has his head in the roof.
7. 843 trees of the town with branches in buildings, being planted again.
8. Replays that end differently in browser and Node (7, 8, 16): repaired in `01c174b0d`, not proved with new recordings.

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Everything marked `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, three jobs of two workers, and two lanes for checks under 60 s (`KOM_QUICK=1`). Pictures: two pages work, eight may be open. Only the lead changes the numbers.

## Next
1. Both lines short; the merged build's tests green.
2. The scenery's bodies; then a whole test run.
3. Review of movement; then wake the paused teams, one for each that ends.
4. Count all 16 missions again, bodies and picture.
