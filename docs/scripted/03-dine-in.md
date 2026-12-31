# 03 Dine-in: what moves without physics

A list for the rebuild on the Rapier core. Nothing here has been rebuilt. Line numbers are those of the commit this file came with.

"Led" means: `walk()` or `stepTo()` moves the soldier by a fixed step in each tick. It keeps out of walls, but nothing pushes him and he pushes nothing.

## Seen by everybody, and worth rebuilding first

| What | Where | How it moves now |
|---|---|---|
| The sign falls through the roof | [sign.ts:24](../../content/missions/03-dine-in/sign.ts#L24), piece [sign.ts:41](../../content/missions/03-dine-in/sign.ts#L41) | Six keys of place and turn on a fixed clock. The table under it breaks by cue, not by the blow |
| Her van is pushed | [boy.ts:76](../../content/missions/03-dine-in/boy.ts#L76) | `v.position` is a straight line of 14 m, taken from the share of the work that is done. `v.speed = 0`. The van has no weight, and the prop behind it is put after it ([boy.ts:80](../../content/missions/03-dine-in/boy.ts#L80)) |
| Her van drives off | [hall.ts:265](../../content/missions/03-dine-in/hall.ts#L265) | A route of four points with `cruise` 9. She stops for whoever stands in front by `speed = 0` ([hall.ts:271](../../content/missions/03-dine-in/hall.ts#L271)), at once and without braking |
| The riders beside the car | [ride.ts:138](../../content/missions/03-dine-in/ride.ts#L138) and [ride.ts:175](../../content/missions/03-dine-in/ride.ts#L175) | Place written in each tick, 2.7 m beside the car, up to 5 m/s faster than it. Horse and car never touch. Round a lamp post he is shifted by 12 cm a tick |
| A lance or a hook hits the car | [ride.ts:193](../../content/missions/03-dine-in/ride.ts#L193) | Speed times 0.72 and 15 off its health. No push to the side |
| A rider falls in the narrow place | [ride.ts:160](../../content/missions/03-dine-in/ride.ts#L160) | `wound` with 999 and a fixed throw |
| The belt of the car wash | [ride.ts:31](../../content/missions/03-dine-in/ride.ts#L31), piece [ride.ts:42](../../content/missions/03-dine-in/ride.ts#L42) | The car stands on a piece with keys, 52 s, and rolls out of the far end on it as well |
| The seats in the wash | [ride.ts:50](../../content/missions/03-dine-in/ride.ts#L50) | A `squeeze` line of four points on the belt. Whoever was in the car is on the line |
| Out of the car in the wash | [ride.ts:317](../../content/missions/03-dine-in/ride.ts#L317) | Position written to the nearest free place beside the door, with the picture of `brought` |

## People and soldiers who are led

| Who | Where |
|---|---|
| `walk()` itself, used by everything below | [ride.ts:85](../../content/missions/03-dine-in/ride.ts#L85) |
| The marshal who goes ahead round the house, and the one who steps in front of the door | [hall.ts:94](../../content/missions/03-dine-in/hall.ts#L94), [hall.ts:90](../../content/missions/03-dine-in/hall.ts#L90) |
| The guests who are dazed after the sign stand still by force | [hall.ts:140](../../content/missions/03-dine-in/hall.ts#L140) |
| The cook from the back door to her van, on her own path (`errands`, 4.3 m/s) | [hall.ts:201](../../content/missions/03-dine-in/hall.ts#L201) |
| The boy to the table, to the cooler and to the van (`errands`), and the man who brings him in | [boy.ts:42](../../content/missions/03-dine-in/boy.ts#L42), [boy.ts:53](../../content/missions/03-dine-in/boy.ts#L53), [boy.ts:60](../../content/missions/03-dine-in/boy.ts#L60) |
| The party with lanterns in the dark hall | [keys.ts:163](../../content/missions/03-dine-in/keys.ts#L163) |
| Everybody who runs out of the hall when it goes dark | [keys.ts:216](../../content/missions/03-dine-in/keys.ts#L216) |
| The camp that runs to the front of the house | [lane.ts:95](../../content/missions/03-dine-in/lane.ts#L95) |
| Whoever stands in somebody else is shifted by 12 cm | [lane.ts:65](../../content/missions/03-dine-in/lane.ts#L65) |
| The crowd after the light, in a circle of 4 m | [ride.ts:219](../../content/missions/03-dine-in/ride.ts#L219) |
| The riders who turn back past the dark car, and two pilgrims | [ride.ts:270](../../content/missions/03-dine-in/ride.ts#L270), [ride.ts:273](../../content/missions/03-dine-in/ride.ts#L273) |
| The men before the wash, behind it and in the foam | [ride.ts:347](../../content/missions/03-dine-in/ride.ts#L347), [ride.ts:351](../../content/missions/03-dine-in/ride.ts#L351), [ride.ts:362](../../content/missions/03-dine-in/ride.ts#L362) |
| The two who search with a lamp, on horseback and on foot | [ride.ts:544](../../content/missions/03-dine-in/ride.ts#L544), [ride.ts:487](../../content/missions/03-dine-in/ride.ts#L487) |
| The warden between the fires, and the man with the moths | [fires.ts:52](../../content/missions/03-dine-in/fires.ts#L52), [moths.ts:43](../../content/missions/03-dine-in/moths.ts#L43) |
| His guards are pushed out of the Quartermaster's way, 6 cm a tick | [boss.ts:123](../../content/missions/03-dine-in/boss.ts#L123) |
| Carriers in the kitchen make way, and one is led out | [kitchen.ts:125](../../content/missions/03-dine-in/kitchen.ts#L125), [kitchen.ts:217](../../content/missions/03-dine-in/kitchen.ts#L217) |
| The people of the small scenes of life | [life.ts:98](../../content/missions/03-dine-in/life.ts#L98), a resident by hand: [life.ts:84](../../content/missions/03-dine-in/life.ts#L84) |

## Put somewhere, or on a fixed line

| What | Where |
|---|---|
| A player is put beside the bench or outside (`bring`), seen as a blink | [table.ts:253](../../content/missions/03-dine-in/table.ts#L253) |
| Whoever stayed behind is put into the car | [ride.ts:298](../../content/missions/03-dine-in/ride.ts#L298) |
| The long benches: `squeeze` lines, 1.35 m/s | [sign.ts:57](../../content/missions/03-dine-in/sign.ts#L57) |
| The gap under the fallen sign: `squeeze`, 1.2 m/s | [sign.ts:37](../../content/missions/03-dine-in/sign.ts#L37) |
| Out of the saddle and into it again: 1 s, a curve | [ride.ts:450](../../content/missions/03-dine-in/ride.ts#L450) |
| His horse becomes a vehicle and a soldier again. In between the vehicle is put 900 m under the ground | [ride.ts:474](../../content/missions/03-dine-in/ride.ts#L474) |
| The cook and the boy vanish at the van; the stage draws them running to the door and sitting | [hall.ts:251](../../content/missions/03-dine-in/hall.ts#L251), [src/client/stage/missions/03.ts:588](../../src/client/stage/missions/03.ts#L588) |
| The car runs out of power: speed times 0.965 a tick, and 0 below 0.6 | [ride.ts:259](../../content/missions/03-dine-in/ride.ts#L259) |
| The car is held to at most 11 m/s | [ride.ts:395](../../content/missions/03-dine-in/ride.ts#L395) |
| The plug lies 2.7 m behind the car, written in each tick | [ride.ts:263](../../content/missions/03-dine-in/ride.ts#L263) |
| The torch of the man with the moths, the cart of the man with the slips | [moths.ts:44](../../content/missions/03-dine-in/moths.ts#L44), [life.ts:419](../../content/missions/03-dine-in/life.ts#L419) |

## Only in the picture (`src/client/stage/missions/03.ts`)

The topper that two riders carry off, the two lamps that come round the corner, the bowls on the trays and what is spilt, the brushes, the foam and the water of the wash: all computed from the seconds since a cue, with no body behind them.
