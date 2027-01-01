# Cars with tyres

`car-grid.ts` says what a car remembers and how exactly, `car.ts` moves it, `car-specs.ts` holds the numbers of each kind. Every car in the game has them since 31 December; `KOM_CAR=1` still starts the old ones for a comparison, until everything has been driven by somebody independent. Boats, horses and the dirt bike stay with the old rules in `vehicle.ts`.

## For the owner of the engine: the state

Everything that influences the next step is in `VehicleState`. Nothing else is remembered anywhere, there is no clock and no random number, and only `+ - * /`, `Math.sqrt`, `Math.floor`, `Math.abs`, `Math.min` and `Math.max` are used (all exact by the standard; sine and cosine are our own polynomials).

**What is new is one field: `chassis`, a list of whole numbers.** It has had a place of its own in the wire format since version 13: the difference of each number, one bit for "same". The line for it in `VehicleState` (`types.ts`) comes with this branch.

Fields that exist and stay:

| Field | Step | Range | Remark |
|---|---|---|---|
| `position` | 1/4096 m, as on the wire | world | rounded when a step takes it in and when it leaves it. Whoever puts a car somewhere just writes `position` |
| `driveSpeed` | 1/4096 m/s, as on the wire | ±60 | along the car |
| `slip` | 1/4096 m/s, as on the wire | ±40 | across the car, to the right |
| `rotation` | from `yaw`, not read back | | only the heading. Lean and pitch are in `chassis`, so everything that reads `rotation` stays right |
| `velocity` | result, not read back | | the way of the last step times 30, so whoever draws the car beyond the newest snapshot goes on as it went |
| `steer` | copy for the picture | ±1 | the exact one is in `chassis` |
| `wheelSpin` | picture only | | not read by the model |
| `health`, `occupants`, `throttleLocked`, `clock` | as now | | read; people weigh 80 kg each |

`chassis`, in this order (`FIELDS` in `car-grid.ts` is the only place where it stands; append only):

| | Field | Unit | Step | Range | Bits for the range | Usual change in 1/30 s |
|---|---|---|---|---|---|---|
| 0 | yaw | rad | 1/16384 | ±4096, never wrapped | 27 (diff: 11) | up to 1000 steps |
| 1 | yawRate | rad/s | 1/2048 | ±8 | 15 | up to 200 |
| 2 | pitch | rad | 1/4096 | ±3.2 | 15 | up to 30 |
| 3 | pitchRate | rad/s | 1/1024 | ±12 | 15 | up to 60 |
| 4 | roll | rad | 1/4096 | ±3.2 | 15 | up to 30 |
| 5 | rollRate | rad/s | 1/1024 | ±12 | 15 | up to 60 |
| 6 | rise (vertical speed) | m/s | 1/512 | ±60 | 16 | up to 60 |
| 7 | steer | share of the lock | 1/1024 | ±1 | 12 | up to 200 |
| 8-11 | tread speed of each wheel FL FR RL RR | m/s | 1/128 | ±90 | 15 each | up to 60 |
| 12-15 | travel of each spring FL FR RL RR | m | 1/1024 | ±0.5 | 11 each | up to 30 |
| 16 | gas | share | 1/128 | 0 to 1 | 8 | up to 30 |
| 17 | brake | share | 1/128 | 0 to 1 | 8 | up to 30 |
| 18 | gear | | 1 | -1 to 7 | 4 | rarely |
| 19 | shift | steps left | 1 | 0 to 31 | 5 | rarely |
| 20 | over | steps on its side | 1 | 0 to 255 | 8 | rarely |
| 21-22 | bumped, bumpedFor | id + 1, steps left | 1 | 65535, 31 | 16, 5 | rarely |
| 23 | flat | bits, one per tyre | 1 | 0 to 15 | 4 | rarely |
| 24 | wet | fifteenths | 1 | 0 to 15 | 4 | rarely, from the server |
| 25 | cargo | 25 kg | 1 | 0 to 255 | 8 | rarely, from the server |
| 26-27 | looseL, looseR | balance of the two forward riders on a pickup's bed | 1 | 0 to 63 | 6 each | while somebody there is shaken, from the server |
| 28-29 | owedU, owedW | m/s still to come from another car's blow, along and across | 1/512 | ±60 | 16 each | 0, except for a few steps after a blow |
| 30 | owedTurn | rad/s, the same | 1/2048 | ±8 | 15 | 0, the same |
| 31 | owedLoss | share of its speed it still has to lose to people | 1/1024 | 0 to 1 | 11 | 0, the same |
| 32 | looseBack | balance of the rider at the tailgate | 1 | 0 to 63 | 6 | while that rider is shaken, from the server |

