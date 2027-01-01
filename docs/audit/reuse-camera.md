# Camera reuse

**31 December:** the walking lens was built anew since this was written ([why and how it compares](camera-aiming.md)). The trials below were made against the lens that is now `?lens=ours`; what they rule out still holds.

## Needs fixed before the run (base 9d430aeb2)

Same 30 Hz keys on 01 home through a doorway, stairs, 04 or 08 crowd, trees or vehicle. Compare silent films, keep lens traces. Zero frames inside solids or losing the player or intended way to a foreground obstruction. Near cover at most 1/5 of the picture [Acceptance, provisional]. Count blocked rays under 1 m on a 10 × 5 screen grid as a proxy and inspect film separately for render-only objects. Report peak translation per tick (flag over 0.20 m without cuts), size ratio step above 1.05 and stationary aim drift (target within 0.1° through aim and shoulder change, zoom by 0.20 s). Record CPU time per update, aim below 2 ms median excluding render and instrumentation. Step, angle and cost limits are working numbers. Retain preferred shoulder, immediate look, near fade, vehicle and moving-body handling. No second loop. No claim about real-time feel from fixed-step capture.

## Decision for the lead

**Keep our camera and Rapier sweep.** All four replacements reproduced the doorway faults. Restoring the framing checks around the same four rays recovered both. File size makes that responsibility hard to isolate. These trials do not establish that length causes jumps.

## What changes behind the switch

Start Vite with `KOM_LENS=controls`, `player`, `arm` or `phantom` to replace `protect` (125 of 1,907 lines). `hybrid` swaps only the physical query (about 15 lines). `ours` adds timing. Unset preserves default play. All retain input, shoulders, zoom, falls, DriveEye, crowd lift, near fade, `clean` and sight compensation.

| Solver | Sight tests of 7 | Jamb / down, blocked of 50 | Largest size ratio 01 / 12 | Leaps 01 / 12 | Median ms per picture 01 / 12 |
|---|---:|---|---|---|---|
| Current | 7 | both ≤10 | 1.034 / 1.035 | 0 / 0 | 0.67 / 0.17 |
| camera-controls 3.1.2 | 5 | 23 / 34 | 1.041 / 1.074 | 0 / 2 | 1.05 / 0.24 |
| three-player-controller 0.6.3 | 5 | 23 / 34 | 1.041 / 1.074 | 0 / 2 | 0.81 / 0.20 |
| SpringArm shape policy | 4 | 23 / 34 | 1.041 / 1.074 | 0 / 2 | 0.71 / 0.16 |
| Phantom shape policy | 4 | 23 / 34 | 1.041 / 1.074 | 0 / 2 | 0.68 / 0.17 |
| Four rays + original framing | 7 | both ≤10 | 1.034 / 1.035 | 0 / 0 | 1.43 / 0.32 |

Node `inside.ts`, 40.95 s Arba and 48.37 s mission 12 at 60 Hz. Ratios are 1 plus largest absolute fractional change over 1/30 s. All kept the head in frame and clear. Both shape variants missed a lone soldier in the separate sight test. Timings include adapter and camera, exclude rendering. Load varied. On a 2 m mark every variant reached 0.98 zoom on tick five and passed the existing sight test, yet drifted **0.150°** against our proposed 0.1°.

