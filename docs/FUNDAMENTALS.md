# Fundamentals

The owner, 30 December: *"Expand the scope to a complete gameplay fundamentals overhaul across all 16 missions. Audit physics, locomotion, driving, animation, camera, aiming, selection, interactions, cutscenes and progression. Research mature open-source implementations and reuse them wherever appropriate, the interactions and all basic mechanics should be compared against games like The Last of Us, Left 4 Dead, Kingmakers. Fix shared systems at their source. Verify every applicable fundamental in every mission through actual gameplay. No creative mission redesign until the game is fundamentally dependable first."*

**How it is judged:** somebody plays the real game with `tools/play` and looks at the pictures. Tests and bots keep what works from breaking. They do not turn a field green.

## What has to be true
Numbers are ours, to be corrected by the owner of the system once the comparison is done, with the source beside it.

| | Always true | How to see it |
|---|---|---|
| **1 Physics** | One engine (Rapier) moves everybody and everything. Nothing is ever inside anything else, nothing hangs in the air, nothing jumps. What looks solid is solid, what looks open can be walked through. | clip counter 0 in sight, alone and with four; walk into 30 things in each mission |
| **2 Movement** | The body does what the key says within 100 ms. Full speed within 0.3 s, standing within 0.25 s, no sliding. No catching on door frames, kerbs, steps, corners or people. Vaults and climbs begin only where they end well. | run every route slantwise along its walls, through every door, up and down every stair |
| **3 Driving** | Get in and out from any side that is free, in under 1.5 s, never into a wall. The car goes where it is steered, holds the road at speed, slides only when asked, climbs kerbs, does not flip, does not stick. Reverse always gets it free. | each vehicle of each mission: start, full speed, hard brake, bend, kerb, wall, reverse, out |
| **4 Animation** | Feet stay where they stand. Hands are on what they hold. No popping between two moves, no limb through the body, no swollen or twisted joint. Weapon and hands agree in every stance. | pictures from the side, front and behind of every move |
| **5 Camera** | The player is always seen and never more than a fifth of the picture is hidden by something near. Never in a wall. It does not jump: a wall behind him brings it in smoothly and at once, and lets it out slowly. Tight rooms have a closer lens. After a film it is behind him, looking where he should go. | turn full circle in every room, back against every wall |
| **6 Aiming** | The shot goes where the cross is, near and far, from both shoulders, from cover, crouched, on a mount. Aiming comes in within 0.2 s and never swings away from the target. What is in the way of the barrel is shown. | shoot at marks at 2, 8, 30 m, beside a corner, over a sill |
| **7 Selection** | Every weapon and item is one press or one held key away, what is chosen is seen in his hands and on the screen, and nothing is dropped or swapped by accident. | change weapon in the middle of a run, a reload, an aim, a car |
| **8 Interactions** | One key. What it will do is shown at the thing itself, with a word, as soon as he is in reach and looks at it, and it does exactly that. The nearest thing he looks at wins. Held work shows how far it is. Nothing that looks usable is dead without saying so. | press it at everything |
| **9 Cutscenes** | Short, skippable, no clipping, no teleporting, nobody in the way. Control comes back within half a second, the body stands where the film left it, the camera looks at what matters. | each film from its first to its last picture and five seconds more |
| **10 Progression** | At any moment he knows what to do or can find out with one key. No act can hang, no goal is out of reach, no order of doing things breaks it. After death he is back within 5 s, less than a minute earlier. Save, quit and resume lose nothing. | play badly: go back, go round, wait, die, reload in every act |

## Compared with
**The Last of Us** (I and II): movement with weight, camera in tight rooms, prompts at the thing, quick choice between two long and two short guns, backpack under one key, films that begin and end in play. **Left 4 Dead** (1 and 2): instant movement and aim, one use key, outlines of friends and pick-ups, helping a fallen friend, five fixed slots, never lost. **Kingmakers**: guns against a crowd over the shoulder, getting into anything that drives and driving it through a crowd. Layout and behaviour of their menus and interactions may be followed closely. Their pictures, fonts, sounds, texts and names may not.

## Other people's code
The game is under the MIT licence. **May go in,** with a line in CREDITS.md and the licence text: MIT, Apache 2.0, BSD, ISC, zlib, CC0. **Only to read and learn from:** GPL and LGPL projects, the Source SDK, engine samples with a licence of their own, anything without a licence. Read the LICENSE file of the very repository and version before copying a line. A name in a list of search results is no proof. No new package without a reason that outweighs another dependency: a small well-tested part, copied with its licence, is often better.

## Who owns what
Whoever owns a system repairs it at its source. Everybody else writes faults of it into their list in `docs/audit/` and does not patch round them.

| System | Files above all |
|---|---|
| Physics, driving | `src/physics`, `src/sim/authority.ts`, `src/shared/vehicle.ts`, `car.ts`, `src/sim/vehicles.ts`, `src/client/vehicles` |
| Movement, animation | `src/shared/movement.ts`, `over.ts`, `stunts.ts`, `gait.ts`, `src/client/characters` |
| Camera, aiming, selection | `src/client/core/camera.ts`, `aim.ts`, `input.ts`, `src/shared/weapons.ts`, `pockets.ts`, `src/sim/guns.ts` |
| Interactions, menus, screen | `src/sim/players.ts` (`interact`), `runtime.ts` (`interact`, `activate`), `src/client/ui` |
| Cutscenes, progression | `src/client/stage/film`, `src/sim/acts.ts`, `start-at.ts`, `continuity.ts`, `src/client/core/save.ts`, `solo-save.ts` |
| Missions | `content/missions`, four groups |

## Seen so far (30 December, first minutes with `tools/play`)
- Mission 1, first picture after the opening film: a wall right beside the lens fills the right half of the screen, for as long as he stands there. Camera, cutscenes.
- Mission 1: his shoulders are swollen to balls under the shirt when his arms hang. Animation.
- Mission 1: nothing on the screen says what to do or which key does what in the first half minute. Progression.
- Mission 11, `chase`: a friend shouts "Any car. Go!" and no car, near or far, shows that it can be used. Interactions.
- Mission 13: whoever gets into the bus from its end jumps 8 m to its middle in one tick. Interactions, driving.
- A soldier who is thrown off a climb hangs in the air for ten ticks before he falls (mission 8, `queue`, tick 990). Physics.
- Friends and neighbours who stand still when their floor breaks stay in the air (mission 9). Physics.
