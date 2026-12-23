# Simulation

A host calls `createSim(config, {mission, ground, tiles})`, forwards each player's most recent frame with `input(id, frame)`, then calls `tick()` 30 times per second. The step borrows the same snapshot and event array each time. Post them to a worker port immediately or clone them before retaining history. No wall clock, filesystem, package loader, DOM or graphics runtime is needed inside the simulation.

* [Mission authoring](MISSIONS.md) covers registration, objectives, actions and hooks. An unregistered id with no supplied mission produces an empty practice plane. Pass both city buffers and mission data in solo and hosted sessions.
* [Movement](../shared/movement.ts) exports `stepMovement(player, frame, query)`. Use the same panel mask and terrain on the client. The function returns a fresh state by default. The fourth argument permits recycled output storage. Preserve `motion` and `parked` through prediction corrections. A predictor with no live vehicle list uses the nearby parked footprints sent with the player. Boats use their deck collision. The same overlap recovery runs on the host and predictor.
* [Weapon profiles](../shared/weapons.ts) use metres, radians and ticks, except for rpm. Slots start at zero. Default order is pistol, pump shotgun, hunting rifle, knife. Pickups append new weapons. Use takes a nearby item, boards or exits a vehicle, works a trebuchet or revives a teammate. Hold use while down for the solo rescue. Sprint plus melee kicks. Throw uses a separately tracked grenade pouch.
* [Army](army.ts) reserves 3,000 slots for a mission including deaths. Dead entries retain their final pose index. Render corpses from seeded death events. The nearest 800 living units update in full. Other units advance every eighth tick and never initiate strikes. Enemies lock their aim before striking. Three close attacks and two ranged attacks per player can be winding up at once. An advancing ram within 40 m or a falcon mark limits ranged wind-ups to one. A rolling 30-tick window accepts at most two ranged impacts per player. The audio client must play the spatial rangedWarning event at the beginning of the wind-up. The event gives soldier, target player, unit, position and ticks until release.
* [World](world.ts) uses metre-scale flow fields, a panel broad phase, pitched panel boxes, opening masks and damage propagation. Each local 64 m field stores up to sixteen walkable surfaces per cell. Height-matched edges connect stairs and return flights. Actors outside the local field use direct approach and avoidance. Truce groups stay out of the active budget. A stalled actor can also request a bounded detour from its own floor, at most one search per tick. The checkpoint retains the unfinished route.
* `save()` is an in-memory, structured-cloneable same-build checkpoint. Supply the same mission and tile order on restore. The host owns durable persistence and network tick numbering.

## Reproducible checks

Run from the repository root with Node's TypeScript stripping.

```sh
node --experimental-strip-types --test tests/sim.test.ts tests/sim/*.test.ts
tools/heavy.sh node --experimental-strip-types tests/sim/bots.ts 50
tools/heavy.sh node --experimental-strip-types tests/sim/navigation.ts
node tools/bench/shot.mjs --query 'only=none&tier=low' --size 1280x720 --eval tests/sim/eye.js
```

The bot benchmark exercises repeatable aim, retreat and reload behavior. Each trial ends on the first down, the last kill, or 30 seconds. The novice updates aim every eight ticks and the careful bot every three, strafes, backs away from crowds and compensates for arc. The propane bot uses its pistol to ignite thrown tanks. Other bots use only the weapon under test. A failed clear can be an ammo shortage or timeout as well as a down.

The performance run uses four continuously firing players with health refreshed, 800 full-detail soldiers out of 3,000 and two test walls. It discards 120 warmup ticks and samples the next 660. The separate navigation benchmark checks another 500 ticks using 308 synthetic panels and the local height asset when present. Its wall sweep moves a thin wall through 100 offsets with eight soldiers per run. The eye-level harness uses stand-ins solely to check a shield line crossing a wall corner. These checks isolate simulation behavior from finished art and campaign scripting.

## Specialist integration

Play a mission with a director or author individual spawns. [Mission authoring](MISSIONS.md) includes the prop and phase APIs. The ten default combinations are defined in [director.ts](director.ts). Each eligible group appears once per rotation. The last three are excluded when a new rotation starts. After every third scheduled encounter the director also waits for three seconds without a loud noise or damage to a player. A completed horn call can interrupt that lull. A blocked entrance defers the entire formation.

For a falling group of at least three panels or 800 kg, `collapseWarning` names the building, panel indices, position, seed and remaining ticks. A simultaneous downward `impact` cues dust and sound on the existing effects paths. The group remains solid for 30 ticks. Intact floors shield anyone beneath.

The renderer can use the following optional snapshot values. Times are remaining simulation ticks at 30 Hz.