**Length: 33.** On 24 December the three `rest` fields in front were taken out, because positions travel exactly now, and four were added at the end. So every number has moved by three places once. From here on: append only.

**Rounding.** `onRoad()` runs at the end of every step on both sides: clamp to the range, `floor(v * step + 0.5) / step`, no minus zero. `position`, `driveSpeed` and `slip` are rounded in the same place and once more when a step takes them in, in the steps of the wire: whatever the server has done to them in between arrives as the same number. The next step starts from the rounded numbers only. `tests/net/car-exact.test.ts` begins a handbrake slide again from every one of its steps, from a first snapshot that went through the real codec, with another car counted in between: the same to the last digit until it stands.

**What only the server knows** is owed and not done at once: another car's blow (`shoved()` in car.ts), people, bodies, shields and spears under the wheels (`slowed()`). A quarter goes in with each step. A loss is a share, so it can never drive a car backwards. Only somebody wedged in front of it stops it at once (`halt()`). The model counts steps and never ticks.

**Bytes.** 61 to 67 a snapshot for one car that is thrown about by wild hands, with everything in it.

**The server may write** `position`, `speed` and `yaw` between two steps as missions do now (a rope that holds the truck, rubble that takes a third of its speed). The model starts from what it finds there. Wheels remember their tread speed and are dragged along within a step or two, as real ones are.

**Ground** comes from `groundHeight(x, z, maxY, true)` and `course.top` under each wheel, once per step, plus one question for the material. Both sides have these. What stops a car: `blocked`, `parkedAt`, `course.overlap`, as now, through `ram()` as now.

## The model on one page

Four fixed smaller steps of 1/120 s in each step of 1/30 s. Forward is `f`, right is `s`, yaw grows to the left as everywhere in the game. `u`, `w` are the speeds of the centre of mass along `f` and `s`, `r` the yaw rate. A wheel stands `a` ahead and `b` to the right of the centre of mass, which is `h` above the road.

1. **Springs.** The ground under each wheel is read where the car will be at the end of the step and goes there in equal parts. Press `c = ground - corner of the body`. Load `N = N0 + K c + C c' + B (cL - cR) + stop(c)`, never below zero: spring, damper, anti-roll bar, bump stop.
2. **Tyre.** With `D = max(|v along|, |tread|, 2 m/s)`: `sx = (tread - v along) / D`, `sy = -v across / D`, one number for both, `q = sqrt((sx/px)² + (sy/py)²)`. Grip `F = mu N g(q)`, along `sx/px` and `sy/py` in proportion. `g(q) = 2q / (1 + q²)` up to the peak at `q = 1`, then `g(q) = t + (1 - t) 2q / (1 + q²)`: rises, has a peak, and falls to the share `t` that is left when it slides. That is the shape of Pacejka's curve, without its sine and arc tangent, and one circle for braking and cornering together as in Milliken's chapter on combined forces.
3. **Grip** `mu = mu0(surface, wet, flat) (1 - k (N / N0 - 1))`: a wheel with twice the load does not hold twice as much, so weight that moves costs grip.
4. **Wheels.** `(I / R²) tread' = engine - brake - Fx`, solved implicitly because it is stiff; a brake can stop a wheel but not turn it back. So wheels lock and spin, and lose their hold sideways when they do: that is the handbrake turn.
5. **Engine.** Torque over revolutions as a curve of three points, gears that change by themselves and take a moment, drag, rolling resistance, engine brake.
6. **Body.** `u' = Fx/m - w r`, `w' = Fy/m + u r`, `Iz r' = sum(-a Fy + b Fx)`, vertical `m y'' = sum N - m g`, pitch `Iy p'' = sum(a N) + h Fx`, roll `Ix q'' = sum(b N) + h Fy`. So it dives, squats, leans, lifts a wheel, and goes over when the wheels outside are its only support for long enough. Beyond about 50 degrees corners of the body touch the ground and scrape.
7. **Hands.** What the key means depends on speed: full lock at walking pace, at speed as much as the front tyres can use and hardly more. Part of the counter-steer comes by itself, the rest is the driver's.

