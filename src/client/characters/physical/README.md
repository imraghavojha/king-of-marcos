# Bodies with weight

People near the camera who are shoved, shot, blown over or brushed by a car answer with a body on Rapier: they lean, step, put out a hand, hold a wound, go
down and get up from however they lie. What it is measured against: [docs/references/physical-bodies.md](../../../../docs/references/physical-bodies.md).

**Behind `?body=2`. Without it nothing changes.** The four players and the soldiers within 24 m have it. Not in the WebGL and lean renderers: soldiers keep their clips there.

## The rule

The simulation decides place, hit, down and dead. The body only shows it. While somebody can act, the body stays within 25 cm of the truth, within 9 cm while he
aims, and the gun stays exactly where the animator has it. A body more than 4 m away or full of NaN is thrown away and made again (`Hook.lost` counts it).

## Files

| File | What it does |
|---|---|
| `body.ts` | One body. On his feet: pelvis, chest, head and arms are Rapier bodies, legs are drawn to the feet. Falling: legs become bodies too |
| `steps.ts` | Where and when a foot goes: by the capture point |
| `ground.ts` | What a body asks the world: floor, grip, things near |
| `parts.ts` | Bones, masses, limits, and `apart`/`still` for blends that cannot flip |
| `physics.ts` | The Rapier world of one body, stepped with the picture. When the engine fails it says `broken`, and whoever owns it makes a new one |
| `player.ts` | A player's body: getting up out of any pose into three takes |
| `hook.ts` | A player's body in the game: events, late joiners, cars, gun, when to let go. `players/index.ts` calls `event`, `update` and `rest` |
| `soldier.ts` | A soldier's body, what falls out of his hands, and the pool |
| `army.ts` | Soldiers' bodies in the game. `army/index.ts` calls `event`, `die`, `leave`, `update` and `reset` |
| `follow.ts` | Candidate (c), for comparison only. Never loaded by the game |

## Order in a frame

`event` (from the simulation) → animator → `Hook.update`: pose of the animator is the wish, the truth comes from what is shown → `Physics.step` → the
result is written over the bones. Once he is steady the body lets go and the animator has him alone again; at rest it costs nothing.

## How he loses

`lose(seconds, metres)` begins a fight that is already lost: `doom` goes from 0 to 1. He runs after his weight, on a bent path, with steps that get longer and each a
little too short; the trunk rolls, a hand looks for something (`seek`), from .6 on one knee gives (not for everybody), and he goes down at 1 or when he trips or hangs
too far out. All chance comes from the push and from `who`, so every machine shows the same. A player gets about 70 % of the time the simulation keeps him down
(`struggle` in `player.ts`), for down there nothing more happens. **More time on the floor from the simulation (now 20 to 36 ticks) would show more of it.**
After a strong push he keeps his breath for about a second (`breath`): a small stoop, a hand on the thigh, a look at where it came from. Aiming or walking ends it.

## Soldiers

* Nobody has a body until something happens to him. Then the pool gives one (12 on high, 10 on medium, 2 on low), at the pose last drawn. When all are taken, or
  he is more than 24 m away, mounted, at an engine, in a scene or in deep water, today's clips and `army/falls.ts` have him.
* `Man.physics` keeps the crowd from drawing him; his clips go on into a spare buffer, because they are what the body wants to do.
* The dead: seconds of fight depend on part and weapon (`ArmyBodies.die`): none in the head or for somebody thrown, up to 1.5 s in the chest. At rest the last
  bones stay in the crowd, the body is free, and others may fall on him (`Falls.lie`, `Falls.heap`).
* Whoever was hit in the leg walks with `walk_limp` from then on, by `snapshot.maimed`, so late joiners see it too.
* Weapon and shield leave his hand while he dies (`Loose`) and tell the sound of it with `contactSound`.

## Tools

