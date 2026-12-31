# Reuse before our own: animation (experiment B)

By somebody who did not write ours. Order: [REUSE](../REUSE.md). Base: `9d430aeb2`. Nothing here changes the default.

## 1. What is needed

Written before anything was measured. **[O]** the owner said so, **[A]** from [ACCEPTANCE](../ACCEPTANCE.md), **[P]** a working number of this experiment. Ours is not the yardstick: it is measured against the same list.

| | Need | Number |
|---|---|---|
| N1 | A hand that holds something is on it: wheel, bars, reins, both grips of the weapon | palm at most 2 cm from its place in 99 of 100 pictures, never more than 4 [P] |
| N2 | A shoe that carries stays where it is, also on stairs and slopes | at most 3 cm in a stance [A] |
| N3 | A shoe on a pedal, floor, peg or stirrup is on it | sole at most 3 cm from its place [P] |
| N4 | A key is answered in the picture | visible within 0.1 s [O]; the animation never delays the simulation |
| N5 | No jump between two moves | no joint more than 10 cm further in one picture (1/60 s) than its own speed before and after explains [P] |
| N6 | Nobody turns half round in one step | body at most 12 rad/s [P] |
| N7 | Limbs bend as limbs do | elbow and knee only one way, 0 to 150 degrees; no elbow through the chest; no flip of the elbow plane over 30 degrees in a picture [P] |
| N8 | Limbs, clothes and weapon are not in his own body | clip meter: no own-body clip over 3 cm that lasts 0.1 s and is seen [A, meter] |
| N9 | One owner for every bone at every moment, and one place that says who | countable in the code [P] |
| N10 | Same picture at 60, 30, 20, 15 and uneven pictures a second | worst hand and foot numbers above hold at each [P] |
| N11 | Time on the main thread | four players at most 1.0 ms a picture in all, thirty people of the stage at most 1.0 ms [P] |
| N12 | Loaded over the net for it | code at most 100 kB compressed on top [P] |
| N13 | Only the picture. No word in the snapshot, `forget()` and a late joiner simply start; no render loop of its own; runs in Node for tests | yes or no |
| N14 | Licence MIT, Apache, BSD, ISC, zlib, CC0; the file itself read | yes or no |

Seats, moves and weapons it is asked on: driver of pickup, sedan, suburban, golf cart, dirt bike, bus, boat and horse; walk, run, sprint, stop, turn round, step aside, crouch, vault; carbine, pistol and shotgun, at rest and aimed.

## 2. Results

On a full Mac (load 16 to 23), so times are rough; distances and angles do not depend on that. "Ours" is the integrated branch at `9d430aeb2`, not the newer branch of the owner of movement, unless it says so. The numbers come from Node, on the real rig and the real clips; what was seen in the running game says so. Films and sheets: `reports/reuse-animation/` in the worktree of this branch, not in git.

**A correction first.** On foot it is `mover/` that draws the player (motion matching, its own `poses.bin`), not `motion/walk.ts`. `motion/` and `Animator.legacy()` draw him seated, in stunts and on decks, and are the fallback.

### Hands on wheel, bars and reins: the weak place is the shoulder, not the solver
`tools/reuse/animation/seats.ts`, 6 s in each driver's seat, steering and looking about.

| | palm off the rim, most, cm | elbow, degrees | furthest a joint moves in a picture, cm | ms |
|---|---|---|---|---|
| ours | pickup 14.5 · sedan 11.1 · bus 10.8 · dirt bike 7.1 · suburban 4.9 · golf cart 3.0 · boat 0 · horse 0 | down to 7, nearly straight | | |
| the back comes along, then our two bones (`lean`) | 0.0 everywhere | 33 to 103 | 0.9 | 0.01 to 0.06 |
| CCDIKSolver for back and arms | 3.6 to 8.3 | down to 0 | 7.7 | |
| CCDIKSolver for the back, our two bones for the arms | 0.0 | 42 to 101 | 0.8 | 0.05 to 0.13 |
| closed-chain-ik, back and both arms at once | 0.1 | 36 to 51 | 0.6 | 0.15 |

The same at 60, 30, 20, 15 and uneven pictures a second. The room in the car (`room.ts`): leaning costs the sedan 0.6 cm of head in the roof, and elbows go up to 2.5 cm into the thighs (Suburban), 1.3 in the pickup. The trunk does not come nearer to the wheel. Passengers were not measured.
**In the game** (mission 2, pickup, standing, left and right, all four ways in one page with `?limbs=turns` and the arrow up; `wheel.mp4`, `wheel-ours-lean-chain-ccd.png`): ours hold their hands in the air above the wheel, the other three have them on the rim. He sits visibly further forward with them. No difference between the three to be seen at that size. Only the pickup was filmed, and not while driving.

