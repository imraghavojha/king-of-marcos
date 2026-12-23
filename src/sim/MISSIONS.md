# Missions made of acts

New missions are written this way. The older chapters below describe `objectives` and stay until the last mission is converted. Actions, props, people and vehicles are the same in both.

```ts
import type { Mission } from '../../../src/sim/mission.ts';
import { polygon } from '../../../src/sim/region.ts';

export default {
  id: 'example', start: [0, 3, 0], objectives: [],
  weapons: [], // Empty hands. Guns are { reward: 'huntingRifle', at } in the world.
  areas: {
    flat: { center: [0, 4, 0], radius: 8, height: 1.4 },
    yard: polygon([[-40, -90], [40, -90], [40, -9], [-40, -9]], 0, 3),
    stairs: { center: [0, 3, -5], radius: 1 },
    cab: { center: [6, 0, -30], radius: 2 },
    gate: { center: [0, 0, -80], radius: 5 },
  },
  setup: [{ vehicle: 'pickup', at: [6, 0, -32], tag: 'truck' }],
  props: [{ id: 'engine', at: 'cab', via: 'use', radius: 3, work: 20, actions: [{ signal: 'truck/runs' }] }],
  acts: [
    {
      id: 'home', region: ['flat'], beacon: 'stairs', quiet: true,
      settle: [{ weather: 'fog', hour: 7 }],
      beats: [
        { id: 'riders', when: (c) => !!c.looks('gate', 90), actions: [{ signal: 'riders' }] },
        { id: 'horn', gap: 3, when: (c) => c.seen || c.noise > 20 || c.elapsed > 180, actions: [{ alert: true }, { director: true }] },
      ],
      done: (c) => c.inside('stairs'),
    },
    {
      id: 'yard', goal: 'Get the truck running', region: ['yard'],
      beacon: (c) => c.vehicle('truck')?.position ?? 'gate',
      population: [
        { id: 'fire', kind: 'camp', count: [5, 7, 9, 11] },
        { kind: 'patrol', groups: 3 },
        { kind: 'guard', at: 'gate' },
      ],
      done: (c) => c.used('engine') || c.inside('gate'),
    },
  ],
} satisfies Mission;
```

**Start.** `start`, or `starts` with one place per player. Players have joined before the first `arrive` runs.

**Region.** Names from `areas`; together they are all the ground of the act. `height` is half the height range around center y. Use it wherever floors lie above each other.

**Moving on.** The act ends when `done` is true. A living player who stands in a later act's region and not in the current one takes the mission there. So does a later `done` that turns true. Shared ground belongs to the current act. The mission never goes back.

**arrive, settle.** `arrive` runs when an act becomes current, from any state. `settle` runs once for the current act and every act in between when players skip ahead. It never runs after a normal end, so put lasting changes in `arrive` of the next act or in both.

**done** is a fact about the world. In acts count men with `c.alive('fire')`. `c.remaining()` leaves out everybody who has not noticed a player yet.

**Beats** run once, in any order. `once: false` runs again when the condition turns true again. `gap` is the number of seconds since any other beat. A beat belongs to its act and stops with it. `when` is called once per tick, also in quiet acts, until the beat has run. It may write `c.counters`. `done` must not: it is also called for acts ahead.

**Population.** Kinds: patrol, camp, guard, looters, stragglers, prisoners, horses. `at` is an exact point, an area to be somewhere in, or nothing for anywhere in the region.

- Everybody stands on ground that can be walked to, and out of sight. Only an exact `at` may be in view, and only at load. `problems(game)` from population.ts lists places nobody can walk to.
- All acts are filled at load, except on ground an earlier act also uses. That part follows when its act begins, one group per tick. `alive(id)` already counts men who still wait for a place.
- Patrols walk: along `route` in a circle, or on rounds of their own that like to cross the way between the players and the beacon. Any other `pose` than `patrol` makes them stand.
- Where you put nobody, the engine does, so that no spot is more than about 30 m from somebody. A `quiet` act stays as empty as you made it until `{ director: true }`.
- Some camps have ammunition or a first-aid kit at the fire.
- Men join in when they see a player, are hurt, or a shot falls within 14 m. A shot within 60 m alerts the others. They come one group at a time, the nearest first, while there is room under `pressure.limit`.
- `{ alert: true }` alerts the whole act in the same way. `calm` men fight only when hurt, on that alert, or on `{ group: id, pose: 'join' }`.

