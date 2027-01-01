# State

1 January 2027, 16:15. Written by the lead, never a diary. Orders in force: [1 January](owner/2027-01-01.md): Codex as reviewers, new score and voices, weak hardware. [31 December](owner/2026-12-31.md): every fundamental in all 16 missions; no creative redesign before that.

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed or released. The owner's installed game is `213364adc`, broken in its fundamentals: our known-bad build.

**Owner's order:** the lead only coordinates, merges and reviews. No new helper while a message is unread. Only as many as the Mac can test; [what waits for paused teams](audit/waiting.md). Until 19:00 more, for the Codex round.

**Independently verified: almost nothing:** [matrix](VERIFICATION.md). Driving, camera and interactions were each refused by a reviewer of their own.

## Who does what
| Part | Branch `t3/…` | State |
|---|---|---|
| Coordinating, merging, reviewing, whole test runs | the integrated one, lead | |
| Physics, driving, falling pieces, getting in and out | `physics-and-driving-…` | [refused a third time](evidence/review-driving-3.md), repaired; fourth look runs |
| Movement, animation, clothes, weapons on bodies | `fundamentals-movement-and-animation` | merged up to the shoes; now getting up, climbing crouched; first look runs |
| Bodies for what the stage draws: 956 things had none, now 573, mostly small or soft | `whatever-the-stage-draws-…` | merged; of 2,448 parts of buildings those of 9 and 8 too; now 04, 13, then one exchange |
| Codex, until 19:00: [score and voices](audit/sound.md) 12; [reviewers](audit/codex-round.md) who watch and hear 10, who read the logic 8; a tool for films with sound | own branches | findings go to `evidence/codex`, then to the teams |
| Weak hardware (XPS laptop), two on Codex | there | starting |
| Third look at the camera | `independent-review-of-camera-…` | works; [second](evidence/review-camera-2.md) refused it |
| Blind players | outside the repository | [Cora](evidence/blind-2.md) finished three missions and refused them. Dan pauses |
| Camera, aiming, selection | `fundamentals-camera-aiming-weapon-choice` | **pause**, merged; corner of 9 and concourse of 6 open; [audit](audit/camera-aiming.md) |
| Interactions, menus, screen | `fundamentals-interactions-menus-screen` | its [first review](evidence/review-interactions-1.md) refused it; held uses and chests go with his hands, merged; now single presses, doors |
| Playing with friends | `fundamentals-playing-with-friends` | **pause**, merged; two pages played 3 to 11; [table](audit/together.md) |
| Missions 4 8 12 16, furniture | `missions-4-8-12-16-…` | the breach of 16, road and ramp of 4 merged; now 12; [audit](audit/soldiers-and-bosses.md) |
| Missions 3 7 11 15 | `missions-3-7-11-15-…` | **pause**, merged |
| Missions 1 5 9 13 | `missions-1-5-9-13-…` | merged; now two red of 9, a rider who jumps in 1 |
| Missions 2 6 10 14, ways | `missions-2-6-10-14-…` | [ways](audit/ways.md) merged; now what the blind player found in 6 |

Done and merged: [test audit](audit/tests-changed.md), [reuse before our own](REUSE.md), [cutscenes and progression](audit/cutscenes-progression.md), [drawn-clip meter](audit/clip-meter.md), [what looks solid is solid](audit/furniture.md).

## Established
- Rapier moves every body in the simulation. Severe contacts in one whole game each of all 16 missions fell from 1,373 to 54; on 1 January 100, without 9; since then 1 has 0 and 16 has 6. One bot, one seed ([counts](evidence/contact-2027-01-01.md)).
- **In the picture little arrived:** visible clips in the same 47 recordings went from 1,300 to 1,228. 
- Cars roll on tyres; a crash reaches the driver; a boat's hull stops people; nobody walks through seated men's knees. Developer tested.

## Broken, shared
1. Limbs, clothes, weapons through things in the picture.
2. Hands: 153 uses with one press lack them. Falling at a wall, an arm or leg still goes up to 0.3 m into it.
3. The camera loses him for 0.7 s in a corner of 9 and among the weights of 6, and dragged along in 10 and 12.
4. Contacts: Ines runs into a parked car (2).
5. Shoes still slide (1, 4, 13, 14: a third as long as before), at the ledge in 13 by up to 18 cm. Knees that bend the wrong way as he gets up.
6. On a line of 150 ms a car's slow push corrects him by up to 0.54 m, a blow at full speed by up to 1.6 m.
7. Driving: an enemy rider at a charge does not throw a standing horse.
8. Replays that end differently in browser and Node (7, 8, 16): repaired, not proved.

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Everything marked `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, three jobs of two workers, and two lanes for checks under 60 s (`KOM_QUICK=1`). Pictures: three pages work until 19:00, then two. Nobody holds more than two places or runs longer than twenty minutes at a time; whole runs are the lead's. Whoever ends a turn while something runs says so with `t3_background_wait`, or nobody wakes him.

## Next
1. Merge ways (42 commits) and interactions; then one whole test run on one commit, by lists of names.
2. Reviews: findings of the Codex round to the teams; a paused team wakes for each.
3. Count all 16 missions again, bodies and picture.
