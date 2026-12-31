# Physics, driving, getting in and out

By the lead until 31 December, 11:45, since then by the one helper for physics and driving: **developer tested. The first [independent review](../evidence/review-driving-1.md) of 37c4b1f2c refused it on 31 December;** what was repaired since stands under "Refused". **The [second](../evidence/review-driving-2.md) refused `463728cca` too;** its points 1 to 5 are repaired since and wait for the third. Last change 31 December, 15:00. Rules of contact: [CONTACT.md](../CONTACT.md). Numbers of the cars: [CAR.md](../../src/shared/CAR.md).

## What was wrong and what was changed

| What one saw | Cause | Now | Check that was red before |
|---|---|---|---|
| Soldiers, companions, horses and people of the stage in walls, vehicles and each other, jumps of metres | Each had its own collision rule or none | Rapier moves every body in the simulation; one place has the last word (`src/sim/authority.ts`) | `tests/contact`, counts in [evidence](../evidence/contact-2026-12-30.md) |
| Soldiers leapt 2 to 13 m beside the war wagon and the bus of mission 7 (found by the team of 3 7 11 15) | In the middle of a tick, for somebody without room to stand, the engine made a step of no time; whatever they touched gave them its rounding, or its whole way, divided by that | Room is looked for before anybody has a speed (`0b8499bf0`) | `tests/physics/bodies.test.ts`: 4.78 and 13.33 m before, under 0.3 now |
| A slab came down on soldiers and went through them; seconds later they stood 5 to 11 m away (2 and 6, found by the team of 2 6 10 14) | Falling pieces struck only players; whoever was stuck was put at the nearest free place, however far | It kills who is under it (`src/sim/falls-on.ts`). In sight nobody is put more than 0.6 m away (`src/sim/army.ts`) | `tests/sim/falls-on.test.ts`: 12 ticks inside, and 3.33 and 5.33 m before |
| Things between 0.42 and 0.9 m were neither step nor wall | Two heights that did not meet | One height for a step, everything above is a wall | `tests/physics/space.test.ts` |
| Cars turned on the spot, stopped dead, flew | They were boxes with a speed | Tyres, springs, weight on every car (`src/shared/car.ts`) | `tests/sim/driving/*` |
| A crash hurt several times, or somebody left it faster than he came | Paid per contact and per tick | Paid once for the whole of it | `src/client/vehicles/crash.test.ts` |
| From the water or the shore he rose through the bottom of the boat to its helm | A boat had no door, so there was no way to it | He goes to its side and over it with his hands (`overSide()` in `src/shared/boards.ts`) | `tests/sim/driving/boat-side.test.ts` |
| He was beamed into the seat | There was no way to the door | He walks to the door he uses, that door opens, he climbs in; the bus by its steps, the horse by the stirrup | `tests/sim/boards.test.ts`, `players/boarding.test.ts` |
| A car with two wheels up a ramp stopped dead from 60 km/h and was badly damaged | It leaned one way on its tyres and the other way in the engine | One way for tyres, engine and picture (`spun()` in `src/physics/driver.ts`) | `tests/sim/driving/driving.test.ts` |
| Two cars stood up to half a metre in each other for as long as five ticks after a crash against a wall | Whoever was hit gives way in its own turn, and with a wall behind it hardly at all; the other one had already driven into the place it was to leave. And one that is met stood upright in the engine, not with its lean | It stops at the other as that one stands, but for what that one really has room to go; the one that is met leans (`part()` and `leans()` in `src/physics/driver.ts`) | `tests/sim/driving/mended.test.ts`. 36 crashes, four kinds, nine places: deeper than 6 cm for more than one tick in 20 before, 2 now (a pickup, four ticks) |
| Parked on a steep road a bus slid seven metres or fell on its side | Everything was put down level, the tail of a bus 1.5 m deep in the road, and was pushed out of it | Whatever is put down stands on its four wheels from the first tick (`stands()` in `src/shared/car.ts`) | `tests/sim/driving/boards-hard.test.ts`: under 5 cm |
| Beside a wall, on a slope, with four at once he was beamed in, stood in the car afterwards, or got out through the wall | One place per door, one height for the whole vehicle | He goes sideways to a door with 0.67 m of room, gets out over an end of the car or onto its roof, never through a wall | the same: shot at on the way, slopes of 10 and 18 degrees, walls, four players |
| Legs torn to 1 m while mounting | Stirrups and reins pulled feet and hands before he sat | They take him over as far as he sits | `army/mounts.test.ts` |
| Off the horse he and the horse were invisible | Lens between them, 0.48 m from his head | He gets off on the side he is seen from; the lens rises | `tests/core/drive-orbit.test.ts` |
| The horse went where its head pointed, the view stayed behind | Steered like a car | It goes where the rider looks, the view follows | the same |
| A ridden horse went through tables and benches | What it climbs was counted from its belly | From the road: 0.64 m for wheels and hooves | `tests/sim/driving/legs.test.ts` |
| At 83 km/h into the roadside the dirt bike burned and its rider stood beside it unhurt | Nothing asked how hard it had stopped | Who loses 25 km/h goes over the bars by the one rule for falls (`src/sim/bed.ts`), is hurt and lives | `tests/sim/driving/legs.test.ts`: at 12 and 20 m/s he used to stay on |
| On the boat the driver was a dark spot in an open hull | The lens stood above the roof, which was cut away for it | The lens rides under the roof | film only |