**Director.** On by default, off in a `quiet` act until `{ director: true }`. It needs no places from you. `intensity` rises with wounds and with blades within reach. While the players can take it, groups come every 12 to 20 s (build). Over 0.75 it holds on for 4 s (peak), then sends nobody until they are free (fade), and then leaves them alone for `rest` seconds. Groups come from a different side each time, more often from ahead, on real ways. Standing still for 30 s brings more of them. Hurt players and those short of ammunition find something on their way.

`pressure`: `limit` is how many may hunt one player at once (default 14, more for a crew, a third less after every restart of the act). `rest` is a range in seconds. `mix` lists the groups to draw from.

`{ send: ['cavalry', 'cavalry'], from: 'gate', horn: true }` calls one group from a direction, whatever the mood. Every `send` counts towards the limit, so many of them leave the director nothing to do.

**Signals from the engine:** `director/<mood>`, `encounter/<id>`, `horn`, and `special/horn|dogs|falcon|drum|bell|fuse` 3.5 s before a special arrives. The mission event of a special has `at`, the place to hear it from.

**Reading the world:** `seen`, `intensity`, `noise`, `elapsed`, `near(at, r)`, `looks(at, d)`, `inside(area)`, `work(prop)`, `used(prop)`, `alive(group)`, `vehicle(tag)`, `person(id)`, `counters`. Hooks stay deterministic: no clocks, no random numbers, no module state.

**Snapshot.** `objective` is `{ id: act id, act: number, goal, target: beacon, progress }`. Show `goal`, never `id`, when `act` is set. It is null at the end.

A checkpoint is saved when an act begins. A restart puts everybody on his feet, sends the pursuers out of sight and waits 9 s. Mistakes such as an unknown area throw when the mission loads.

# Older missions: objectives

Write `content/missions/<id>/index.ts`. Default export a `Mission` from [mission.ts](mission.ts). Register it by passing the object to `createSim(config, { mission })` in tests. The game can register definitions with `registerMission(mission)` before calling `createSim` in **both** worker and server. No filesystem discovery. Keep the folder id, mission id and session mission identical.

```ts
import type { Mission } from '../../../src/sim/mission.ts';

export default {
  id: 'example', start: [0,0,0], yaw: 0,
  areas: {
    gate: { center: [0,0,-20], radius: 6 },
    street: { center: [0,0,-40], radius: 9 },
  },
  setup: [{ weather: 'rain', hour: 7 }, { vehicle: 'pickup', at: [5,0,0], tag: 'truck' }],
  objectives: [
    { id: 'Find the gate', kind: 'stealth', area: 'gate', noiseLimit: 20,
      failTo: 'Hold the gate', next: 'Drive out' },
    { id: 'Hold the gate', kind: 'defend', area: 'gate', seconds: 20,
      start: [{ alert: true }, { spawn: { at: 'street', unit: 'levy', count: 10 } }],
      triggers: [{ after: 10, actions: [{ collapse: 12, panels: [0,1] }] }],
      finish: [{ reward: 'carbine', at: 'gate' }] },
    { id: 'Drive out', kind: 'chase', area: 'street', vehicle: 'truck', checkpoint: true },
  ],
} satisfies Mission;
```

World metres, absolute foot positions, yaw in radians toward -z at zero. Area names resolve to their center. Areas are vertical cylinders with optional half-height. Spawn counts are solo numbers, multiplied by 1 + 0.55 per additional player at spawn time unless fixed, a boss or an engine. Group names are optional and can span several spawns. Passive units wait for an alert. Weapons are zero-based slots. Use a short, unique objective id as its HUD line or localization key.

Setup runs once. On objective entry start runs once, then checkpoint captures the result and renews solo rescue. Triggers fire once per objective visit, in order, when **all** conditions match. Times are seconds since entry. Kills count from entry. Noise measures the loudest current emission in audible metres. bossBelow takes a fraction. cleared matches a group. A signal emits a mission event with the given phase. A collapse targets building id and optionally panel indices. Rewards are physical pickups. Hooks run once per tick and must be deterministic, synchronous and stateless. Use ctx.act({ goto: '...' }) for branches. No module counters, clocks or random numbers.

