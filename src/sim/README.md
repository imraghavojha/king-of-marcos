# Simulation

A host calls `createSim(config, {mission, ground, tiles})`, forwards each player's most recent frame with `input(id, frame)`, then calls `tick()` 30 times per second. The step borrows the same snapshot and event array each time. Post them to a worker port immediately or clone them before retaining history. No wall clock, filesystem, package loader, DOM or graphics runtime is needed inside the simulation.

* [Mission authoring](MISSIONS.md) covers acts, population and director, [the reference](MISSIONS-REFERENCE.md) single actions and the old objectives. An unregistered id with no supplied mission produces an empty practice plane. Pass both city buffers and mission data in solo and hosted sessions.
* [Movement](../shared/movement.ts) exports `stepMovement(player, frame, query)`. Use the same panel mask and terrain on the client. The function returns a fresh state by default. The fourth argument permits recycled output storage. Preserve `motion` and `parked` through prediction corrections. A predictor with no live vehicle list uses the nearby parked footprints sent with the player. Boats use their deck collision. The same overlap recovery runs on the host and predictor.
* [Weapon profiles](../shared/weapons.ts) use metres, radians and ticks, except for rpm. Slots start at zero. Default order is pistol, pump shotgun, hunting rifle, knife. Pickups append new weapons. Walking within 2 m collects useful supplies with clear sight. Use takes a weapon, boards or exits a vehicle, works a trebuchet or revives a teammate. Hold use while down for the solo rescue. Sprint plus melee kicks. Throw uses a separately tracked grenade pouch.
* [Army](army.ts) reserves 3,000 slots for a mission including deaths. Dead entries retain their final pose index. Render corpses from seeded death events. The nearest 800 living units update in full. Other units advance every eighth tick and never initiate strikes. Enemies lock their aim before striking. Three close attacks and two ranged attacks per player can be winding up at once. An advancing ram within 40 m or a falcon mark limits ranged wind-ups to one. A rolling 30-tick window accepts at most two ranged impacts per player. The audio client must play the spatial rangedWarning event at the beginning of the wind-up. The event gives soldier, target player, unit, position and ticks until release.
* **The dead lie on something** ([rest.ts](rest.ts)). Whoever dies on a rung, in a throw or led by a script falls until something holds him, and falls again within half a second when a wall, a floor or a piece goes from under him. On a piece or in a boat he goes with it. A mission need do nothing for it, and nobody who lives is touched. `tests/missions/dead-lie.test.ts` plays missions 4, 6, 9 and 16 and looks at every dead man.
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

Play a mission with a director or author individual spawns. [The reference](MISSIONS-REFERENCE.md) includes the prop and phase APIs. The ten default combinations are defined in [director.ts](director.ts). Each eligible group appears once per rotation. The last three are excluded when a new rotation starts. After every third scheduled encounter the director also waits for three seconds without a loud noise or damage to a player. A completed horn call can interrupt that lull. A blocked entrance defers the entire formation.

For a falling group of at least three panels or 100 kg, `collapseWarning` names the building, panel indices, position, seed and remaining ticks. A simultaneous downward `impact` cues dust and sound on the existing effects paths. The group remains solid for 45 ticks, then each piece falls and strikes whoever is under it when it arrives (`s.drops`): 50 damage at most, one piece in 3 s for each player. Intact floors shield anyone beneath. A plasterboard wall whose board is shot away still carries on its studs, until the floor it stands on is gone.

The renderer can use the following optional snapshot values. Times are remaining simulation ticks at 30 Hz.

