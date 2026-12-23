# Army renderer

The characters module starts the army and, when present, the player module in game. The army reads simulation snapshots. It never edits the simulation, collision or transport. Use the same soldier id as combat events, not an array index.

```ts
import { soldierPose } from '../characters/index.ts';

const target = soldierPose(ctx, event.soldier);
if (target?.alive) {
  voice.position.fromArray(target.head);
  aim.position.fromArray(target.chest);
}
```

Read the result after the characters update. The object and its vectors are borrowed and change next frame. Copy values that must survive, and look up the id again after a reset. An absent id returns undefined. Position, head and chest are world-space triples in metres, yaw is in radians facing -z at zero, and anim and phase are the interpolated simulation state. Nearby heads and chests follow the clip skeleton. Distant points are scaled estimates. The solver supplies points for nearby fallen soldiers. These points are cosmetic. Use the simulation for hit authority.

## Passive poses

The simulation's pose values 1 through 7 select sitting, eating, guarding, working, talking, spectating and fleeing. Spectators sit with staggered cheers. For staging-only changes, including sleeping and kneeling, use the same id and context.

```ts
import { stageSoldier } from '../characters/index.ts';
stageSoldier(ctx, id, 'sleep');
stageSoldier(ctx, id, 'snapshot'); // clear the override
```

The available names are `sit`, `eat`, `guard`, `work`, `talk`, `spectate`, `flee`, `kneel`, `cheer`, `sleep` and `snapshot`. The override lasts until cleared or reset. The foot position should be on the floor beneath a bench. Sitting puts the hips about 49 cm above it. Sleeping needs about 1.9 m of lateral room. Animation does not change whether a soldier is hostile. Use the mission's own passive flags for that.

## Dialogue

Both the gameplay army and the staging company share a dialogue queue per scene. A soldier cue uses the numeric entity id and speaker name. An actor cue follows the named commander's stage double. Clearing the stage line or resetting the army cancels pending gestures. Mouth weights follow RMS energy of the packed dialogue, decoded in an offline context. A missing recording uses a reading-time gesture. The curve controls jaw opening without identifying phonemes. The face shader compares the displaced triangle with its neutral plane inside eight metres to adjust the original smooth normal.

## Assets and rendering

The file layout is in [PACK.md](../../../../tools/characters/army/PACK.md) and the joint frame in [SKELETON.md](../../../../tools/characters/army/SKELETON.md). The game loads the characters pack through the asset store. Missing or unreadable assets select a small procedural backup. Use `&armyStandin` to exercise that path.

- The CPU joins snapshots by id, unwraps yaw and looping phase, bins visible soldiers by distance and fills reusable command arrays. Movement clips use metres travelled per stride. Look, wind, fear, injuries, speech, blink and posture modify the base pose.
- WebGPU evaluates local rotations, two-bone leg IK, cloth and inverse binds in compute. A second dispatch rebuilds only the index lists whose kits, visibility or detail changed. One opaque draw, one cutout draw for hair, damaged shields and detail changes and one shadow draw per active cascade cover the meshes. Each packed vertex id contains 14 local vertex bits, 5 kit bits, 12 slot bits and one crossfade bit. The previous and current palettes use the same slot across reordered and culled frames.
- Distance changes use complementary pixel masks. Living commanders and specialists have priority over passive ranks when the tier fills up. Their final mesh fades out between 120 and 123 m. Beyond the mesh budget an instanced atlas draws unlit material masks through the same daylight, weather and fog pipeline. The masks represent four silhouettes and eight step positions, with individual tint, height and girth.
- WebGL2 samples a two-frame bone texture filled from the same clips. It uses four ordinary outfits plus dedicated specialist and commander meshes, with 48 reserved extra palette rows. It supports the talk morph and omits the WebGPU cloth, other facial morphs, wounds and physical falls.
- Nearby deaths use a bounded joint-distance solver with terrain contacts and a coarse height cache for body piles. Limits are 6, 10 and 16 active bodies on Low, Medium and High. More distant deaths use a baked fall. Sleeping bodies stop generating pose commands and stay in the shared draw lists. Their indices and vertices are still processed when visible. Loose helmets have 96 extra slots.
- Reset clears slot ownership, wounds, pose history, physical bodies, helmets and support instances. An already-dead soldier with phase 1 goes directly to the last frame. The protocol does not carry the prior client's physical pose or detached equipment, so those details cannot be reconstructed on join.

## Checks

From the repository root, run the focused checks and the game with the shared GPU harness.

```sh
node --experimental-strip-types --test src/client/characters/army/army.test.ts
node tools/bench/shot.mjs --query 'only=render,terrain,characters,combat,ui&play&mission=yard&tier=low' --out refs/shots/army/yard.png
node tools/bench/shot.mjs --query 'only=render,characters&army=wall&distance=5&webgl&tier=low' --out refs/shots/army/webgl.png
npm run bench -- --query 'only=render,characters&army=ranks&hour=11' --still --tiers low,medium,high --frames 110 --out refs/shots/army/final-bench
```

The close-crowd timing source is `army=press`. It animates 120 soldiers in ten rows within 15 m, leaving the camera still. Add `armyProfile` for timestamp queries around the pose and triangle dispatch. The renderer begins its frame timing later, so add the separate Army compute value to the scene and moving-shadow costs. The player module is omitted in free-camera army drills and remains enabled in missions.

```sh
npm run bench -- --query 'only=render,characters&army=press&armyProfile&hour=11' --still --tiers low --frames 288
```

The other free-camera sources are `army=column`, `charge`, `wall`, `rout` and `ranks`. They only run with `only` and without `play`. The distance parameter places the first row in metres. Ranks start at 42 m and use the full tier count of 600, 1,500 or 3,000. The near animation budgets are 60, 120 and 220. The triangle budget can move a soldier to a cheaper mesh before the animation budget is exhausted.

## Limits

Frustum and distance selection are CPU-side. Shadow-only geometry uses the coarsest mesh. Rapid movement and dense overlaps can still reveal detail changes or cause temporal blur. Knees, elbows, skirts and some weapons can intersect shields or outer layers. Fallen limbs have no modelled cut surfaces. Terrain height samples do not resolve every stair, bridge or stacked interior. The joint solver runs separately from loose prop physics. Contact correction is cosmetic, capped at 22 cm to limit mismatch with game hit volumes. Stagger uses damped joint motion on top of a clip. Full-body physics is reserved for deaths. Horses and dogs select the matching packed bodies and tack on WebGPU when supplied. A procedural gait fills in for missing motion clips. Without these meshes, the fallback has moving legs, hooves or paws, collars, tack and reins. The vehicles module owns animated siege models. Character-only tests use static fallback machines with one crew position per simulation slot. Combat owns the falcon during a hunt and the fire particles. Seats use a generic pose, and deck motion comes from the snapshot.
