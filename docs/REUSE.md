# Reuse before our own

The order of the owner of 31 December ([his words](owner/2026-12-31.md)): reading about an open project is not enough. Before a substantial system of our own is built **or kept**, what already exists is tried in the game. If it does what we need, we use it directly. If ours stays, this page says for which technical reason, with the comparison beside it. Nothing that works is rewritten for its own sake, and nothing is forced in that does not fit.

## How an experiment is done
1. **Needs first.** What the player must be able to do and what the game demands (below), with numbers, written and committed before anything is measured. Ours is not the yardstick: where ours fails its own needs, that is written down too.
2. **Try it for real.** The candidate runs behind a switch in the game itself or on its real levels, as its own documentation says, tuned in good faith for as long as ours would be. A demo page of the library proves nothing.
3. **The same course for both**, also where ours is weak: numbers from the simulation, and films of real play side by side, judged without saying which is which where that is possible.
4. **One of four results:** use it · use part of it · keep ours, because … · could not be tried, because … . With what would disappear of our code, what it costs, and what would have to change.
5. **Whoever wrote ours does not judge.** The one who tries it out proposes, the lead decides, the owner of the system carries it over in pieces, each behind the tests that exist.

**What the game demands of everything in the simulation:** the same step in Node and in the browser, to the bit, from the same input; 30 steps a second, the client predicts with the same code and repeats steps when the server disagrees; save, restore and copy in the middle of a game; up to 1,500 soldiers beside it; moving floors, floods, things that break; no framework that brings its own render loop. Licence MIT, Apache, BSD, ISC, zlib or CC0.

## Where it stands
| System | Ours | What it already takes from others | Tried in the game | Result |
|---|---|---|---|---|
| Rigid bodies, contact | `src/physics` on Rapier 0.21 | Rapier does the work | – | Rapier stays (owner) |
| Character controller | `src/physics/walker.ts` (217 lines), `src/shared/movement.ts` | Rapier's shape casts | Rapier's KinematicCharacterController in missions 1 and 13 and on 17 courses ([evidence](audit/reuse-walking.md), 31 December) | **Decided, see below** |
| Vehicle physics | `src/shared/car.ts` (425), `vehicle.ts`, `src/physics/driver.ts` (292) | Rapier's shape casts | Rapier's DynamicRayCastVehicleController in missions 1 and 2 and on 12 courses ([evidence](audit/reuse-driving.md), 31 December) | **Decided, see below** |
| Animation | `src/client/characters/{motion,mover,players,physical}` | Motion matching, springs and foot locks written after orangeduck/Motion-Matching and JLPM22/MotionMatching (MIT); the ragdoll method after ActiveRagdoll | three's AnimationMixer and CCDIKSolver, closed-chain-ik, xstate, ozz in WebAssembly, the original motion matching, a plain Rapier ragdoll ([evidence](audit/reuse-animation.md), 31 December) | **Decided, see below** |
| Camera | `src/client/core/camera.ts` (1,907 lines), `near.ts` | one sweep after Godot's SpringArm3D (MIT) | camera-controls, three-player-controller, spring arm, Phantom Camera's shape arm, four rays with our framing, in missions 1, 8, 11, 12 ([evidence](audit/reuse-camera.md), 31 December) | **Decided, see below** |
| Interactions | `src/sim/offers.ts`, `players.ts`, `src/client/ui/prompts.ts` | nothing | pmndrs pointer events, XState, Mistreevous, the selection of Godot Interaction System, in mission 4 and on a course ([evidence](audit/reuse-interactions.md), 31 December) | **Decided, see below** |
| Finding the way (soldiers, companions, people) | `src/sim/navigation.ts`, `lanes.ts`, `errands.ts` with its own way round parked cars | nothing | recast-navigation 0.44 and navcat 0.5 (both MIT), in missions 4, 6, 9, 10, 12, 13, 14 ([evidence](audit/reuse-navigation.md), 31 December) | **Decided, see below** |

Every new substantial system gets a line here before it is written.

## Decided
**Finding the way** (experiment D, by somebody who did not write ours; the lead decided on 31 December). No package goes into the game. Map, search and avoidance were judged apart.

| Part | Decision | Reason with its number |
|---|---|---|
| Map | Ours stays, and takes one idea: a step between two squares is tried with the width of the body, not with 0.13 m (done on 31 December: 0.3 m, and building the map of 6 takes 800 ms instead of 500) | Recast's map is better (0 to 166 of 1,000 ways brush something solid, ours 368 to 697). But with its ways in the real game nobody arrived sooner or stood less, a broken wall costs it 22 to 141 ms against 2 to 4, and for missions 13 and 14 it is too large to send |
| Search | Ours stays | 1,500 men with one goal: 1 to 2 ms, recast 14 to 17 |
| Shut doors | Ours, and takes recast's idea: a door keeps its place in the map and is marked, each search says whether it may cross one, and whoever does not get there is given the way as far as it goes | A door that opens is a change of the map like a wall that breaks: 22 to 141 ms with a navmesh, 1.7 to 3.9 with ours. Cutting a hole, as Unity's obstacles do, would leave nobody knowing that a door is there. [Counts](audit/ways.md) |
| Avoidance | Ours stays | 40 men past a bus in 8 s, recast 11 to 12.5; recast's crowd cannot be saved and loaded. Eight against eight in a door jam with all three: that needs a rule of our own, who waits |