From shoulder to rim it is up to 23 cm further than a straight arm. No solver for an arm can close that. The trunk has to come, by up to 28 degrees, or the seats have to move. Five of eight vehicles miss N1 today.
THREE.IK 0.1.0 does not load with three 0.188 (it imports `ConeBufferGeometry`) and has no hinge: could not be tried.

### Hands on the weapon: nothing to replace
`holds.ts`, on foot: carbine, pump and automatic shotgun, pistol; turning, walking, sprinting, aiming, sneaking. The other hand is 0.0 cm off its place in 99 of 100 pictures at every picture rate, once 2.0 cm. Reloading, walls and the picture itself are not in this. The complaint "hands off the weapon" must come from somewhere else (stunts, decks, soldiers), or from the skin.

### Changes of move on foot
`changes.ts`, nine courses. AnimationMixer with cross fades of 0.1, 0.2 and 0.3 s in place of our inertialisation (`?fade=0.2`).
- Trunk and head, worst jolt a picture: jog and back at once ours 3.2 cm, mixer 5.8 to 6.3. Left and right 2.9 against 6.0 to 6.4. Down, sneak, up: 3.0 against 1.1 to 2.4, there the mixer is better.
- First answer 0.05 to 0.10 s ours; 0.117 with 0.2 s and 0.133 with 0.3 s, which misses N4.
- **In the game** (`foot-ours.mp4`, `foot-mixer.mp4`, 0.2 s, the same keys): turning back at once the mixer lets him sink into a deep crouch with twisted legs for about 0.2 s, ours turns upright. Left and right its legs stand wider. Stopping and ducking look alike. The two runs did not start at the same spot: ours began beside the pickup, so steps and side of the turn differ.
- With both a foot jumps 24 cm when he stops, and a planted toe slides 5.3 cm when he turns back at once: not a matter of the fade. The owner's newer branch (`f19b6176c`) has 16.5 and 2.9 cm.

### Motion matching: our port chooses as the original does
899 searches in 10 minutes of keys. With the original's weights and every second frame, as ours does it: the same frame in 100.0 %. Every frame looked at: the same take in 96.1 %. The original's bounding boxes make a search 4 times cheaper (26 to 29 µs in C++ against our 108 in Node), but there are only 1.5 searches a second.

### Ragdoll: `physical/` already is Rapier's joints, limits and motors. The question is the layer above them
`reuse/doll.ts` (7 kB, 3.2 packed) is a doll as the documentation makes one, with the weights, limits and strengths of `physical/parts.ts`; `physical/body.ts` alone is 103 kB, 39 packed. Eleven falls, `dolls.ts --film`, looked at side by side. He stays down in all of them.

| | ours | plain doll |
|---|---|---|
| shot dead, four ways: hips down after | 0.38 to 0.70 s | 0.35 to 0.62 s |
| the same: deepest joint under the ground | 1.1 cm | 16.3 cm (an arm under him) |
| the same: at rest after | 1.3 to 3.3 s | 1.2 to 2.6 s |
| furthest past the limit of a joint, all eleven | 85 degrees (foot, stairs) | 15 |
| thrown, away from where the game has him | 0.04 m | 0.5 to 2.7 m; 0.17 with a soft pull |
| down the stairs | stays on hands and knees half way | falls and rolls |
| against a low wall | clings to it on one knee | folds over it, legs stiff |

- The plain doll looks right in falls that nobody plays: the dead, stairs, walls, cars. It reaches no hand to the ground, and with the soft pull it goes through the edge of a ledge.
- Ours keeps to the simulation, uses hands, fights for balance and gets up. The doll has none of that.
- Lying for good on stairs and at a wall is not what `physical/` was made for, a player gets up there. The bent ankles are a fault of ours in any case.

