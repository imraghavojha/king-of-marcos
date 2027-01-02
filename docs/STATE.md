# State

1 January 2027, 22:39. By the lead. **Order in force: [Alpha 1.1 on 2 January, 04:00](owner/2027-01-01.md)**, last part, with the timetable; freeze 00:15. Else [31 December](owner/2026-12-31.md).

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. On GitHub as `build`; nothing released yet. The owner's installed game is `213364adc`: our known-bad build.

**Owner's order:** the lead only coordinates, merges and reviews. [What waits](audit/waiting.md).

**Independently verified: almost nothing:** [matrix](VERIFICATION.md). Accepted with faults: pad menus, joining. All else looked at so far: refused.

## Who does what
| Part | Branch `t3/…` | State |
|---|---|---|
| Coordinating, merging, reviewing, whole test runs | the integrated one, lead | |
| Physics, driving, falling pieces, getting in and out | `physics-and-driving-…` | [refused a fourth time](evidence/codex/review-driving-4.md), [a fifth time](https://github.com/imraghavojha/king-of-marcos/blob/t3/independent-review-5-driving-getting-in/docs/evidence/review-driving-5.md) too; now the lens with vehicles |
| Movement, animation, clothes, weapons on bodies | `fundamentals-movement-and-animation` | [refused](evidence/codex/review-movement-1.md), [fights too](evidence/codex/review-fights-1.md); stopping, carrying, then the weapon in his hands |
| Bodies for what the stage draws | `whatever-the-stage-draws-…` | 8, 9 and the stadium of 4 merged; now 13, then one exchange of the city |
| Codex: week used up until 7 January 19:35; [finished](audit/codex-round.md) | merged | all 16 seen in part: `evidence/codex/seen-*`; [repairs](audit/codex-repair.md) of 2 3 4 5 7 8 11 13 14 15, Continue and the [mix](audit/sound-mix.md) |
| [Voices and score](audit/sound.md) into the game | own | 123 voices and the new score in (`built-5`), heard by nobody in the game; rests until 7 January |
| Picture of all 16; the packing | `picture-of-all-16-…`, `new-voices-…` | since 22:30 |
| Weak hardware (XPS laptop) | merged | [30 fps not reached](evidence/weak-picture.md) |
| Third look at the camera | `independent-review-of-camera-…` | [page](evidence/review-camera-3.md); waits for the candidate |
| Blind players | outside the repository | [Cora](evidence/blind-2.md) refused three missions. Dan pauses |
| Films and scripted sequences; camera, aiming | `fundamentals-camera-aiming-weapon-choice` | [films](audit/films.md) merged, 34 of 38 right by their maker; now the lens in crowds and in horses |
| Interactions, menus, screen | `fundamentals-interactions-menus-screen` | [refused once](evidence/review-interactions-1.md); horn, beam, costumes merged; now everything offered is pressed once |
| Playing with friends | `fundamentals-playing-with-friends` | [refused once](evidence/review-menus-1.md), its faults repaired and merged; now the path of a new player |
| Missions 4 8 12 16, furniture | `missions-4-8-12-16-…` | 12, 16 merged; now new reds of 8 and 16; [audit](audit/soldiers-and-bosses.md) |
| Missions 3 7 11 15 | `missions-3-7-11-15-…` | reds of 7, 15 repaired, not merged; then the [way forward](evidence/codex/review-way-1.md) in all 16: 20 of 40 views mislead |
| Missions 1 5 9 13 | `missions-1-5-9-13-…` | 1, 5, 9 merged; now 13 and the first hour of 1 |
| Missions 2 6 10 14, ways | `missions-2-6-10-14-…` | [ways](audit/ways.md), gates of 6 merged; now Ines and held people of 2 |

Done: [test audit](audit/tests-changed.md), [reuse](REUSE.md), [cutscenes](audit/cutscenes-progression.md), [clip meter](audit/clip-meter.md), [furniture](audit/furniture.md).

## Established
- Rapier moves every body. Severe contacts, one whole game each: from 1,373 to 100 on 1 January, without 9. ([counts](evidence/contact-2027-01-01.md)).
- **In the picture little arrived:** visible clips in the same 47 recordings: 1,300, now 1,228.
- Cars roll on tyres; a crash reaches the driver; a boat's hull stops people.

## Broken, shared
1. Limbs, clothes, weapons through things in the picture.
2. Hands: a few things still lack them (horn, plank, costume, ladders of 7 and 9). Falling at a wall, a limb goes up to 0.3 m into it.
3. The camera loses him in crowds, in a corner of 9, dragged along in 10 and 12, boarding the bus.
4. Contacts: Ines runs into a parked car (2).
5. Shoes still slide (1, 4, 13, 14: a third as long as before), at the ledge in 13 by up to 18 cm. Knees bend the wrong way as he gets up.
6. On a line of 150 ms a car's slow push corrects him by up to 0.54 m, a blow by up to 1.6 m.
7. Sound: shots and orders come through (measured, nobody has listened); some old voices still in.
8. Red: ten tests of 7, four of 8 (three new), four of 15, three of 5 (repaired, being tested), two of 2, one of 1, ten of 16 (two new: after the bench it never reaches the class).
9. Replays that end differently in browser and Node (7, 8, 16): repaired, not proved.

## Never tested
Whole games by somebody new. Real-time feel. Every `·` in the matrix.

## The Mac
`tools/heavy.sh`: three jobs, and two lanes for checks under 60 s (`KOM_QUICK=1`). Pictures: two pages at a time. Whole test files are the lead's.

## Next
1. Until 00:15: merge what is ready. Then the whole test run, all 16 games by the bot, a look by others.
2. 01:40: the commit of Alpha 1.1.
3. After it: every refused part again.