Reach and stealth need a live player inside. Interact also needs use. Clear needs no living matching enemies in the area (omit area for global). Defend accumulates occupied time. Survive uses elapsed time. Escort requires the tagged vehicle in the area with a player nearby. Chase requires a player there in the tagged vehicle. Boss completes on boss death. Script waits for goto. Use seconds for defend/survive. timeout, exceeding noiseLimit in stealth, or losing the named vehicle takes failTo, otherwise retries the checkpoint. Success runs finish and advances in order unless next overrides it. Use 'complete' for an explicit ending. Failure branches skip finish. Avoid immediate goto loops.

## Finishing a timed step early

Add `readyEarly: true` to a timed objective with an area. On a clean exit, `finish` runs and `next` takes effect normally. The existing timer still works. A script still needs its ordinary terminal trigger. For `passage()`, spread the returned objective and append the option.

```ts
const objective: Objective = {
  ...timedStep,
  readyEarly: {
    after: 12,
    area: 'exit',
    used: ['gate'],
    when: c => c.remaining('escort') === 0 && c.person('lee')?.mode === 'follow',
  },
};
```

Every connected player must be alive and inside the area. It must be clear of live hostiles, hostile projectiles and pending collapses centred there. Boss phases and unspent triggers prevent the shortcut. The one exception is a terminal trigger matching the objective's area, seconds and next destination with only that goto. Use `when` to check work held by a custom update hook. Use `used` for required prop ids. All four options are optional.

Good candidates include **Search under the stage** in 8 (last scheduled wave at 20 seconds out of 54), its three 22-second entrance fights, **Clear the scene dock** and **Hold the dressing rooms**. Also check **Turn the queue around** in 3, both court holds in 6, and **Search the saloon**, **Fight across the bar** and **Hold the last room** in 10. Make the clear area large enough to include the encounter, or check the remaining group in `when`. Preserve deliberate pauses, stealth windows, crossings, dialogue and theatrical reveals.

## Host integration

Call `createSim(config, { ground, tiles })` with the shared height binary and an array of compiled city tile buffers. Tests can pass `buildings` directly. No geometry is fabricated when a host omits these. Call `join(member)` and `leave(id)` to change the active roster. Tick results are borrowed through the next call. Clone them to retain history. `save()` returns a structured-cloneable checkpoint for this build and level. `restore(save)` keeps the connected roster and emits the restore phase on the following tick. Reapply held inputs after restoring. The session clock resumes at the saved tick.

A trebuchet within 3 m can be seized with use. Use again after the crank cycle to fire along the camera bearing. Captured engines set bit 4 of soldier flags and no longer count against a clear objective. For boss phases use several bossBelow triggers with progressively lower thresholds. Trigger order matters if a single hit crosses several thresholds.

## Encounters and specialist counters

Set `contingent` on the mission or a spawn. Names match the shared look table (`pilgrims`, `redBoar`, `orsola`, `guild`, `lantern`, `household`). A mission's optional `day` runs from zero on Dec 29. From day eight looters can fire stolen weapons. Override with `armedLooters`. A boss spawn accepts `boss` from the shared named boss list.

The optional director chooses from ten combinations, or supply a mission-specific list. Each entry is an area name or a point. The director checks the entire formation against all players. It postpones a wave if no site fits. Authored setup and scripted spawns remain explicit. A horn call requests an extra wave even when the scheduled waves are exhausted. Use `{director:false}` to stop all calls during a scripted moment. For campaign missions without a scheduled director, [reserves.ts](reserves.ts) lists small solo response groups. They require recent loud gunfire, kills, a healthy solo player with a rescue left and a clear site out of view. Stealth, duels, boss phases, vehicle travel, swimming and lowered weapons suppress them. The groups withdraw on a solo down. The same director switch disables them.

A single automatic solo retry staggers attacks for that checkpoint. After a second wipe there, the party gets time to regroup. On retry a living solo player starts with full health and incoming enemy projectiles are cleared. Ranged attacks stay staggered through the rest of the mission. Explicit `restore(save)` replays the saved state exactly.

```ts
const director = {
  entries: ['backAlley', 'stairDoor', 'garage'],
  initialDelay: 8, quiet: [12, 20], limit: 30, waves: 4,
  combinations: [
    { id: 'balcony', contingent: 'redBoar', units: ['hookman', 'pavise', 'netter'] },
    { id: 'screen', contingent: 'pilgrims', units: ['censer', 'manAtArms', 'manAtArms'] },
  ],
} satisfies Director;
```

