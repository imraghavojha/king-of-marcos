# Driving comparison

## Needs fixed before running

[Acceptance](../ACCEPTANCE.md) and [cars](../../src/shared/CAR.md), provisional road tests at 30 Hz. Dry pickup, immediate steering and throttle within 3 ticks, 60 km/h in 3–7 s, hard stop from 60 in 13–23 m, turn back at walking speed in 9–14 m centreline diameter, stable bend at 50 km/h (target 0.6–1.0 g). Cross a 15 cm kerb, land from 1 m and settle within 2 s, no roll past 90° in ordinary manoeuvres, rest under brake on 10° within 10 cm over 5 s. Stop at a solid wall without crossing or gaining speed and back free within 2 s. Push a free car without sharing its space. Report response to a severe tip. Four drivers share 33.33 ms with the rest of the simulation. Zero bit differences on repeats, fresh-world restore and across Node/browser required for adoption. No requirement for matching private wheel fields or this model's gear changes. Keep damage, surfaces, breakage, entry and prediction in scope for any handover.

## Proposal

**Keep ours for wheeled vehicles.** Rapier meets the provisional dry road numbers. It replaces only the tyre/spring force loop here, while requiring another rigid-body step, reconstructed ground, separate mass/inertia and state conversion. Wheel rotation follows contact speed. There is no independent driven tread speed for the game's engine, wheelspin and locking. The fixed roll leverage also ties visible weight transfer to spring tuning. The shared hull sweep is still needed for damage, breakable walls, parked cars and asymmetric prediction. No justification for removing Driver. Golf cart **does** have tyres in this checkout (CARS and hasTyres), contrary to the brief. Horse, boat and dirt bike never take this branch.

Criteria 79f6041d2, controller 36f337e6c, prediction fix 670a7ad82, road populated before assigning velocity in 905e0547c. Set `KOM_WHEELS=rapier` before Vite, tools/play and Node on all peers. Same throttle, steering, gearbox, sampled surfaces, weight and collision policy. At 30 Hz, rebuild a small local Rapier world per active step from the wire fields. Four tilted patches present the four support samples to the rays, a dynamic box catches landings and tips. This approximates an edge and misses terrain detail between samples. Four 1/120 s updates. [Controller API](https://rapier.rs/javascript3d/classes/DynamicRayCastVehicleController.html), [upstream source](https://github.com/dimforge/rapier/blob/master/src/control/ray_cast_vehicle_controller.rs), installed 0.21.0 Apache 2.0 licence checked. Spring stiffness ω²/4, preload by axle weight, damping ratio .30, rebound ×1.35, lateral stiffness 1. Brake takes impulse per substep and engine force takes priority, so cut drive while braking. Handbrake reduces rear grip to .45 of normal.

## Developer measurements

`KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tests/reuse/drive.mjs`. Also run `tune-wheels.mjs`, `cross.mjs` and `four.mjs`. Pickup, driver aboard. Same key policy, feedback to maintain target speed in turns. No model forced to keep a trajectory.

| Measure | Game | Rapier |
|---|---:|---:|
| Speed at tick 3 / time to 60 | .197 m/s / 4.10 s | .225 m/s / 3.63 s |
| Stop from 60, m | 15.03 | 13.94 |
| 7 km/h U-turn, m across | 10.73 | 10.87 |
| Bend at 50, mean yaw rate × speed / g, peak roll | .84 / 7.01° | .98 / 1.18° |
| 15 cm kerb, final height | .145 m | .155 m |
| Drop 1 m, lowest origin / height at 2 s | −.232 / .000 m | −.268 / −.013 m |
| Braked drift on 10° in 5 s | .004 m | .081 m |
| From 111° tip, final roll / lateral travel | .50° / 0 m | .03° / 1.76 m |
| Wall face 15.8 m away, furthest centre / after 2 s reverse | 13.26 / 4.86 m | 13.25 / 2.93 m |
| Second pickup pushed / deepest rounded plan overlap | 10.81 m / 1 mm | 8.47 m / <1 mm |
| Handbrake for 24 ticks, steering for 35, final turn | 72° | 181° |

Both drift under straight acceleration (−.56 / +.34 m over 6 s), compress deeply on landing and turn sharply after a square crash. Its smaller lean persists over .9/1.3/1.65 Hz × .65/1/1.35 lateral stiffness (peak .67–3.02°, target 6.8° at 1 g). At .9 Hz the drop still bottomed within 5 mm of the 1.3 Hz result. Kept the specified 1.3 Hz. The upside of cleaner push separation here is too small to decide on. Push uses real hull and deferred shove on two occupied pickups, no mission damage scripts.

Every tick repeats and restores from tick 20, including both cars, and matches a Chrome worker. The real codec exposed a shared fault in car-exact case 7, owed=true tick 28. The sedan's rounded quaternion alone changed the pickup's Z by 1/4096 m. Reading chassis yaw for goes() in the trial fixes it (7/7 pass). The default still uses the picture quaternion. Next, land that fix separately with the failing contact state, then retest reversals, terrain and crew correction. If taking the controller further, preserve the codec and sweep first, test one model in live multiplayer, then retire the spring/tyre loop only after equivalent surface, slide, cost and picture checks.

[ecctrl 2.0.2](https://www.npmjs.com/package/ecctrl/v/2.0.2) ShapeCastWheel and EcctrlVehicle in dist/vehicle-Bk9uhqok.js apply suspension and two friction impulses via React refs and R3F physics context. Extraction would be a port. [Jolt](https://github.com/jrouwe/JoltPhysics/tree/master/Jolt/Physics/Vehicle) has a genuine gearbox, wheel constraints and motorcycle lean feedback with integrated state. Checked npm 1.1.2 bindings and upstream C++ separately. Both MIT licence files checked. Neither run. Duplicating the town, collisions and vehicle constraints in another engine is too costly for a yardstick.

The separate `levels.mjs` run uses seed 2, 270 inputs per drive and teleports beside a pickup as tools/play does. Both board on input index 20. Mission 01 drive maximum displacement 37.72 / 33.77 m, damage 76 / 89. Mission 02 out 74.87 / 89.91 m, no damage. These are simulated distances, not visual evidence.
