# Walking comparison

Decided on 31 December: ours stays, the switch is gone ([why](../REUSE.md)). `KOM_WALKER` and the scripts below work at `463728cca`.

## Needs fixed before running

[Acceptance](../ACCEPTANCE.md) requires visible response within 100 ms, no catching, passing through or hanging. Provisional checks at 30 Hz follow. Reach running pace by tick 9, stop within 8 ticks. A centred adult passes 0.85 m, stops at 0.55 m. Cross a 0.40 m step without jumping (game limit 0.41), stop at 0.45. Climb 20°, reject 55°. Along a wall retain at least 9/10 of the unobstructed parallel displacement, clear a free corner, lose no more than 3 cm through a barrier or relative to a carrying floor. No crossing a stationary friend. Escape contact on release and retreat within 0.25 s. Observe stairs, crowds, jumps and moving support. A tick with four walkers must fit within 33.33 ms for the entire simulation. Report cost with 1,500 soldiers and estimate applying the controller to hundreds separately. Zero bit differences on repeats, fresh-world restore and across Node/browser required for adoption. Same inputs, world, gait, stances and vault policy. No requirement for identical trajectories between different controllers.

## Proposal

**Use part of it, provisionally.** Replace the repeated swept slide and horse flank calculation if the contact and cost checks below hold up. Keep gait, foot support, steps, crowd steering, push-out, clearances, moving piece logic and vaults. Rapier can project the motion and return the contact normals used by steering. Its controller needs actual colliders for neighbours, and a full replacement would also need the survey heights as colliders. The game has heights even where the query space has no floor. Soldiers use a different route.

Criteria 79f6041d2, adapter efeaff4a5 tuned through c9419b9bb. Set `KOM_WALKER=rapier` before starting Vite, tools/play or Node, on all peers. Restart to switch. No new state on the wire. [Rapier 0.21](https://rapier.rs/docs/user_guides/javascript/character_controller/) (installed Apache 2.0 licence checked), one parentless query collider per Walker, game's rounded body from 40 cm up, 5 mm offset, 2 mm normal nudge, sliding, 45° slope settings, no impulses, nearby people temporarily in the query. The game supplies Y. Separately tried native XYZ on the same panels, 36 cm radius capsule, 1 cm gap, downward 11 mm per tick, 39 cm snap, 41 cm autostep, with and without a base collider. Minimum tread 10 or 20 cm crossed 45 cm, 30 cm correctly stopped there, climbed 40 cm and the stairs and stopped at the foot of 55°. This separate probe has no gait or vaults.

## Developer measurements

Run `KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tests/reuse/walk.mjs`. Replace the filename with `angles.mjs`, `cross.mjs` or `four.mjs` for additional checks. Courses start at rest unless stated.

| In 60 ticks | Game | Rapier slide |
|---|---:|---:|
| Free diagonal / parallel to wall, m | 4.026 / 4.010 | 4.026 / 4.026 |
| Forward past free corner, m | 2.776 | 2.795 |
| Retreat in 8 ticks, m | .232 | .232 |
| 85 / 55 cm doorway | pass / stop | pass / stop |
| 15 / 40 / 45 cm step | up / up / stop | up / up / stop |
| Eight stairs, 18 cm rise | 1.44 m | 1.44 m |
| Rise on 20° / 55° | 1.31 / .55 m | 1.31 / .71 m |
| Closest friend centre / stopped at crowd, m | .643 / 1.390 | .643 / 1.395 |
| Platform carrying 3 m across, 1 m up | 2.997 / .999 | 2.997 / .999 |
| First / full jog / stopped, ticks | 1 / 15 / 14 | 1 / 15 / 14 |

Seven wall headings × seven approaches × three paces × two origins 3,500 m apart. Neither crossed, both backed free 294 times. Of 252 oblique runs, 22 game and 15 KCC lost over a tenth of clear travel. Worst game 1.13/1.47 m, KCC 2.78/4.01 m (city, yaw .63, +30°, sprint). `angles.mjs --tune` tries 5/10/15 mm gaps × five nudges from .1 to 4 mm. 10/.1 missed 31. 15/4 missed only 12 but lost 76 cm on the step and failed moving bed test 40 by 2.3 cm. 5/2 passed all 40, step sweep, mission 16 wedge and angled slab.

Both accelerate and stop late, climb partway up 55° and land short jumping on tick 4 at the 45 cm ledge. All 17 courses repeated exactly, restored into a fresh World after tick 20 and matched a Chrome module worker against Node. Visual response and stance slip remain open.

### Mission 01 doors

Added after two blind reports. `doors.mjs`, furnished run, seed 2, sprint 5.2 m/s from 1 m inside. Aim left/right in 2 cm increments. Continuous band from centre reaching 45 cm beyond by tick 12 (provisional), in cm. Bedroom 1 game 14/22, KCC 16/22. Bedroom 2 12/12 vs 16/16, bedroom 3 12/12 vs 16/18. Front exit (3526.49, −292.83) both 16/16. At 30 ticks bedroom 1 opens to 52/60, exit to 54/54 for both. Parallel rather than angled, bedroom 1 both 14/12, exit 14/16 vs 18/16. Bedroom 4 centre start obstructed at both 1 and .65 m, entering from the hall also tight. A slide swap alone will not cure catching.

[ecctrl 2.0.2](https://www.npmjs.com/package/ecctrl/v/2.0.2) (MIT file checked) puts its shape probe, floating spring and ground reaction inside the React component in dist/src-Cz0JLHDZ.js. Its maths could be extracted, but there is no standalone controller to call without refs, Rapier context and a dynamic body. [Jolt](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/Character/CharacterVirtual.cpp) (jolt-physics 1.1.2 MIT file checked) ExtendedUpdate retries lost forward motion with WalkStairs and sticks to ground. Its queries and saved contacts belong to Jolt. No second town, moving pieces and collision filters were built just for a yardstick. Neither was played.

## Films and handover

`reports/reuse/01-run.mp4` (game left, KCC right, 195 frames) and `13-tower.mp4` (reversed, 180). Enable the keys subtitle track. tools/play at 960×540, 30 captured steps/s, identical orders per place, no page errors. Raw clips, strips and tick logs under `reports/reuse/king-of-marcos-play/komA{1,13}{a,b}`. Game slide 9d430aeb2, KCC c9419b9bb, neither peer drives. Reviewed samples and traces, identities known. Both stop facing the bedroom desk (ticks 97–127), back free and end 20 cm apart. At tower both stop at tick 67, move round, jump and land 1 cm apart by tick 191. This is by the garage, not its moving bridge. No inference about live latency. Repeat with `tools/play/play.mjs` start at the named act then do the order from the last log line with `--film`. `tests/reuse/pair.mjs` takes two session directories and an output stem.

Next, keep the switch through independent jam and placement review, then compare remote prediction at contacts. Remove the seven-cast branch, flank and exclusion set only after that. Keep neighbours, normals and support. Route the shared door slowdown to movement. No migration or mission sign-off.