## Refused by the independent review, repaired since, not yet reviewed again

| What the reviewer saw | Cause | Now | Check that was red before |
|---|---|---|---|
| Out of a pickup at 77 km/h: 0.6 s later he stood there without a scratch | Whoever got out was put beside the door and staggered at most | Above 20 km/h he rolls along the road, up to about 11 m, is hurt by 2.6 for every metre a second above that, never killed, and stands after about three seconds. Bike, horse and golf cart too (`bails()` in `src/sim/felled.ts`) | `tests/sim/driving/hurts.test.ts` |
| A wall at 51 km/h: the driver feels nothing | Only the car was asked | The blow is added up over the steps it takes; beyond 9 m/s it costs the driver 2.3 for each, once, and the picture jerks (`blow()` and `jolted()` in `src/sim/bed.ts`) | the same |
| The bike loses 27 and 31 km/h and its rider stays seated | One blow spread over five steps was five small ones | The same sum throws him | `tests/sim/driving/legs.test.ts`, `hurts.test.ts` |
| Every 5.8 m the bike drops from 32 to 4 km/h along a hedge, until it burns | The hedge has a low wall in it, made of pieces of 2.86 m. A vehicle along a wall leans a centimetre into the next piece, and to the engine that was the end of a wall straight ahead. **It held for every vehicle and every wall made of pieces** | What stands before no more than 7 cm of its flank does not stop it (`brushes()` in `src/physics/driver.ts`) | `tests/sim/driving/pieces.test.ts` |
| The rider sits in the flames of his bike | The picture lights every vehicle below 15 % | A bike and a golf cart smoke while somebody can ride them | film only |
| The horse gallops through the wall of a house, sticks there, cannot turn, both die | It broke walls like a car, and turned only while it moved | It pulls up before a wall, breaks nothing but light fences, and turns where it stands (`shies()` in `src/shared/vehicle.ts`, `src/sim/ram.ts`) | `tests/sim/driving/balks.test.ts` |
| An enemy boat's roof goes through ours | The hull runs to a point, the roof does not | Between boats the roof counts (`src/physics/driver.ts`) | `tests/sim/driving/pieces.test.ts` |
| A bus stops from 60 km/h in 18 m, a boat from 45 km/h in 2.7 m | The bus braked like a pickup; the boat lost 15 % of its speed in every step | The bus needs 23 m, the boat about 14 | `tests/sim/driving/balks.test.ts` for the bus |
| A second press on the way to a door sends him back without a word | Meant as a change of mind | It does nothing. Walking away from the door is the change of mind | the same |

With the camera's team: the lens under the roof of the boat, the picture that whips round when he backs, a cut-open car when he gets out, the roof of the bus before the road.

## Refused by the second review, repaired since, not yet reviewed again