## Measured: beside real cars and GTA IV and V

`node --experimental-strip-types --no-warnings tests/sim/driving/numbers.ts` prints the first table. Flat, dry asphalt, one person. `tests/sim/driving/driving.test.ts` keeps the numbers where they are.

| | pickup | sedan | suburban | bus | golfCart |
|---|---|---|---|---|---|
| 0 to 60 km/h, s | 4.1 | 4.2 | 4.7 | 9.4 | – |
| 0 to 100 km/h, s | 9.3 | 9.2 | 10.4 | – | – |
| top, km/h | 121 | 142 | 118 | 88 | 46 |
| 60 km/h to 0, m | 15.6 | 14.7 | 16.3 | 23.8 | – |
| 60 mph to 0, m | 38.8 | 36.5 | 40.3 | – | – |
| nose down when braking, degrees | 2.4 | 2.7 | 3.2 | 1.3 | 2.4 |
| nose up under gas, degrees | 1.3 | 1.6 | 1.6 | 0.6 | 1.9 |
| turning circle, m | 11.5 | 9.3 | 11.5 | 18.3 | 5.8 |
| bend at 50 km/h, g | 0.86 | 0.93 | 0.80 | 0.64 | 0.41 |
| lean in it, degrees | 6.6 | 5.5 | 7.0 | 4.0 | 4.2 |
| tug at the handbrake at 60: tail out, degrees | 40 | 51 | 42 | 14 | 72 |
| back in line after, s | 1.2 | 1.3 | 1.2 | 0.8 | 1.1 |
| handbrake held until it stands: turned, degrees | 149 | 152 | 150 | 102 | 148 |

**Sources are thin, and this is said plainly.** The network here opens no car magazine and no video. "Found" means: read in the excerpt of a web search, the page itself could not be opened. "Guess" means ordinary values from memory, or what films of the games look like, without a measurement behind it. Nobody seems to have published stopping distances, lean or grip for GTA IV or V: a search for them found opinions and handling mods only.

| | Ours | Real | GTA IV | GTA V |
|---|---|---|---|---|
| Pickup, 0 to 60 mph | 8.8 s | 9.1 s, 1997 F-150 4x2, engine not named (found: The Auto Channel) | guess 9 to 11 s | guess 7 to 9 s |
| Pickup, 60 mph to 0 | 39 m | guess 43 to 48 m | guess 50 m and more | guess 30 to 35 m |
| Pickup, turning circle | 11.4 m | guess 12 to 13 m | guess wider | guess 11 m |
| Pickup, grip and lean in a bend | 0.85 g, 6.6° | guess 0.70 to 0.75 g, 5 to 6° | guess 0.7 g, 8 to 10° | guess 1 g or more, 3 to 4° |
| Pickup, top speed | 121 km/h | guess 160 km/h, held back by its electronics | – | about 154 km/h, Bobcat XL (found: GTABoom) |
| Saloon, 0 to 60 mph | 8.6 s | 8.0 s with six cylinders, 1998 Accord (found: MotorWeek); about 9 s with four, as its maker says (found: Cars.com) | guess 8 to 10 s | guess 7 to 8 s |
| Saloon, 60 mph to 0 | 36.5 m | 36.6 m, the same Accord (found: MotorWeek) | guess 45 m and more | guess 28 to 32 m |
| Saloon, turning circle | 9.2 m | guess 11 to 12 m | – | – |
| Bus, 0 to 80 km/h | 17 s | 16.4 s, a 7.6 m diesel bus (found: Altoona test); a full 12 m one is slower, guess 25 to 30 s | – | guess 12 to 15 s |
| Bus, 60 km/h to 0 | 18 m, 7.6 m/s² | guess 20 to 28 m in an emergency. With people standing, planners allow 2.4 m/s² (found: TxDOT) | – | – |
| Character | – | – | heavy, soft, leans a lot (found: Kotaku, Car Throttle and players, all agree) | light, brakes late, changes its mind at once (found, the same) |

