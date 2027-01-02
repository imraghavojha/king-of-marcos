# State

1 January 2027, 21:05. Written by the lead, never a diary. Orders in force: [1 January](owner/2027-01-01.md). [31 December](owner/2026-12-31.md): every fundamental in all 16 missions first.

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. On GitHub as `build`; nothing released. The owner's installed game is `213364adc`: our known-bad build.

**Owner's order:** the lead only coordinates, merges and reviews. No new helper while a message is unread. [What waits](audit/waiting.md).

**Independently verified: almost nothing:** [matrix](VERIFICATION.md). Driving, camera, interactions, movement, fights, films, keyboard menus and signs: each refused. Pad menus and joining: accepted with faults.

## Who does what
| Part | Branch `t3/…` | State |
|---|---|---|
| Coordinating, merging, reviewing, whole test runs | the integrated one, lead | |
| Physics, driving, falling pieces, getting in and out | `physics-and-driving-…` | [refused a fourth time](evidence/codex/review-driving-4.md), repairs merged; fifth look runs |
| Movement, animation, clothes, weapons on bodies | `fundamentals-movement-and-animation` | [refused](evidence/codex/review-movement-1.md); [fights refused](evidence/codex/review-fights-1.md); now stopping, carrying, then the weapon in his hands |
| Bodies for what the stage draws | `whatever-the-stage-draws-…` | 8, 9 and the stadium of 4 merged; now 13, then one exchange of the city |
| Codex: week used up until 7 January 19:35; [finished](audit/codex-round.md) | merged | all 16 seen in part: `evidence/codex/seen-*`; [repairs](audit/codex-repair.md) of 2 3 4 5 7 8 11 13 14 15, Continue and the [mix](audit/sound-mix.md) |
| [Voices and score](audit/sound.md) into the game | own | 123 voices in (`built-4`), heard by nobody in the game; now the score |
| Weak hardware (XPS laptop) | merged | half the draws in crowds, [30 fps not reached](evidence/weak-picture.md) |
| Third look at the camera | `independent-review-of-camera-…` | [06 and 09 accepted, two plants refused](evidence/review-camera-3.md); now eight more missions |
| Blind players | outside the repository | [Cora](evidence/blind-2.md) finished three missions and refused them. Dan pauses |
| Films and scripted sequences; camera, aiming | `fundamentals-camera-aiming-weapon-choice` | now the [films](evidence/codex/review-scenes-1.md): 5 good, 11 to repair, 18 broken, 4 unseen; corner of 9, concourse of 6 open |
| Interactions, menus, screen | `fundamentals-interactions-menus-screen` | [refused once](evidence/review-interactions-1.md); held uses, single presses, doors merged; then a second look |
| Playing with friends | `fundamentals-playing-with-friends` | [menus refused](evidence/review-menus-1.md): Start is dead for keys during the film; being repaired |
| Missions 4 8 12 16, furniture | `missions-4-8-12-16-…` | now three tests of 8 that broke today, 12, 16; [audit](audit/soldiers-and-bosses.md) |
| Missions 3 7 11 15 | `missions-3-7-11-15-…` | reds of 7, 15 repaired, not merged; then the [way forward](evidence/codex/review-way-1.md) in all 16: 20 of 40 views mislead |
| Missions 1 5 9 13 | `missions-1-5-9-13-…` | two red of 9, a rider who jumps in 1 |
| Missions 2 6 10 14, ways | `missions-2-6-10-14-…` | [ways](audit/ways.md), gates of 6: ready, being joined with the interactions |

Done: [test audit](audit/tests-changed.md), [reuse](REUSE.md), [cutscenes](audit/cutscenes-progression.md), [clip meter](audit/clip-meter.md), [furniture](audit/furniture.md).

## Established
- Rapier moves every body in the simulation. Severe contacts, one whole game each: from 1,373 to 54; on 1 January 100, without 9; since then 1 has 0, 16 has 6. One bot, one seed ([counts](evidence/contact-2027-01-01.md)).
- **In the picture little arrived:** visible clips in the same 47 recordings: 1,300, now 1,228.
- Cars roll on tyres; a crash reaches the driver; a boat's hull stops people.

## Broken, shared
1. Limbs, clothes, weapons through things in the picture.
2. Hands: a few things still lack them (horn, plank, costume, ladders of 7 and 9). Falling at a wall, an arm or leg still goes up to 0.3 m into it.
3. The camera loses him for 0.7 s in a corner of 9 and among the weights of 6, and dragged along in 10 and 12.
4. Contacts: Ines runs into a parked car (2).
5. Shoes still slide (1, 4, 13, 14: a third as long as before), at the ledge in 13 by up to 18 cm. Knees that bend the wrong way as he gets up.
6. On a line of 150 ms a car's slow push corrects him by up to 0.54 m, a blow by up to 1.6 m.
7. Sound: shots and orders now come through (measured, nobody else has listened); old voices still in.
8. Red: ten tests of 7, four of 8 (three new today), four of 15, three of 5, two of 2, one of 1. Those of 5 have nobody yet.
9. Replays that end differently in browser and Node (7, 8, 16): repaired, not proved.

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Every `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, three jobs of two workers, and two lanes for checks under 60 s (`KOM_QUICK=1`). Pictures: two pages work at a time. Two places each, twenty minutes at most; whole runs are the lead's.

## Next
1. Merge ways, 7, 15, 11, movement, films; one whole test run on one commit.
2. Every refused part: repair, then another look by somebody else.
3. Count all 16 missions again, bodies and picture.
