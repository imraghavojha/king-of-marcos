state: ready
step: 6 of 6. lab, please: d8cea995 (the one commit where the new cars are on by default, with the three patches below; 63b489b2 and fa32be4e are out of date; the branch itself has the new cars behind `?car=2`)
## Take over
Nothing changes for players: without `?car=2` every car drives as before.
- `src/shared/car.ts`, `car-specs.ts`, `car-grid.ts`, `CAR.md`: the model, what each car is, what it remembers, and the numbers. New files.
- `src/shared/vehicle.ts`: asks car.ts for cars with tyres, else as before.
- `src/sim/vehicles.ts`: **small patch in a file the owner of the engine is changing too.** `struck()` (one car hits another), `burden()` (rain and cargo), `hands` (a mission drives a car), and `integrateVehicle` gets one more callback.
- `content/missions/yard/drive.ts` and one line in `content/missions/index.ts`: the driving course as data, `?mission=yard-drive&car=2`.
- `tests/sim/film/station.mjs`: `QUERY` adds to the address. `tests/net/evening.ts`: `--car 2`. `tests/net/car-exact.test.ts`, `tests/sim/driving/`: new.
- `src/sim/ram.ts`: a car with tyres loses speed by the weight of what it breaks. A plank fence costs a pickup 1 km/h, no longer everything. It goes through the wall of a house at 58 km/h and has 49 left.
- `src/sim/vehicles.ts`: men, bodies and whoever is dragged cost speed by weight (`WEIGHT`). A braced spear still stops a car, as in docs/DESIGN.md. A car that slides sideways sweeps people away too.
- `src/client/vehicles/car.ts`, `trail.ts`, `impacts.ts`: with tyres, body and wheels stand as the model says, tyres smoke when they are dragged, and the body bends on the side a blow came from. Test: `stance.test.ts`.
- `src/sim/bed.ts` (new): whoever stands on the bed and shoots does not hold on. In a hard bend he is told, about a second later he is thrown. Letting go of the aim, ducking, or a softer bend keeps him on. Shot tyres go flat.
- `src/sim/vehicles.ts`: asks `bump()` of `src/sim/cars.ts` what a car pays for hitting a player.
- `src/shared/car.ts`: help for beginners (the engine eases and an inner wheel brakes when the nose pushes wide), and a stick that is fine near the middle.
- `src/shared/car-mirror.patch`: for the owner of the engine, see below. Not applied here.
- `src/client/vehicles/view.ts` (new, nobody calls it yet): what the camera of a driver needs.
- `tests/sim/fifth.test.ts`, `mission-tools.test.ts`: two tests say what they expect for either position of the switch.
## Tested
- **The whole suite with the new cars on found six tests they had broken; the lab had found none of them.** All pass now, in both positions of the switch, four of them only with the patches below:
  - Mission 11, "the steering wheel gets rid of them": the mission wants 9 m/s² to the side, tyres hold about 8, so nobody could be shaken off the bed. A real loss. `car-mission-11.patch`.
  - Mission 11, "every street can be driven": cars that drive themselves ran 7.6 m wide in the hairpin. They pull the handbrake now, 5.0 m as before. Mended here.
  - Mission 11, "their truck throws you aside" and "no car gets through the wall": both rules hold. The tests knew the old car's exact way. Nobody got round the wall in 60 tries, 2.4 m past it at the farthest. `car-mission-11.patch`.
  - Mission 9, the drive home: bots got out of the van while the mission holds it, after 17 s on the spot. `car-bots.patch` lets them wait 23 s.
  - `specialists.test.ts`: gave a car 0.67 s for three metres from standing. Now two seconds.
  - Found on the way: after a crash the wheels went on turning and pushed the car along the wall. Mended here.
