# Vehicles, handover to a new session (24 December, 23:20)

**1. Who and what.** You own how vehicles drive in King of Marcos. Branch: `cloud/cars`. Yours: `src/shared/vehicle.ts`, `src/shared/car*.ts`, `src/sim/{vehicles,truck,ram,bed}.ts`, the motion in `src/client/vehicles` (not the models), `tests/sim/driving/`. The game is due Sunday 27 December, 15:30 Central; what is not proven by Saturday noon stays out. Finish and polish, nothing new of size.

**2. Finished.** STATUS.md lists every commit with files and proof, in the order to take them.
- The car model of cloud/handling is in, switch OFF. **Only the lead turns it on** (`cars.on` in `src/shared/solid.ts`; `?car=2` or `KOM_CAR=2` for a try).
- The page for the lead: `docs/handoff/cars/page.md`. Advice: off for Sunday; before it could go on 12 to 16 hours, all after the new lens of Friday evening.
- Today's cars were mended instead: they hit each other, slide on after the handbrake, need two lengths to brake, take kerbs on springs, people in them sway, dents sit where the blow came from, and the camera has a patch.

**3. Waiting for others.**
- The camera's patch, the lab's braking line, the replay in prediction: STATUS.md, "Needs from others".
- Films of the course and counts by the testers: none has been answered. **If act times or evenings get worse, take `44ed0f53` (brakes) out first.**

**4. What comes next, in this order.**
1. Read the testers' answer. Bars are in STATUS.md.
2. The pulls on the line. Mission 1, act drive, 80 ms, seven seeds: 15.0 instead of 13.3 a minute over 5 cm, 3.4 instead of 2.7 over 30 cm. Known part: a driver pays twice for a blow, because during his replay the other car stands still. A rule on how deep they touch does not cure it (tried: not one number changed, the second touch looks like a new one). It needs the replay to move a copy of the other car (Level engine), or a field in VehicleState.
3. After the lens is in: check that `camera.patch` still fits (`git apply --check`).
4. The plank fence that stops today's cars dead from 53 km/h: `src/sim/ram.ts` has the rule by weight, for cars with tyres only. Ask the lead, missions may count on it.
5. After Sunday: the switch. Patches first: `car-mirror`, `car-mission-11`, `car-warns` fit cloud/next 848d9849, `car-bots` only with `--3way`.

**5. How things work.**
- `integrateVehicle` in vehicle.ts is run by the host and by the driver's own machine. Whatever influences the next step lies in VehicleState: no memory in a module, no clock, no random number. In `rollCar` (tyres) only + - * / and Math.sqrt.
- `shares()`: a blow between two cars, by weight along the line of touch, a tenth comes back. Two cars with nobody aboard are left alone, because missions send them through each other. The host moves the other one through `shove`, in `struck()` of `src/sim/vehicles.ts`.
- `LOOSE`, `RUBS`, `SCRAPES`: the slide. `BRAKES`: the brakes. All in vehicle.ts, one number each.
- `src/client/vehicles/car.ts`: `step()` keeps wheels and body on a kerb, `seat()` the sway. `api.ts`, `stands`: whoever sits in it goes up with the body.
- With the switch on, `src/shared/CAR.md` explains the model.

**6. Tests and tools.**
- `tests/sim/driving/today.test.ts`: a recorded drive of all kinds, as sums. It must break whenever driving changes; take the new sums from `record.ts` only if the change is meant, and say so in the commit.
- `tests/sim/driving/mended.test.ts`: every mended thing. `both.ts`: today's cars and tyres in one table.
- `tests/sim/driving/course.ts` always plays the course WITH tyres, whatever the switch says.
- `tests/net/evening.ts <mission> --act <act> --ping 80 --minutes 1 --seed <n> --pulls` lists every pull with place and speed.
- In a fresh worktree, `assets/built`, `data` and `node_modules` must be linked in, or picture tests are skipped without a word.

**7. Not proven.** Nobody has seen or driven any of it, neither today's mended cars nor those with tyres. No film, no hands on keys, not timed on a Mac. Whether the extra pulls are chance is open. The GTA column of the page rests on excerpts of web searches and guesses, marked line by line.