### Who has the hand: fewer fights than the complaint says
`owners.mjs` puts probes into `Animator.arms()` while the tests of seats, stunts, hangs, ladders and decks run: 124,108 hands in pictures. 14 wishes can write the target. **In 97.8 % one alone has it, in 2.2 % two mix**, nearly all of them ordinary fades between the gun or free arm and one other; in 1.6 % one that had the hand wholly is painted over by the next. The tests are not play, and `mover/arms.ts` is not in it.
`states.ts`: xstate 5 gives the same state in 200,000 of 200,000 pictures as our row of conditions, at 1.9 µs a person instead of 0.01 and 12 kB packed. Its own strength, remembering, is what N13 forbids: the state must follow from the snapshot. Godot's `Transition` (one owner, one fade) also agrees, at no cost, but fades twice at once when a change interrupts a change (228 times there), which inertialisation does not.

### ozz-animation as WebAssembly: works, 51 kB packed
Built with zig, without SIMD. Same pose as ours to 0.04 cm. Two recordings, blend, 28 joints: ours 4.3 µs, ozz 2.2, AnimationMixer 9.1. Four limbs: ours 4.8, ozz 1.5, CCDIKSolver 28.7. For four players and thirty people that saves about 0.2 ms a picture. In the worst limb the middle joints differ by 11.9 cm, cause not found.

### Cost
Median of nine rounds, four players, whole animator, 60 pictures a second: on foot 0.12 ms ours, 0.13 with the mixer. At the wheel 0.21 ours, 0.23 `lean`, 0.41 closed-chain-ik, 0.38 CCDIKSolver. Thirty more people, reckoned and not measured: `lean` 0.1 ms, closed-chain-ik 1.5, CCDIKSolver 1.3 (both over N11). Packed size: closed-chain-ik 16 kB, CCDIKSolver 2, xstate 12, plain doll 3, ozz 51.

## 3. Proposal

| Part | | Technical reason |
|---|---|---|
| Two-bone arm and leg (`Rig.reach`) | **keep ours** | exact, no rounds; ozz has the same method and the same result |
| Driver's hands | **use part of it**: the idea of closed-chain-ik, that the back belongs to the reach, with our arm (`lean`, about 25 lines) | 0.0 cm on all eight; closed-chain-ik gives nicer elbows for 17 times the extra time |
| CCDIKSolver, THREE.IK | **do not use** | alone it stretches elbows and jumps; the other does not load |
| Seats | **change the data** | pickup, sedan, bus: wheel and seat are up to 23 cm too far apart. Moving them lets him sit instead of lean |
| Changes of move | **keep ours** | an offset that dies away answers at once and survives a change within a change; cross fades answer late |
| Crouching down and up | **look at ours** | there the mixer is smoother: 1.1 to 2.4 cm against 3.0 |
| Motion matching | **keep ours** | proved the same as the original; bounding boxes are not worth it at 1.5 searches a second |
| State machine, blend tree | **do not use a library** | same states, more cost; the wishes for a hand seldom meet |
| Row of wishes in `arms()` | **use part of it**: the form of Godot's `Transition` | one table with one owner for each hand and one fade. For order, not as a cure for visible faults |
| Ragdoll of the dead, falls down stairs and over walls | **worth a trial in the game** | the plain doll is as good or better there with a thirtieth of the code of `body.ts`; it needs a place beside the simulation first |
| Balance, stumbling, getting up | **keep ours** | no candidate does it |
| ozz | **not now** | 0.2 ms a picture for 51 kB, a second toolchain and poses copied over; look again if hundreds need full bodies |

**What would disappear:** little. The driver's reach replaces one line and nothing else goes. The plain doll could take over the dead from `body.ts`; how many of its 1,204 lines that frees was not worked out. No library removes a whole module.

**Order, no broken week** (each step alone, behind its switch, on the owner's branch):
1. `lean` as the default for drivers, after films of the other seven vehicles, driving; two lines in `mover/index.ts`, one in `animator.ts`.
2. Seats and wheels of pickup, sedan and bus nearer to each other; `lean` then does less by itself.
3. The step planner's handover when he stops (24 cm a picture here, 16.5 on the owner's branch) and the bent ankles in `physical/`. Repairs of ours, no library.
4. The plain doll for the dead only, behind a switch, clip meter before and after.
5. The table of owners for the hands, when `arms()` is opened anyway.

## 4. Not known
- Feet on stairs, getting in, vaults and passengers were not compared with a candidate.
- Vaults are not on film with the mixer. `tools/clip` was not run. Room in the car is reckoned from joints and sizes, not from the skin.
- Why ozz and ours differ by 11.9 cm in one limb.
- `tests/characters/careless` "circles" is red, with the same numbers as on the base: a fault of the lens, not of this trial. The tests of mover, seats and getting in pass (138).