- What else fails in the suite fails in the untouched build too, each checked one by one. **Seventeen of them are mission 13's, new in build 05868b40: "Hero sets require SimOptions.cityIndex"**, also with freshly fetched inputs. On build b6c5193 mission 13's tests all passed with the new cars; on this build they say nothing.
- **Lab here, one game of every player in 01, 02, 11, 13, 15, build 05868b40, new cars and old ones:** the same kinds of fault both ways, none caused by a car. Differences: 01, no stranger out of two finishes in time, with the old cars one. 13, both strangers finish, with the old cars one. 01 with the new cars ran out of time after 14 of 21 games. Played before the crash fix and the more patient bots.
- **On the line:** `tests/net/evening.ts`, 20 evenings, 80 and 150 ms, 2 % loss, with the patches. Per minute in a car, build b6152d5 with the old cars → now: pulls over 5 cm 26 → 22, over 30 cm 3.0 → 1.5, jerks 15.1 → 9.7. The largest single pull 3.2 → 3.9 m. **Not better everywhere:** 02 strip at 150 ms has more pulls (over 30 cm 1.2 → 1.9), 11 wagons a few where there were none. Table under "On the line" in `src/shared/CAR.md`.
- **Cost:** 15 steps on the map of mission 1 take 0.105 ms. The old cars: 0.02 ms.
- Nine scripted children with full keys only reach the end of 975 m of winding road, none spins. They take 52 to 70 s, with the old cars 31 to 44: leaving the road costs speed now. Table in `src/shared/CAR.md`.
- Prediction is exact to the last digit through the real codec as long as nobody else touches the car (`tests/net/car-exact.test.ts`).
- Type check: `tools/lab/arrow.ts` (`dive`) and `tests/sim/gait.test.ts`, both so in the build.
- **Nobody has seen or driven any of this.** No film yet, no hands on a stick.
## Pictures, please
One film of about 130 s decides the most: `?mission=yard-drive&car=2`, 1280x720, tier medium. With `station.mjs`: `QUERY='&car=2' EVERY=4 node tests/sim/film/station.mjs yard-drive course.mp4 '[[0,{}]]' 130`. The player sits beside, the course drives. Question for each station: does one see what its line `look` in `content/missions/yard/drive.ts` says?
## Needs from others
- **Owner of the camera:** `src/client/core/camera.ts` follows only the mouse in a car. With keys alone or a stick the road leaves the picture in every bend. `src/client/vehicles/view.ts` has the numbers ready, "Keys, stick, camera" in `src/shared/CAR.md` says which goes where. **Without it the new cars will feel worse than they are.**
- **Owner of `src/client/core/input.ts`:** triggers as gas and brake while he drives, same place in CAR.md.
- **Before the switch goes on, three patches have to be in** (`git apply src/shared/<name>`; none changes how the old cars drive):
  - `car-mission-11.patch`, owner of mission 11: three lines in `bed.ts`, and its two tests.
  - `car-bots.patch`, owner of `tools/lab/players.ts`: one line, how long a bot stays in a car that does not move.
  - `car-mirror.patch`, owner of the engine, see below.
- **Owner of the engine:** `git apply src/shared/car-mirror.patch` (`src/client/core/mirror.ts`, about ten lines). Without it a driver who breaks two walls in a row jumps back up to 4 m. Why: "A wall on the driver's own machine" in `src/shared/CAR.md`. Thank you for the `chassis` codec. In `src/sim/vehicles.ts` there is a new small function `breaks()`: a car does not wait for a window that is already coming down.
- Nobody here can open car magazines or videos (network). Whoever can: stopping distance from 60 km/h, 0 to 60 and lean of a pickup, a saloon and a bus in GTA IV and V, by counting frames, would replace the guesses in the table.
## Open
- On ground steeper than about 40 degrees the body stands a few degrees steeper than the ground. Only courses that tip have such ground.
- For whoever owns crowds: in mission 1 two men stand in one place for 3 s at (3583, -31, -299) and (3564, -31, -313), in mission 11 at (-166, -25, 626). In mission 1 with the old cars too. No car is within 60 m.
- For the owner of mission 13: in build 05868b40 all seven players of the moment miss "street" (0 % in sight), in the untouched build as well.
- For the owner of mission 2: from (2699.7, -29, -830.3) there is no way on foot to `line`, in a fresh level too. The jumper got there once.
- A braced spear stops a car dead, and the driver's machine learns it 80 to 150 ms later: a jump of 2 to 4 m, as with the old cars.