**Where ours is poorer, or bent on purpose**
- Top speeds are those the missions were built for, below real cars and below GTA V. The numbers above 100 km/h mean little on our maps.
- The saloon brakes like the real one. Until 30 December it needed 5 m more, and every driver ran into what he had seen in time.
- Turning circles are one or two metres smaller than real ones, for car parks and keys. The bus turns in 18 m, a real one needs 21 or more.
- The saloon is driven from behind, a real one of its kind from the front. Else no tail would come round.
- The bus pulls a third harder than a real one.
- More grip across than a real car: 0.85 g for the pickup, which lies between the guess for GTA IV (0.7) and for V (1). A foot on the brake uses only 84 % of it, so braking stays long.
- The two tall cars carry their weight 6 to 8 cm lower than in truth, and past 9 degrees of lean the tyres lever them over with a shorter arm. So no zigzag on a flat road turns a car over (480 tried). Kerbs, ramps and blows do.
- Whoever holds the key while the nose pushes wide gets help, as from the stability control of a real car: the engine eases off and the rear wheel on the inside brakes. Not with the handbrake or with the tail out.
- Soft ground holds better than in truth. A pickup with four people leaves wet grass, leaves or mud by itself, 3 m in two seconds, forwards and back. With real values it rocked on a verge for ever.
- On soft ground all four wheels pull, up to 22 km/h, and up to 43 km/h less and less (`CRAWLS` in `car.ts`): what a driver does with the lever of a real pickup. From behind alone it came 1.0 m in 3 s up 20 % of wet grass, now 10.7 m; the suburban, which always drove some in front, 8.5 m then and 9.3 m now (`tests/sim/driving/hill.ts` prints all kinds, grounds and slopes). On roads, at speed and with the handbrake nothing has changed.
- Near straight ahead the foot gives only what the tyres hold. In a full bend, with the handbrake or the tail out, all of it.
- Walls take three times the energy that one blow of the front would give them in the damage rules, as they did before: missions count on cars that go through houses.
- No tyre temperature, no wear, no clutch, no locked differential. One tyre curve for all kinds of tyre.
- Cars that drive themselves pull the handbrake where a corner is tighter than their wheels turn (`patrol` in `src/sim/vehicles.ts`).
- A spin dies down sooner than in a real car, and part of the counter-steer comes by itself.

**A child and somebody good.** `tests/sim/driving/child.ts` drives 975 m of winding road, bends down to 38 m. Nine children know only full left, full right and full gas, and see a third of a second late. Somebody good lifts off and brakes before the bend.

| | pickup | sedan | suburban | bus |
|---|---|---|---|---|
| children who arrive, of 9 | 9 | 9 | 9 | 9 |
| spins | 0 | 0 | 0 | 0 |
| seconds until they arrive, mean (with the old cars) | 52 (34) | 65 (31) | 53 (35) | 70 (44) |
| seconds off the road, mean (with the old cars) | 2.8 (2.2) | 3.1 (4.2) | 2.2 (1.6) | 0.7 (0.3) |
| somebody good: seconds (with the old cars) | 49 (46) | 49 (45) | 50 (46) | 56 (51) |
| somebody good: metres from the middle at worst | 2.1 | 1.9 | 2.9 | 3.3 |

A child takes half as long again as before, in the saloon twice as long: leaving the road now costs speed, and gathering it takes longer. With the old cars full gas everywhere was as fast as driving well. Whether that is fun or a nuisance at eight years old, nobody has tried.

## On the line

Fifty-two evenings of two minutes with four bots on a line that loses 2 %, `--car 1` against `--car 2` on the same commit: build e1cccb2a with the new walk, the cars of c0641a6c, the patches of STATUS.md. Two seeds a row, four for 02 strip. Per minute in a car, old → new.

