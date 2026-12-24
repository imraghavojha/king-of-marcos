state: working
step: 5 of 6. Missions 1, 2, 11, 13 and 15 in the lab, before and after. On the line the new cars are better than build b6152d5 on the whole; the largest jumps need a small patch in mirror.ts, see below
## Take over
Nothing changes for players: without `?car=2` every car drives as before.
- `src/shared/car.ts`, `car-specs.ts`, `car-grid.ts`, `CAR.md`: the model, what each car is, what it remembers, and the numbers. New files.
- `src/shared/vehicle.ts`: asks car.ts for cars with tyres, else as before.
- `src/sim/vehicles.ts`: **small patch in a file the owner of the engine is changing too.** `struck()` (one car hits another), `burden()` (rain and cargo), `hands` (a mission drives a car), and `integrateVehicle` gets one more callback.
- `content/missions/yard/drive.ts` and one line in `content/missions/index.ts`: the driving course as data, `?mission=yard-drive&car=2`.
- `tests/sim/film/station.mjs`: `QUERY` adds to the address. `tests/net/evening.ts`: `--car 2`. `tests/net/car-exact.test.ts`, `tests/sim/driving/`: new.
- `src/sim/ram.ts`: a car with tyres loses speed by the weight of what it breaks. A plank fence costs a pickup 1 km/h, no longer everything.
- `src/sim/vehicles.ts`: men, bodies and whoever is dragged cost speed by weight (`WEIGHT`). A braced spear still stops a car, as in docs/DESIGN.md. A car that slides sideways sweeps people away too.
- `src/client/vehicles/car.ts`, `trail.ts`, `impacts.ts`: with tyres, body and wheels stand as the model says, tyres smoke when they are dragged, and the body bends on the side a blow came from. Test: `stance.test.ts`.
- `src/sim/bed.ts` (new): whoever stands on the bed and shoots does not hold on. In a hard bend he is told, about a second later he is thrown. Letting go of the aim, ducking, or a softer bend keeps him on. Shot tyres go flat.
- `src/sim/vehicles.ts`: asks `bump()` of `src/sim/cars.ts` what a car pays for hitting a player.
- `src/shared/car.ts`: help for beginners (the engine eases and an inner wheel brakes when the nose pushes wide), and a stick that is fine near the middle.
- `src/client/vehicles/view.ts` (new, nobody calls it yet): what the camera of a driver needs.
- `tests/sim/fifth.test.ts`, `mission-tools.test.ts`: two tests say what they expect for either position of the switch.
## Tested
- With build b6152d5 merged, all tests with vehicles, switch on: one fails, "a floor tips: he slides and shoots" ("the men fell"). It fails in build b6152d5 as well.
- `tests/sim/driving` and `tests/net/car-exact`: all pass. Prediction is exact to the last digit through the real codec as long as nobody else touches the car.
- Nine scripted children with full keys only reach the end of 975 m of winding road, none spins. Table in `src/shared/CAR.md`.
- Type check: `tests/needs/speed/ways.ts` and `tools/lab/arrow.ts` (`dive`), both so in build b6152d5.
## Pictures, please
One film of about 130 s decides the most: `?mission=yard-drive&car=2`, 1280x720, tier medium. With `station.mjs`: `QUERY='&car=2' EVERY=4 node tests/sim/film/station.mjs yard-drive course.mp4 '[[0,{}]]' 130`. The player sits beside, the course drives. Question for each station: does one see what its line `look` in `content/missions/yard/drive.ts` says?
## Needs from others
- **Owner of the camera:** `src/client/core/camera.ts` follows only the mouse in a car. With keys alone or a stick the road leaves the picture in every bend. `src/client/vehicles/view.ts` has the numbers ready, "Keys, stick, camera" in `src/shared/CAR.md` says which goes where. **Without it the new cars will feel worse than they are.**
- **Owner of `src/client/core/input.ts`:** triggers as gas and brake while he drives, same place in CAR.md.
- **Owner of the engine:** `git apply src/shared/car-mirror.patch` (`src/client/core/mirror.ts`, about ten lines). Without it a driver who breaks two walls in a row jumps back up to 4 m. Why: "A wall on the driver's own machine" in `src/shared/CAR.md`. Thank you for the `chassis` codec. In `src/sim/vehicles.ts` there is a new small function `breaks()`: a car does not wait for a window that is already coming down.
- Nobody here can open car magazines or videos (network). Whoever can: stopping distance from 60 km/h, 0 to 60 and lean of a pickup, a saloon and a bus in GTA IV and V, by counting frames, would replace the guesses in the table.
## Open
- On ground steeper than about 40 degrees the body stands a few degrees steeper than the ground. Only courses that tip have such ground.
- A braced spear stops a car dead, and the driver's machine learns it 80 to 150 ms later: a jump of 2 to 4 m, as with the old cars.