* `weaponsLowered` applies to the whole party. See [truces](MISSIONS-REFERENCE.md#truces-spectators-and-people) for how player input can end it.
* Player netTicks, blindTicks and markedTicks indicate restraint, a lamp flash and falcon detection. Restraint is also applied in the shared predictor. Smoke and flashes affect aim on the host.
* Player dragging is the id of the friend (a number) or wounded person (a string) being dragged, and draggedBy the id of whoever drags this player. Both are absent otherwise. The shared predictor caps the pace, and a dragged player's velocity comes from the host. A wounded person being dragged has mode `drag`.
* A thrown man (`kick`, `tumble`) plays knockdown while he flies and lies, then getUp. [charges.ts](../shared/charges.ts) gives the place of a raised fire pot, lamp or powder charge for a soldier's unit and phase. The host shoots at the same point, so light exactly that one.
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


## Cars and players on foot

[cars.ts](cars.ts), always. A car is solid and heavy for a player on foot, and it costs him no health: a friend may be at the wheel. The car's own side, its brakes, dents and what it pays, is in [vehicles.ts](vehicles.ts), which says in every tick whom it touches: `carMeets(g)`.

| Speed it meets him with | What happens |
| --- | --- |
| under 0.6 m/s | It stands. It is a wall, whoever sits in it |
| under 2.5 m/s | It pushes him along or aside |
| 2.5 m/s to 15 km/h | He stumbles aside |
| 15 km/h and more | He is thrown ahead of it and to the side, lies for 1.2 s and gets up |

In the same tick he is out ahead of it, so it is never inside him, and nobody ends up on its roof. A blow along its side counts a third. The same player is hit at most once in 4 s and falls at most once in 8, until then the car only pushes. Nobody is hit who dives, rolls, is in the air, hangs, swims, is held, hooked, dragged, carried or down, stands on a moving floor, or got out in the last 0.7 s.

- Soldiers: from 15 km/h whoever lives through it is thrown (`topple()` in [kick.ts](kick.ts)), below that he is pushed aside. `wound()` and its numbers are unchanged. `meetMen()` leaves nobody inside a car that a player drives.
- Nobody is thrown by what he could not have noticed: a car has to be under way for 2 s (`car/off/<id>`), one with nobody in it and no route only pushes below 10 km/h, and a loose horse always. A car that a mission drives leaves nobody inside it either, its own men included.
- `{ cars: 'soft' }` switches it off in a mission, `{ cars: 'solid' }` on again.
- `meetCars()` and `meetMen()` run at the end of the tick. With tyres (`?car=2`) `bump(g, vehicle)` says which share of its speed the car owes, and a car faster than 7 m/s that comes from behind sends the mission event `car/warns` with its place about a second ahead, for a horn or tyres.
- His own machine is told through `swept`, `floored` and his speed. A push grows and fades over a few ticks, because that machine carries on with the last one until it hears of the next. Whoever is thrown is told once how fast the car has him before it, and to which side he comes off it.

Tests: `tests/sim/cars.test.ts`, and four players at 80 and 150 ms in `tests/net/cars.test.ts`.

## Prompt, pickups and late joins

Read `player.use` on the authoritative snapshot for the E prompt. The post-tick query calls the same interaction function as a press and checks cover, available seats, prop activation, current boss position, reload time on a captured engine and eligibility to revive. It returns `null` when no action is available. `take` means a weapon, `help` means revive or cut a net, `carry` lifts a wounded person, `drop` puts them down, `drag` pulls somebody along or would if he walks backwards as now, `free` (held 0.4 s) takes a friend off a hook, `pull` (use or melee, five times) tears himself off one, `jam` (held 0.8 s) puts a brick on a pedal, `drive` boards or exits and `work` operates a prop, engine or objective. Traversing a broken deck lip uses movement, with no E prompt.

A living player on foot can automatically collect a reachable supply. Each item goes to the first eligible player in the simulation roster. A full player leaves it for the next person. Medkits heal to 100. Repair kits restore the nearest damaged working vehicle within 6 m with a clear line to it. Wrecks remain wrecks. Ammunition adds up to three magazines to one firearm, capped at its `startingReserve`. The equipped or last firearm has priority if eligible. Otherwise the gun with the fewest magazine equivalents left receives it. Dropped weapons are excluded.

Where little lies about (`supplies: 'army'` or `'lean'`) the game sees to it that nobody is empty for long, and that nobody is ever full for nothing. [salvage.ts](salvage.ts), on every level: a man who falls within 25 m of somebody low drops a `handful()` (every 6 s for somebody empty, every 15 s for somebody low). Whoever is empty takes one from every fallen man he walks over, and half a magazine out of the bag of a friend within 5 m who keeps a whole one. Once in an act a crossbowman leaves his bow, once in a mission a spearman his pole. [ease.ts](ease.ts), not on hard: whoever is down to half a magazine with enemies about has a box put on his way to the goal, 5 to 18 m along the floor and never where anybody can see it appear. After 7 s with nothing he finds a last handful in his own pocket. `tools/lab/dry.ts` measures it.

An empty gun (`swapGun()` in [guns.ts](guns.ts)): the trigger strikes whoever stands at arm's length. With nobody there it brings up the fullest other gun, else the pole, else the knife, ready after 9 ticks. From the blade he goes back to the gun as soon as he has rounds for it. A gun he takes with an empty one in his hands goes into them. The event `swap` tells his own machine, which asks for that slot from then on.

Listen for `{ type: 'supply', player, reward, amount, weapon? }` for automatic collections. The reward is `ammo`, `heal` or `repair`. Amount is rounds or restored health, and ammunition includes the receiving weapon. Manual weapon collections still send `pickup`.

Read `snapshot.objective.startTick` with the snapshot tick for late-join staging. Both use the simulation clock at 30 Hz. The origin follows the objective's elapsed-time clock during an opening hold and rewinds with a restored checkpoint. Codec version 2 includes the prompt, origin and supply events. Deploy matching clients and hosts.

## What a player holds, and what holds him

`player.holding` is `bottle`, `brick` or `phone`. The throwing key belongs to it before any grenade: `player.arming` while it is down, thrown when it is let go. `src/shared/toss.ts` has the arc that both the simulation and the client use. `player.floored` counts down after a fall with somebody on his shoulders. `player.hooked` is the hookman's id and `player.hookedAt` the tick it began. Both are part of `stepMovement`, so the player's own machine moves him the same way. The rope's speed comes from the host as his velocity, as with `draggedBy`.

Also in the snapshot: `phones[].until`, `vehicle.runaway` (both ticks), `tanks[].on` (vehicle id) and `people[].health`. Events: `pocket`, `clatter`, `heard`, `ring`, `jam`, `loaded`, `crash`, `hook`, `tug`, `unhook`, `felled`, `faint`. Their fields are described in `src/shared/types.ts`.

## Water and short climbs

The courtyard water surface and polygon come from the same Arba clubhouse fixture data as the stage renderer. Its level is −32 m. The flat basin has about 1.10 m of water above the compiled floor, so the local swimming threshold is 1.05 m. The sloping beach transitions back to walking. River behavior keeps its existing threshold.

A small, broken raised-floor panel can expose a climb out. The collision query checks nearby standing room, the vertical pull and the path over the lip. A player pressing toward an exit uses the ordinary mantle, and followers and soldiers can take the same route. Temporarily hidden scenery never creates a climb. Followers check knee height as well as eye height on the way to cover or another player.

## How soldiers react

[nerve.ts](nerve.ts) runs before the army moves and covers every living man, posed and distant ones too. It reads the tick's `shot`, `explosion` and `soldierDeath` events. Nothing has to call it.

* **Start.** Within 10 m of a shooter, a death or a blast, or 2.5 m of a bullet's path, a man starts after 1 to 8 ticks. Further away the delay grows with distance, up to the weapon's noise radius, so the start runs down a column. He plays `stagger` and turns to the source. He will not start again for 3 to 7 seconds, so steady fire cannot freeze a crowd. An attack already begun goes on.
* **Decision.** Shields up, brace, step into cover or out of line, kneel, run (dropping the shield) or charge. It depends on unit, contingent, morale and a repeatable roll per man.
* **Posed men.** One within 14 m of the shooter, near a death or a bullet's path, or hurt, leaves his pose and fights. At most eight per player are up at once, and the next step out as those fall. The others stop what they were doing, turn and stand guard under the mission's control. Spectators only react within 3 m, by running. Nobody reacts while weapons are lowered or during an accepted duel.

For populations and directors: set `army.calm[i] = 1` for a man who should look up but fight only when hurt or told to join, and use `noticed(g, i)` to ask whether a man is in the fight. `{ group, pose: 'join' }` still wakes a whole group at once, without the limit.

`node --experimental-strip-types tests/sim/fights.ts` prints reaction times, share facing the shooter, simultaneous strikers and the worst second of damage. `tools/heavy.sh node --experimental-strip-types tests/sim/nerve-cost.ts` prints milliseconds per tick.

## How soldiers fight

Each contingent has a way of its own, see [MANNERS.md](MANNERS.md) and [manner.ts](manner.ts). It comes before **Front**, **A few** and **Shield wall** below, which hold for men without a contingent.

Rules in [pressure.ts](pressure.ts), set by `SessionConfig.difficulty`, 'easy', 'regular' (when left out) or 'hard':

| | easy | regular | hard |
|---|---|---|---|
| Men striking one player at once | 1 and 1 marksman | 2 and 1 marksman | 3 and 1 marksman |
| Damage in any second from blows, arrows and fire | 45 | 45 | 45 |
| Warning before a blow or shot, compared with regular | 1.4 | 1 | 0.7, never under 11 ticks |
| Men who come within 8 m at first | 2 | 3 | 5 |

Falls, blasts, crushing and vehicles are not limited. `hurt(..., soft)` decides: pass `true` for a soldier's attack. Every hit pushes the player. A point (spear, lance) misses someone who stepped 0.85 m aside, an edge misses someone who left its arc, and everything misses a dive or roll. A player's own fall ([drop.ts](drop.ts)) hurts from 4 m on (15 health, more with every metre) and leaves him down from 8 m on. Free are: being thrown by a blow or a set piece, leaving something that carries him, landing on something that moves, water deeper than 0.8 m, and whatever he fell before somebody moved him.

* **Front** ([front.ts](front.ts)). By default the mass keeps 12 to 25 m away, shuffles, shouts, lifts shields and steps back when somebody falls. Only 3 men (hard: 5) come within 8 m, one more for every friend within 14 m. The next leaves the front 0.8 to 1.5 s after one falls. The mass gets deeper with its size, up to about 45 m, and is as wide as its men can fill. `army.cast[i]` marks those who have come out. A place is taken only within 10 m of the player (and kept out to 12), or while he strikes: `holds()`. Whoever is further off is on his way and blocks nobody; [drive.ts](drive.ts) counts in the same way. Nobody waits in a doorway or a passage, or where he cannot see the player. Around a player under a roof the front stays outside.
* **Second side** ([second.ts](second.ts)). Only where a mission asks for it: one announced shot from beside the front, and a few who go round. See MISSIONS.md.
* **A fight that goes on** ([feed.ts](feed.ts)). Also only on request, from three players on: the next group is on its way when half of the last is down, and comes from round a corner. See MISSIONS.md.
* **Leaning in.** The longer a player loses no health, the closer they stand, the more come at once (up to four more), in groups of three, and the shorter their breaks. Four seconds until it begins, thirteen more until it is complete. It fades within seconds when he bleeds, and stands still while the director's mood is `fade` or `rest`. `casts[id].lean`.
* **Against somebody who shoots from one spot** (`casts[id].camp`, complete after about eight seconds): men in his line step behind something, half of the mass drifts round him, those behind him come first, marksmen shoot more often, and smoke pots land between him and them. The next group comes through the smoke.
* **A dozen dead on the same ground,** and the rest draw back and come from another side for 30 s.
* **A few** ([squad.ts](squad.ts)). Two to twelve men are a squad, not a crowd (`squads[id]`). A quarter of them, shields first, keep the player busy. The others go round him on both sides. Whoever is aimed at breaks out of the line or behind something. Against somebody who shoots they throw smoke, gather in it 6 m from him and come out of it together, also when he reloads or most of them stand where he does not look. If he gets 8 m away from where they began, they have to start again. They hit no harder and strike no more at once than anybody else. `tests/sim/squads.ts` measures it.
* **Room** ([space.ts](space.ts)). Round every living player there are about 1.85 m that only those enter who strike, grab or carry out an order, or whose turn is next: one more than may strike at once. The others stop at the edge, shout, raise what they carry, dare a step and jump back. The edge is uneven and breathes. The player's shot opens it by 0.75 m, a blast nearby by 1.6 m, for two and a half seconds; reloading pulls it in by 0.3 m. Behind him, where the lens is, at most two men come closer than 3.65 m. Two players back to back share one ring. Not for riders, dogs, commanders, men in a band, a shield wall that pushes, those who hold on to a tipping floor, or a stampede. Nobody is pushed through a wall, so corridors stay tight.
* **Pushing through.** Whoever runs into the edge makes them stumble aside, iron and shields more slowly. Where more than three stand packed in front of him (`guards[id].mass`) he only gets on step by step, about 2 m/s through nine hundred. `player.crush` holds how tightly each of eight directions is closed, two bits each, and `stepMovement` obeys it on host and client alike. Bodies slow him down and never stop him; an arm round his neck and a crowd in flight do. Diving or sliding into them knocks them over. `tests/sim/breach.ts` counts who stands where.
* **Shove and grab.** 14 ticks of warning, no real damage. A grab lasts 42 ticks and ends when that man is hurt or the player dives.
* **Behind.** An attack that starts outside the player's view begins with 11 ticks of shouting and sends `rangedWarning` with the soldier's own unit. The event is therefore no longer only for marksmen.
* **Shield wall** ([walls.ts](walls.ts)). Four or more shields with a clear line to a player form ranks of up to nine, spears behind. It takes a step every 24 ticks, turns slowly and closes gaps, stands with the front for about 13 s, then pushes to contact for about 13 s and withdraws.
* **Ways** ([ways.ts](ways.ts)). One man in three, and dogs and riders, takes a route that avoids the others' last six metres. If the way round is long, men break a closed window or door within 9 m of the player and come through it. They climb what they can see over.
* **Riders** pass through and come round again.
* **Control** ([control.ts](control.ts)). Whatever takes a player's control away (net, hook, dog, grab, stun) asks `mayControl()` first and reports with `took()`. One at a time for each player, 20 s apart, 8 s after a miss, and never while somebody else strikes. Two nets in a mission.
* **Groups with an idea** ([bands.ts](bands.ts)). A plan gives a group roles, phases and a way to break. How to write one: [BANDS.md](BANDS.md).
* **Blasts.** `explode()` calls `blasted()` in [nerve.ts](nerve.ts), also when a mission sets it off. Men between the deadly radius and 2.2 times that (at most 9 m more), with nothing in between, stagger, duck for 1 to 3 s (`army.deaf[i]` is the tick it ends), strike nobody and leave their wall or turn.
* **A knife in the back** kills anybody but a commander. He loses at least 22% of his health, staggers and throws the player off, and for 5 s takes only a scratch from another. The event `mission` with phase `boss/stabbed` and the counter of that name let a mission answer.
* **Armour** ([armour.ts](armour.ts)). `army.armour[i]` follows what the man visibly wears, worked out once in `spawn`: plate, coat of plates, mail or nothing for torso, head, arms and legs. A pistol goes through a coat of plates and through limb plate only when it hits squarely, and never through a breastplate. Stopped by armour, a bullet still does 30% as a blow, without a stagger. Below 0.92 m a breastplate leaves only mail. The same holds for commanders: the Archivist's robe stops nothing. Clear the head's bits in `army.armour[i]` together with `flags & 2` when he loses his helmet.

## Herds

[herd.ts](herd.ts). A whole group in poses moves as one. It does not fight and costs next to nothing: 3,000 men in a press take 0.25 ms per tick.

| Action | |
|---|---|
| `{ herd: 'group', way: [a, b, c], width: 9 }` | Stampede: they run along the points at 5 m/s (`pace`), each in his own lane, and carry players with them. Whoever reaches the end unseen is gone |
| `{ herd: 'group', way: [a], press: true, width: 12 }` | Press: they push slowly towards the point, body against body. For a breach. Whoever is hurt or roused leaves the herd and fights. Men within 4.6 m of a player close in on him up to the edge of his room, so a gap shot into the mass closes |
| `{ herd: 'group', way: null }` | It ends |

The points are joined by straight lines, so put one at every corner. `player.swept` is the velocity with which a crowd takes a player along, `player.crush` what its bodies close. Both are obeyed by `stepMovement`, so the client predicts them.

## On ground that moves

[slabs.ts](slabs.ts), on top of heave.ts. A man who holds on to a tipping floor keeps shooting if he is a marksman, throws something otherwise, and grabs a player who comes within 1.5 m. Men who stand on another slab than the player, with air between, do not walk: they throw (26 ticks of warning, 17 damage, in the marksmen's turn), shake their shields and wait.

Whoever has nothing under him falls, whatever he was about to do. That is one rule for everybody, `unsupported()` and `lost()` in [authority.ts](authority.ts), at the end of a tick and after everybody has moved. A soldier with a pose falls like one who was kicked (`drop()` in kick.ts) if it is deeper than 1.2 m, lies, gets up and fights; a spectator or a `calm` man runs. One in a flinch, a daze or a push goes on falling through it. Somebody of the stage falls if the floor he stood on is gone. Whoever hangs on something, climbs, is thrown, or stands on a boat or a moving piece stays, and so does somebody whom his scene has put in the air.

## Courage

[nerve.ts](nerve.ts). A sergeant or a bearer holds twenty to thirty men, so give a crowd one for that many. When he falls, everybody within 25 m stops and looks for 0.4 s. Then about 60% run for 8 to 12 s, 25% stand with shields up and 15% go for his killer. Pilgrims run most, the household and the Lantern Brothers least, penitents never. Knights stand or attack.

Who runs drops his shield and looks for a place the shooter cannot see, round the nearer end of a wall if need be. There he waits, comes to himself, and returns. A priest, drummer, bearer or sergeant within 12 m brings men back sooner. Counters: `courage/officer`, `courage/run`, `courage/stand`, `courage/rage`.

## Noticing

[wits.ts](wits.ts). For men in poses: `army.wits[i]`, 0 to 100. At 25 he looks up and turns, at 55 he walks over, at 80 he stops and calls out and those within 12 m look too, at 100 he gets up and his troop with him. It falls again when nothing more happens, and he goes home. Distance, the angle of his view, light, fog, crouching and speed decide how fast it rises. Behind him he only hears steps. Calm men never get further than looking up. In a host of more than 24, one man being sure does not wake the others. Two of a troop walk over at once, and eight in all.

## Bodies, wounds and falls

[body.ts](body.ts), the contract with whoever draws them is [BODY.md](BODY.md). A leg shot makes him limp (half his pace) or go down on one knee for 7 to 12 s, where he still strikes and throws. An arm shot takes what he holds: a weapon (fists reach 1.3 m and do 40%) or, on the left, the shield. A stagger that meets stairs or an edge is a fall, and whoever is pushed into others takes them along. Players only fall when a soldier shoves them (14 ticks of warning) with their back to a drop, under the rules of control.ts. Nobody has more health than before.

## Fear and mercy

[mercy.ts](mercy.ts). Now and then one of them begs, throws his weapon down and backs away, plays dead, or drags a wounded friend out. One such scene at a time, at least 50 s apart, never the Lantern Brothers. Whoever is let go leaves for good once nobody sees him. Whoever is shot has up to three others at the player's throat, and for four minutes nobody gives up. `mission` events `mercy/beg|drops|dead|helps|spared|shot`. `remaining()` does not count men who have given up.

**It is seen before it is understood.** Whoever begs or gives up opens his hands first: what he carried falls at his feet, both arms go up within half a second (`letGo`), and only then he is on his knees (`beg`) or backs off with his hands up (`handsUp`), looking at you. The signal `mercy/pleads/<contingent>` comes 0.3 s after the start and then every 2.8 s, for his voice. No line of text anywhere.

## Before they notice anybody

[pastime.ts](pastime.ts), used through [MISSIONS.md](MISSIONS.md#population). Every group that waits, halts or has lost the players takes up one thing after another: `fire`, `chest`, `argue`, `pray`, `car`, `fallen`, `dice`, `small`. 15 to 70 s each, 4 to 12 s between two, never one of its last two again if there is a choice. What suits them depends on what they were placed for and on their contingent. It begins within 105 m of a player, so it is under way when he comes round the corner. It asks `gesture.ts` for the movements and touches neither the shared dice nor anybody who is awake. `pastimeOf(g, squad)` for tests and the lab.

## Ranks that react

[ranks.ts](ranks.ts). Men a mission has told to stand (`steady` far beyond `HELD`) used to do nothing when somebody was shot beside them. Now they hold their place, but like people. Within 5 m all of them, up to 8 m some: they flinch, shields come up towards the shooter, one looks at the dead man, a sergeant shouts, somebody closes the gap about two seconds later, and now and then a frightened one steps back and is pushed forward again. After four deaths within 7 m and 12 s that part of the ranks, in its whole depth, goes 10 m out of range together and comes back 13 s later. One bullet through three men counts once.

It is laid over whatever the mission does: `leaveRanks()` takes it off at the start of the movement, `takeRanks()` puts it on at the end, so nobody who moves the men has to know about it. Men a mission leads (`patrol`) only flinch, look and turn, they never leave their place. Never in a truce, in an accepted duel, or for the groups in `Mission.unmoved`. Own hash instead of the shared dice, state in `s.ranks`. Phases `ranks/shout` and `ranks/back` for sound. About 0.1 ms a tick with 400 men and a death every two seconds.

[glance.ts](glance.ts). Something big falls, breaks or blows up (`heave` hit or break from energy 0.3, `collapse`, `explosion`), up to 30 m away, 15 m behind a wall: whoever is near ducks or jumps aside, the others turn head and shoulders to it, up to two point, a sergeant shouts, one goes a few steps to look, each 0.1 to 0.8 s later than it happened and for one to three seconds. Who has his hands full or kneels at something only turns his shoulders, a patrol stops and catches up, a man in a fight flinches within 10 m and nothing else. At a death only those whom nerve.ts and ranks.ts do not reach. It is only seen: laid over the men like the ranks (`leaveGlances()`, `takeGlances()`), own hash instead of the shared dice, nobody joins a fight or notices a player because of it. Nothing to call; `Mission.unmoved` leaves groups out. `glance(game, at)` for something the simulation cannot know.

[shock.ts](shock.ts). Something big strikes in the middle of men who sit, stand or fight: a roof comes in, a wall falls. The mission calls `shock(game, { at })` in that tick. For about three seconds nobody is a soldier: the nearest is thrown over, two cover their heads, one pulls his captain down, one draws and turns this way and that because he does not know at whom, the others jump up, step back and stare. Nobody strikes a blow in that time, nobody is hurt by it, and afterwards each goes back to what he did. It works in a truce too, when `nerve.ts` is silent, and is laid over the mission like the ranks (`leaveShock()`, `takeShock()`).

## Chase

[chase.ts](chase.ts). When a player leaves, those called out run at 5.9 m/s (levies), 5.4 (mail) or 4.6 (plate) for five seconds and strike while they run, then they are out of breath. So a jog (4.8) is not safe and a sprint is. Dogs run 8.2 for as long. A shield wall breaks up when he turns his back on it.

## Watching the roofs

[lookout.ts](lookout.ts). Men with `army.skyward` (from `{ orders: group, lookUp: 3 }` or an answer) shade their eyes and look along the roofs while they stand. Who sees a player more than 2.2 m above him points at him for 2.8 s and sends `mission` with phase `lookout/points` and `at`; those within 12 m turn and look up too. Then the troop does without an arm for 7 s. Animations `spot` and `point`.

## Nobody walks in somebody else

[lanes.ts](lanes.ts). Whoever moves men in poses 7 and 8 along a way (a patrol, a march, a flight, a mission's own mover) puts them on their line in every tick, so two groups on one line would overlap. Each man has a lane beside it, up to 0.95 m, or falls back where there is no room. `leaveLanes()` takes that off before habits, director and acts run, `takeLanes()` puts it on afterwards. A mover need know nothing of it, as long as it runs between the two.

[horse.ts](horse.ts). A horse is as long as it looks, 2.5 m. After everybody has moved, head and croup are held out of walls, parked cars and other horses: it takes the wider bend, turns where it stands or backs up. Held for two seconds it squeezes through, and from a dead end it goes back. In a mission with `firmHorses` it goes through nothing: it goes back to where it stood free and looks for another way, or is further along it if nobody sees that.

## Nobody walks on the spot

A man who is stopped goes on along the wall that stopped him ([slide.ts](slide.ts)), at whatever angle it stands: `world.blocked()` leaves its box in `world.stopped`. In a doorway he goes on through the wall instead. Only then come x and z, and last the diagonals.

`balk()` in [recovery.ts](recovery.ts). Who gets nowhere for a second stops moving his legs. After two and a half he gives up, shouts or stands for a while, and tries another way (`army.balked`). After three times in one place, unseen, he is put back on the map. Right under or over a player with no way there, he steps back until he can see him, points, shouts and throws (`army.aloof`). `tests/sim/stuck.ts` counts such men in all missions, with bots. `hangs` there are whole seconds in which every step of an awake man was refused.

## Far ranks

A man beyond 13.5 m who is not attacking, jammed or on a detour thinks every fourth tick, beyond 38 m every eighth, and glides at constant speed in between (`coast`, `glideX/Y/Z`). The end of the glide is checked before it begins. Code that changes such a man from outside need do nothing special: a wound, a start, a wind-up or being called out ends the glide.

`node --experimental-strip-types --no-warnings tests/sim/tick-cost.ts 4 4` measures a tick with 300 awake men. Keep the 95th percentile under 1.5 ms.

## What a soldier's state looks like in a snapshot

For renderers. 30 ticks are a second. `yaw` always already points the right way. Network views carry `anim` but not `pose`.

| State | anim | pose | phase | Lasts |
|---|---|---|---|---|
| Start (jerk and turn) | stagger | 0, or 3 if he stays at his post | 0 up to 0.95 | 9 to 12 ticks, later ones 6 |
| Hit and pushed | stagger, knockdown if hard | 0 | 1 - left / 15 | 6 or 14, bowled over 13 |
| Shield up, holding | shieldWall | 0 | runs, 1 s per loop | 30 to 60 |
| Spear lowered, holding | brace | 0 | runs | 14 to 44 |
| Praying | kneel | 0 | runs | 40 to 120 |
| Shouting an order | cheer | 0 | runs | 20 |
| Behind cover | run, then brace, or kneel behind a car | 0 | runs | 34 to 120 |
| Running away | flee, shield flag gone | 0 | runs | 80 to 200, after an officer's death 240 to 360 |
| Hiding until he is himself again | kneel or brace, facing the danger | 0 | runs | until the time above is over |
| Throwing a smoke pot | throw | 0 | runs | 12 to 16 |
| Throwing an axe, a spear, a stone across a gap | throw | 0 | 0 to 1, it flies at 1 | 26 |
| Holding on to a tipped floor | brace | 0 | runs | while it is tipped |
| In a stampede | flee, stagger when stuck | 7 | runs | until the end of the way |
| In a press | walk, brace, shieldWall, cheer | 3 | runs | until ordered otherwise |
| Suspicious: staring, walking over, calling out | brace, walk, cheer | 3, 8, 3 | runs | 1 to 5 s each |
| Charging | run, pace up to 6 m/s | 0 | runs | 60 to 120 |
| Waiting in the front | idle, walk, shieldWall, or cheer for up to 42 ticks, always facing the player | 0 | runs | until he is called |
| Stepping back when one falls | walk backwards | 0 | runs | 12 to 29 |
| In the ring | walk or run sideways, facing the player; idle | 0 | runs | until his turn |
| In a shield wall | shieldWall, spears run or brace | 0 | runs | while it stands |
| Shout before an attack from behind | cheer | 0 | 0 to 1 | 11 |
| Attack | attackHigh, attackLow, thrust, shoot, throw, operate | 0 | 0 to 1, the blow lands at 1 | 13 to 43 |
| Shove | shieldWall with a shield, else thrust | 0 | 0 to 1 | 14 |
| Grab, then holding on | cheer, then carry | 0 | 0 to 1, then unchanged | 14, then up to 42 |
| Breaking a window | attackHigh | 0 | loops, 0.5 s | until it breaks |
| Scripted poses | see `poses` in roles.ts | 1 to 8 | | until woken |

Too alike today: **start and hit** (both stagger, so a frightened man looks wounded), and **praying, and hiding behind a car** (both kneel). Next worst: an order, a shout before a blow and a reaching grab are all `cheer`; a spearman's shove is his thrust.

Wanted, to be appended to ANIMS in this order once clips exist, because an entry without a clip falls back to idle: `flinch`, `pray`, `shout`, `shove`, `grab`, `cower`. Until then nothing here changes. No new pose values are planned. Later work adds: a troop that breaks, rallies behind a corner, or looks for another way in, and men who look up, walk over and call out before the alarm.
