# Vehicles

How vehicles look and move on screen. The simulation decides where they are; this module decides everything you see.

Models are built by `tools/models/vehicles/build.sh` into `assets/built/vehicles/`. Without them the module logs one error and draws nothing. Raw meshes and the wood scan stay in `data/raw/vehicles/` and are never shipped. `<model>.bin` is all that Low and Medium read. `high/<model>.bin` adds the closest detail level and ships to High only.

## Try it

| Address | Shows |
|---|---|
| `?only=render,terrain,buildings,vehicles,ui&play&mission=02-toll-road` | the mission's truck, driven by the simulation |
| add `&cars=loop&at=1500,900` | a pickup, a sedan and a bus circling a track with bumps, without the simulation |
| add `&cars=show&at=1185,240` | every drivable vehicle and every army machine in a row, machines firing |
| add `&parked=0` | no parked cars |

`node tools/models/vehicles/cost.mjs --tier low` measures what the vehicles add to a frame, by showing and hiding them in turns.

## How it draws

`library.ts` loads the models. `pool.ts` holds one table of rows, one row per vehicle, and draws each model once per distance level. There are two pools: a live one for anything that moves, with a matrix for each part and for the frame before, and a still one for parked cars, with one number per part. A parked car moves to the live pool while something shoves it and goes back when it comes to rest. `material.ts` is the only shader for paint, rust, dust, mud, blood, rain, snow and burns. It may pass at most 16 values from vertices to pixels and uses 15.

## For the simulation

`specs.ts` and `siege-specs.ts` are plain data with no imports, safe in the worker and in Node. All in metres, vehicle frame: x right, y up, **-z forward**, origin on the ground midway between the axles (boat: on the waterline, centre).

- `SPECS[kind].boxes`: compound collision shape. `wheels`: hub centres at rest, radius, suspension travel, steer and drive flags. `mass`, `centerOfMass`, `topSpeed`.
- `VehicleState.position` is that origin, `rotation` the chassis rotation. Do not add suspension or body roll: the view derives them from the acceleration and from the ground under each wheel.
- `steer` is -1 (left) to 1 (right). `wheelSpin` is the accumulated wheel angle in radians for a wheel of 0.35 m, positive forward. `health` is in points; `handling.ts` repeats the full health of each kind from `src/sim/vehicles.ts` and has to change with it. Below 70% the engine steams, below 40% it smokes, below 15% it burns, at 0 the wreck chars.
- Parked cars: `assets/built/vehicles/parked.json` holds `models` and `cars` as `[model, x, z, yaw, seed, flags]`. Flags: 1 looted, 2 on its roof, 4 on its side, 8 burnt, 16 crashed. Written by `tools/models/vehicles/parked.py`, in the order in which tiers keep them: Low takes the first 45%, Medium 70%. **The simulation does not know about them yet, so people and bullets pass through.** `outline()` in `shape.ts` gives two boxes per model. A shared list has to be the same on every tier.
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

The vehicles module updates after characters in `core/modules.ts`, so these are one frame old at most. The boat's deck is drawn 0.45 m above the water, where the simulation puts people's feet.

## For combat

```ts
vehicles.hit({ point, direction, energy, kind: 'bullet' | 'arrow' | 'blast' | 'crush' | 'blade' });
```

`shot`, `projectile`, `explosion` and `soldierDeath` events are already handled, for driven and parked vehicles. Use `hit` only for things without an event. Marks stay for the mission.

## Army machines

`Snapshot` has no field for them yet. Until it does, feed them with `vehicles.setSiege(states)`, where a state is `{ id, kind, position, rotation, phase, health, roll }`. `phase` runs 0 to 1 through one cycle, `roll` is the distance rolled in metres.