No graphics chip needed, except for the last. Same numbers every time.

    node tools/characters/physical/check.mjs                       the rules; also npm test -- tests/characters/physical.test.ts. ONLY=text for one case
    node tools/characters/physical/course.mjs --scenes 'shove*' --by a,b,c --size 180 --out folder       42 scenes for a player. --seed 2 for another chance
    node tools/characters/physical/soldiers.mjs --who levy,knight --by a,b --size 180 --out folder       9 scenes for four kinds of soldier, through army.ts as in the game
    node tools/characters/physical/many.mjs crowd|slow|long       many deaths: is anybody stuck, lost or left out of the picture?
    GPU_FIRST=1 node tools/characters/physical/army.mjs            the real game, its own camera, ?mission=yard-bodies: he shoots nine soldiers
    node tools/characters/physical/cost.mjs                        milliseconds for 1, 4 and 16
    GPU_FIRST=1 node tools/characters/physical/game.mjs --body 2   strips from the real game, through the queue

a is today's reaction, b this body, c every limb pulled to its animated place (the method of active-ragdoll-rs).

## Why b

a moves the whole man by a fixed curve; every shove looks alike. c costs least on 16 bodies, but it has no wish to stay up: it sways like a when pulled hard
and is a sack when not. b costs about the same standing and is the only one that steps, catches himself and holds on.

Whole steps, Node, M1 Max, median / p95 ms:

| | 1 | 4 | 16 |
|---|---|---|---|
| b on his feet | 0.09 / 0.14 | 0.22 / 0.29 | 0.74 / 0.85 |
| b falling, lying, getting up | 0.18 / 0.29 | 0.60 / 0.82 | 2.1 / 3.1 |
| c | 0.06 | 0.19 | 0.69 |

On a busy machine (load 8) the same run gave 0.85 for 16 on their feet and 2.9 for 16 falling.

## Traps

* **Several bodies in one Rapier world make it fail ("unreachable") within a minute**, always in a frame in which one gets or loses his legs while others are there and
  bodies have been used before. One world each: none in 320 falls and 110 deaths. It is cheaper too. So two bodies only feel each other as boxes (`Ground.near`).
* Never ask a removed collider anything, also not in a tool: that fails in the same way.
* The back needs a force that carries the trunk (`carryTrunk`); springs alone left him 15 to 25 degrees too low for as long as the body lived. Its factor is measured.
* A shotgun tells up to five pushes in one instant. `Body.shove` counts them towards one limit.
* `input.scripted.yaw` and `.pitch` are turns for one frame, not angles.
* **Rapier: switching a body on also switches on its joints to bodies that are off.** Hips therefore only have joints while the legs are bodies. Before that the
  second fall of the same man exploded.
* The stance stays `dive` one tick longer than `floored`. Do not let go there.
* Speeds at the start come from the last frames before the event; `end()` must forget them.
* Blasts that throw no player come with `metres` 0 and up to 9 m/s: that is only to be seen, not a distance.
* A soldier with `unease` near 0 may be sitting. Such a man keeps today's reaction.

## Known faults

* In a player's fall the simulation leaves room for about half of the fight.
* While he aims, a strong push takes his head below the line of the gun.
* Stairs: he stays lying on them instead of tumbling down, and is 0.6 m from the truth when he gets up. A hard throw: up to about 1 m, gone by the time he stands.
* Hit by a fast car he can get up through its corner.
* Sixteen men falling at once cost more than 2 ms. At most about ten should fall as bodies at a time.
* A few KB a frame are still allocated.
* The army's clip `getUp` itself throws both arms about 20 cm within a frame, 0.2 s after its start. Shows with and without a body.

## Next

1. Stairs, edges, cars with the real events, moving floors (`shared/footing.ts`), the animator's own steps (`animator.adopt`, `animator.going`).
2. Holding on to rails, walls and people; a player's death; two bodies on low, looked at.
3. A simpler class for the next 30 men. Today they have clips with a recoil, and falls.ts when they die.
4. Nothing allocated per frame.
