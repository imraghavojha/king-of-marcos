# Bodies with weight

People near the camera who are shoved, shot, blown over or brushed by a car answer with a body on Rapier: they lean, step, put out a hand, hold a wound, go
down and get up from however they lie. What it is measured against: [docs/references/physical-bodies.md](../../../../docs/references/physical-bodies.md).

**First version, behind `?body=2`. Without it nothing changes.** The four players have it in the game. Soldiers have it only in the course (see Next).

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
| `physics.ts` | The Rapier world for all bodies, fixed steps |
| `player.ts` | A player's body: getting up out of any pose into three takes |
| `hook.ts` | A player's body in the game: events, late joiners, cars, gun, when to let go. `players/index.ts` calls `event`, `update` and `rest` |
| `soldier.ts` | A soldier's body, and a pool that goes to the nearest |
| `follow.ts` | Candidate (c), for comparison only. Never loaded by the game |

## Order in a frame

`event` (from the simulation) → animator → `Hook.update`: pose of the animator is the wish, the truth comes from what is shown → `Physics.step` → the
result is written over the bones. Once he is steady the body lets go and the animator has him alone again; at rest it costs nothing.

## Tools

No graphics chip needed, except for the last. Same numbers every time.

    node tools/characters/physical/check.mjs                       the rules; also npm test -- tests/characters/physical.test.ts. ONLY=text for one case
    node tools/characters/physical/course.mjs --scenes 'shove*' --by a,b,c --size 180 --out folder       42 scenes for a player
    node tools/characters/physical/soldiers.mjs --who levy,knight --by a,b --size 180 --out folder       6 scenes for four kinds of soldier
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

* **Rapier: switching a body on also switches on its joints to bodies that are off.** Hips therefore only have joints while the legs are bodies. Before that the
  second fall of the same man exploded.
* The stance stays `dive` one tick longer than `floored`. Do not let go there.
* Speeds at the start come from the last frames before the event; `end()` must forget them.
* Blasts that throw no player come with `metres` 0 and up to 9 m/s: that is only to be seen, not a distance.
* A soldier with `unease` near 0 may be sitting. Such a man keeps today's reaction.

## Known faults

* He falls faster than people and than GTA IV: on the ground after 0.6 to 0.8 s instead of about 1.2.
* A hard shove (3 m/s) bends his knees more than the references do.
* While he aims, a strong push takes his head below the line of the gun.
* Stairs: he stays lying on them instead of tumbling down, and is 1.5 m from the truth when he gets up. A hard throw: up to about 1 m, gone by the time he stands.
* Hit by a fast car he can get up through its corner.
* Sixteen men falling at once cost more than 2 ms. At most about ten should fall as bodies at a time.
* A few KB a frame are still allocated.
* The army's clip `getUp` itself throws both arms about 20 cm within a frame, 0.2 s after its start. Shows with and without a body.

## Next

1. Soldiers in the game: `SoldierBodies` in `army/index.ts`, to be agreed with whoever has the army. The crowd already takes finished bones from `army/falls.ts`.
2. Classes: 12 whole, 30 simple, two on low. A limit for falling bodies.
3. Tumbling down stairs and over edges, slower falls, a player's death, writhing, holding on to people.