* `weaponsLowered` applies to the whole party. See [truces](MISSIONS.md#truces-spectators-and-people) for how player input can end it.
* Player netTicks, blindTicks and markedTicks indicate restraint, a lamp flash and falcon detection. Restraint is also applied in the shared predictor. Smoke and flashes affect aim on the host.
* Smoke volumes carry the source soldier id, center, radius and ticks. Birds carry the handler id, world position, player target and ticks. Shooting the bird and hitting the lure are separate hit tests.
* Duel carries both participants, center, radius and acceptance. Props carry the authored id, position and activation state. bossPhase names the current protected phase. lightsOut is the remaining local blackout timer.
* The top three bits of soldier flags encode the contingent. Values 1 through 6 follow CONTINGENTS in the shared look table. Zero preserves legacy unassigned behavior. Named bosses and contingents use the same packed appearance seed as the character renderer. Bits 0 through 4 retain their previous meanings.
* The solver uses existing animation ids and phase for wind-ups. Mission signals include encounter/<id>, duel/challenge, duel/accepted, duel/broken, prop ids and boss phase ids.

## Variety checks

Run `tools/heavy.sh node --experimental-strip-types tests/sim/variety.ts 24` for 24 seeded tours and 624 paired-scenario trials. The tour bot has replenished health and ammo, turns toward the nearest target and stops after 12 encounters or three simulated minutes. The specialist bot has normal health. Its seven-second trials compare standing still against responding to the specific telegraph. Support specialists get a relevant ally, a gun or a roof. The net test also uses a second player on some seeds. Counter counts measure successful actions and may exceed the number of trials. Ability counts include deploying equipment even if it is immediately destroyed. Marking counts as impaired time but does not inhibit movement. Compare within each row because the fixtures differ.

Run `tools/heavy.sh node --experimental-strip-types tests/sim/stress.ts` for four players against 3,000 soldiers with all ten compositions represented. Real times are wall-clock milliseconds per tick. Process time adds CPU use across process threads and can exceed wall time. Shared machine load can introduce scheduling delays.


## Interior, river and vehicle checks

Run `tools/heavy.sh node --experimental-strip-types tests/sim/heroes.ts --details` after compiling the city. It checks open stair samples, then steers infantry between nearby pairs of flights in both directions. The Alkek timing uses 96 soldiers and four moving players on the real tile. Setup includes the initial navigation raster. Run `node tools/city/ground/river.mjs` to check the independent water equation, snapshot transport, drift and restoration.

For prediction, bind the latest snapshot vehicles to `world.boats`, ladder states to `world.ladderState` and copy flood changes into the height field. Boat passengers can use the seat control to stand up on deck. The handbrake uses crouch while driving. Propane fire throws, crouch rolls and crouch plus aim places a tank. Shoot the tank to ignite it. Moving bodies on the bumper update the soldier position for the drag interval. Clients that replace death poses with independent ragdolls need to follow that position during the drag.

## Predicting the driver

Import `stepVehicle` from [vehicle.ts](../shared/vehicle.ts) or from movement.ts. Call `stepVehicle(vehicle, frame, world)` once per unacknowledged input belonging to occupants[0]. It returns a new vehicle state, leaving the source untouched. Use the actual wire snapshot for corrections, including driveSpeed, slip and throttleLocked. The quaternion supplies yaw. Pass null to coast without a driver. Crowd impacts, wall damage, ejections and deck transport stay authoritative.

## Movement and stalled units

The watchdog samples travel over time. A rank pressing against an obstacle traces a panel toward the nearer end or tests a small set of lateral routes, then watches the approach if blocked. Scripted poses, special actions, attacks, deliberate support positions and seated crews retain their own rules. Up to four new detours are probed per tick. Offscreen reserves get a sidestep or brace when the next cell is full.

Doorway approaches use a short ramp up to a low sill, shared by prediction and the stair fields. A forward run at a **broken roof** can launch a gap vault up to 4.8 m if the landing is supported and the arc is clear. Crouching without use allows an intentional drop. The crossing leaves the panels destroyed and keeps normal gravity and collision active.

## Parked cars

[Shared selection](../shared/parked.ts) supplies `PARKED_PATH`, `ParkedFile`, `parkedForMission(file, mission)`, `parkingBounds` and `ParkedChange`. The input is the placement file, and the result is an array of original row indices. All tiers use the first 45% of the file in its existing order. A row qualifies within 160 m of the start or within 120 m of any mission area boundary. Each row appears once. The simulation builds collision and spatial buckets only for the qualifying rows. The full placement file is never included in a snapshot.

1. The host and solo worker should pass the same parsed file as `createSim(config, { mission, ground, tiles, parked: file })`. For browser prediction, call `world.installParked(file, mission)` once on the level's World and `world.syncParked(snapshot.parked ?? [])` before replaying inputs on **every** authoritative update, including a restore. Omission of the input file disables parked scenery for isolated test levels.
2. In the vehicle module, replace the per-tier fill fraction with iteration over `parkedForMission(file, mission)`. Reserve enough rows for that list. Keep row indices as identity even after promoting a car into the moving pool. The hardware tier still chooses mesh detail, shadows and draw distances. A local render toggle must never change room collision.
3. `Snapshot.parked` contains the absolute changes since the mission began, including settled wrecks. For each changed id, use its x, y, z, yaw and health (0–100). The height is the ground origin, with the original roof/side flags still applicable. A positive burn value counts down to detonation in ticks. Show smoke and flames while positive and a charred solid wreck at zero health. A previously changed row absent from a new snapshot returns to its file position and condition. This handles late joins, dropped packets and rewinds. `PlayerState.parked` is a separate list of nearby unoccupied **drivable** vehicles for movement replay.
4. Keep cosmetic glass, dents and paint marks, and disable independent vehicle-module impulses and random damage for these rows. The host already resolves truck contact, blasts, fire and timing. Vehicle explosions use the existing propane event. The physics hulls use yaw, a ground sample at the four tyre positions, a lower body and a cabin. Slope pitch, roll and small model appendages are approximations. `world.ray` retains its building-panel return type. For a combined camera ray compare its distance with `world.lot?.ray(...origin, ...direction, limit)` and `world.lot.distance`, using `world.lot.normal` for a closer car.

The parking test exercises prediction and a real encoder/decoder round trip with loss and rollback. Run `tools/heavy.sh node --experimental-strip-types tests/sim/bots.ts 1 --parked` for the additional 22-car crowd probe.
