# Bodies that move like bodies

Pure functions and small state: where feet stand, how hips ride on them, what a push does, how a pose ends. No three.js, no clock, no dice, no word in the snapshot.
Everything follows from where the simulation has somebody, so a late joiner and a restored game simply start: `forget()` or `reset()`, and the first picture has the feet under him.
It never changes where anybody is, can be hit, or strikes. Hips and feet may be behind; chest, head and weapon point where the snapshot says.

## Numbers

Slide per step in centimetres. *From touch to lift* holds the skim before landing as well, and for soldiers that depends on the clip. *While planted* is the middle half of the contact: a foot that moves there is wrong with any clip.

| | today, touch to lift | now | today, while planted | now |
| --- | --- | --- | --- | --- |
| Players, 21 scenes (`bench/today.ts`) | 11.0, worst 102 | 0.79, worst 3.6 | 3.17, worst 40 | 0.19, worst 3.3 |
| Soldiers, 10 walks (`bench/soldiers.ts`) | 32.8, worst 104 | 0.07, worst 1.6 | 6.90, worst 82 | 0.01, worst 0.2 |
| Horse, 9 rides (`bench/horses.ts`) | 6 to 126, worst 132 | under 0.3, worst 6.7 (steps) | | |

* **Soldiers are measured with the players' walk, run and stand.** The army's own clips are not on this machine. The method is tested, not each clip.
* Getting up (`bench/rises.ts`): the fastest joint 26 m/s today, 12 now; the hardest jolt 21 cm per picture today, 8 now.
* Cost: players 0.06 to 0.10 ms each, the same as before within the noise. 24 horses 0.02 ms.
* Cost of 300 soldiers awake, 220 near (`bench/cost.ts`, plain ground, every version in a process of its own, 9 rounds in turns): **0.20 ms today, 0.25 with the patch, 0.38 with the first version of it.** Not back to today's cost: a quarter more is left. Milliseconds from another day or machine do not compare, the ratio does.
* The switch that would bring it back: `m.distance < 20 &&` in front of `m.alive` at `feet =` in `march.ts`. With men spread from 4 to 30 m that is 0.21 ms against 0.20. It is off, because beyond 20 m feet then slide as today and a man who crosses the line changes his feet in one picture. Working feet out in every second picture was tried and saved nothing.
* Hardest jolt of a knee or shoe, players, in centimetres per picture (today, first version, now): sprint 17, 25, **13**; run 11, 15, 10; sprint with a turn 15, 31, 13. A running foot now swings with the hips instead of from place to place.
* Still harder than today, players: walk 14 against 10, crouch 10 against 9, jump 18 against 15, drop 19 against 17, stairs 17 against 15, walking stairs 21 against 10, standing on a slope 11 against 9.
* Still harder than today, soldiers: march 9 against 6, run 21 against 7, round a corner 18 against 6, stairs 17 against 5. The players' swing was tried on them: the jolt stayed (23) and the landing slid 6 cm, so it is not in.

## Plug it in

`bash src/client/characters/motion/hooks/try.sh` makes a private copy of the game with all patches, checks types, runs tests and measures. To keep one: `git apply src/client/characters/motion/hooks/<name>.patch`.

| Patch | What it changes |
| --- | --- |
| `players` | `animator.ts`: `Feet` in place of its own foot code, shorter steps on stairs, 0.55 s of blend from the floor. `tools/characters/players/measure.mjs` reads the old foot fields: use `bench/today.ts` for this version |
| `army` | `march.ts` asks `Tread` once per near man; `compute.ts` gets `legsShader`, 8 words more per command and a back that makes up for the hips; `crowd.ts` packs half floats with `motion/half.ts`, same bits; `rig.ts` gets the same legs, so that a man falls out of the pose that was on the screen |
| `yard` | `?mission=yard-bodies` (guards, patrol on a slope, a horse) and `?mission=yard-stairs` (nine steps up, nine down) |

Not patched, because the look has to be judged first: `reach.ts` (doors, rails, friends), `horse.ts` in `mounts.ts`, `rise.ts` for soldiers.

```ts
hooves.step(dt, x, y, z, yaw, vx, vz, ground); // at: x y z of each sole; lift, pitch, roll for the trunk; struck: which hooves to hear
hand.take(handNow, handle); hand.step(dt, handleNow, shoulder); // x y z and weight for the arm's two bones
risings.find(joints, floor, found); inertia.start(pose, hips, found.seconds); inertia.apply(pose, hips, dt); // every frame
```

## Files

`measure.ts` judges a film of any body from the drawn soles, never from what the code claims. `feet.ts` players. `crowd.ts` + `legs.ts` soldiers, `crowd.wgsl.ts` the same legs for the graphics chip, `army.ts` between them and `march.ts`.
`balance.ts`, `heft.ts` (starts, stops, landings), `inertia.ts`, `rise.ts`, `reach.ts`, `horse.ts`. `sheets/`: 45 films as numbers, today and planted, columns named in each file; write them again with `bench/sheets.ts`. Where the ideas come from: `SOURCES.md`.

Changed the legs? Change `legs.ts` and `crowd.wgsl.ts` together. `bench/shader.mjs` is **not to be run**: the owner decides about it, see "A check that was not allowed" in `STATUS.md`.

## Limits

* On steep stairs the heel can reach up to 3 cm under the edge of the step behind it. The measure counts that as a sink of up to 13 cm for players.
* The simulation stops people dead. The feet need up to half a second to arrive under them, and for that time the weight is not over the feet.
* A pushed soldier's weight is outside of his feet until he has stepped, about 0.3 s. That is meant.
* Lunges, blows, seats and falls keep the feet of their clip. So do men who are not near.
* A horse that walks down steps still brushes an edge.
