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
* Cost: `bench/cost.ts`, see the table in `STATUS.md`. All off costs nothing that can be measured. `ranks` is the dear one: 0.41 ms for 300 men against 0.25.
* Hardest jolt of a knee or shoe, players, in centimetres per picture (today, first version, now): sprint 17, 25, **13**; run 11, 15, 10; sprint with a turn 15, 31, 13. A running foot now swings with the hips instead of from place to place.
* Still harder than today, players: walk 14 against 10, crouch 10 against 9, jump 18 against 15, drop 19 against 17, stairs 17 against 15, walking stairs 21 against 10, standing on a slope 11 against 9.
* Still harder than today, soldiers: march 9 against 6, run 21 against 7, round a corner 18 against 6, stairs 17 against 5. The players' swing was tried on them: the jolt stayed (23) and the landing slid 6 cm, so it is not in.

The tables above are from the first version, which replaced today's code. As it is plugged in now, beside it (`MOTION=feet,weight` before a bench switches on): players 0.84 cm from touch to lift, worst 8.1, 0.22 while planted; soldiers 0.04, worst 0.3. A horse in the real `mounts.ts` with its real clips (`bench/mounts.ts`): 0.1 to 0.4 cm against 8 to 58, on steps 20 against 39.

## Plug it in

`git apply src/client/characters/motion/hooks/<name>.patch`. Each patch works without the others. Today's code stays as it is; mine stands beside it, and as long as nothing is switched on, the game is the same to the last bit (`bench/same.ts`).

| Patch | Files | What it adds |
| --- | --- | --- |
| `players` | `animator.ts`, 10 lines in, 7 out | feet, getting up and hands of players |
| `army` | `march.ts`, `compute.ts`, `rig.ts`, `mounts.ts`, 28 in, 12 out | weight and feet of soldiers, hooves of the horses in `mounts.ts` |
| `yard` | `content/missions/index.ts`, two lines, and one new file | `?mission=yard-bodies` (guards, patrol on a slope, a horse), `?mission=yard-stairs` (nine steps up, nine down) |

`bash src/client/characters/motion/hooks/try.sh` makes a private copy with the patches and checks it.

## Switches

All off, in `switch.ts`. To look at one: `?mission=yard-bodies&motion=feet,weight`. To keep one: `true` in `switch.ts`, and the first test in `switch.test.ts` changes with it.

| Switch | What it does | Not in it |
| --- | --- | --- |
| `feet` | Players' feet stay where they were put, on stairs and slopes too | |
| `weight` | Soldiers give way to a shove and lean into starts and stops. With `feet` on as well, a player's hips go over the foot that carries | nothing on the graphics chip |
| `rise` | Getting up from the floor takes a player 0.55 s of blend instead of a jump; a soldier who gets up blends more slowly | the soldiers' part could not be looked at in any way here |
| `hands` | Whoever helps a friend up lays the left hand on them, if they are within reach | doors and rails: the game does not tell the animator about them. `handle` and `Rail` in `reach.ts` are there for it |
| `horse` | Hooves stay where they were put, the trunk lies on them | the enemies' horses, which the graphics chip draws (`beasts.ts`) |
| `ranks` | Soldiers' feet stay where they were put | It is a switch of its own because it is **the only one that changes a shader, and that shader has only been read, never run**. Together with `weight`, or a shoved man jerks |

```ts
hooves.step(dt, x, y, z, yaw, vx, vz, ground); // at: x y z of each sole; lift, pitch, roll for the trunk; struck: which hooves to hear
hand.take(handNow, handle); hand.step(dt, handleNow, shoulder); // x y z and weight for the arm's two bones
risings.find(joints, floor, found); inertia.start(pose, hips, found.seconds); inertia.apply(pose, hips, dt); // every frame
```

## Files

