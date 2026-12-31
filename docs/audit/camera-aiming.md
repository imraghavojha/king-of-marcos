# Camera, aiming and selection

## Before

Silent Low runs in tools/play. Times count from the first order including the opening film. JPEGs removed after viewing. The first flat run warned about missing Arba prop data. The three local binaries were restored for subsequent runs. The wall also exists in the compiled simulation geometry.

* **01 Quiet Hours, home** (800 × 450). At 8.1 s the film looks past his head to a window. At 10.1, 12.1 and 14.1 s the handoff has left a brown wall across roughly 47% of the right side. He is visible left of centre. Moving forward clears it by 16.1 s. A separate ray check with the level loaded at his starting position found the right half hitting a wall 0.36 m ahead of the lens. The other shoulder has an open door in the way too.
* **12 Quiet Floor, quiet** (704 × 396). At 0.1 s twigs cross him on the outdoor stairs. Strafe against the rail, aim, swap shoulders and shoot. At 4.15 s the crossbow counter falls to zero. R + 2 then wheel changes the knife to a shotgun (7/3 at 5.5 s). No weapon name or slot is visible. At 12.25 s B puts the opening label directly on top of dialogue. The second loop lights on Right at 12.8 s.
* **04 New Year, The bowl** (704 × 396). Sprint toward the stands, sidestep across bodies, hold aim and switch shoulders. At 4.9 and 6.1 s he zooms while empty handed, with no reticle. Neither 2 nor the wheel produces a gun. At 12.1–12.7 s a wooden wheel enters from the left while backing up. The player is visible. Lighting makes the fighters hard to read beyond the firelight. This start cannot prove gun accuracy.

* **12 Quiet Floor, door** (704 × 396). At 1.4 s in the upper hall the arrow and boxes are visible. During a right turn the collapse fills the frame at 4.0 s and the player disappears. He is back by 5.3 s. At 9.2 s crouch and aim puts much of him below the frame against the marked wall. At 11.7 s he is back on his feet.

## Comparisons

* [The Last of Us Part I controls](https://blog.playstation.com/2022/08/26/the-last-of-us-part-i-full-list-of-accessibility-features/) separate shoulder choice during aim from backpack swaps. Preserve the player's preferred side across automatic clearance moves. [PC bindings](https://www.destructoid.com/the-last-of-us-part-1-all-controls-list-for-pc/) also distinguish immediate weapon choices from pack management.
* [Left 4 Dead 2 controls](https://strategywiki.org/wiki/Left_4_Dead_2/Controls) use direct slots and a wheel. Its first-person sight needs no lateral camera compensation. Here the same quick inputs need a second line from the shooter to the point under the cross.
* [Kingmakers gameplay](https://store.steampowered.com/app/2109770/Kingmakers/) and [developer reports](https://steamcommunity.com/app/2109770/announcements/) put the shooter, vehicles and dense ranks on one battlefield. Use that to judge sightlines over bodies and around a cab. No timing or unpublished controls inferred from footage.
* Read the MIT licences and source of [Godot SpringArm3D 4.4](https://github.com/godotengine/godot/blob/4.4-stable/scene/3d/physics/spring_arm_3d.cpp), [camera-controls 2.10.1](https://github.com/yomotsu/camera-controls/blob/v2.10.1/src/CameraControls.ts), and the [Godot TPS demo](https://github.com/godotengine/tps-demo/tree/a82f15448e9b015440d3bbdf5e10801b260c4e9f/player) (code only). They use a swept camera volume, four oriented near-plane rays and a separate muzzle-to-camera-target direction respectively. [three-mesh-bvh 0.9.1](https://github.com/gkjohnson/three-mesh-bvh/blob/v0.9.1/src/core/cast/raycastFirst.template.js) (MIT) can cut off distant branches on a first hit. Keeping a second tree of destructible meshes in sync is unnecessary here.

## Changes and limits

The final orbit now sweeps a short, lens-sized cylinder through the prediction world's Rapier queries. A separate ray catches scenery visible only to the camera. Screen columns above and below centre check for a near doorway masking the sides. Early inward motion, an immediate physical stop and slower release are separate from the requested orbit. It is a sample of sightlines, not a per-pixel guarantee. Grip, submerged, fallen and detached views still have their own solvers.

The shot uses the cleaned eye position. The old 1.85 m minimum depth is gone. A separate trace from the simulation firing origin shows a red × at earlier cover. The short switch into aim or across shoulders holds a stationary world point until input, movement or a shot. Simulated recoil, spread, gravity and penetration still apply. This marker describes the first solid along the nominal shot, not the final impact after penetration. Driving uses the existing DriveEye hook with steering follow retained under reduced motion. A driver still cannot fire. Movement and combat control what a passenger or rider can use.

The wheel filters small trackpad deltas and the actual equipped weapon is named briefly after a change. Explicitly unarmed campaign starts have the same empty wheel as the host. The pack accepts 1–3 alongside arrows and the pad after six ticks. Mouse drift no longer changes a loop. Nothing is used by selection alone. The pack sits above the subtitle band. No new dependencies, wire fields or per-mission code.

## Play after changes

Each row describes a single solo session with the real game at Low, 704 × 396. Times are elapsed game seconds in tools/play, not full mission completions. Where an act is named it may have been entered directly. A dash in the failure column means no obvious defect in the sampled frames. No claim of zero clipping between samples. Physical pad, four-player play, every wall and every film were not checked.

| Mission | Place and seconds | What I did | Seen to work | Seen to fail | Not checked |
|---|---|---|---|---|---|
| 01 Quiet Hours | home, 136.8 | Watched phone film, repeated opening turn, crossed bedrooms, circled and backed against washbasin | At 10.1–14.1 the desk is visible beside him, the wall is down from about 47% to about 25%. He stays visible by the basin. | Still above the 20% target on this pass. A door intruded at 56 s. Could not easily find the way back out of the bathroom. | Gun, later car |
| 12 Quiet Floor | door, 127.5 | Repeated collapse turn, crouched shot at tally wall, switched during reload, opened pack and pressed numbers, ran through desk rows into stair passage | Red × at the edge of the wall at 7.9 s, crossbow label at 10.5 s, third loop highlighted at 27.7 s. Clear camera through the corridor and on the landing. | At 4.0 s nearly all of him is off the left edge during the collapse. Low in the crouched picture at 9.2 s. | Lower floors, item transfer |
| 04 New Year | The bowl, 132.7 | Repeated opening sprint, aimed, fought by the barrier, ran into stands and behind the seating | Player visible against approaching levy at 30.7 s and between barriers at 69.7 s. Objective advanced to riders. | A man's hat and polearm hid him near the fence at 60.7 s. Movement/world: reached the unlit underside of the stands at 90.7 s. | No gun in hand, no mounted shots |
