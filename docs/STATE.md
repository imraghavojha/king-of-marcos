# State

31 December 2026, 07:00. Written by the lead, kept current, never a diary. Orders in force: [31 December](owner/2026-12-31.md): every fundamental in all 16 missions, checked by others than its makers; no creative redesign before that.

**Integrated:** branch `t3/port-physics-improve-gameplay`, from `build`. Nothing pushed, nothing released. The owner's installed game is `213364adc`, broken in its fundamentals: our known-bad build.

**Now first:** the shared systems, the merged build green, and the judgement of the first blind round. Nothing is independently verified yet: [matrix](VERIFICATION.md).

**Fewer hands since 06:45.** The Codex account (Astra, Sol) is out of quota until 5 January. Its jobs go on with Opus 5.6 in the same threads and branches. The first Claude account is out until 09:10 today; its five jobs wait for that.

## Who does what
| Part | Branch `t3/…` | State |
|---|---|---|
| Physics, driving, falling pieces, getting in and out; merging | the integrated one, lead | [audit](audit/physics-driving.md) |
| Movement, animation, clothes, weapons on bodies | `fundamentals-movement-and-animation` | merged `648fce559`; three tests of legs and balance red. Waits for 09:10 |
| Camera, aiming, selection | `fundamentals-camera-aiming-weapon-choice` | merged `c63511da6`; [audit](audit/camera-aiming.md); waits for 09:10 |
| Interactions, menus, screen | `fundamentals-interactions-menus-screen` | merged `f8fceaaa2`, playing missions 5 to 16 |
| What looks solid is solid | `furniture-what-looks-solid-is-solid` | done but for the merge: goes in with missions 4 8 12 16.  34 goals lie in something, sent to the missions' teams |
| Playing with friends | `fundamentals-playing-with-friends` | merged `b0bd86519`. Open: a guest who comes late misses the film; 0.54 m correction when a car pushes him; missions 3 to 16 with two clients. Nobody on it now |
| Missions 1 5 9 13 | `missions-1-5-9-13-…` | merged `b385cd6d0`; next: the yard of mission 1, where both blind players went down. Waits for 09:10 |
| Missions 4 8 12 16 | `missions-4-8-12-16-…` | merged `752d5761f`; [audit](audit/soldiers-and-bosses.md); working |
| Missions 2 6 10 14; ways of soldiers and frightened people in all 16 | `missions-2-6-10-14-…` | merged `371fab071`, newer work not tested yet. Waits for 09:10 |
| Missions 3 7 11 15 | `missions-3-7-11-15-…` | 49 commits read, merge when its tests are through |
| Reuse before our own | `reuse-…` | walking, vehicles, animation, camera, interactions [tried and decided](REUSE.md); finding the way is being tried |
| Were tests made easier? 161 older ones were changed | `were-tests-made-easier-…` | waits for 09:10; result: `docs/audit/tests-changed.md` |
| Blind players Anna and Boris | none, outside the repository | stopped with the Codex account: missions 1, 2 (begun), 4 of the known-bad build. Reports not yet compared with the sealed list |

Done and merged: [cutscenes and progression](audit/cutscenes-progression.md), [drawn-clip meter](audit/clip-meter.md).

## Established
- Rapier moves every body in the simulation. Severe contacts in whole games fell from about 1,100 to 73 ([counts](evidence/contact-2026-12-30.md), build of 30 December, not counted again since).
- **In the picture little of that arrived:** in the same 47 recordings visible clips went from 1,300 to 1,228. Most come from poses, clothes and weapons, which the simulation does not know.
- Every car rolls on tyres and stands on slopes; people walk to a door and get out beside it; a crash is paid once. Developer tested.

## Broken, shared
1. Limbs, clothes and weapons through things in the picture.
2. The camera in hulls, reeds, trunks, furniture and parked cars; off the player in a crowd; two jumps of a metre at the bedroom door of mission 1.
3. Contacts left in the count: 7 (18), 16 (12, eight of them false), 2, 9. Horses hang under the stands of mission 4 after their riders are sent home.
4. Shoes that slide at a sprint and when he reverses (1 m/s); boots that slide into the standing pose (13).
5. On a line of 150 ms the walk to a car door begins with a correction of up to 0.35 m.
6. Replays that end differently in browser and Node (7, 8, 16): repaired in `01c174b0d`, not proved with new recordings.
7. A held key goes on to the neighbour when its object vanishes.

## Never tested
Whole games by anybody who does not know the way. Real-time feel. Two or more real clients. Everything marked `·` in the matrix.

## The Mac
Tests: `tools/heavy.sh`, two jobs of two workers, and two lanes for checks under 60 s (`KOM_QUICK=1`). Pictures: two pages work, eight may be open; twelve once stopped the Mac. The processor is the limit: no more agents that compute. Only the lead changes the numbers. 33 GB of disk are free, 30 must stay.

## Next
1. The tests of the merged build green or explained; then 3 7 11 15, the furniture and 2 6 10 14 merged, one after the other.
2. Judge the blind round: found, met but missed, never met, false alarms. Then fresh players, now Opus, first on the same known-bad build, then on ours.
3. Count all 16 missions again, seed 2 and four players, bodies and picture.
4. First independent reviews of the merged build: driving, movement, camera.