Use a blade inside the duelist's ring to accept. Leave the ring, draw a gun, or let another player fire to break the truce. A net costs two shots to clear, one blade swing, or a nearby friend's use. A kick drops a planted shield. A falconer can lose the bird or the lure on his arm. A siphoneer's tank is exposed from the back and sides. Lamp flashes require eye contact. Explosions disperse smoke. Staggering a hornblower while he raises the horn permanently cancels his call.

## Boss encounters

A boss objective can supply ordered phases. While one is active direct damage cannot win the fight. A blocked hit can trigger scripted reactions at most once per second. Advance with a prop or a hook. The last advance ends the fight. Props are one-shot unless repeat is true. A prop bound to a phase is only active then. Optional bossIn checks that a living boss is inside the named area. Positions for shot props are their actual aim points. Props support use, shot and vehicle. A vehicle must be moving over 3 m/s. Hooks can read ctx.phase and ctx.used(id), or triggers can specify phase and used. Use setProp plus active to enable or disable a prop.

```ts
const stage = {
  props: [
    { id: 'lights', at: 'booth', via: 'use', phase: 'dark', actions: [{ advanceBoss: true }] },
    { id: 'rope', at: 'rigging', via: 'shot', phase: 'lit', bossIn: 'trap',
      actions: [{ collapse: 42, panels: [3] }, { advanceBoss: true }] },
  ],
  objectives: [
    { id: 'Drop the scenery', kind: 'boss', start: [{ spawn: { unit: 'boss', boss: 'herald', at: 'stage' } }],
      phases: [
        { id: 'dark', blocked: [{ signal: 'footsteps' }] },
        { id: 'lit', enter: [{ signal: 'spotlight' }], finish: [{ signal: 'curtain' }] },
      ] },
  ],
} satisfies Pick<Mission, 'props' | 'objectives'>;
```

## Truces, spectators and people

Use `{ weaponsLowered: true }` to place the party in a breakable truce. Aim, fire, melee or a throw raises the weapon for the party. Use `{ weaponsLowered: true, allowRaise: false }` for a locked peaceful scene, then `{ weaponsLowered: false }` to resume combat. Watch `snapshot.weaponsLowered` for hands, HUD and camera. Both settings survive a checkpoint. Existing signals `truce/lower`, `truce/broken`, `truce/over`, `sky/closes` and `class/fluorescents` set the corresponding state.

Set a spawn's `pose` to `sit`, `eat`, `guard`, `work`, `talk`, `spectate` or `flee`. These ranks stay out of the active budget and clear counts until a matching `{group:'supper',pose:'join'}` action. Loud noise and proximity still wake ordinary passive units. A group action can switch directly between poses. Author the truce break in a trigger with `posture` or `melee:true`, or query `ctx.posture(player.id)`, `ctx.melee(player.id)` or `ctx.melee()` in update. Posture values are lowered, aim, reload, fire and melee. Fire and melee report actions that actually happened this tick.

Spawn `{unit:'boss',boss:'champion',role:'mounted',at:'saddle'}`, then use `{boss:'champion',role:'foot'}` to dismount in place. An optional at moves the same actor. Read id, health and role with `ctx.boss('champion')`. Repeated named spawns reuse their original actor. `ctx.nearest('gate')` returns a reachable live player or undefined.

Name mission ladders with id. Use `{ladder:'rail',state:'topple'}` or an array index. States are enable, disable and topple. A blast action also accepts kind and damage. Create people with `{person:'lee',kind:'student',at:'door',hideAt:'desk'}`. Kinds are neighbour, prisoner, student and wounded. Change behavior with `{person:'lee',mode:'follow'}`, hide, wait, carry or drop. Optional player is a player id. Carry requires proximity. Read a person with `ctx.person('lee')`. A follower with hideAt ducks for cover when guns go off.

Soldier spawns accept `deck` (a tagged boat), `diver:true` and `submerged:true`. A diver group surfaces on `{divers:'watch',submerged:false}`.