`measure.ts` judges a film of any body from the drawn soles, never from what the code claims. `feet.ts` players. `crowd.ts` + `legs.ts` soldiers, `crowd.wgsl.ts` the same legs for the graphics chip, `army.ts` between them and `march.ts`.
`moves.ts` finds the recorded picture that fits, `walk.ts` decides when it plays and where the hips point, `strides.ts` puts the shoes on the ground, `carriage.ts` adds weight. `recorded.ts` holds the second set of takes (side steps, backwards, stairs, bends), `laid.ts` reads it. Down a stair the arms are those of a recorded walk up to 1.3 m/s and those of a recorded run from 2 m/s on (HURRIES): he trots down at 2.
A number to look at before a film: `tools/characters/locomotion/stance.ts` (feet under him, hands, trunk, picture by picture), its limits stand in `stance.test.ts`.

Two more: `tools/characters/locomotion/halts.ts` (every stop and every change of way, the view swinging, behind the gun and without: do his legs stay under him) with `under.test.ts`, and `film.mjs --blows` (he goes in among the soldiers and does not shoot, so that they strike at him). `ward.ts` ducks under the blow and leans away from the thrust, every time, with `ward.test.ts`; `peril.ts` stays for what comes once in twenty seconds.

**Under a blow (walk-14).** `gives.ts` moves the picture of him 35 to 55 cm away from whoever strikes, with a real step, and gives it back half a second later when he does not walk; the game's own place of him never changes. Four answers out of recorded takes in `struck.ts` (made by `moves.py --struck <ACCAD> <struck.ts>`: duck, slip, cover, fend), the one that was longest ago next, three blows in two seconds a full step. `feet.ts` takes the step (`away`). `ward.ts` gives up its own duck for as long.
**On something that drives (walk-14).** A place with `pose: 'stand'` (truck bed, bus aisle, stern) is worked out in the frame of the vehicle (`onDeck` in `players/index.ts`): there the floor stands still and the feet with it. `deck.ts` says what the drive does to him: thrown the other way first, a step to catch it, then leaning against the pull.
**Height at a block.** `animator.floor` is the ground as his hips take it. A lens that keeps to it sees no hop.
Benches: `struck.ts` (eleven blows), `spot.ts` (sixteen turns on the spot), `deck.ts` (a ride), all in `tools/characters/locomotion/`, no browser; `gives.test.ts` asks the same at 60, 30, 20, 15 and uneven pictures a second.
`switch.ts` the switches, `player.ts` between the players' parts and `animator.ts`, `mount.ts` between `horse.ts` and `mounts.ts`.
`balance.ts`, `heft.ts` (starts, stops, landings), `inertia.ts`, `rise.ts`, `reach.ts`, `horse.ts`. `sheets/`: 45 films as numbers, today and planted, columns named in each file; write them again with `bench/sheets.ts`. Where the ideas come from: `SOURCES.md`.

Changed the legs? Change `legs.ts` and `crowd.wgsl.ts` together. `bench/shader.mjs` is **not to be run**: the owner decides about it, see "A check that was not allowed" in `STATUS.md`.

## Limits

* On steep stairs the heel can reach up to 3 cm under the edge of the step behind it. The measure counts that as a sink of up to 13 cm for players.
* The simulation stops people dead. The feet need up to half a second to arrive under them, and for that time the weight is not over the feet.
* A pushed soldier's weight is outside of his feet until he has stepped, about 0.3 s. That is meant.
* Lunges, blows, seats and falls keep the feet of their clip. So do men who are not near.
* A horse on steps is not good: a hoof can slide 1.3 m and sink 37 cm, better than today (2.2 m, 67 cm) and still wrong. At a gallop a knee jolts 30 cm per picture against 12 today.
* At the end of a long step a horse's leg can come short, about one time in twenty: the hoof then leaves the ground a little early.

## Slow machines
`span.ts`: nothing in a body is reckoned in a step longer than 1/60 s. The players' animator cuts every picture into such steps, on the straight line from the place before to the place now, so whoever writes a new spring here need not think of the picture rate. Those who are drawn by the hundred (`crowd.ts`, `heft.ts`, `horse.ts`, `mount.ts`) use the exact solution instead (`share`, `settle`) and take no loop. Test: `slow.test.ts`; bench: `tools/characters/locomotion/rates.ts`.