| What the reviewer saw | Cause | Now | Check that was red before | Film |
|---|---|---|---|---|
| Suburban into a parked pickup: 92 to 41 health in a sixth of a second at 9 km/h. Golf cart held against a wall: 12 health at walking pace. Pickup pushing a bike: 30 payments, 100 to 1 | `blow` added every change of speed, speeding up too, and a car that pushes another judders between 19 and 27 km/h from tick to tick | One crash is paid once, by the speed that is lost for good (`src/sim/bed.ts`, `25f696b8c`). **The judder itself is still there as motion**, it costs nothing any more | `tests/sim/driving/paid-once.test.ts`, 4 of 7 | The reviewer's orders. 11 `chase`, suburban at 61 km/h into the parked pickup: 100 to 96, once. 4, golf cart held at the wall for five seconds: 100 to 99, once |
| The father of mission 1 before the bumper at 31 km/h, standing; a prisoner 31 m at 60 km/h; a friend 14 m, unhurt | The engine only pushed people of the story, and nothing else asked for them | From 15 km/h on he is thrown off to the side he is on, lands on his back, gets up after 3.7 s and goes on with what he did. He has no health to lose. Slower, he steps aside. A friend is hurt by 2.2 for each metre a second above 15 km/h, never to death; a ridden horse throws him too (`meetFolk()` and `hit()` in `src/sim/cars.ts`, `d8fe4c2c3`, `25d73f724`). A test that wanted "it costs no health" was changed for it, in `tests/sim/felled.test.ts` and `tests/net/cars.test.ts` | `tests/sim/driving/folk.test.ts`, 9 of 10 | 1 `drive`, the reviewer's order: father and daughter fly off to the left, lie, get up |
| The bike stands by itself after it threw its rider | Nothing knew that it can lie | It falls on its side and slides to a stop: when it throws him, when he gets off at speed, when a car runs into it. Whoever gets on picks it up (`b0c2bf5e4`) | `tests/sim/driving/bike-falls.test.ts`, 3 of 3 | 11 `chase`, the reviewer's order: at 70 km/h he is thrown over the hedge, 100 to 81, the bike falls on its side and stays there |
| The bike rides through cavalry and thirty soldiers | Everybody took the same few km/h from every vehicle | A man on foot takes a fifth of its speed, a horse with its rider three quarters, and that throws him (`3f46b3223`) | `tests/sim/driving/bike-hits.test.ts`; the thirty soldiers threw him with the new sum already | not filmed |
| The vehicle breaks at 60 km/h and the driver stands beside it, unhurt | He was simply set down | In a car he stays where he is; after two seconds the fire takes 8 health every half second, until he gets out. Off a bike or a horse he falls at its speed (`bb1f61c21`, also in `src/sim/combat.ts`) | `tests/sim/driving/breaks.test.ts` | not filmed |

## Since 11:45, not reviewed by anybody else

| What one saw | Cause | Now | Check that was red before | Film |
|---|---|---|---|---|
| Two ways to walk along a wall in the code | Rapier's own controller was on trial | Ours stays, with the reason and the comparison in [REUSE](../REUSE.md); the switch is gone (`c14b6dad4`) | – | – |
| Under a glass boat, under its bow or beside one that glides past, the key put him at the helm within one tick | Without a way over the side he was simply seated | "Get in" is offered only where he can climb over the side, or stands as high as the deck (`board()` in `src/sim/vehicles.ts`, `27ddd69b1`) | `tests/sim/driving/boat-side.test.ts`, four cases | 5 `lake`, second boat: seen, from the water to the helm |
| In the water he floated up into the hull with head and chest, stayed there, and was offered the bell on the deck through the bottom | Under water he counted as 0.89 m tall and is drawn 1.75 m; a swimmer had no ceiling at all, he was pushed down and lifted again in every tick | The hull is a roof as high as he is drawn. He glides out to the nearest side with room for him, down there and at the surface, and comes up. Nothing is offered through the bottom (`hull()`, `outOfHull()`, `throughHull()` in `src/shared/under.ts`) | `tests/sim/driving/boat-over.test.ts`, twelve of fourteen | 5 `lake`, second boat: seen |
| At rest under water his head was in whatever was above him, a buoy too | The same 0.89 m | Who only lets himself rise stops with his head below it. Stretched out he still gets on where there is less room | the same, the case with the buoy | not looked at under a buoy |
| His horse rode through the horses of the enemy (`b93e9cb0e`, the lead) | Nothing told it that they are there | They meet. **On a real line, too:** without the repair on his own machine he was pulled back by 2.1 to 2.8 m, now by 0.20 to 0.40 m at most | `tests/net/horses.test.ts`, 80 and 150 ms | 15 `field`: a clear gap between the horses; he is thrown by a lance, not by the contact |
| "Wreck 2, 3.14" of mission 2 | The test measured from where the truck began, not from the wreck | Measured from the wreck, in half the time. Nothing in the game changed. **Somebody else should check the new ruler** | all 32 pass: clear of it after 4.5 s, 12 m away after 7.4 s at most | – |