| act, ping | minutes in a car | pulls over 5 cm | over 30 cm | worst, m | jerks |
|---|---|---|---|---|---|
| 01 drive, 80 | 9.3 → 11.2 | 16.9 → 9.3 | 4.0 → 1.1 | 4.2 → 3.7 | 9.8 → 6.0 |
| 01 drive, 150 | 10.2 → 11.0 | 16.6 → 12.7 | 3.2 → 1.7 | 3.1 → 1.9 | 9.3 → 4.2 |
| 02 strip, 80 | 18.5 → 19.6 | 32.0 → 20.2 | 1.5 → 0.5 | 2.1 → 1.5 | 7.9 → 5.6 |
| 02 strip, 150 | 18.7 → 20.5 | 33.9 → 28.7 | 1.6 → 1.1 | 2.3 → 1.7 | 8.6 → 8.0 |
| 02 out, 80 | 2.3 → 3.6 | 4.8 → 2.8 | 1.7 → 0 | 1.0 → 0.1 | 13.7 → 12.1 |
| 02 out, 150 | 4.5 → 2.9 | 34.7 → 2.8 | 2.0 → 0 | 3.5 → 0.3 | 6.4 → 5.8 |
| 11 wagons, 80 | 9.4 → 10.5 | 8.1 → 1.6 | 1.4 → 0.1 | 0.8 → 1.7 | 15.2 → 7.6 |
| 11 wagons, 150 | 8.9 → 9.4 | 5.8 → 0.5 | 1.0 → 0 | 1.7 → 0.3 | 9.3 → 9.1 |
| 11 chase, 80 | 1.2 → 1.1 | 4.2 → 6.4 | 4.2 → 0 | 0.7 → 0.2 | 128 → 121 |
| 11 chase, 150 | 0.6 → 0.6 | 0 → 16.7 | 0 → 3.3 | 0 → 0.5 | 175 → 103 |
| all of these | 83.6 → 90.4 | 22.2 → 14.2 | 2.0 → 0.7 | 4.2 → 3.7 | 12.4 → 8.9 |
| 15 ride, 80 | 2.0 → 1.9 | 1.5 → 1.6 | 1.5 → 1.6 | 1.7 → 1.7 | 30 → 27 |
| 15 ride, 150 | 2.0 → 2.0 | 2.0 → 2.0 | 1.5 → 1.5 | 5.2 → 5.2 | 21 → 21 |

- **Worse:** the chase of 11 has more small pulls, and at 150 ms two over 30 cm where the old cars had none. That is about one minute of riding a row. Single rows waver: on the build before this one, 02 at 80 ms was worse and the chase better.
- The bots of the new cars brake in time and the old ones do not. Part of the fewer jerks comes from that, because they climb in and out less.
- **15 says nothing about cars:** in it the bots ride horses, which keep the old rules.
- Most jerks fall while the car stands still: bots climb in and out, and the meter counts the hop onto the seat.
- Blows by other cars and losses to people under the wheels come in over a few steps.

**Getting free.** A pickup drives into whatever stands near the burger place and the bridge of mission 2, then somebody backs off until he has room and goes on with the wheel round. New cars got 12 m away in 33 of 36 places, old ones in 95 of 105. The three moved several metres at every try. It takes longer: at the bridge 10 s instead of 6 in the middle of all tries. For somebody who only counts seconds and does not look, it is much worse: 23 of 35 with the new cars, 69 of 72 with the old.

## A wall on the driver's own machine

In `src/client/core/mirror.ts`: When the server answers, the last steps are driven again. A wall that broke in them has no strength left by then and costs nothing the second time, so the car is too fast at the next wall and drives through it, on this machine only. The patch gives such a wall its strength back while those steps are driven, unless it broke before the step that was answered. Mission 2, act `out`, two walls in a row: 3.7 to 4.2 m of correction without it, in four runs of four.

## Keys, stick, camera

- **Keys.** The wheel goes out in 0.2 s at walking pace and in 0.4 s at 100 km/h, and back faster. Counter-steer comes by itself when the key is let go in a slide; holding the key into the slide keeps it going.
- **Stick.** Fine near the middle, quick at the edge. The corner of the stick (0.7, 0.7) is full gas, and a thumb slipping down by less than a fifth does not brake. Triggers would be better still: `src/client/core/input.ts` could set `moveY` to right trigger minus left trigger when `ctx` says he drives. Then `aim` and `fire` need other buttons in a car.
- **Camera** (`src/client/core/camera.ts` is not ours). Today it follows the mouse only: in a bend the driver looks out sideways, and with keys alone or a stick nobody can see the road. `src/client/vehicles/view.ts` works out what is needed and is tested without a picture. Whoever owns the camera calls it once a frame while somebody drives, and adds: `yaw += turn`, distance `+ back`, height `- lower`, field of view `+ wider` in place of `Math.min(8, speed * 0.3)`, `camera.rotation.z + roll`, and `tremble` times the shake setting. With reduced motion only `turn`.

