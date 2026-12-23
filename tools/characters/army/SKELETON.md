# Shared skeleton

Bone names, order, rest pose and proportions are stable. Source of truth: `tools/characters/army/skeleton.py`, with joint positions computed by `human.py`. Bones may be appended after index 39; nothing above will move.

## Frame

- Metres. x east, y up, z south. The figure faces -z with its soles at y = 0.
- `L` is the character's own left, which is **negative x**.
- Height 1.76 m to the top of the bare head. Eyes at y 1.650.

## Rest pose

The MakeHuman base pose, unchanged: standing, legs slightly apart, arms about 45 degrees down with the forearms bent forward, palms facing in and down, fingers relaxed. It is not a T-pose.

**Every bone's rest rotation is identity.** A bone's axes equal the world axes at rest, and only its origin differs. There is no bone roll to match. The rest matrix is a pure translation to the joint below, so:

- inverse bind matrix = translation by minus the joint position
- local rest offset = joint position minus parent joint position
- an animated local rotation is the parent-relative rotation in world axes

## Bones

Joint positions in the rest pose, in model space:

| Index | Name | Parent | x | y | z |
|---|---|---|---|---|---|
| 0 | `pelvis` | - | 0.0000 | 0.9476 | -0.0070 |
| 1 | `spine1` | `pelvis` | 0.0000 | 1.0356 | 0.0254 |
| 2 | `spine2` | `spine1` | 0.0000 | 1.1059 | 0.0163 |
| 3 | `chest` | `spine2` | 0.0000 | 1.1669 | 0.0273 |
| 4 | `neck` | `chest` | 0.0000 | 1.5155 | -0.0145 |
| 5 | `head` | `neck` | 0.0000 | 1.6112 | -0.0461 |
| 6 | `clavL` | `chest` | -0.0233 | 1.4392 | -0.0271 |
| 7 | `upperarmL` | `clavL` | -0.1887 | 1.4098 | -0.0200 |
| 8 | `forearmL` | `upperarmL` | -0.3566 | 1.2188 | -0.0198 |
| 9 | `handL` | `forearmL` | -0.4886 | 1.0934 | -0.2060 |
| 10 | `fingAL` | `handL` | -0.5373 | 1.0367 | -0.2826 |
| 11 | `fingBL` | `fingAL` | -0.5441 | 1.0138 | -0.3007 |
| 12 | `thumbL` | `handL` | -0.4906 | 1.0873 | -0.2550 |
| 13 | `clavR` | `chest` | 0.0233 | 1.4392 | -0.0271 |
| 14 | `upperarmR` | `clavR` | 0.1887 | 1.4098 | -0.0200 |
| 15 | `forearmR` | `upperarmR` | 0.3566 | 1.2188 | -0.0198 |
| 16 | `handR` | `forearmR` | 0.4886 | 1.0934 | -0.2060 |
| 17 | `fingAR` | `handR` | 0.5373 | 1.0367 | -0.2826 |
| 18 | `fingBR` | `fingAR` | 0.5441 | 1.0138 | -0.3007 |
| 19 | `thumbR` | `handR` | 0.4906 | 1.0873 | -0.2550 |
| 20 | `thighL` | `pelvis` | -0.1117 | 0.9386 | 0.0037 |
| 21 | `calfL` | `thighL` | -0.1538 | 0.5141 | -0.0306 |
| 22 | `footL` | `calfL` | -0.1953 | 0.0723 | -0.0164 |
| 23 | `toeL` | `footL` | -0.1981 | 0.0084 | -0.1456 |
| 24 | `thighR` | `pelvis` | 0.1117 | 0.9386 | 0.0037 |
| 25 | `calfR` | `thighR` | 0.1538 | 0.5141 | -0.0306 |
| 26 | `footR` | `calfR` | 0.1953 | 0.0723 | -0.0164 |
| 27 | `toeR` | `footR` | 0.1981 | 0.0084 | -0.1456 |
| 28 | `eyeL` | `head` | -0.0296 | 1.6502 | -0.1305 |
| 29 | `eyeR` | `head` | 0.0296 | 1.6502 | -0.1305 |
| 30 | `propR` | `handR` | 0.5203 | 1.0566 | -0.2558 |
| 31 | `propL` | `forearmL` | -0.4226 | 1.1561 | -0.1129 |
| 32 | `skirtF` | `pelvis` | 0.0000 | 0.9676 | -0.1270 |
| 33 | `skirtB` | `pelvis` | 0.0000 | 0.9676 | 0.1130 |
| 34 | `skirtL` | `pelvis` | -0.1500 | 0.9676 | -0.0070 |
| 35 | `skirtR` | `pelvis` | 0.1500 | 0.9676 | -0.0070 |
| 36 | `cloak1` | `chest` | 0.0000 | 1.3269 | 0.1473 |
| 37 | `cloak2` | `cloak1` | 0.0000 | 0.9469 | 0.2273 |
| 38 | `cloak3` | `cloak2` | 0.0000 | 0.5469 | 0.2673 |
| 39 | `loose` | `chest` | 0.0000 | 1.1669 | 0.1773 |

| Bones | Use |
|---|---|
| `fingA`, `fingB` | All four fingers together: knuckle joint, then middle joint. `thumb` is one bone |
| `eyeL`, `eyeR` | Eyeball centres. Rotate to look at something |
| `propR`, `propL` | Attachment points: right-hand grip, and the shield strap in the middle of the left forearm |
| `skirt*`, `cloak*`, `loose` | Cloth and hanging kit, driven at runtime. Players can leave them at rest |

Fingertips at rest, not bones: left (-0.5467, 0.9717, -0.3303), right (0.5467, 0.9717, -0.3303).

## Proportions

| Segment | Length (m) |
|---|---|
| upperarmL to forearmL | 0.254 |
| forearmL to handL | 0.260 |
| handL to tipL | 0.183 |
| thighL to calfL | 0.428 |
| calfL to footL | 0.444 |
| footL to toeL | 0.144 |
| pelvis to chest | 0.222 |
| chest to neck | 0.351 |
| neck to head | 0.101 |
| upperarmL to upperarmR | 0.377 |
| thighL to thighR | 0.223 |

## Making a body that fits

`human.py` builds the reference body from the CC0 MakeHuman base mesh (MPFB data) and its shape targets:

`macro(male=1.0, age=0.56, muscle=0.66, weight=0.5)`, scaled to 1.76 m, turned to face -z.

To share animation, keep these joint positions. For a taller or heavier person, scale the finished pose at runtime or change the mesh and keep the joints. `heads.py` shows how a different head is blended onto the reference neck: it keeps the skull near one size and fades to the reference body between 25 cm below and 45 cm above the neck joint, in MakeHuman decimetres before scaling (2.5 cm and 4.5 cm in the game).

Skin weights come from MakeHuman's `game_engine` rig, merged with `FROM_RIG` in `skeleton.py`, at most four bones per vertex.

## Animation

Clips will be packed to `assets/built/army/` as local rotations for these bones plus the pelvis position. The file format will be written here once it is fixed.
