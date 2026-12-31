# Mission 14: what moves without physics

A list for part 2. Nothing here has been rebuilt yet. "Placed" means that a position is written directly, whatever stands there. "Course" is the shared system of moving pieces with keys over time (`src/shared/course.ts`). Files without a folder are in `content/missions/14-office-hours/`.

## The crane ride

| What one sees | Where | How |
|---|---|---|
| The load swings round the mast, drops twice, goes through porch and door, stops in the shop | `crane.ts` `swing` (~40-65), `load` (~88) | A course piece on 24 s of keys: angle, height, tilt. No rope, no weight, no contact. The tilt is a sine curve |
| The arm goes round with it | `crane.ts` `arm` (~83) | Keys, the same angle |
| Bar and gate of the load fold | `crane.ts` `gate` (~97), `bar` (~111) | Keys |
| Crate and barrel on it slide | `crane.ts` `loose` (~90) | A grip number each, along the slope |
| **People on it stay on it** | shared `course.ts` / `src/sim/big.ts` | Its floor, rails and gravity decide (this part is already contact); whoever jumps off is back after 0.8 s (`holds`) |
| Porch and door break as it comes through | `crane.ts` `breaks` (~126), ~171-181 | Panels are chosen by place and time, 0.17 s before the blow, plus a blast. The load itself hits nothing |
| Hook, rope, slings | `src/client/stage/missions/14.ts` | Drawn between two computed points |

## The house, the stone, the store, the gun

| What one sees | Where | How |
|---|---|---|
| The stone against the wall of the stair | `siege.ts` ~42-55 | A real missile without damage; the wall behind it breaks by time (`HIT`), whoever is near gets a `throw` |
| The tank bursts | `works.ts` `boiler` (~66) | Blast at a point after a clock |
| The drums go up one after another | `works.ts` `store` (~90) | Three blasts on a clock, the drums are drawn only |
| **The cannon turns** | `works.ts` `barrel`, `gun` (~123-170), drawn in `14.ts` | Angle over seconds. Nobody is pushed by the barrel, and the chain of the hoist pulls nothing |
| The shot | `works.ts` `impact` (~204) | No ball: 0.3 s after the shot something happens at the chosen target |
| The watch tower falls | `works.ts` `impact` and the shared siege tower | The engine's own collapse, begun by hand |
| Gun recoil, smoke, fumes | `14.ts` ~125-150 | Drawn only |
| The wedge: the barrel rolls round by itself | `life.ts` ~100-125 | The same angle over seconds, quicker |

## People

| What one sees | Where | How |
|---|---|---|
| Men in the ten small scenes walk to their places | `10-epiphany/cast.ts` `tread`, used by `life.ts`, `way.ts` | x and z written every tick; walls, edges and people are asked first |
| Everybody makes a ring round whoever walks before the barrel | `way.ts` `crowd` (~62-90) | The same |
| The smith turns to whoever he talks to | `bench.ts` `turns` (~95) | Angle written, 8 degrees a tick |
| Guards step apart at the bench | `bench.ts` `clearBench` (~275-300) | Up to 8 cm a tick, walls and people asked |
| Whole groups run from a bang | `works.ts` `scatter`, `regroup`; `crane.ts` `watchers` | The army's own flight |
| The prisoner runs ahead | `index.ts` `person: 'classmate'` | Errand, own navigation |
| The gun on the bench and in both hands | `14.ts` ~120 | Drawn at the player who carries it |

## Things

| What one sees | Where | How |
|---|---|---|
| Paper planes glide down three floors | `src/client/stage/missions/14-life.ts` `glide` (~199) | Drawn only: a spiral |
| Buckets, stamps, hats, clock, printer parts | `14-life.ts` | Drawn only |
