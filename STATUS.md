state: working
step: 4 of 6. Fences, men and bodies weigh what they weigh, and the picture shows the car the model drives. Next: shot tyres, people on the bed, then prediction (3)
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
- `tests/sim/fifth.test.ts`, `mission-tools.test.ts`: two tests say what they expect for either position of the switch.
## Tested
- All tests with vehicles: without the switch 195 pass and 1 fails, with it 185 pass and the same 1 fails (`course.test.ts`, "whoever is stuck on a bad line"). It fails in build 1dad490 as well.
- `tests/sim/driving` 6 of 6, `tests/net/car-exact` 3 of 3: prediction is exact to the last digit through the real codec, at every ping, as long as nobody else touches the car.
- The course plays on the real map in 3 s of computing. A car turns over there, slides on its side, and is back on its wheels after two seconds.
- Type check: only `tests/needs/speed/ways.ts(5,16)`, which was so in build 1dad490.
## Pictures, please
One film of about 130 s decides the most: `?mission=yard-drive&car=2`, 1280x720, tier medium. With `station.mjs`: `QUERY='&car=2' EVERY=4 node tests/sim/film/station.mjs yard-drive course.mp4 '[[0,{}]]' 130`. The player sits beside, the course drives. Question for each station: does one see what its line `look` in `content/missions/yard/drive.ts` says?
## Needs from others
- **Owner of the engine:** "For the owner of the engine" in `src/shared/CAR.md` lists every field. Is anything in the way? A `Kind` for `chassis` in `src/shared/codec.ts` would save about half of its bytes. Not urgent.
- Nobody here can open car magazines or videos (network). Whoever can: stopping distance from 60 km/h, 0 to 60 and lean of a pickup, a saloon and a bus in GTA IV and V, by counting frames, would replace the guesses in the table.
## Open
- On ground steeper than about 40 degrees the body stands a few degrees steeper than the ground. Only courses that tip have such ground.
- At full speed and full keys left and right a pickup spins. To be judged in step 6.
