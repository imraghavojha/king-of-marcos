# State

1 January 2027, 11:23. Written by the lead, kept current, never a diary. Orders in force: [31 December](owner/2026-12-31.md): every fundamental in all 16 missions; no creative redesign before that.

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed or released. The owner's installed game is `213364adc`, broken in its fundamentals: our known-bad build.

**Owner's order:** the lead only coordinates, merges and reviews. One helper for physics and driving. No new helper while a message is unread. Only as many helpers as the Mac can test; [what waits for paused teams](audit/waiting.md).

**Independently verified: almost nothing:** [matrix](VERIFICATION.md). Driving, camera and interactions were each refused by a reviewer of their own.

## Who does what
| Part | Branch `t3/…` | State |
|---|---|---|
| Coordinating, merging, reviewing, whole test runs | the integrated one, lead | |
| Physics, driving, falling pieces, getting in and out | `physics-and-driving-…` | the [third review](evidence/review-driving-3.md) refused it; its points 1 to 4 and 7 repaired and merged; now door, righting, cavalry, then a fourth |
| Movement, animation, clothes, weapons on bodies | `fundamentals-movement-and-animation` | cloaks and ranks merged; now sliding shoes, the fall against a wall, then a review |
| Bodies for what the stage draws: 956 things had none, now 573, mostly small or soft | `whatever-the-stage-draws-…` | merged, with pillar, lockers and weights of 6; now 2,448 parts of 80 buildings that are only drawn and in reach |
| Second look at the camera | `independent-review-of-camera-…` | [done](evidence/review-camera-2.md): 6 and the slide of 9 refused; waits |
| Blind players | outside the repository | [Cora](evidence/blind-2.md) finished three missions and refused them. Dan pauses |
| Camera, aiming, selection | `fundamentals-camera-aiming-weapon-choice` | 05 repaired, and the key for the other shoulder; the corner of 9 and the concourse of 6 are not; third review after movement's repair; [audit](audit/camera-aiming.md) |
| Interactions, menus, screen | `fundamentals-interactions-menus-screen` | its [first review](evidence/review-interactions-1.md) refused it; held uses and chests go with his hands, merged; now single presses, doors |
| Playing with friends | `fundamentals-playing-with-friends` | **pause**, merged; two pages played 3 to 11; [table](audit/together.md) |
| Missions 4 8 12 16, furniture | `missions-4-8-12-16-…` | **pause**, merged; [audit](audit/soldiers-and-bosses.md) |
| Missions 3 7 11 15 | `missions-3-7-11-15-…` | **pause**, merged |
| Missions 1 5 9 13 | `missions-1-5-9-13-…` | 9 merged: nobody sits on nothing; now its rows, lift and guard, then the car in the fallen wing of 1 |
| Missions 2 6 10 14, ways | `missions-2-6-10-14-…` | [ways](audit/ways.md) and the captain of 10 merged; now what the blind player found in 6 |

Done and merged: [test audit](audit/tests-changed.md), [reuse before our own](REUSE.md), [cutscenes and progression](audit/cutscenes-progression.md), [drawn-clip meter](audit/clip-meter.md), [what looks solid is solid](audit/furniture.md).

## Established
- Rapier moves every body in the simulation. Severe contacts in one whole game each of all 16 missions fell from 1,373 to 54, one bot, one seed ([counts](evidence/contact-2026-12-31.md)).
- **In the picture little of that arrived:** visible clips in the same 47 recordings went from 1,300 to 1,228. Mostly bodies, clothes, weapons.
- Cars roll on tyres; a crash reaches the driver; a boat's hull stops people; nobody walks through seated men's knees. Developer tested.

## Broken, shared
1. Limbs, clothes, weapons through things in the picture.
2. Hands: 153 uses with one press lack them; whoever is struck or shot down at a wall hangs in it.
3. The camera: gone for 0.7 s in a corner of 9 and among the weights of 6; dragged along in 10 and 12 he leaves the picture.
4. Contacts left: 2 (10), 9 (10), 7 (9).
5. Shoes that slide at a sprint, when he reverses and in 4; boots that slide into the standing pose (13).
6. On a line of 150 ms a car's slow push corrects him by up to 0.54 m, a blow at full speed by up to 1.6 m.
7. Driving: cars end a crash 15 to 34 cm in each other; he is out before the door opens; cavalry never falls.
8. Replays that end differently in browser and Node (7, 8, 16): repaired, not proved.

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Everything marked `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, three jobs of two workers, and two lanes for checks under 60 s (`KOM_QUICK=1`). Pictures: two pages work, eight may be open. Nobody holds more than two places or runs longer than twenty minutes at a time; whole runs are the lead's. Whoever ends a turn while something runs says so with `t3_background_wait`, or nobody wakes him.

## Next
1. Whole test run: 33 of 34 parts, 175 red, each with its helper or waiting. It missed 85 mission files and `tools/`; they run now.
2. Review of movement; then wake the paused teams, one for each that ends.
3. Count all 16 missions again, bodies and picture.
