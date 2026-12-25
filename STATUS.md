state: handoff
step: done. The next session starts with docs/handoff/cars.md
## Take over
**FRIDAY, 17:00: `cloud/cars-evening`, a901d278.** Your nine commits in your order on cloud/evening-2 0121358ba, without slide and brakes. Merges with the newest evening-2 (87bef5a3) without a conflict.
- Proof: before each change of driving the sums were recorded with the old code. All 24 drives that touch no other car (8 vehicles; plain, hills with kerbs and walls, host alone) are the same to the last digit. Changed: on the host among other cars, suburban and bus, because they hit one there.
- Types clean; tests/sim/driving and src/client/vehicles green; last-mile 35, wagons-11 24, strip 13, quiet-hours 16, none skipped.
- From 02ff614a only the hits went in (22dc0ebb), not the slide. One small thing stays of it: a car whose driver jumps out while it goes sideways scrapes to a stand instead of stopping at once.
**On top of it, each can be left out** (patches with `git am`; tried on a901d278: number 1 alone, and all of them in the order 2, 1, 3, contact):
1. **`docs/handoff/cars/line-evening.patch`, the cure for the line. Please take it on Friday.** One commit: `src/client/core/predict.ts`, `src/shared/vehicle.ts`, `src/sim/vehicles.ts`, `tests/net/blow.test.ts`. The car he hits gives way in the replay too, on a copy; cars that a mission holds stay. Correction after a crash, through the real codec, answers up to 14 steps late: 2.2 to 6.1 m before, 0.15 m at most now, 0.04 m if a friend drives the other car.
2. `docs/handoff/cars/held-evening.patch` (in front of number 1 if both go in): the bus across the road and the wrecks in mission 1 and the locked cars in 2 are solid. **Without it players on cars-evening still drive through those.** Wants `git apply src/shared/cars-mission-1.patch` with it, otherwise the marker leads into the bus. With it come `meet-1..4.test.ts`: a pickup at 50 km/h into every car of every act of all ten missions that have cars. Leave it out if you want no new risk in mission 1 today.
3. Picture only: `git cherry-pick 0b2903b0` (after a bend the body swings back once instead of two to four times) and `57fdbfd6` (the helper lets the lens lag, then look into the bend).
**SATURDAY NOON, only if the count holds: `cloud/cars-saturday`, d0f387bd**, on top of cars-evening: 403e36fb (9f3c136d), b4fb6b98 (44ed0f53), 5936fcdc (your line in `tools/lab/players.ts`), and **d0f387bd, which I added**: your numbers. 10.6 m from 60 km/h, handbrake 8.4 m, slide 0.6 to 0.8 s, caught in 0.4 s. It also cures a fault of last night: whoever kept the wheel turned slid on for ever. Without d0f387bd the first two should not go in. Types clean, 65 of 65, and last-mile 35, wagons-11 24, strip 13, quiet-hours 16. The cure for the line there: `docs/handoff/cars/line-saturday.patch`.
**SATURDAY: contact with people, 398e456a and e186a89b, only together with Physical bodies' side.** `git cherry-pick` is clean on cars-evening and on cars-saturday, also with the patches above (tests of driving green on both). Alone, a car that meets a standing player presses against him at walking pace until he steps aside.
- `src/sim/vehicles.ts` (`carMeets`, `meetPeople`), `src/client/vehicles/{car,impacts}.ts` (shallow dent, a nod of 1 degree), `tests/sim/driving/met.test.ts`: four speeds and three cars, against a wall, backwards, friends in one car, just out, just getting in, dead, carried, soft missions, soldiers, twice the same.
**The lens:** `src/client/vehicles/camera.patch` is new and fits evening-2 87bef5a3 with cars-evening merged in (59 of 59 of core and vehicles). The one inside cars-evening is for the old lens and does not apply.
**Do not take cloud/cars itself**: it is my workbench on cloud/next.
## The line: which commit
**The only one that can have moved it is 22dc0ebb (02ff614a).** All others are picture, script or behind the switch. The 15.0 of last night was measured with slide and brakes in, which are no longer in this branch.
| Mission 1, drive, 80 ms, seeds 2 / 3, about 1 minute, pulls a minute | over 5 cm | over 30 cm |
|---|---|---|
| evening-2 0121358ba | 21.2 / 14.7 | 4.7 / 3.1 |
| cars-evening a901d278 | 21.5 / 12.4 | 3.9 / 2.1 |
| with the cure | 21.2 / 12.1 | 3.6 / 1.8 |
Two seeds are no count: they only show that nothing got worse. **The cure hardly moves this number, because nobody hit another car in these minutes.** Of 16 pulls over 30 cm in the full stack, 9 are soldiers: only the host knows that a pickup loses speed for them. Two shield bearers take it from 17.8 to 4.0 m/s in one step, and that is the pull of 2.6 m, on evening-2 as well. 5 more are walls and things that the host judged differently from his machine. For the owner of the prediction, after the deadline.
## Missions in which two cars can meet
Placed cars and a driver: 1 (18 cars), 2 (8), 3 (3), 4 (pickup, two golf carts), 7 (bus, pickup), 8 (bus, a second one if the first is lost), 11 (20, the thieves' truck, the garage), 13 (bus, a second one). One car only: 9, 15. None: 5, 6, 10, 12, 14, 16.
- Sent along a route: the convoy and Walt in 2, the getaway car in 1, the van in 3 and 9, the thieves' truck and her pickup in 11. Two of them without a player aboard still pass through each other, as before; a player's car pushes them, and they find back by themselves.
- Parked cars of the map that people hide behind: another system (`parked-combat.ts`), unchanged.
- A car with nobody in it on a slope stands, and one that is pushed there comes to a stand (`mended.test.ts`).
## Tested
- Types clean. The 48 test files that touch vehicles: green on cloud/cars. **Correction:** my 419 of 419 of last night left out `meet-1..4`, and meet-1 was red since 262bd9d6. It was the test: a car got away backwards and then met a wall, and one slid round the end of a wreck. It asks more exactly now, and is red in nine of ten missions when the rule is taken out.
- Mission tests on f2da1be1, Friday's state, all 21 files green: quiet-hours 16, strip 13, toll-road 110, dine-in 105, life-01 17, idle-04 3, life-04 44, road-04 39, water 49, water-life 22, command 44, last-mile 35, wagons-11 24, life-11 21, home-13 5, turn-13 25, life-13 30, gym 27, west 26, top-down 33, top-down-way 33.
- **The full stack** (evening-2 87bef5a3, cars-evening, held cars, cure, contact, lens, mission 1 patch): 20 of 21 mission files green, none skipped (the list above, command 45). **toll-road 109 of 110: "whoever ends up on foot under the new bridge walks up the workmen's stair" is red on evening-2 without anything of mine as well**, on 0121358ba and on 87bef5a3: he does not get off the ground at 2650, -418. Somebody who owns walking or mission 2 should look before Friday 17:00. tests/net (codec, cars, car-exact, together, blow), play, finite, course green.
- Mission 1, act drive, four of the lab, seeds 2 and 3, contact and brakes and both patches in: 90 s, as on cloud/next; the pickup ends with 140 and 167 health, there with 111 and 194.
- Mission 1, act drive, four of the lab, seeds 2 and 3: 90 s before; 90 s with f2da1be1 and the patch; **180 s and more with f2da1be1 without the patch**, because the lab's drivers follow the marker into the burning bus, get out and walk. Beside it are ten metres of lawn on either side.
## For the testers
1. **The line (your order 2): cloud/cars-evening a901d278 against cloud/evening-2 0121358ba**, and if there is time a901d278 with `line-evening.patch`. Bar: not more pulls than evening-2. To see the cure, count a mission in which players hit cars: 11 or 1, four players.
2. **cloud/cars-saturday d0f387bd against cloud/cars-evening a901d278, by Saturday noon: missions 1, 2, 11, 13, whole games**, one and four players, seeds 1 to 3. The lab's line is in the first and not needed in the second. Bar of the lead: finished games not fewer, downs inside the goals, act times at most 10 % longer. If one fails, it stays out.
3. The contact with people, once Physical bodies' side is in: missions 1, 2, 11, 13, four players, seeds 1 to 3. Bar: nobody inside a car for more than 2 ticks, no car held by a standing player for longer than 3 s, downs inside the goals.
4. The full test run on the merged state.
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
**Level engine, nothing to do:** I had written that `held` is not on the wire. That was wrong, it travels. And the replay is cured by my commit. Open for later: people on foot walk through held cars (`world.ts:343` and `:519` skip them).
**Camera:** `src/client/vehicles/camera.patch`, for the lens of evening-2 87bef5a3. **Mission 9 or the lab:** `startAt(g, 'door')` in mission 9 never returns, on cloud/next ec57a4fd without anything of mine.
