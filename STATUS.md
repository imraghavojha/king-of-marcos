state: working
step: 2, the contact of a car with people (Saturday). Step 1, cars that drive through placed cars, is ready for Friday's evening build. 3 (braking, slide) after that
## Take over
**For Friday 17:00: merge cloud/cars at f2da1be1.** It holds cloud/next ec57a4fd, merges without a conflict, and contains in this order:
1. **The car model of cloud/handling, switch OFF.** No car drives differently for it: all sums of `tests/sim/driving/today.test.ts`, recorded before, are the same. The commits below need its files.
2. **What one sees of the weight, simulation untouched:** kerbs on springs, driver and passengers sway, dents where the blow came from (`src/client/vehicles/{api,car,impacts,index,view}.ts`). Dip, squat, lean and turning front wheels were there before.
3. **093527fc: nobody drives through a car that a mission has placed.** One commit, `src/shared/vehicle.ts`, `src/sim/vehicles.ts`. It is pushed aside by weight, both lose for it, nobody gets stuck. Proof: `tests/sim/driving/meet-1..4.test.ts` drive a pickup at 50 km/h into every car of every act of all ten missions that have cars (47 s side by side); without the rule they are red.
4. **f2da1be1: the same for cars a mission holds in their place** (`held`: the bus across the road and ten wrecks in mission 1, the locked cars of mission 2). They give no way. **Wants `git apply src/shared/cars-mission-1.patch` with it** (mission 1's marker, see Needs). Can be left out by itself; then players still drive through those.
**Do not take** 9f3c136d, 02ff614a, 44ed0f53 of last night by themselves: slide and brakes are out again (d7c8234f) and come back last, as one commit nothing leans on.
**For Saturday: 398e456a and e186a89b, my side of the contact with people. Only together with Physical bodies' side.** Alone, a car that meets a standing player presses against him at walking pace until he steps aside; today it drives through him.
- `src/sim/vehicles.ts` (`carMeets`, `meetPeople`), `src/client/vehicles/{car,impacts}.ts` (shallow dent where he was, nose dips about 1 degree and is quiet after 1 to 2 s, a blow from the side rocks the body), `tests/sim/driving/met.test.ts`. e186a89b only puts right a test file that 398e456a had overwritten.
- Proof: 12 of 12: four speeds and three cars, against a wall, backwards, friends in one car, just out, just getting in, dead, carried, soft missions, soldiers, twice the same. Tried with a freed `meetCars()` as the other side, 4 to 70 km/h, open and at a wall: nobody inside a car for longer than 2 ticks, and it drives on.
## Missions in which two cars can meet
Placed cars and a driver: 1 (18 cars), 2 (8), 3 (3), 4 (pickup, two golf carts), 7 (bus, pickup), 8 (bus, a second one if the first is lost), 11 (20, the thieves' truck, the garage), 13 (bus, a second one). One car only: 9, 15. None: 5, 6, 10, 12, 14, 16.
- Sent along a route: the convoy and Walt in 2, the getaway car in 1, the van in 3 and 9, the thieves' truck and her pickup in 11. Two of them without a player aboard still pass through each other, as before; a player's car pushes them, and they find back by themselves.
- Parked cars of the map that people hide behind: another system (`parked-combat.ts`), unchanged.
- A car with nobody in it on a slope stands, and one that is pushed there comes to a stand (`mended.test.ts`).
## Tested
- Types clean; meet, mended and today 30 of 30. Mission tests of all missions with cars on f2da1be1: running, result follows here.
- Mission 1, act drive, four of the lab, seeds 2 and 3: 90 s before; 90 s with f2da1be1 and the patch; **180 s and more with f2da1be1 without the patch**, because the lab's drivers follow the marker into the burning bus, get out and walk. Beside it are ten metres of lawn on either side.
## For the testers
1. **f2da1be1 with `cars-mission-1.patch` against cloud/next ec57a4fd: whole games of missions 1, 2, 3, 4, 7, 8, 11, 13**, one and four players, seeds 1 to 3. Bar: finished games not fewer, act times at most 10 % longer, downs inside the goals, nobody in or against a car for longer than 10 s without getting on.
2. The full test run on the merged state.
## Pictures, please
**Saturday's film, our car beside GTA V.** Course `yard-drive` (`content/missions/yard/drive.ts`), the ordinary camera behind the car, the player beside the driver, one take:
`EVERY=4 node tests/sim/film/station.mjs yard-drive today.mp4 '[[0,{}]]' 130`
The film starts about 3 s after the mission. Seconds of the mission: 2 pulls away and brakes, 15 slalom, 27 long bend, 36 handbrake, 48 kerb, 63 jump, 69 plank fence (stops today's car dead, known), 75 men, 83 a car, 90 the bus, 103 four on the bed, ends 128.
For GTA V the same three: a slalom at 50 km/h, a long bend at 60, a full stop from 60; camera "near", saloon or pickup. If only one picture fits: second 27 to 40.
## Needs from others
**Physical bodies: the one event, `CarMeets`.** Not on the wire; the host makes the list new in every tick.
- `import { carMeets } from './vehicles.ts'`, `for (const m of carMeets(g))`: `{ player?: PlayerId, soldier?: index in the army, car: vehicle id, speed, dir: [x, z], at: Vec3, side: 'front' | 'back' | 'left' | 'right', along, first }`.
- `speed`: m/s at which the car comes at him (his own way along it taken off). `dir`: unit vector in which the car moves. `at`: point on his body, world. `along`: metres before the car's middle. `first`: he was not touched in the tick before.
- Sent in `drive()` (`src/sim/vehicles.ts`; `index.ts:429`), after the car has moved, for every person it touches, in every tick it touches him. Read it at the end of the same tick, where `meetCars()` stands (`index.ts:480`).
- **I never move a person.** Up to 15 km/h I set the car back to where it only touches him. Above that it goes on, loses speed for him once a throw (7.5 % pickup, 12.5 % saloon, 2 % bus), and **you have him out ahead of it in the same tick**. You set velocity, `swept`, `floored`, place and wounds of players, and tell `body`.
- He stands between car and wall, or your side does not move him: from the second tick on the car is set back and only presses at 1.2 m/s, so nobody is squeezed. It sends on while it presses.
- `THROWS` (15 km/h) is exported there too. `brushed()` in `body.ts` still tells a `shove` for the same players: yours to drop.
- Soldiers above 3 m/s: I go on calling `wound()` with today's numbers and throw, so no count moves. Below that only the event, and the car does not stop for them: you push them out of it, else it drives through them as today. New: the `body` event of a soldier hit by a car carries `at`.
- There already behind `?car=2`: all of `src/sim/cars.ts`. `meetCars()` pushes, trips, throws, sets aside; `away()` knows who cannot be touched. Yours to free from `cars.on`; its loop over cars can become the loop over `carMeets`, and `bump()` is then no longer needed.
- Not sent for anybody in a car, for 0.7 s after he got out, on a deck, climbing, swimming, on a rope, carried, or with `cars: 'soft'`.
**Mission 1:** `git apply src/shared/cars-mission-1.patch` (`drive.ts`, `onward()`): the marker leads past the wreck and round the bus instead of through them. quiet-hours 16 of 16 with it.
**Level engine:** `held` of a vehicle is not on the wire (`codec.ts`, VEHICLE), so a driver's machine takes a held wreck for one that gives way and is corrected by about half a metre when he hits it. One optional number at the end of the list cures it. And: people on foot walk through held cars (`world.ts:343` and `:519` skip them).
**Level engine, prediction:** a driver who hits a loose car pays twice on his own machine, because the other one stands still during the replay: 0.4 m at a crash. Cure: let it move on a copy for that replay; `integrateVehicle` hands out the push (`shove`).
**Camera:** `src/client/vehicles/camera.patch`, after Friday's lens. **Mission 9 or the lab:** `startAt(g, 'door')` in mission 9 never returns, on cloud/next ec57a4fd without anything of mine.
