state: ready
step: 2 of 6. The model drives alone and on the map, behind ?car=2. Numbers beside real cars and GTA IV and V are in src/shared/CAR.md. Going on with 3 and 4
## Take over
Nothing changes for players: without `?car=2` every car drives as before.
- `src/shared/car.ts`, `car-specs.ts`, `car-grid.ts`, `CAR.md`: the model, what each car is, what it remembers, and the numbers. New files.
- `src/shared/vehicle.ts`: asks car.ts for cars with tyres, else as before.
- `src/sim/vehicles.ts`: **small patch in a file the owner of the engine is changing too.** `struck()` (one car hits another), `burden()` (rain and cargo), `hands` (a mission drives a car), and `integrateVehicle` gets one more callback.
- `content/missions/yard/drive.ts` and one line in `content/missions/index.ts`: the driving course as data, `?mission=yard-drive&car=2`.
- `tests/sim/film/station.mjs`: `QUERY` adds to the address. `tests/net/evening.ts`: `--car 2`. `tests/net/car-exact.test.ts`, `tests/sim/driving/`: new.
## Tested
- `tests/sim/driving` 6 of 6, `tests/net/car-exact` 3 of 3: prediction is exact to the last digit through the real codec, at every ping, as long as nobody else touches the car.
- The course plays on the real map in 3 s of computing. A car turns over there, slides on its side, and is back on its wheels after two seconds.
- Type check: only `tests/needs/speed/ways.ts(5,16)`, which was so in build 1dad490.
## Pictures, please
One film of about 130 s decides the most: `?mission=yard-drive&car=2`, 1280x720, tier medium. With `station.mjs`: `QUERY='&car=2' EVERY=4 node tests/sim/film/station.mjs yard-drive course.mp4 '[[0,{}]]' 130`. The player sits beside, the course drives. Question for each station: does one see what its line `look` in `content/missions/yard/drive.ts` says? Until step 4 the body in the picture still leans by its own rule and not by the model, so better wait for my next `ready`.
## Needs from others
- **Owner of the engine:** "For the owner of the engine" in `src/shared/CAR.md` lists every field. Is anything in the way? A `Kind` for `chassis` in `src/shared/codec.ts` would save about half of its bytes. Not urgent.
- Nobody here can open car magazines or videos (network). Whoever can: stopping distance from 60 km/h, 0 to 60 and lean of a pickup, a saloon and a bus in GTA IV and V, by counting frames, would replace the guesses in the table.
## Open
- A fence of planks still stops a car dead. Next.
- At full speed and full keys left and right a pickup spins. To be judged in step 6.
