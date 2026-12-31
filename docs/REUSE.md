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
| Character controller | `src/physics/walker.ts` (217 lines), `src/shared/movement.ts` | Rapier's shape casts; **not** its KinematicCharacterController | never | experiment A |
| Vehicle physics | `src/shared/car.ts` (425), `vehicle.ts`, `src/physics/driver.ts` (292) | Rapier's shape casts; **not** its DynamicRayCastVehicleController | never | experiment A |
| Animation | `src/client/characters/{motion,mover,players,physical}` | Motion matching, springs and foot locks written after orangeduck/Motion-Matching and JLPM22/MotionMatching (MIT); the ragdoll method after ActiveRagdoll | three's AnimationMixer and CCDIKSolver, closed-chain-ik, xstate, ozz in WebAssembly, the original motion matching, a plain Rapier ragdoll ([evidence](audit/reuse-animation.md), 31 December) | **Decided, see below** |
| Camera | `src/client/core/camera.ts` (1,907 lines), `near.ts` | one sweep after Godot's SpringArm3D (MIT) | never | experiment C |
| Interactions | `src/sim/offers.ts`, `players.ts`, `src/client/ui/prompts.ts` | nothing | never | experiment C |
| Finding the way (soldiers, companions, people) | `src/sim/navigation.ts`, `lanes.ts`, `errands.ts` with its own way round parked cars | nothing | never; recast-navigation 0.44 (MIT, WebAssembly, moving obstacles) is the one to try | after A to C |

Every new substantial system gets a line here before it is written.

## Decided
**Animation** (experiment B, by somebody who did not write ours; the lead decided on 31 December). No library replaces a part of ours as a whole, and no new package goes into the game.

| Part | Decision | Reason with its number |
|---|---|---|
| Driver's hands | **take the idea of closed-chain-ik**: the back belongs to the reach, our arm does the rest | Ours hang up to 14.5 cm above the wheel in five of eight vehicles; with it 0.0 in all eight. The library itself does the same for 17 times the extra time |
| Seat and wheel of pickup, sedan, bus | **change our data** | Up to 23 cm further apart than a straight arm; no solver closes that |
| Ragdoll of the dead | **try the plain one made as Rapier's documentation makes it**, behind a switch | Falls down stairs and over low walls, where ours stays on its knees or clings to the wall; joints 15 degrees past their limit at most, ours 85. Before it can win: an arm lies 16.3 cm in the ground, ours 1.1 |
| Balance, stumbling, getting up | keep ours | No candidate does it |
| Motion matching | keep ours | The same picture as the original in 899 of 899 searches |
| Changes of move | keep ours | The mixer answers after 0.12 to 0.13 s (0.1 is allowed) and jolts the trunk twice as far when he turns back. Ducking is smoother with it: ours is looked at there |
| Hands on the weapon | keep ours | 0.0 cm off in 99 of 100 pictures, once 2.0 |
| CCDIKSolver, THREE.IK, xstate | no | The first straightens elbows and jumps, the second does not load with our three.js, the third gives the same states for more time |
| ozz | not now | 0.2 ms a picture for 51 kB and a second toolchain |

Not compared: feet on stairs, getting in, vaults, passengers. Carried over by the owner of movement and animation.
