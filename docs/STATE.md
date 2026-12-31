# State

31 December 2026, 06:20. Written by the lead, kept current, never a diary. Orders in force: [31 December](owner/2026-12-31.md): every fundamental in all 16 missions, checked by others than its makers; no creative redesign before that.

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed, nothing released. The owner's installed game is `213364adc`, broken in its fundamentals: our known-bad build.

**Now first:** the shared systems, and the test of the testers. Nothing is independently verified yet: [matrix](VERIFICATION.md).

## Who does what
| Part | Branch `t3/…` | State |
|---|---|---|
| Physics, driving, falling pieces; merging | the integrated one, lead | [audit](audit/physics-driving.md). Vehicles on film: suburban and sedan still to do |
| Movement, animation, clothes, weapons on bodies | `fundamentals-movement-and-animation` | merged `f19b6176c`. Next: blows nobody can read, the pool of 1, feet in floors |
| Camera, aiming, selection | `fundamentals-camera-aiming-weapon-choice` | merged `0ca58d06d`; [audit](audit/camera-aiming.md). No new special cases before experiment C |
| Interactions, menus, screen | `fundamentals-interactions-menus-screen` | merged `96b4b0ea5`, playing missions 5 to 16 |
| What looks solid is solid | `furniture-what-looks-solid-is-solid` | merged `ef2e4b5ee`; [audit](audit/furniture.md). Now: is every place the game sends him to free and reachable? |
| Playing with friends | `fundamentals-playing-with-friends` | merged `31c74cf70`; a tool for several real clients |
| Missions 1 5 9 13 | `missions-1-5-9-13-…` | merged `c54ede597`; playing with keys |
| Missions 4 8 12 16 | `missions-4-8-12-16-…` | merged `f938ad003`; [audit](audit/soldiers-and-bosses.md); playing with keys |
| Missions 2 6 10 14; how soldiers and frightened people find their way, in all 16 | `missions-2-6-10-14-…` | merged `371fab071`; playing with keys |
| Missions 3 7 11 15 | `missions-3-7-11-15-…` | nothing merged yet. 3 and 11 were written for the old cars; the 44 loose horses of 15 are only drawn |
| Reuse before our own: A walking and vehicles, B animation, C camera and interactions | `reuse-a-…`, `-b-…`, `-c-…` | trying them in the game since 05:35; [rule and results](REUSE.md). Until then no new substantial system in these five |
| Were tests made easier? 161 older ones were changed | `were-tests-made-easier-…` | since 05:50; result: `docs/audit/tests-changed.md` |
| Blind players Anna and Boris | none, outside the repository | playing the unmarked known-bad build |

Done and merged: [cutscenes and progression](audit/cutscenes-progression.md), [drawn-clip meter](audit/clip-meter.md).

## Established
- Rapier moves every body in the simulation. Severe contacts in whole games fell from about 1,100 to 73 ([counts](evidence/contact-2026-12-30.md), build of 30 December, not counted again since).
- **In the picture little of that arrived:** in the same 47 recordings visible clips went from 1,300 to 1,228. Most come from poses, clothes and weapons, which the simulation does not know. The meter misses some.
- Every car rolls on tyres; people walk to a door; a crash is paid once. Developer tested.

## Broken, shared
1. Limbs, clothes and weapons through things in the picture.
2. The camera in hulls, reeds, trunks, furniture and parked cars; off the player in a crowd.
3. Contacts left in the count: 7 (18), 16 (12, eight of them false), 2, 9.
4. Shoes that slide at a sprint and when he reverses (1 m/s).
5. On a line of 150 ms the walk to a car door begins with a correction of up to 0.35 m.
6. Replays that end differently in browser and Node (7, 8, 16): repaired in `01c174b0d`, not proved with new recordings. A bot with its own path search still does not match.

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Two or more real clients. Everything marked `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, two jobs of two workers, and two lanes for checks under 60 s (`KOM_QUICK=1`). Pictures: two pages work, eight may be open; twelve once stopped the Mac. One page each. The processor is the limit (load 20 on ten cores): no more agents that compute. Waiting itself cost four cores until `72a5e1c2b`: whoever has an older `heavy.sh` takes the new one. Only the lead changes the numbers. 35 GB of disk are free, 30 must stay.

## Next
1. Judge the blind round: found, met but missed, never met, false alarms. Then fresh players for 6, 9, 10, 13 to 16.
2. The tests of the merged build green or explained.
3. Count all 16 missions again, seed 2 and four players, bodies and picture, with `heave/crushed`, `sim/buried`, `sim/wedged`.
4. First independent reviews of the merged build: driving, movement, camera.
