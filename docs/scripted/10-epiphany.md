# Mission 10: what moves without physics

A list for part 2. Nothing here has been rebuilt yet. "Placed" means that a position is written directly, whatever stands there. "Course" is the shared system of moving pieces with keys over time (`src/shared/course.ts`). Files without a folder are in `content/missions/10-epiphany/`.

## The mast, the dome, the ring

| What one sees | Where | How |
|---|---|---|
| The burning stone flies in and strikes the mast | `moment.ts` `arc`, `stone` (~100-115) | A course piece on a parabola of keys, 2.2 s |
| The mast falls across the street, bends, strikes the dome, sinks in three jerks | `mast.ts` (`tip`, `bends`, `SLAM`, `SINKS`, `pieces`) | Six lengths of 10 m on one bending line, keys only. No mass, no hinge |
| Its lengths tear off one after another behind whoever runs | `mast.ts` `torn` | Keys at fixed times and by where the last player is (`moment.ts` ~455-475) |
| The platform tips under them | `moment.ts` `deck` (~37) | Keys |
| The star goes with the tip, through the wall and stands on the planks | `moment.ts` `star`, `last` (~72-98) | Keys; a second star takes over for the way down |
| The planks, the iron ring, the chain come down through the hall | `ring.ts` `planks`, `drop` | Keys, started by a shot at the knot or by themselves |
| Lamps, coping stones, puffs of dust along the mast | `src/client/stage/missions/10.ts` `shed` (~89), `flies` (~82) | Drawn only |

## Players in it

| What one sees | Where | How |
|---|---|---|
| Whoever stands on the mast is taken along into the dome | `mast.ts` ~198-207 (`sweep` lines `in`, `back`, `on0`-`on3`), `moment.ts` ~401, ~425, ~463 | Carried along points at 5 to 8.5 m/s |
| Whoever is not there is fetched | `moment.ts` `haul` (~140), ~431, ~512 | Placed, with closed eyes |
| Thrown onto hands and knees at the blow and at the landing | `moment.ts` `throws` (~444), ~494-501 | Floored for a fixed number of ticks with a fixed push |
| Nobody walks off the open end of the planks | `moment.ts` ~517-524 | Placed back at the edge |
| Whoever walks at the front edge of the roof is put back a little | `moment.ts` ~360-368 | Up to 35 cm |
| Whoever stands under the ring | `ring.ts` `aside` (~72) | Placed beside it |
| Whoever walks up to the stage in the first act | `market.ts` `rail` (~137) | 14 cm a tick, away from it |
| Whoever walks out of town for 20 s | `houses.ts` `stray` (~115) | Placed at the start |
| The beam carries people back into the room | `stairs.ts` ~132-140 | Pushed: x and z written |

## People

| What one sees | Where | How |
|---|---|---|
| Okafor runs from the stage to her window, and back at the end | `trial.ts` `go` (~34) with `FLIGHT`, `RETURN` | Placed along a measured way at 4.6 m/s. Walls and people are not asked |
| She is dragged towards the door | `trial.ts` ~138, `drag` (~223) | Placed, 1 to 5 cm a tick; the guards beside her step likewise |
| The five who were freed climb her stairs | `list.ts` `homewards` (~77) | `go` |
| One of them pushes the generator | `list.ts` `drag` (~335-365) | Placed step by step, with walls asked |
| The ten walk out through the hall | `court.ts` `out` (~128), `toSnow` | Errands, one after another |
| Everybody in a small scene walks to his place | `cast.ts` `tread`, `towards` (~40-80) | x and z written every tick; walls, edges and people are asked first |
| 280 people run out of the Square | `crowd.ts` ~125-350 | A flow of its own on a grid of cells, x/y/z written; no contact but "is the cell full" |
| Those who come back at the end | `crowd.ts` `comeBack` | Placed where nobody looks, then walk |
| The judge: walks, strikes, kneels, is hit by the ring | `captain.ts` ~60-80, ~148, ~185, ~236; `ring.ts` ~122 | Only this file moves him; men in his way are pushed 9 cm; once placed under the dome if nobody sees him |
| Riders ride home | `court.ts` `riders` (~66) | 20 cm a tick, walls not asked |
| Men step apart in the hall | `court.ts` `calm` (~47) | 15 cm steps |

## Things

| What one sees | Where | How |
|---|---|---|
| The generator is dragged | `list.ts` `drag`, `src/sim/drag.ts` (shared) | The prop follows the hands; pushed at 0.6 m/s along `TRACK`; not a body |
| The front door is pushed shut and wedged | `door.ts` `leaf`, `swing` | A course piece with a hinge, five shoves by time |
| The awning comes down | `10.ts` ~193, `heroSets` | Drawn by the age of a signal, then the set is swapped. The guards under it kneel |
| The parapet stone on one rope | `10.ts` `lesson` (~200) | Drawn; the damage is a blast at a point |
| The beam on four shoulders | `stairs.ts` ~116-132 | The prop is placed between the four |
| The ram behind the wall | `houses.ts` `ram`, `10.ts` ~227 | Only blows on a clock; the wall itself is real debris, the men behind it are spawned |
