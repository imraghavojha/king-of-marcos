# Mission reference

[MISSIONS.md](MISSIONS.md) explains how a mission is built. This file has the details of actions, props, people, truces, bosses, vehicles and hero sets, which are the same in every mission, and the old `objectives`, which go away with the last mission that uses them.

## Old missions: objectives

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

## Player mechanics and how to use them

Each has a station in the training yard, `?play&mission=yard-kick` and so on. At most two new ones per mission, the first time somewhere safe.

* **Kick** (sprint and melee, `yard-kick`). Put men in a row, or in front of a window, a balcony rail or a flight of stairs: `{ spawn: { unit: 'levy', at, pose: 'guard', count: 1, fixed: true } }`, within 1.9 m of the drop.
  Rails, glass and drywall break, a shutter needs about four men, stone holds. A fall of 4 m kills, 2.5 m costs 70 health. Counters `kick`, `kick/edge`, `kick/struck`, `kick/through`, `kick/over`, `kick/landed`.
* **Dragging** (hold `use`, walk backwards, `yard-drag`). Any downed friend, or in solo `{ person: 'ana', kind: 'wounded', at }`. Leave at least 8 m of level ground to cover behind them, because the pair is 1.3 m long and does 1.6 m/s.
  Two men follow and hit, the others shout, so a crowd is no harder than five. Archers still shoot. Counter `drag`.
* **Carry or drag** somebody `wounded` (press `use` to lift, walk backwards with it held to drag). Carrying does 60 % of the usual pace with no hand free, 80 % of every blow hits the wounded too, and a blow from within 4 m puts both on the ground for 0.8 s. Dragging is slow, but the pistol is up and only 20 % gets through.
  Nobody dies of it. At `person.health` 0 they faint and need 1.4 s of `use` before they can be moved. For a real choice give one open way of about 30 m and four to six men on foot. Counters `carry/felled`, `carry/faint`.
* **Shooting the pot** (`yard-pot`). Place a `firePot`, `lantern` or `sapper` 10 to 20 m away with four to eight of his own men within 3 m of him and nobody straight in front, or their heads hide the pot.
  Hit in the wind-up it bursts over them and they burn; a sapper's charge lies on the ground in front of him. Counters `chargeShot`, `chargeShot/firePot`, `chargeShot/lantern`, `chargeShot/sapper`.
* **Bottle and brick** (`yard-bottle`). `{ reward: 'bottle', at }` or `'brick'`, six to ten per act where people leave such things. Works on posed men and squads that have not noticed anybody: within 14 m (brick 9 m) they turn, one or two of each `group` walk there, look for 5 s and return. A window between you and them stops a bottle.
  In a face it means 1 s (brick 1.5 s and no shield, helmet half) in which any `melee` kills. First time: one lone man with his back to the player and the brick in front. Counters `toss/bottle`, `toss/brick`, `toss/hit`, `toss/finish`, `lure/goes`, `lure/turns`, `lure/there`, `lure/home`.
* **The ringing phone** (`yard-phone`). `{ reward: 'phone', at }`, one or two per mission, just before eight or more men on foot come at once. It rings 5 s, calls everybody fighting within 22 m and bursts over 6 m.
  Knights, sergeants, archers, pot throwers, riders and most specialists do not listen, so add one or two of them if it should stay a fight. Counters `phone/rings`, `phone/called`, `phone/burst`.
* **The driverless truck** (`yard-truck`). `{ vehicle: 'pickup', at, yaw }` pointing at what should break, with a brick within 10 m, and `propane` for the bed if it should explode. It needs 25 m to reach 14 m/s and goes 100 m at most, dead straight, so check the line for kerbs over 0.6 m.
  Men on foot jump aside, `spearman` and walls stop it. Not a car with a `route` or a locked throttle. Counters `truck/jam`, `truck/aside`, `truck/crash`, `truck/blast`.
* **The hook** (`yard-hook`). Spawn one `hookman` with at least two others 8 to 15 m behind him: he drags his catch there. It happens only to somebody with no friend within 6 m, once in 40 s for everybody together. Otherwise he pulls 3.5 m as before.
  Leave the ground between them open, a wall ends it. Alone the player gets off with five quick blows. Counters `hook/on`, `hook/hit`, `hook/cut`, `hook/freed`, `hook/torn`, `hook/over`.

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
