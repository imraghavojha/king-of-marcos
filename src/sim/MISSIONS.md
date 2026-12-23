# Authoring a mission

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

## Host integration

Call `createSim(config, { ground, tiles })` with the shared height binary and an array of compiled city tile buffers. Tests can pass `buildings` directly. No geometry is fabricated when a host omits these. Call `join(member)` and `leave(id)` to change the active roster. Tick results are borrowed through the next call. Clone them to retain history. `save()` returns a structured-cloneable checkpoint for this build and level. `restore(save)` keeps the connected roster and emits the restore phase on the following tick. Reapply held inputs after restoring. The session clock resumes at the saved tick.

A trebuchet within 3 m can be seized with use. Use again after the crank cycle to fire along the camera bearing. Captured engines set bit 4 of soldier flags and no longer count against a clear objective. For boss phases use several bossBelow triggers with progressively lower thresholds. Trigger order matters if a single hit crosses several thresholds.

## Encounters and specialist counters

Set `contingent` on the mission or a spawn. Names match the shared look table (`pilgrims`, `redBoar`, `orsola`, `guild`, `lantern`, `household`). A mission's optional `day` runs from zero on Dec 29. From day eight looters can fire stolen weapons. Override with `armedLooters`. A boss spawn accepts `boss` from the shared named boss list.

The optional director chooses from ten combinations, or supply a mission-specific list. Each entry is an area name or a point. The director checks the entire formation against all players. It postpones a wave if no site fits. Authored setup and scripted spawns remain explicit. A horn call requests an extra wave even when the scheduled waves are exhausted. Use `{director:false}` to stop all calls during a scripted moment. Only the director spawns automatically.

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

Set a spawn's `pose` to `sit`, `eat`, `guard`, `work`, `talk`, `spectate` or `flee`. These ranks stay out of the active budget and clear counts until a matching `{group:'supper',pose:'join'}` action. Loud noise and proximity still wake ordinary passive units. A group action can switch directly between poses. Author the truce break in a trigger with `posture` or `melee:true`, or query `ctx.posture(player.id)`, `ctx.melee(player.id)` or `ctx.melee()` in update. Posture values are lowered, aim, reload, fire and melee. Fire and melee report actions that actually happened this tick.

Spawn `{unit:'boss',boss:'champion',role:'mounted',at:'saddle'}`, then use `{boss:'champion',role:'foot'}` to dismount in place. An optional at moves the same actor. Read id, health and role with `ctx.boss('champion')`. Repeated named spawns reuse their original actor. `ctx.nearest('gate')` returns a reachable live player or undefined.

Name mission ladders with id. Use `{ladder:'rail',state:'topple'}` or an array index. States are enable, disable and topple. A blast action also accepts kind and damage. Create people with `{person:'lee',kind:'student',at:'door',hideAt:'desk'}`. Kinds are neighbour, prisoner, student and wounded. Change behavior with `{person:'lee',mode:'follow'}`, hide, wait, carry or drop. Optional player is a player id. Carry requires proximity. Read a person with `ctx.person('lee')`. A follower with hideAt ducks for cover when guns go off.

Soldier spawns accept `deck` (a tagged boat), `diver:true` and `submerged:true`. A diver group surfaces on `{divers:'watch',submerged:false}`.
