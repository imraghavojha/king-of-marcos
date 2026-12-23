# Vehicles

How vehicles look and move on screen. The simulation decides where they are; this module decides everything you see.

Models are built by `tools/models/vehicles/build.sh` into `assets/built/vehicles/`. Without them the module logs one error and draws nothing.

## For the simulation

`specs.ts` and `siege-specs.ts` are plain data with no imports, safe in the worker and in Node. All in metres, vehicle frame: x right, y up, **-z forward**, origin on the ground midway between the axles (boat: on the waterline, centre).

- `SPECS[kind].boxes`: compound collision shape. `wheels`: hub centres at rest, radius, suspension travel, steer and drive flags. `mass`, `centerOfMass`, `topSpeed`.
- `VehicleState.position` is that origin, `rotation` the chassis rotation. Do not add suspension or body roll: the view derives them from the acceleration and from the ground under each wheel.
- `steer` is the front wheel angle in radians, positive to the left. `wheelSpin` is the accumulated wheel angle in radians, positive forward. `health` is 0 to 100; damage stages start at 70 (steam), 40 (smoke), 15 (fire), 0 (burnt wreck).
- Parked cars: `assets/built/vehicles/parked.json`, see `placement.ts`. `PARKED[model].half` gives one box each.
- Army machines: `SIEGE[kind]`, with crew points, firing cycle length and the phase at which the shot leaves.

## For the characters

`SPECS[kind].seats[i]` belongs to `VehicleState.occupants[i]`. Each seat has `hip`, `lean`, `feet`, `hands`, `exit`, `door`, `pose` and `gunner`. The hands of seat 0 are the resting grips on the steering wheel or bars.

Points move with the body, the suspension and the steering, so read them each frame through the API:

```ts
import { vehicles } from '../vehicles/api.ts';
vehicles.seat(id, 0, matrix);          // world matrix of the hip, -z forward; false if unknown
vehicles.grips(id, left, right);       // world hand positions on the wheel or bars, following the steering
vehicles.point(id, 'exhaust', vector); // any name in SPECS[kind].points
vehicles.openDoor(id, 'doorFL', true); // swings the door; closes with false
```

The vehicles module updates after characters in `core/modules.ts`, so these are one frame old at most.

## For combat

```ts
vehicles.hit({ point, direction, energy, kind: 'bullet' | 'arrow' | 'blast' | 'crush' | 'blade' });
```

`impact`, `projectile` and `explosion` events are already handled. Use `hit` only for things without an event. Marks stay for the mission.

## Army machines

`Snapshot` has no field for them yet. Until it does, feed them with `vehicles.setSiege(states)`, where a state is `{ id, kind, position, rotation, phase, health, roll }`. `phase` runs 0 to 1 through one cycle, `roll` is the distance rolled in metres.
