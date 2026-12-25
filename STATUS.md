state: ready
step: 6 of 6. lab, please: 35c9961a (the one commit where the new cars are on by default, with the four patches below, on build e1cccb2a with the new walk; 45b9eb05, d8cea995, 63b489b2 and fa32be4e are out of date; the branch itself has the new cars behind `?car=2`)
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
- **New since the answers came (24 December, evening):**
  - `src/shared/types.ts`: the one line `chassis?: number[]` in `VehicleState`, as you asked.
  - `restX/Y/Z` are out, position, `driveSpeed` and `slip` are counted in 1/4096. **`chassis` is 32 numbers long: three taken from the front, four put at the end (`owedU`, `owedW`, `owedTurn`, `owedLoss`). So every number moved by three places, once.** From here on only at the end. Table in `src/shared/CAR.md`.
  - Another car's blow, people, bodies, shields and spears under the wheels come in over a few steps, a quarter of the rest in each. Only somebody wedged in front of a car stops it at once.
  - `bump()` is read at the start of `drive()` and costs exactly the shares you named, on all four tyres.
  - A car that a mission sends along a route brakes for players on foot and stops in front of them. After about three seconds it creeps on and pushes them aside without harm, so nobody who is away from the keyboard holds up a mission. Not with `{ cars: 'soft' }`, and not with the enemy aboard: their truck in mission 11 is meant to hit you. For one who jumps in nearer than 1.2 s it brakes too, only then it does not get to a stand.
  - One switch: `car` in car.ts is the object `cars` from solid.ts.
  - `src/sim/truck.ts`: a runaway truck crashes by what it is about to lose. `tests/sim/simulation.test.ts`, `mission-tools.test.ts`: two tests look at a car's speed some ticks after the blow and not in the same one.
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
- **After the merge of build e1cccb2a (new walk, wire version 14), new cars on, patches in: all 113 test files that mention a vehicle, 1791 pass, 26 fail, and each of the 26 fails in the untouched build too, compared by name.** Most of them are mission 13's and mission 9's. The rest of the suite was not run again on this build.
- Your two test files pass with four wheels: `tests/sim/cars.test.ts` 12 of 12, `tests/net/cars.test.ts` 4 of 4.
- **The big lab on fa32be4e, new cars on (331 games, all missions): about as clean as with the old cars, and no fault names a car.** Games finished, + still getting on when time was up, against the two last runs with old cars (de81cabf, and ec0bb15b with the new walk):

  | mission | new cars | old, de81cabf | old, ec0bb15b |
  |---|---|---|---|
  | 01 | 18+2 of 21 | 19+2 | 19+2 |
  | 02 | 19+2 of 21 | 18+2 | 19+2 |
  | 11 | 12+2 of 14 | 12+2 | 12+2 |
  | 13 | 19+1 of 21 | 13+1 | 20+1 |
  | 15 | 21 of 21 | 19+1 | 20+1 |

  Mission 11 shows four lost strangers, the old runs none and one. That is not worse: with the old cars three of four strangers never got out of the first act in 15 minutes, now they get through three and four acts and have more places to get lost. One thing I cannot explain: in 01, whoever plays along sees the moment "front" for 46 % of its time, half is needed; neither old run had that. It is the opening on foot, in which nobody drives. The builds differ too, so small differences say little. That commit had neither the three patches nor anything of this evening.