## The slide after a player's handbrake (cars without tyres)
The switch is `slides.on` in `src/shared/vehicle.ts`. It is for the cars that people drive today, with `cars.on` off; the tyre model has its own slide.
- **Who.** Only a player at the wheel: `integrateVehicle()` gets `person`, which `src/sim/vehicles.ts` sets for a living driver who is no runaway. Never the computer's drivers, never horse, boat or dirt bike, and never because of a blow.
- **When.** Handbrake held, wheel turned by more than 0.15 and more than 35 km/h (`FROM`). Below that everything is as before. Straight on it brakes as the next part says; the foot brake is not touched.
- **How long.** `slide` counts down from 26 steps after the key is let go (`SLIDES`). In that time the tail loses only 0.37 m/s of its sideways speed in a step (`RUBS`; bus 0.6 of it) instead of a third of all of it.
- **Caught.** Counter-steer takes 0.6 m/s in a step (`CAUGHT`): straight again after about 0.3 s, else 0.7 to 1 s. Whoever goes on steering into the slide gets half of the turn, so it does not end in a spin.
- **Ends** at once at a wall (`delete v.slide`), or when no sideways speed is left.
- **On the line.** `slide` is a field of `VehicleState` that is only there during a slide. Whoever predicts his own car needs it, or his picture jumps when the slide ends. It needs no new CODEC_VERSION: fields that the short form does not know go along by name.

## The handbrake holds the rear wheels (cars without tyres)
The switch is `locks.on` in `src/shared/vehicle.ts`. Before, the key took 15 of 100 off the speed in every step: 58 km/h to nothing in half a second and 4 m, 7 g, on any ground.
- **Straight on.** 8.7 m/s in every second on dry asphalt (`LOCKED`): from 58 km/h 1.8 s and 15 m. Other ground and rain take off as much as `GROUND` in `car-specs.ts` says; `World.rain` comes from the weather, on the driver's own machine too. The tail sways two to four degrees (`SWAYS`).
- **Steered.** Only what goes sideways costs speed, 1.5 of 100 of it in a step (`SCRUBS`), and coming round never makes the car faster. The slide lasts as long as before or longer.
- **Gas.** Wheels that stand still do not drive: with the handbrake pulled straight on, the gas does nothing.
- **Foot.** The foot brake stops sooner on dry road and wet. Whoever drives by himself uses that: `stops()`.
- **On the line.** `hand` is there while the wheels are held, for the marks, the sound and the wheels that stand still in the picture.

## The driving course

`content/missions/yard/drive.ts`: thirteen stations as data, one after the other on a real road of the map, in one go of two minutes. `?mission=yard-drive&car=2`: the course drives, the player sits beside it. Each station says what one should see. `tests/sim/driving/course.ts [station] [every]` plays it without pictures and prints what each car did.

## Where it comes from

- Pacejka, *Tire and Vehicle Dynamics*: the shape of the grip curve, combined slip by one normalized number, load sensitivity. The formula above is ours.
- GTA V's `handling.meta` as modders describe it in public has a height at which side forces act (roll centre). The idea of the shorter arm is from there, from memory; no value was taken.
- Milliken and Milliken, *Race Car Vehicle Dynamics*: load transfer through springs and bars, understeer and oversteer as front against rear slip angles, friction circle.
- Implicit wheel speed: standard numerics for stiff equations.

Nothing was read, copied or measured from delirium-physics, gta4-reversed or gtav-recomp, and their source was not opened.

## A car that nobody of ours drives
`patrol` in `src/sim/vehicles.ts` steers it along its `route`. It waits three seconds for a player in its way and then creeps on. Where its nose stands against something, or the road is
too narrow to come round in one go, it backs with the wheel over the other way and tries again (`backs`): a pickup turns in a street of nine metres. A way that a mission writes still has to
be one that a car can drive: a pickup needs eleven metres to come round in one go. Whatever is let go inside something solid comes out of it by 12 cm in a tick (`src/physics/driver.ts`).
Tests: `tests/sim/driving/led.test.ts`.