Use a flood action with a partial Flood object to change the shared river stage. The runtime publishes the complete stage and restores it with the checkpoint. Follow [the terrain owner's release sequence](../client/world/terrain/MISSION7.md). A moving front pushes actors in the collision pass. Actors on dry decks are exempt.

The host sends a rangedWarning event at the start of a ranged attack, including shots behind a player or through cover. Play a directional cue immediately using the event position. The ticks field measures time remaining to release, not to impact. The simulation deliberately makes no audio calls.

## Moving vehicles and mission structures

Use `{throttle:'glass', enabled:false}` to kill the motor on a tagged vehicle. This leaves coasting, steering, and braking intact. Restore power with enabled true. The Still Water motor/dead and motor/start cues do this automatically. Use `{patrol:'watch',route:['skiff','patrol'],speed:1.5}` for a driverless route. An empty route stops the orders. A player at the helm takes priority. Speed is metres per second.

`{turnBoss:'champion',toward:'line',charge:true}` orders the existing mounted actor to turn, then charge the mark. Without charge the actor only turns. The turn, the charge and patrol progress survive checkpoints.

Mission.structures accepts compiled buildings with unique ids outside the city range. The host appends them once. For the predictor and renderer, import `appendStructures(buildings,mission)` and `missionStructures(mission)` from structures.ts. The former appends missing ids to the decoded tile list before World construction. The latter returns just the mission panels, including Office Hours' existing batteries.

## Hooks

* ctx.counters contains saved numeric mission memory. Set or delete keys here. The sim reserves the sim/ prefix.
* ctx.vehicle(tag) returns the matching vehicle or undefined. ctx.prop(id) exposes the current prop. Move one with `{moveProp:'cart',at:position}` and set the objective marker independently with `{target:position}`. Use null to remove the marker.
* ctx.projectiles contains the live flights. owner is the shooter player id for friendly flights and the stable soldier id for hostile flights. id is the projectile event id.
* ctx.retire(soldierId) and the retire action remove an actor without a kill, morale shock or death event. This takes the stable wire id, not the typed-array index. The slot is reserved for the rest of the mission.

## Opening a mission

An opening objective can set `holdForInput: true`. Its entry actions run immediately. Enemy engagement and the objective timer wait for someone to move or press a button. Looking around alone is safe. The current Toll Road ambulance and Office Hours flank openings default to this behavior. Set the field to false to opt out. Leave live countdowns and moving escorts on their usual timeline.

For an obstructed solo approach to the first marker, three seconds of sustained movement with little progress can temporarily show a walkable turn or the foot of a suitable enabled ladder. Mission triggers still check the real area. No player moves automatically. A different objective, successful approach or expiry clears the intermediate target.

Use stable geometry and named sets when supplying a collapse action. The simulation accepts panel indices from the current mission and city data and follows the compiled supports. It has no fixed panel numbers for particular buildings. Parked cars use a different identity space, the original placement row.

## Hero sets

Pass the parsed city index as `SimOptions.cityIndex`. The solo worker and hosted simulation receive the same index as the level. A mission can override initial visibility before players spawn, or change several groups together in any action list or hook.

```ts
const initial = {
  heroSets: { strahan: { prison: true, bleachers: false } },
  setup: [{ heroSets: { stadium: { tournament: false } } }],
} satisfies Pick<Mission, 'heroSets' | 'setup'>;

function release(ctx: MissionContext) {
  ctx.act({ heroSets: { strahan: { prison: false, bleachers: true } } });
}
```

The outer keys are hero slugs, the inner keys set names in the loaded index. Edits only change the specified names. The whole edit is validated first. Unknown names throw. Hiding is reversible and never emits a break. Showing preserves previous damage, including destroyed panels. A checkpoint holds visibility and damage separately. Late joiners receive the complete map in `Snapshot.heroSets`, even for distant venues. The default campaign schedule in [hero-sets.ts](hero-sets.ts) supersedes the stage's chapter table. The library set is `alkek.monks`, comprising the eight copyists' desks.

**Stage integration.** Replace chapter-based calls in `applySets` with a comparison of the last applied map and the incoming authoritative map. On the first snapshot, after a level change, on reconnect and on every reset, clear the comparison cache and apply every entry. Apply the broken-panel reset first. For each changed boolean call `city.showSet(slug, name)` or `city.hideSet(slug, name)`. A simultaneous off/on pair for the same building can use `city.swapSet(slug, off, on)`. The city API also updates local prediction. Do not gate hiding on the previous prediction's panel health. A still-visible panel is exactly what the incoming hide request must remove. Follow the same booleans for separate dressing such as seated figures, table props and lights. Keep consuming actual break events separately. If an older snapshot omits the map, leave the current state alone.