Enemy riders among each other, a standing player, 8 s for each act, with and without `flanks()`: 4 "The tower" 123 ticks with two horses more than 5 cm in each other, now 29, the deepest 41 cm, now 29; 1 `drive`, 8 (all acts) and 15 up to the officers unchanged; 12 never had two riders. Not measured: 1 from `overpass` on, 15 from `ridge` on.

## Looked at in films by me

| Vehicle | Where | In | Drive | Out | Seen and still open |
|---|---|---|---|---|---|
| pickup | 1, 2, 11 | good | good | good | none seen |
| bus | 13 `queue` | locked there on purpose, says so | – | – | driving it not looked at since |
| horse | 15 `field` | good | I called it good; the reviewer broke a house wall with it and stuck there | good | rode through horses that are only drawn (missions 3/7/11/15 have it); hurdles break like paper |
| glass boat | 7 `lake` | good | good, new lens | not with the new lens | looking down from the side the roof edge covers him |
| glass boat | 5 `lake`, from the water | good now: over the side, along the bench to the helm. He used to rise through its bottom | good | good: over the side with a jump | standing on the deck the camera is in the hull and he sees only planks; branches go through the roof, a leaning trunk stands in the right side |
| golf cart | 4 "The bowl" | good | good | good | camera: inside the pickup parked behind it for two seconds, and off the player when he gets out among soldiers |
| dirt bike | 11 `chase` | good | good; at 23 m/s the lens is 8.8 m away and the bike tiny (camera has it) | thrown off now, not filmed again | its wreck stays upright on its stand. Laid on its side it would be wider than its body in the simulation, and one would walk through it |
| suburban | 11 `chase` | good | good | good | none seen |
| sedan | 2 `strip` | locked there on purpose, says so | – | – | driving it not looked at |
| horse | 15 `ready` | locked there on purpose, says so | – | – | – |

## The engine was never asked (found 31 December, 08:00)
What lies under the wheels is left out of the engine's step by a filter. Rapier 0.21 calls its filters only in a step that is given a queue of events, and ours got none: **with anything else in touch every kerb and ramp was a wall.** A saloon
that scraped along a wall stopped dead at a kerb of 25 cm and came back at 0.9 m/s. And what stood in a vehicle from below, or hung into it from above, pushed it up or down, where the engine may not move it; it answered with the sideways rest of
that push, at up to 1,828 m/s (the bus in the river bed of mission 7, found by the team of missions 3 7 11 15). Both repaired in `src/physics/driver.ts`, each with a test that fails on the old code: `tests/sim/driving/in-ground.test.ts`. Developer tested.

