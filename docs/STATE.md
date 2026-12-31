# State

31 December 2026, 14:00. Written by the lead, kept current, never a diary. Orders in force: [31 December](owner/2026-12-31.md): every fundamental in all 16 missions, checked by others than its makers; no creative redesign before that.

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed, nothing released. The owner's installed game is `213364adc`, broken in its fundamentals: our known-bad build.

**Owner's order, 11:25:** the lead only coordinates, merges and reviews. One helper repairs physics and driving. No new helper while a message is unread. Only as many helpers as the Mac can test: five teams pause; what waits for them: [list](audit/waiting.md).

**Nothing is independently verified yet:** [matrix](VERIFICATION.md). The first review of driving [refused it](evidence/review-driving-1.md); [the second too](evidence/review-driving-2.md): one crash is paid many times, story people are pushed standing, a bike does not fall. Seven of the first one's faults are gone.

## Who does what
| Part | Branch `t3/…` | State |
|---|---|---|
| Coordinating, merging, reviewing, whole test runs | the integrated one, lead | |
| Physics, driving, falling pieces, getting in and out | a branch of its own | one helper; [audit](audit/physics-driving.md) |
| Movement, animation, clothes, weapons on bodies | `fundamentals-movement-and-animation` | working, first in importance |
| What the stage draws and looks solid gets a body: 956 things had none | `whatever-the-stage-draws-…` | working; 2 and 11 done, not merged |
| First review of the camera, aiming, selection | none | first stage done (6, 12, 1, 5); **pause** until the repairs are in |
| Blind players | outside the repository | [first round](evidence/blind-1.md) judged. Second round: Cora plays (6 on ours), Dan pauses |
| Camera, aiming, selection | `fundamentals-camera-aiming-weapon-choice` | repairs what [its first review](evidence/review-camera-1.md) refused; [audit](audit/camera-aiming.md) |
| Interactions, menus, screen | `fundamentals-interactions-menus-screen` | woken: things used by key fail in tests of 1, 2, 3, 7, 9, 12, 13, 14; at the bench 14 may not go on |
| Playing with friends | `fundamentals-playing-with-friends` | **pause**, merged up to `d55170ec8`; two pages played 3 to 11, half of 12 and 14; [table](audit/together.md) |
| Missions 4 8 12 16, furniture | `missions-4-8-12-16-…` | **pause**, merged; [audit](audit/soldiers-and-bosses.md) |
| Missions 3 7 11 15 | `missions-3-7-11-15-…` | **pause**, merged; none of the four played to its end with keys |
| Missions 1 5 9 13; missions 2 6 10 14 and the ways of soldiers | `missions-1-5-9-13-…`, `missions-2-6-10-14-…` | **pause**, three and two files not committed |

Done and merged: [test audit](audit/tests-changed.md) (37 of 161 had been made easier, old limits back), [reuse before our own](REUSE.md), [cutscenes and progression](audit/cutscenes-progression.md), [drawn-clip meter](audit/clip-meter.md), [what looks solid is solid](audit/furniture.md): 34 goals still lie in something, with the missions' teams.

## Established
- Rapier moves every body in the simulation. Severe contacts in one whole game each of 15 missions fell from 1,144 to 51 ([counts](evidence/contact-2026-12-31.md)).
- **In the picture little of that arrived:** visible clips in the same 47 recordings went from 1,300 to 1,228, most of them poses, clothes and weapons.
- Every car rolls on tyres and stands on slopes; people walk to a door, climb over the side of a boat and get out beside it, on a line of 150 ms without a pull; a crash reaches the driver too; a boat's hull stops people. Trunks are drawn where the simulation has them, up to head height. Developer tested.

## Broken, shared
1. Limbs, clothes and weapons through things in the picture.
2. The camera: with his back to a wall the player vanishes or an empty room is seen; it cuts while he turns beside things. The cross and the weapon keys held in the first stage of the review.
3. Contacts left in the count: 2 (10), 9 (10), 7 (9); 16 not counted.
4. Shoes that slide at a sprint and when he reverses (1 m/s); boots that slide into the standing pose (13, `hand.test.ts` red).
5. On a line of 150 ms a car's slow push corrects him by up to 0.54 m, a blow at full speed by up to 1.6 m.
6. Boats: from the stern he is at the wheel in an instant; the hull goes through a swimming horse; who jumps at 14 m/s lands 9 m behind.
7. 843 trees of the town with branches in buildings, since the trunks bend by a new curve (`dde8085ad`): they are being planted again.
8. Replays that end differently in browser and Node (7, 8, 16): repaired in `01c174b0d`, not proved with new recordings.

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Everything marked `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, three jobs of two workers, and two lanes for checks under 60 s (`KOM_QUICK=1`). Helpers use the quick lanes and single files; the lead runs everything once per merged state. Pictures: two pages work, eight may be open. Only the lead changes the numbers. 30 GB of disk are free, and must stay.

## Next
1. Both lines short; the merged build's tests green.
2. The camera's repairs and second look, Cora's verdict on the old and the new build.
3. Reviews of camera and movement; then wake the paused teams, one for each that ends.
4. Count all 16 missions again, bodies and picture.