- **On the line:** `tests/net/evening.ts`, 52 evenings, old and new cars on the same commit with the new walk, 80 and 150 ms, 2 % loss, with the patches. Without mission 15, per minute in a car, old → new: pulls over 5 cm 22.2 → 14.2, over 30 cm 2.0 → 0.7, the largest 4.2 → 3.7 m, jerks 12.4 → 8.9. **Worse in one act:** 11 chase has more small pulls (80 ms: 4 → 6, 150 ms: 0 → 17 a minute, in about one minute of riding a row). Part of the fewer jerks is the bots', who brake in time with the new cars. **Mission 15 says nothing about cars:** its bots ride horses. Table under "On the line" in `src/shared/CAR.md`.
- **Getting free after a crash takes longer:** 10 s instead of 6 at the bridge of mission 2. Whoever looks where he is going gets away about as often as before (33 of 36 places, old 95 of 105). Nobody has tried it with a child.
- **Cost:** 90 to 165 µs for 15 steps on the map of mission 1, ground questions included, so 6 to 11 µs a step, where you allow 50. The old cars: 20 µs for 15. Measured on this cloud machine (Xeon, 2.1 GHz) with other work beside it, **not on a Mac**.
- Nine scripted children with full keys only reach the end of 975 m of winding road, none spins. They take 52 to 70 s, with the old cars 31 to 44: leaving the road costs speed now. Table in `src/shared/CAR.md`.
- **Your first question, a slide that has begun:** begun again from each of 50 steps of a handbrake slide, from a first snapshot through the real codec, with another car counted in between, pickup, saloon, suburban and bus: the same to the last digit to the end. The same for whatever the server does to speed, slip and place between two steps, and for driving into another car. `tests/net/car-exact.test.ts`, 7 tests.
- **Found on the way and mended:** for an hour this evening a driver who hit another car got "not a number" on his own machine, commits bac93a3e and b1f59389. Do not take those.
- Type check: clean.
- **Nobody has seen or driven any of this.** No film yet, no hands on a stick.
## Pictures, please
One film of about 130 s decides the most: `?mission=yard-drive&car=2`, 1280x720, tier medium. With `station.mjs`: `QUERY='&car=2' EVERY=4 node tests/sim/film/station.mjs yard-drive course.mp4 '[[0,{}]]' 130`. The player sits beside, the course drives. Question for each station: does one see what its line `look` in `content/missions/yard/drive.ts` says?
## To be measured
For whoever counts frames in GTA V footage on the Mac. Most important first. **Only 1, 2 and 3 would change the model**; the rest replaces guesses in the table of `src/shared/CAR.md`. If time is short: 1, 2 and 3 with the saloon, then the pickup, then the bus.

How to count, for all of them:
- Film from the side or from above if there is one, else the ordinary camera behind. Say frames a second of the film, first frame and last frame. Three tries of each, all three numbers, no mean.
- **Known length: the car itself**, bumper to bumper, seen from the side at the moment that counts. Take a pickup of 5.4 m, a saloon of 4.8 m, a bus of 12 m, and please write which car it is. Those three are my own assumption for cars of that kind, so also give the result in car lengths: that stays right if the metres are wrong.
- Do not measure against lane marks or lamps, unless a car has stood beside them first and they are given in car lengths.
- Speed: from how many frames the car needs for its own length, just before. A needle on the screen is good for "it stands" and for "the same speed as before", not for km/h.
- Dry straight asphalt, undamaged car, no upgrades, only the driver. Say so where it is not.

1. **Braking distance from 60 and from 100 km/h.** Begins: first frame with the brake lights on. Ends: first frame in which the wheels and a mark on the road no longer move against each other. Wanted: car lengths, and frames. No handbrake. Ours: pickup 17.7 m from 60, saloon 16.6, bus 20.6. *Changes: how much of the tyre the foot uses (`FOOT`).*
2. **Handbrake: slide angle, how long the tail takes to come round, how long until it is caught.** At about 60 km/h, full steering and a short tug. Begins: rear wheels stand still. (a) Frames until the car points farthest away from the way it travels. (b) That angle, best from above: between the long axis and the line its middle draws, five degrees is good enough. (c) Frames from there until both agree again within about five degrees, and whether the driver counter-steered. Also: held until it stands, how many degrees has it turned? Ours: pickup 43° and back after 1.3 s, saloon 55° and 1.4 s, bus 16° and 0.9 s; held until it stands 152°, 152°, 115°. *Changes: what a sliding tyre keeps, and the hand that calms a spin (`slide`, `calm`).*
3. **Turning radius at speed: how hard it holds in a bend.** Full steering at a steady speed, about 50 km/h and if possible about 90, no handbrake, no slide. Count the frames for a quarter turn (its long axis has turned by 90°) and the speed. The radius follows from both, no length on the ground is needed. Ours at 50 km/h: pickup 0.85 g, which is a radius of 23 m and 2.6 s for a quarter; saloon 0.93 g, 21 m, 2.4 s; bus 0.63 g, 31 m, 3.5 s. *Changes: grip of the tyres (`front`, `rear`) and how much of the steering is left at speed.*
4. **Body roll in that same bend.** From straight behind or in front: the angle between the line through both tail lights and the line through the feet of both rear wheels. The largest that stays, not the first swing. Ours: 6.6°, 5.5°, 3.9°. *Changes one number for each car (`lean`), nothing else.*
5. **Nose dive when braking**, from the side, during 1: the angle of the sill or the door line against the road, standing and at the deepest. Also frames from the brake lights to the deepest point. Ours: 2.1°, 2.4°, 1.2°.
6. **0 to 100 km/h** (0 to 60 for the bus) from standing: first frame in which a wheel turns, until the car needs as many frames for its own length as it does at that speed: saloon 4.8 m in 0.17 s, pickup 5.4 m in 0.19 s; bus 12 m in 0.72 s for 60. Ours: 9.3 s, 9.2 s, and 9.4 s for the bus to 60.
7. **How far the camera falls back.** Width of the car on the screen as a share of the picture's width: standing, at about 50 and at about 100 km/h, and the most during hard acceleration. Also: frames until the camera is behind the car again after a quick turn of 90° without touching the mouse or the right stick. For the owner of the camera, nothing in the model hangs on it.
8. Only if it costs nothing: the smallest circle at walking pace, in car lengths across, outer front wheel. Ours: 11.4 m, 9.2 m, 18.2 m.