## Open
1. On a line of 150 ms a car that pushes somebody along slowly corrects him by up to 0.54 m. The one at the start of the walk to a door is gone (seven kinds of vehicle, 80 and 150 ms).
2. A wrecked dirt bike lies on its side, seen in 11 `chase` on 31 December, 13:35 (`--beside dirtBike:broken`): he stops at it, nothing is offered, the key says "Wrecked". Mark and key measure from it as it lies (`581b6c857`). **Open, not in our files:** its fire is as large as that of a car (1.6 in `src/client/combat/effects.ts`), about two metres high, hides the bike and never goes out; he stood at its edge, 1.6 m from the middle, unhurt. Rounds take nothing from any vehicle, only blasts, crashes, spears and blows on the rider do: six into a bike with 36 left changed nothing.
3. Replays: the repair of `copy()` is not yet proved with new recordings of 7, 8 and 16.
4. **Every vehicle in every act of all missions, from eight sides, in and out** (`37c4b1f2c`, 31 December, 08:10; in the simulation, one player): 537 tries, 475 good. The other 62: in 24 the mission had put him at the wheel itself when the act was loaded (11 `run` and `gold`, the bus of 8 `page`), so the check judged nothing; 16 are locked by the mission and say so when the key is pressed (1 `home`, 13 `rain`); 8 are the pickup of 11 `ride`, which rolls; 8 the horses of 15 `ride`; 3 boats of 5 were not offered from one side, and 3 tries in 11 `garage` failed, a scene in which the car is moving with its floor: these 6 are not explained yet. Two were real: beside the pickup of 11 `ride`, which rolls at 4.4 m/s, the key put him into the seat from up to 3.7 m (repaired in `482418a8a`: he runs along to the door up to 4 m/s, what is faster is offered to nobody on the road; test in `tests/sim/boards.test.ts`), and in 15 `ride` whoever gets off his horse sits on another one in the same tick (with the missions' team).
5. With all doors blocked by a wall he is still put into a vehicle without a way. It did not happen in any mission.
6. Trunks were drawn leaning, 0.27 m beside themselves at the height of a head; now they are drawn upright so far. Above that they still lean, to 0.33 m at three metres: the roof of the boat meets that.
7. Four of 36 crashes into the side of a car that stands at a wall still leave them in each other: sedan at 30 km/h 15 cm, suburban at 80 km/h 34 cm, pickup at 55 and 80 km/h 19 and 18 cm, up to four ticks. Cause: the squeezed car turns about 7 degrees in its own turn, `apart()` then sets it out of the wall and into the other one, and `part()` cannot move it because of the wall. Two repairs failed: turning it back every time makes the one that pushes stop dead in every other tick, and only for empty cars it cures none of the four. Taken out again, one try is left.
8. Never tried: driving with a full car of friends over a real connection.
9. The repairs after the second independent review have not been reviewed. Its points 7 (through his own open door), 8 (a car on its side stands up by itself) and from 9 the lamp posts, the bike walled in on four sides and the empty pickup that brakes by itself come next.
10. Mission 4 "Out": two riders stand 1.5 m in each other for 26 ticks, with and without `flanks()`. **No fault a player meets:** it happens 146 m from everybody, and nobody beyond 85 m of a player has a body in the engine. With a player beside them the same two never touch.
11. Between the second boat of mission 5 and its buoy there is half a metre. Who rises exactly there does not get his head out, and has to swim on himself.
12. The rope that pulls (`hooked`) keeps its full pull along a wall since `26cc21499`; the same for somebody who is dragged (`draggedBy`) is in the code, without a test of its own.
13. Mission 7, "from the mud as well as from the crown" (`tests/missions/water.test.ts`): red, the third wedge does not come out from below within 20 s. It was red before 11:45 too, with the files of `4c5b5a004`. For the team of that mission.

14. Boats, from the lead, not begun: over the stern he vanishes and is at the wheel 5.5 m away; the boat drives through a swimming mare; whoever jumps on a boat at 14 m/s comes down 9 m behind it; at x 448 to 478 in mission 7 it crept at 1 m/s.
15. While he flies off the bike "Get in" is still shown for half a second (11 `chase`, seen in the film).

**Looked for and no fault:** the exit of the yard in mission 1 (3545.19, -31.86, -283.81) is an ordinary corner, the door is 1.3 m wide and its edge 29 cm to the right of him; square on he goes through. People of the story under falling pieces: all 16 missions, nobody stands where one comes down in play.

**Asked again and not found on this build:** mission 11 `chase` beside the dirt bike (31 December, 13:05, the exact orders). "Get in" is shown, the first E brings him onto it, and he rides 26 m along the hedge without losing speed once, until he rides into a lamp post at 65 km/h and is thrown off, 19 health. The mark ends 2.1 m from the flank of the bike: from three centimetres further away there is neither mark nor answer.