**Animation** (experiment B, by somebody who did not write ours; the lead decided on 31 December). No library replaces a part of ours as a whole, and no new package goes into the game.

| Part | Decision | Reason with its number |
|---|---|---|
| Driver's hands | **take the idea of closed-chain-ik**: the back belongs to the reach, our arm does the rest | Ours hang up to 14.5 cm above the wheel in five of eight vehicles; with it 0.0 in all eight. The library itself does the same for 17 times the extra time |
| Seat and wheel of pickup, sedan, bus | **change our data** | Up to 23 cm further apart than a straight arm; no solver closes that |
| Ragdoll of the dead | **try the plain one made as Rapier's documentation makes it**, behind a switch | Falls down stairs and over low walls, where ours stays on its knees or clings to the wall; joints 15 degrees past their limit at most, ours 85. Before it can win: an arm lies 16.3 cm in the ground, ours 1.1 |
| Balance, stumbling, getting up | keep ours | No candidate does it |
| Motion matching | keep ours | The same picture as the original in 899 of 899 searches |
| Changes of move | keep ours | The mixer answers after 0.12 to 0.13 s (0.1 is allowed) and jolts the trunk twice as far when he turns back. Ducking is smoother with it: ours is looked at there |
| Hands, seats and shoes of the people in the films (1 January) | our own arm, leg and seat, no library | One path for everybody: the hand targets of the scenes now go through the arm the players have, so that the fingers close too. The libraries had lost against it in this experiment. New is only the question what is under each foot and under the seat (`folk/body.ts`, `folk/seat.ts`, `people.ts`), and that is a question to our own world |
| Hands on things one uses (1 January) | our arm and the driver's back, no library | Judged by the numbers of this experiment, no new one was made: CCDIKSolver straightens elbows and jumps, THREE.IK does not load, closed-chain-ik does for the driver what ours does for 17 times the extra time. Ours: palm 0.9 cm from the place while a bar goes up |
| Hands on the weapon | keep ours | 0.0 cm off in 99 of 100 pictures, once 2.0 |
| CCDIKSolver, THREE.IK, xstate | no | The first straightens elbows and jumps, the second does not load with our three.js, the third gives the same states for more time |
| ozz | not now | 0.2 ms a picture for 51 kB and a second toolchain |

Not compared: feet on stairs, getting in, vaults, passengers. Carried over by the owner of movement and animation.

**Walking** (experiment A; the slide decided on 31 December on that day's code). Keep ours. Both walkers do the same on doors, steps, stairs, friends, crowds and a platform, to the centimetre, and gait, feet on steps, ways through a crowd, clearances, moving pieces and vaults have no place in Rapier's controller. What it could have replaced was the slide along walls: seven casts in a row and the flank of a horse, some fifty lines. It ran in the game behind a switch, and the condition was that the 123 files of tests about walking pass as well as with ours. They do not:

| | Ours | Rapier's KinematicCharacterController |
|---|---|---|
| Oblique runs along walls that lose more than a tenth, of 252 | 20, worst 0.79 of the way | 17, worst 0.76 |
| Doorway of 0.8 m, he comes 0.45 m beside its middle, at a run and at a sprint | goes through | stands at its post for good |
| Pulled on a rope along the side of a car | is drawn past it | hangs on it |
| Carried by a fleeing crowd | his own machine foresees every tick to the last digit | not with the gap of 5 mm, only with 6.5 mm |
| Cost | the same | the same |

Tried in good faith to cure it: the same wall named only once, gaps of 5, 6.5, 8 and 10 mm. The doorway and the rope stayed red with all four, the crowd with three. Why it stands at the post was not found: asked directly, both give the same slide there. The other reds of those files (`trees`, `kick`, the time of `herd`) are the same with ours. The line of 150 ms and the films of corners were not compared any more, because the first condition had failed. The adapter and the scripts of the comparison are in git at `463728cca`; `tests/reuse/angles.mjs` and `doors.mjs` go on measuring ours.

**Vehicles** (experiment A). Keep ours. On the road Rapier's controller meets nearly the same numbers (60 km/h in 3.6 s, ours 4.1; stop in 13.9 m, ours 15.0). Against it: it replaces only the loop of springs and tyres, and asks for a second physics step, a rebuilt piece of ground and a second set of masses for it. Its wheels have no speed of their own, so no spinning, locking or engine; its body leans 1.2 degrees where a pickup leans 7; on a slope of ten degrees it creeps 8 cm in five seconds, ours 0.4. The sweep of the hull, damage, breaking walls and prediction would stay ours in any case. The comparison found a fault of ours, now repaired: the driver's machine and the host read a car's heading with a different last digit.

**Camera** (experiment C). Keep ours. All four others lose the way at the same doorway and stairs (23 and 34 of 50 rays blocked, ours at most 10); with our framing around their rays they are as good as ours, so the framing is the part that matters. **Ours fails its own needs too**: two jumps of a metre at the bedroom door of mission 1, a guard before the player in 8, 0.7 s too close on the way to Arba, the cross on his own body in 105 of 9,504 aims. These are faults to repair, with the owner of the camera.

**Interactions** (experiment C). Keep our choice of what the key does; the others take the wrong one of two neighbours or need our ranking anyway. **Take one rule from the state machines**: a held action that loses its object is spent until the key is let go. Ours went on to the neighbour under the same press: hold E at a crate, the crate goes, and the door opens. Twenty lines, no package. With the owner of the interactions.
