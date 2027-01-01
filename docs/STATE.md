# State

1 January 2027, 03:25. Written by the lead, kept current, never a diary. Orders in force: [31 December](owner/2026-12-31.md): every fundamental in all 16 missions; no creative redesign before that.

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed, nothing released. The owner's installed game is `213364adc`, broken in its fundamentals: our known-bad build.

**Owner's order, 11:25:** the lead only coordinates, merges and reviews. One helper for physics and driving. No new helper while a message is unread. Only as many helpers as the Mac can test; [what waits for paused teams](audit/waiting.md).

**Independently verified: almost nothing:** [matrix](VERIFICATION.md). Driving, camera and interactions were each refused by a reviewer of their own.

## Who does what
| Part | Branch `t3/…` | State |
|---|---|---|
| Coordinating, merging, reviewing, whole test runs | the integrated one, lead | |
| Physics, driving, falling pieces, getting in and out | `physics-and-driving-…` | the [third review](evidence/review-driving-3.md) refused it; two of its points repaired and merged |
| Movement, animation, clothes, weapons on bodies | `fundamentals-movement-and-animation` | regressions and cloaks repaired; now ranks of other missions, then sliding shoes |
| Bodies for what the stage draws: 956 things had none, now 573, mostly small or soft | `whatever-the-stage-draws-…` | merged, the gate of 5 green again; now about 5,660 parts of buildings that are only drawn, those in reach first |
| Second look at the camera | `independent-review-of-camera-…` | [done](evidence/review-camera-2.md): 6 and the slide of 9 refused; the rest accepted where filmed; waits |
| Blind players | outside the repository | [Cora](evidence/blind-2.md) finished three missions and refused them. Dan pauses |
| Camera, aiming, selection | `fundamentals-camera-aiming-weapon-choice` | pushed, he stays in the picture; big moments draw the view back; slide of 9 and all stunts follow his hand; third review comes next; [audit](audit/camera-aiming.md) |
| Interactions, menus, screen | `fundamentals-interactions-menus-screen` | its [first review](evidence/review-interactions-1.md) refused it; bars, words, signs, menus and hands for held uses merged; now chests, levers, single presses |
| Playing with friends | `fundamentals-playing-with-friends` | **pause**, merged; two pages played 3 to 11; [table](audit/together.md) |
| Missions 4 8 12 16, furniture | `missions-4-8-12-16-…` | **pause**, merged; [audit](audit/soldiers-and-bosses.md) |
| Missions 3 7 11 15 | `missions-3-7-11-15-…` | **pause**, merged |
| Missions 1 5 9 13 | `missions-1-5-9-13-…` | 1, the end of 9 and its night man seen on film; now the raiders on nothing in 9 |
| Missions 2 6 10 14, ways | `missions-2-6-10-14-…` | [ways](audit/ways.md) merged: the map knows shut doors, the mark leads where one can walk; now why the captain of 10 no longer sits down |

Done and merged: [test audit](audit/tests-changed.md), [reuse before our own](REUSE.md), [cutscenes and progression](audit/cutscenes-progression.md), [drawn-clip meter](audit/clip-meter.md), [what looks solid is solid](audit/furniture.md).

## Established
- Rapier moves every body in the simulation. Severe contacts in one whole game each of all 16 missions fell from 1,373 to 54, one bot, one seed ([counts](evidence/contact-2026-12-31.md)).
- **In the picture little of that arrived:** visible clips in the same 47 recordings went from 1,300 to 1,228; today's repairs took 2 from 344 to 323 and 3 from 241 to 214. Most are bodies, clothes, weapons.
- Cars roll on tyres; a crash reaches the driver; a boat's hull stops people; nobody walks through seated men's knees. Developer tested.

## Broken, shared
1. Limbs, clothes and weapons through things in the picture.
2. Hands: for held uses he walks up and takes the thing; 153 uses with one press lack it.
3. The camera: in 6 he is hidden by things without a body; dragged along in 10 and 12 he leaves the picture.
4. Contacts left: 2 (10), 9 (10), 7 (9).
5. Shoes that slide at a sprint, when he reverses and in 4; boots that slide into the standing pose (13).
6. On a line of 150 ms a car's slow push corrects him by up to 0.54 m, a blow at full speed by up to 1.6 m.
7. Driving: whoever presses W early walks off the boat; signs and young trees stand like rock. (Ditch of 2 and wreck of 3: repaired.)
8. Replays that end differently in browser and Node (7, 8, 16): repaired in `01c174b0d`, not proved with new recordings.

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Everything marked `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, three jobs of two workers, and two lanes for checks under 60 s (`KOM_QUICK=1`). Pictures: two pages work, eight may be open.

## Next
1. Whole test run on `83c21f343`, 19 of 34 parts: 138 red, 102 new, mostly movement at the real pace; each with its helper. The other parts run on `c90c1ff63`.
2. Review of movement; then wake the paused teams, one for each that ends.
3. Count all 16 missions again, bodies and picture.
