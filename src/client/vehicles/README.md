# Vehicles

How vehicles look and move on screen. The simulation decides where they are; this module decides everything you see.

Models are built by `tools/models/vehicles/build.sh` into `assets/built/vehicles/`. Without them the module logs one error and draws nothing. Raw meshes and the wood scan stay in `data/raw/vehicles/` and are never shipped. `<model>.bin` is all that Low and Medium read. `high/<model>.bin` adds the closest detail level and ships to High only.

## Try it

| Address | Shows |
|---|---|
| `?only=render,terrain,buildings,vehicles,ui&play&mission=02-toll-road` | the mission's truck, driven by the simulation |
| add `&cars=loop&at=1500,900` | a pickup, a sedan and a bus circling a track with bumps, without the simulation |
| add `&cars=show&at=1185,240` | every drivable vehicle and every army machine in a row, machines firing |
| add `&cars=break&at=1500,900` | the army's machines breaking into timber |
| add `&cars=hurt&at=1500,900` | a smoking pickup, a burning sedan and a bus on flat tyres |
| add `&parked=0` | no parked cars |

`node tools/models/vehicles/rides.mjs 2 out "2:chase,6:side,hit:-5/2/4"` plays a real mission with its own pilot, photographs the ride and prints how the wheels sat on the ground. With `--engine ram --from "Stop the ram"` it watches a siege engine instead.

`tools/models/vehicles/shaders.js` counts what each vehicle material passes between shader stages. Run it after every change to `material.ts`, on each tier and with `&webgl`: 16 is the limit and one too many blanks the whole frame.

`node tools/models/vehicles/cost.mjs --tier low` measures what the vehicles add to a frame, by showing and hiding them in turns.

## How it draws

`library.ts` loads the models. `pool.ts` holds one table of rows, one row per vehicle, and draws each model once per distance level. There are two pools: a live one for anything that moves, with a matrix for each part and for the frame before, and a still one for parked cars, with one number per part. A parked car moves to the live pool while something shoves it and goes back when it comes to rest. `material.ts` is the only shader for paint, rust, dust, mud, blood, rain, snow and burns. It may pass at most 16 values from vertices to pixels and uses 15.

## Parking

Run `tools/heavy.sh tools/geo/.venv/bin/python tools/models/vehicles/parked.py --keep` from the repo root to fill missing stalls in the current city. Use `--input old.json --output candidate.json` for a separate comparison. Omitting both `--keep` and `--input` regenerates the whole city and can change row IDs. The client and server need the same generated file.

The generator combines the painted lines in `data/geo/roads.json`, the August 2024 aerial survey and the strip shops’ local stall measurements. It avoids the drive-up routes in `tools/city/ground/forecourts.json`. The Square leaves space for planters, lamp posts and awnings. Sewell uses the perimeter lots. The campus rows skip garage roofs. `parking-areas.mjs` reads the campaign’s computed start and area coordinates. To promote a stall into the physical 45% of the list, the generator exchanges its row with distant scenery outside all mission zones. It keeps the displaced scenery in the file.

`belongings.ts` puts a packing box, books, a backpack or nothing on each front passenger seat according to the car’s seed. Three instanced meshes serve the entire scene within 7 m on Low and 14 m on Medium and High. They follow the body during shoves and disappear on destroyed or overturned cars.

Check the mission roster and snapshot restoration on a fresh page with the following command. Change the mission, tier and backend as needed.

```sh
node tools/bench/shot.mjs --query 'only=render,terrain,buildings,vehicles&play&mission=01-quiet-hours&tier=high' --eval tools/models/vehicles/check-parking.js
```

## For the simulation

`specs.ts` and `siege-specs.ts` are plain data with no imports, safe in the worker and in Node. All in metres, vehicle frame: x right, y up, **-z forward**, origin on the ground midway between the axles (boat: on the waterline, centre).

- `SPECS[kind].boxes`: compound collision shape. `wheels`: hub centres at rest, radius, suspension travel, steer and drive flags. `mass`, `centerOfMass`, `topSpeed`.
- `VehicleState.position` is that origin, `rotation` the chassis rotation. Do not add suspension or body roll: the view derives them from the acceleration and from the ground under each wheel.
- `steer` is -1 (left) to 1 (right). `wheelSpin` is the accumulated wheel angle in radians for a wheel of 0.35 m, positive forward. `health` is in points; `handling.ts` repeats the full health of each kind from `src/sim/vehicles.ts` and has to change with it. Below 70% the engine steams, below 40% it smokes, below 15% it burns, at 0 the wreck chars.
- Parked cars: `parked.json`, written by `tools/models/vehicles/parked.py`, flags 1 looted, 2 on its roof, 4 on its side, 8 burnt, 16 crashed. Near a mission the view draws exactly the rows of `parkedForMission` on every tier and follows `snapshot.parked`: place, health, burn, and back to the start when a row is missing. Rows inside the mission's reach that the host leaves out are not drawn, because nobody could touch them. Rows beyond it are scenery. Glass, dents, holes and arrows stay on each machine. What a burst tank does to a car comes from its seed, so everyone sees the same wreck.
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

`vehicles.setSiege(states)` once per frame with every machine, seen or not. `characters/army/support.ts` does it for the soldiers' engines. A state is `{ id, kind, position, rotation, health, windup, pushing }`. The machine keeps its own time: `windup` (0 to 1) leads up to the shot, a `projectile` event or the end of the windup lets go, then the crew hauls it back. `pushing` against a wall makes a ram batter and a tower drop its ramp. Hits knock boards off for show. At `health` 0 it falls into timber, and a tower topples. `phase` overrides the clock for test pages.

## For the stage

`vehicles.frame(id, matrix)` is the body as it leans and bounces. Use it for anything strapped on, such as fuel cans on a boot. Doors open by themselves for whoever gets in or out; `openDoor(id, 'trunk', true)` is there for the rest.
