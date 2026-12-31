# 07 High Water: what moves without physics

A list for the rebuild on the Rapier core. Nothing here has been rebuilt. Line numbers are those of the commit this file came with.

## The dam, the wave and the bridge

| What | Where | How it moves now |
|---|---|---|
| The front of the wave | [dam.ts:144](../../content/missions/07-high-water/dam.ts#L144) | One number, `wave/s`, metres down the bed. Its speed follows the last runner, so it waits for him and then catches him |
| Whoever it reaches | [moment.ts:189](../../content/missions/07-high-water/moment.ts#L189) | A `sweep` line, [course.ts:157](../../content/missions/07-high-water/course.ts#L157): a fixed way down the bed at a fixed speed. The player is on a rail until the bridge |
| Out of the pool | [moment.ts:217](../../content/missions/07-high-water/moment.ts#L217), line [course.ts:158](../../content/missions/07-high-water/course.ts#L158) | The same, 5 m/s. Also when the last length goes under: [moment.ts:121](../../content/missions/07-high-water/moment.ts#L121) |
| The 300 in the water | [dam.ts:203](../../content/missions/07-high-water/dam.ts#L203) | Place, height and turn written in each tick from the front of the wave, with sines for the bobbing. Bodies lie at the height of the skin of the wave |
| The mast of the war wagon | [course.ts:34](../../content/missions/07-high-water/course.ts#L34) | Keys on a clock |
| The four lengths of the timber bridge | [course.ts:56](../../content/missions/07-high-water/course.ts#L56) | Keys on a clock. The one that floats goes round to the ramp in the same way each time |
| The ramp's edge and the ranger's hand | [course.ts:161](../../content/missions/07-high-water/course.ts#L161) | An `edge` with a fixed reach. He is taken back over the planks by hand: [moment.ts:113](../../content/missions/07-high-water/moment.ts#L113) |

## The bus on its chain

| What | Where | How |
|---|---|---|
| The chain is tight | [pins.ts:118](../../content/missions/07-high-water/pins.ts#L118) | The bus is put back onto a circle round the brace, and its speed is turned round |
| The brace comes out | [pins.ts:109](../../content/missions/07-high-water/pins.ts#L109) | From 2.4 m/s it is simply gone, and the bus keeps 55 % of its speed. The beam is not dragged by a body |

## The men in the bed

| Who | Where |
|---|---|
| The 300 in their files: lanes, steps and heights by hand | [lanes.ts:188](../../content/missions/07-high-water/lanes.ts#L188), the body as a whole [bed.ts:173](../../content/missions/07-high-water/bed.ts#L173) |
| The head of them is put somewhere when an act begins late | [bed.ts:138](../../content/missions/07-high-water/bed.ts#L138) |
| Whoever climbs out of the bed is put onto the bank | [bed.ts:304](../../content/missions/07-high-water/bed.ts#L304) |
| A player between the files is pushed aside | [bed.ts:373](../../content/missions/07-high-water/bed.ts#L373) |
| Two in one place are put apart | [dam.ts:231](../../content/missions/07-high-water/dam.ts#L231), [dam.ts:272](../../content/missions/07-high-water/dam.ts#L272), [room.ts:26](../../content/missions/07-high-water/room.ts#L26) |
| Those on the crown are held at its height | [crown.ts:38](../../content/missions/07-high-water/crown.ts#L38) |
| The people of the small scenes | [life.ts:337](../../content/missions/07-high-water/life.ts#L337), residents [life.ts:360](../../content/missions/07-high-water/life.ts#L360) |

## On the lake

| What | Where | How |
|---|---|---|
| The door with the man who fishes | [lakeside.ts:45](../../content/missions/07-high-water/lakeside.ts#L45) | A piece with keys: a fixed way through the park. It turns on the spot while somebody swims beside it: [lake.ts:314](../../content/missions/07-high-water/lake.ts#L314) |
| Whoever stands on the door slides when it leans | [tide.ts:186](../../content/missions/07-high-water/tide.ts#L186) and [tide.ts:59](../../content/missions/07-high-water/tide.ts#L59) | Written |
| The hands and the swimmers at the door | [tide.ts:85](../../content/missions/07-high-water/tide.ts#L85) | `put` in each tick |
| The bus that drifts | [lake.ts:431](../../content/missions/07-high-water/lake.ts#L431) | A fixed way (`busWay`), 1.7 m/s, later 9. `roll` is a sine. It pushes nothing |
| The boat beside the bus | [lake.ts:421](../../content/missions/07-high-water/lake.ts#L421) and [lake.ts:427](../../content/missions/07-high-water/lake.ts#L427) | Pulled alongside by hand, half a metre a second, players with it |
| The boat against the bus, a pontoon or the covered stage | [drift.ts:221](../../content/missions/07-high-water/drift.ts#L221), [lake.ts:352](../../content/missions/07-high-water/lake.ts#L352) | Pushed out of the other shape, speed times a factor. Rebound: [drift.ts:234](../../content/missions/07-high-water/drift.ts#L234) |
| The boat is pushed off the grass and round | [lake.ts:337](../../content/missions/07-high-water/lake.ts#L337) | Written, when nobody is in her |
| Whoever stands on the roof of the bus | [drift.ts:95](../../content/missions/07-high-water/drift.ts#L95) | Carried by hand |
| Everybody who is taken aboard, on the deck or ashore | [lake.ts:144](../../content/missions/07-high-water/lake.ts#L144), [lake.ts:160](../../content/missions/07-high-water/lake.ts#L160), [lake.ts:170](../../content/missions/07-high-water/lake.ts#L170) | A hop of 0.5 to 2.4 s on a straight line with a rise, then a fixed seat |
| The horse in the water and on the rope | [lake.ts:288](../../content/missions/07-high-water/lake.ts#L288) | Follows the boat at 5.2 m. The rope has no force, but the boat is held to 4.4 m/s: [lake.ts:286](../../content/missions/07-high-water/lake.ts#L286) |
| Those who swim by themselves | [lake.ts:443](../../content/missions/07-high-water/lake.ts#L443) | Straight line, sine for the strokes |
| The men on the timber bridge, and their leap onto the bus | [lake.ts:501](../../content/missions/07-high-water/lake.ts#L501), [lake.ts:517](../../content/missions/07-high-water/lake.ts#L517) | Held to their metre of plank. The leap is a blend towards the roof |
| Those who hang on trees and lamps | [marooned.ts:78](../../content/missions/07-high-water/marooned.ts#L78), [marooned.ts:107](../../content/missions/07-high-water/marooned.ts#L107) | Held in place. One change of post while nobody is within 62 m |
| Players at a late start of these acts | [lake.ts:102](../../content/missions/07-high-water/lake.ts#L102) | Put onto the boat or the bank |

## Only in the picture (`src/client/stage/missions/07.ts`)

The chain and the ropes are curves between two points. The wave, its crest and its foam are drawn from the number above.
