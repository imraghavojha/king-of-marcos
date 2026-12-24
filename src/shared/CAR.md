# Cars with tyres

`car-grid.ts` says what a car remembers and how exactly, `car.ts` moves it, `car-specs.ts` holds the numbers of each kind. All behind one switch (`?car=2` alone, a constant online). Boats, horses and the dirt bike stay with the old rules in `vehicle.ts`.

## For the owner of the engine: the state

Everything that influences the next step is in `VehicleState`. Nothing else is remembered anywhere, there is no clock and no random number, and only `+ - * /`, `Math.sqrt`, `Math.floor`, `Math.abs`, `Math.min` and `Math.max` are used (all exact by the standard; sine and cosine are our own polynomials).

**What is new is one field: `chassis`, a list of whole numbers.** Whole numbers already travel exactly today, so prediction is exact with the present codec, without any change of yours. A `Kind` of its own would make it smaller, see below.

Fields that exist and stay:

| Field | Step | Range | Remark |
|---|---|---|---|
| `position` | on the wire 1/256 m, as now. Counted in 1/1024 m | world | the difference is in `chassis` (`restX/Y/Z`, -2 to 2). Whoever puts a car somewhere just writes `position` |
| `driveSpeed` | 1/512 m/s | ±60 | along the car. Survives your three decimals: they are off by at most 0.0005, half a step is 0.00098 |
| `slip` | 1/512 m/s | ±40 | across the car, to the right |
| `rotation` | from `yaw`, not read back | | only the heading, as now. Lean and pitch are in `chassis`, so everything that reads `rotation` stays right |
| `velocity` | result, not read back | | |
| `steer` | copy for the picture | ±1 | the exact one is in `chassis` |
| `wheelSpin` | picture only | | not read by the model |
| `health`, `occupants`, `throttleLocked`, `clock` | as now | | read; people weigh 80 kg each |

`chassis`, in this order (`FIELDS` in `car-grid.ts` is the only place where it stands; append only):

| | Field | Unit | Step | Range | Bits for the range | Usual change in 1/30 s |
|---|---|---|---|---|---|---|
| 0-2 | restX, restY, restZ | m | 1/1024 | ±2/1024 | 3 each | anything |
| 3 | yaw | rad | 1/16384 | ±4096, never wrapped | 27 (diff: 11) | up to 1000 steps |
| 4 | yawRate | rad/s | 1/2048 | ±8 | 15 | up to 200 |
| 5 | pitch | rad | 1/4096 | ±3.2 | 15 | up to 30 |
| 6 | pitchRate | rad/s | 1/1024 | ±12 | 15 | up to 60 |
| 7 | roll | rad | 1/4096 | ±3.2 | 15 | up to 30 |
| 8 | rollRate | rad/s | 1/1024 | ±12 | 15 | up to 60 |
| 9 | rise (vertical speed) | m/s | 1/512 | ±60 | 16 | up to 60 |
| 10 | steer | share of the lock | 1/1024 | ±1 | 12 | up to 200 |
| 11-14 | tread speed of each wheel FL FR RL RR | m/s | 1/128 | ±90 | 15 each | up to 60 |
| 15-18 | travel of each spring FL FR RL RR | m | 1/1024 | ±0.5 | 11 each | up to 30 |
| 19 | gas | share | 1/128 | 0 to 1 | 8 | up to 30 |
| 20 | brake | share | 1/128 | 0 to 1 | 8 | up to 30 |
| 21 | gear | | 1 | -1 to 7 | 4 | rarely |
| 22 | shift | steps left | 1 | 0 to 31 | 5 | rarely |
| 23 | over | steps on its side | 1 | 0 to 255 | 8 | rarely |
| 24-25 | bumped, bumpedFor | id + 1, steps left | 1 | 65535, 31 | 16, 5 | rarely |
| 26 | flat | bits, one per tyre | 1 | 0 to 15 | 4 | rarely |
| 27 | wet | fifteenths | 1 | 0 to 15 | 4 | rarely, from the server |
| 28 | cargo | 25 kg | 1 | 0 to 255 | 8 | rarely, from the server |

**Rounding.** `onRoad()` runs at the end of every step on both sides: clamp to the range, `floor(v * step + 0.5) / step`, no minus zero. `position`, `driveSpeed` and `slip` are rounded in the same place. The next step starts from the rounded numbers only.

**Bytes.** With today's codec the whole list is sent whenever one of its numbers changes, which is always while a car moves. See "Measured" for the size. If you give it a `Kind`: send the difference of each number to the last known one, one bit for "same". Most of the list is then 0 to 7 bits per number, and a car that stands costs nothing in either case. Only the driver needs all of it. Everybody else needs yaw, pitch, roll, steer, treads and springs for the picture, and half the precision would do.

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

## Where it comes from

- Pacejka, *Tire and Vehicle Dynamics*: the shape of the grip curve, combined slip by one normalized number, load sensitivity. The formula above is ours.
- Milliken and Milliken, *Race Car Vehicle Dynamics*: load transfer through springs and bars, understeer and oversteer as front against rear slip angles, friction circle.
- Implicit wheel speed: standard numerics for stiff equations.

Nothing was read, copied or measured from delirium-physics, gta4-reversed or gtav-recomp, and their source was not opened.