* [camera-controls](https://github.com/yomotsu/camera-controls/tree/v3.1.2) disconnected from input, exact setLookAt, near corners refreshed with field and aspect, 8 cm inset. [three-player-controller](https://github.com/hh-hang/three-player-controller) cam.updateWithRaycast, immediate stop, 15 cm margin, 12 cm floor. Both use local BVH meshes rebuilt from live transforms with openings, furniture, soldier and vehicle proxies. They omit terrain, parked cars, foliage and detached pieces in this pass. Outward limit 1.8 m/s on foot, 11 riding. [ecctrl 2.0.2](https://github.com/pmndrs/ecctrl/blob/main/src/gravity/EcctrlCameraControls.tsx) wraps Drei CameraControls to change up axis. For fixed Y-up we tested the underlying solver directly.
* Godot unavailable. Approximated [SpringArm3D](https://github.com/godotengine/godot/blob/master/scene/3d/physics/spring_arm_3d.cpp) and [Phantom](https://github.com/ramokz/phantom-camera/blob/83f3b1a780460bb484e0732dfede9a1f9f6f1e9f/addons/phantom_camera/scripts/phantom_camera/phantom_camera_3d.gd) custom shapes on our Rapier lens cylinder, eight bisections for last clear vs first colliding fraction. No pyramid. [TPS demo](https://github.com/godotengine/tps-demo/tree/a82f15448e9b015440d3bbdf5e10801b260c4e9f/player) shoots from weapon to screen-ray target, already shared by all trials. Checked MIT files for all code including three-mesh-bvh. No assets used.
* Visual references inspected as stills only. [Part II](https://www.gamepressure.com/the-last-of-us-part-ii/gfx/word/204520578.jpg) leaves the crouched player low left and the aisle visible beside cover. [Uncharted 4](https://www.gamepressure.com/uncharted4/gfx/word/586998906.jpg) shows ground ahead and a small glint above the runner. [Left 4 Dead 2](https://steamcommunity.com/sharedfiles/filedetails/?id=3011732705) shows the weapon low and right in a small room and the keyboard ahead with no shoulder to clear. No inference about their internals, damping or timing.

**Where ours loses.** With a drawn body on Arba, original and hybrid spend 0.67 s too close (0.74 m minimum), 5.25 s with his back in the middle. Four rays eliminate the close interval (1.22 m minimum), yet leave 5.27 s in the middle. All fail. On 18 sites from `aims.json` (first standing/crouched per mission where available), both shoulders, the body covers the cross in 105 / 69 / 91 of 9,504 samples for original / four rays / hybrid. No lens in a wall there. All three oscillate at (3506.350, −26.184, −277.651), yaw 4.284, pitch 0.128.

**Next.** Lock the flat jump in a replay. Extract the physical query, then the screen columns and crowd check separately with unchanged tests. Investigate the 13.40 s Arba compression alongside the cross obstruction cases. Repeat with drawn vegetation, moving hulls and falls.

Developer checks on 6bc19549e, c278cf36b and 01bdd3896. The synthetic 34 cm block in `steps` has no panel index. After supplying its procedural ray to both mesh solvers, all three failed the hip check (0.719 m minimum) and passed head dip. Counts of restless sites for the second `still` test were 2 / 3 / 2. No thresholds changed. The full 200-site, six-process aim test and the full character suites were not run. Evidence in `reports/reuse-c/` under `timed.log`, `aim-places.log`, `*-sight.log`, `*-still.log`, `*-through.log`, `*-steps.log` (controls uses `controls-steps-retry.log`). Repeat with `tools/heavy.sh node --experimental-strip-types --no-warnings tools/reuse-c/rooms.ts arba 12`, substitute `aim.ts` without room names, or use `KOM_LENS=controls sh tools/reuse-c/check.sh tests/core/sight.test.ts`.

## Paired films

`bash tools/reuse-c/films.sh` on 104c818c6 plus the procedural fixture adapter, then `node tools/reuse-c/read.mjs`. Silent 704 × 396 Low, `tools/play` one picture per step, seed 1 lab acts, identical keys in `routes.mjs`. Left original / right camera-controls. Excludes cutscene frames. Player positions match within 0.011 m. Reviewed strips in shuffled order as well, no independent review.

| Film in reports/reuse-c | Frames | Peak step m | Steps over 0.20 m | Size jumps | Median ms | What the picture adds |
|---|---:|---|---|---|---|---|
| flat.mp4 · 01 home | 145 | 1.085 / 1.138 | 3 / 2 | 16 / 16 | 0.78 / 1.25 | Both lose the way at the bedroom jamb. Face and neck fill the right side at 3.8 s. The key run catches at the door. The separate Arba walker traverses it. |
| stair.mp4 · 12 quiet | 112 | .199 / .199 | 0 / 0 | 6 / 6 | .34 / .41 | Climbs 1.28 m. Clear player, candles and stairs. Twigs near the cross. RMB then Q holds the original surface point within .001° on both. |
| crowd.mp4 · 08 battle | 78 | .231 / .228 | 4 / 3 | 0 / 11 | .43 / .61 | A guard hides the player in ours at .3–.6 s. Four rays clear him, then size changes sharply. Stage exit visible on both. |
| truck.mp4 · 11 run | 145 | .432 / .431 | 32 / 32 | 1 / 1 | .31 / .28 | Both show the driver boarding, then the road. Peak during the shared move behind the pickup. Building fronts visibly load late on both, for world rendering. |

Only the flat exceeded ten near rays (36 / 34 frames, peak 25/50). All head rays clear. That misses drawn bodies and twigs. Step counts include intentional zoom and boarding. No claim of complete vehicle, foliage or fall coverage.

**Use part of the crowd approach for a trial only.** In `hybrid.mp4` the right view keeps our composition around four rays. At 0.3–0.6 s it clears the guard with 3 size jumps instead of 11 (peak move .226 m, median .64 ms). It starts with the player missing, then a head without the torso at 0.1 s. Seed 1 `crowd.ts` repeats the short first arm, 0.64 m at tick 4 against 2.71 m original. The soldier cylinder helper sees no blockage even in the original. Test the live body along the whole arm and the player's fade together before adopting any of it. No package migration justified.
