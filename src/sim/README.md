# Simulation

A host calls `createSim(config, {mission, ground, tiles})`, forwards each player's most recent frame with `input(id, frame)`, then calls `tick()` 30 times per second. The step borrows the same snapshot and event array each time. Post them to a worker port immediately or clone them before retaining history. No wall clock, filesystem, package loader, DOM or graphics runtime is needed inside the simulation.

* [Mission authoring](MISSIONS.md) covers registration, objectives, actions and hooks. An unregistered id with no supplied mission produces an empty practice plane. Pass both city buffers and mission data in solo and hosted sessions.
* [Movement](../shared/movement.ts) exports `stepMovement(player, frame, query)`. Use the same panel mask and terrain on the client. The function returns a fresh state by default. The fourth argument permits recycled output storage. Preserve `motion` through prediction corrections.
* [Weapon profiles](../shared/weapons.ts) use metres, radians and ticks, except for rpm. Slots start at zero. Default order is pistol, pump shotgun, hunting rifle, knife. Pickups append new weapons. Use takes a nearby item, boards or exits a vehicle, works a trebuchet or revives a teammate. Hold use while down for the solo rescue. Sprint plus melee kicks. Throw uses a separately tracked grenade pouch.
* [Army](army.ts) reserves 3,000 slots for a mission including deaths. Dead entries retain their final pose index. Render corpses from seeded death events. The nearest 800 living units update in full. Other units advance every eighth tick and never initiate strikes. Enemies lock their aim before striking. Three close attacks and five ranged attacks per player can be winding up at once.
* [World](world.ts) uses metre-scale flow fields, a panel broad phase, pitched panel boxes, opening masks and damage propagation. The flow field is local to a player and uses a single height layer. Large stacked interiors, upper-storey routes and real city panel density need additional validation.
* `save()` is an in-memory, structured-cloneable same-build checkpoint. Supply the same mission and tile order on restore. The host owns durable persistence and network tick numbering.

## Reproducible checks

Run from the repository root with Node's TypeScript stripping.

```sh
node --experimental-strip-types --test tests/sim.test.ts tests/sim/*.test.ts
node --experimental-strip-types tests/sim/bots.ts 50
node --experimental-strip-types tests/sim/navigation.ts
node tools/bench/shot.mjs --query 'only=none&tier=low' --size 1280x720 --eval tests/sim/eye.js
```

The bot benchmark exercises repeatable aim, retreat and reload behavior. Each trial ends on the first down, the last kill, or 30 seconds. The novice updates aim every eight ticks and the careful bot every three, strafes, backs away from crowds and compensates for arc. A bot only uses the weapon under test. A failed clear can be an ammo shortage or timeout as well as a down.

The performance run uses four continuously firing players with health refreshed, 800 full-detail soldiers out of 3,000 and two test walls. It discards 120 warmup ticks and samples the next 660. The separate navigation benchmark checks another 500 ticks using 308 synthetic panels and the local height asset when present. Its wall sweep moves a thin wall through 100 offsets with eight soldiers per run. The eye-level harness uses stand-ins solely to check a shield line crossing a wall corner. These checks isolate simulation behavior from finished art and campaign scripting.

## Specialist integration

Play a mission with a director or author individual spawns. [Mission authoring](MISSIONS.md) includes the prop and phase APIs. The ten default combinations are defined in [director.ts](director.ts). Each eligible group appears once per rotation. The last three are excluded when a new rotation starts. After every third scheduled encounter the director also waits for three seconds without a loud noise or damage to a player. A completed horn call can interrupt that lull. A blocked entrance defers the entire formation.

The renderer can use the following optional snapshot values. Times are remaining simulation ticks at 30 Hz.

* Player netTicks, blindTicks and markedTicks indicate restraint, a lamp flash and falcon detection. Restraint is also applied in the shared predictor. Smoke and flashes affect aim on the host.
* Smoke volumes carry the source soldier id, center, radius and ticks. Birds carry the handler id, world position, player target and ticks. Shooting the bird and hitting the lure are separate hit tests.
* Duel carries both participants, center, radius and acceptance. Props carry the authored id, position and activation state. bossPhase names the current protected phase. lightsOut is the remaining local blackout timer.
* The top three bits of soldier flags encode the contingent. Values 1 through 6 follow CONTINGENTS in the shared look table. Zero preserves legacy unassigned behavior. Named bosses and contingents use the same packed appearance seed as the character renderer. Bits 0 through 4 retain their previous meanings.
* The solver uses existing animation ids and phase for wind-ups. Mission signals include encounter/<id>, duel/challenge, duel/accepted, duel/broken, prop ids and boss phase ids.

## Variety checks

Run `node --experimental-strip-types tests/sim/variety.ts 24` for 24 seeded tours and 624 paired-scenario trials. The tour bot has replenished health and ammo, turns toward the nearest target and stops after 12 encounters or three simulated minutes. The specialist bot has normal health. Its seven-second trials compare standing still against responding to the specific telegraph. Support specialists get a relevant ally, a gun or a roof. The net test also uses a second player on some seeds. Counter counts measure successful actions and may exceed the number of trials. Ability counts include deploying equipment even if it is immediately destroyed. Marking counts as impaired time but does not inhibit movement. Compare within each row because the fixtures differ.

Run `node --experimental-strip-types tests/sim/stress.ts` for four players against 3,000 soldiers with all ten compositions represented. Real times are wall-clock milliseconds per tick. Process time adds CPU use across process threads and can exceed wall time. Shared machine load can introduce scheduling delays.