The same for GTA IV, if there is footage: 1, 2 and 4 are where the two games are said to differ most.
## Needs from others
- **Owner of the camera:** `src/client/core/camera.ts` follows only the mouse in a car. With keys alone or a stick the road leaves the picture in every bend. `src/client/vehicles/view.ts` has the numbers ready, "Keys, stick, camera" in `src/shared/CAR.md` says which goes where. **Without it the new cars will feel worse than they are.**
- **Owner of `src/client/core/input.ts`:** triggers as gas and brake while he drives, same place in CAR.md.
- **Before the switch goes on, these patches have to be in** (`git apply src/shared/<name>`; none changes how the old cars drive):
  - `car-mission-11.patch`, owner of mission 11: three lines in `bed.ts`, and its two tests.
  - `car-bots.patch`, owner of `tools/lab/players.ts`: how long a bot stays in a car that does not move, and with the new cars it brakes in time. **Without it they roll onto the door bar of mission 2 and three of four evenings stay in the first act.**
  - `car-mirror.patch`, owner of the engine, see below.
- **Owner of the sound:** `git apply src/shared/car-warns.patch` (`src/client/audio/cues.ts`, six lines): the signal `car/warns` blows `car.horn` if somebody drives, else `tire.skid`, at the place of the car. Type-checked, nobody has heard it.
- **Owner of the soldiers, one number does not fit: 0.04 for pushing.** It is taken in every tick, so more than the whole speed in a second. One man who lies in front of a pickup holds it at 3.1 m/s under gas; without him it does 8 to 10 at the same place. At 12 m/s he costs it 18 %, 12 of them for the knock-down. About 0.01 a tick is what a man weighs who is pushed over the road. Your two test files pass with four wheels as they are (12 and 4).
- **Owner of the engine:** `git apply src/shared/car-mirror.patch` (`src/client/core/mirror.ts`, about ten lines). Without it a driver who breaks two walls in a row jumps back up to 4 m. Why: "A wall on the driver's own machine" in `src/shared/CAR.md`. Thank you for the `chassis` codec. In `src/sim/vehicles.ts` there is a new small function `breaks()`: a car does not wait for a window that is already coming down.
- **Owner of mission 2, or of `src/sim/players.ts`:** a car that stands on the door bar of the burger place (2388.4, -28.2, -359.2) takes the use key from it, with old and new cars. Of 36 places round the bar 27 to 33 offered the truck and none the bar, because `interact()` asks `enter()` before `canWork()`. Somebody has to drive the truck away first. A wish: work that is marked and nearer than the door of the car goes first.
- Frames counted in GTA V footage: see "To be measured".
## Open
- On ground steeper than about 40 degrees the body stands a few degrees steeper than the ground. Only courses that tip have such ground.
- For whoever owns crowds: in mission 1 two men stand in one place for 3 s at (3583, -31, -299) and (3564, -31, -313), in mission 11 at (-166, -25, 626). In mission 1 with the old cars too. No car is within 60 m.
- For the owner of mission 13: in build 05868b40 all seven players of the moment miss "street" (0 % in sight), in the untouched build as well.
- For the owner of mission 2: from (2699.7, -29, -830.3) there is no way on foot to `line`, in a fresh level too. The jumper got there once.
- A braced spear takes a car's speed within half a second and no longer in one tick; the driver's machine learns it 80 to 150 ms later.
