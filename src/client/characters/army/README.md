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

## At ease and on edge

Each man has an `unease` between 0 and 1. It jumps to 1 when he fights, runs or is hit, when a shot is fired within 55 m, a charge goes off within 70 m or someone dies within 12 m, and drains in 16 s. A knife or poleaxe makes no noise. At ease he plays one of the `stand_` scenes for his kit, changes to another every 24 to 62 s, and only some men stare at the player. On edge his arms come up to `ready`, his lids open and frightened units show it. A guard (pose 3) is at ease too, although the simulation has him braced. Distance to the player plays no part. Pose 8, on patrol, is an ordinary walk: `seatOf` keeps it apart from our own 8, which kneels.

## Dirt, cloth and light on a man

All of it is worked out in `material.ts` from the bind pose, so it stays where it is when he moves, and from his own seed, so no two match.

- **Mud** climbs to a line of his own around the knee, with lumps, a dark lip under its edge and a wet band above it. Drops thin out towards the chest. On steel, skin and wood it is laid on from the front or the side, whichever the surface faces, and the two are scattered into each other. **On cloth it follows the weave** (`weft`) and has no border: it fades over a foot of height. From the front and the side it changed at the flank of every fold, and a hem looked like bark.
- **Grain.** `fine` and `grit` come from the clods layer (`eye`), which uses the whole range. Never take a mask from the alpha of `leather`: it is flat (standard deviation 0.002), and until December 24 that turned every edge into fog. `blot` is the stain map of `paint`, spread out, because it is faint as well (0.057).
- **Cloth.** The weave is read twice, the second time three times as coarse, which is what shows at 2 m. A skirt is laid out by angle, so its cloth is pulled wide towards the hem, up to three times; `weft` takes that out. Folds from the drape layer hang from the belt down, three times as long as wide, softly shaded, and are weak over the shoulders. Cloth takes its stains from the lumps (`soil`), because `paint` has the joints of planks in it. Stains have a darker rim and are brown, not grey. Hems are worn in the vertex stage by `look.tear`, in shallow scallops of 2 cm at most: whatever is finer than the mesh becomes a zigzag. Loose threads are painted on the last centimetre.
- **How a coat is made** is drawn from the bind pose within 11 m, on parts with `PartFlag.drape`: back seam, side seams, armholes, yoke, stitched hem, and up to three patches with whip stitches. Each is also a height in metres in `dented`, so it catches light. Lines are never thinner than a pixel, they fade. Bits 29 and 30 of dress word 43 are the strap across the back and which shoulder it hangs from. If the bind pose of a trunk piece moves, these move off the garment.
- **Heads.** Shorn scalps use the fur layer for short hairs and are matt. The nape is red and dirty. Every fourth man has dried blood on his face.
- **Faces and hands up close** (`flesh.ts` and the skin branch of `material.ts`). The packed heads carry the eyeball too far forward and it comes through the lids. `settleFlesh()` runs once at load (about 64 ms), moves the ball back by the head's row in `EYES`, lays both lids on it and rescales the blink; the vertex stage keeps the lids on the ball while they move. **A new head needs a row in `EYES`**: `flesh.test.ts` measures the lids. The ball's place goes to the shader in the free fourth numbers of the `fit` buffer. Bare hands and feet came with coordinates of another atlas and showed scalp; the same function moves them. Brow and lash cards shrink to a point on WebGPU and are painted instead, hair by hair, like the stubble. The hollows of the skin picture (`s.a`) lie under 0.5 on two thirds of a face: a mask for dirt has to start at 0.43, or he wears camouflage paint. Creases are read over three points and a coarser picture, so that they stay and the pores do not become lumps. Under a beard (`stubble` above 0.9 in dress word 43) the material paints a dense one, hair by hair, mixed with grey by age and thinning out at the cheek; the cards only break its outline and need their coverage raised (`jaw`), because at their size on screen the picture averages out just under the alpha limit. At the forehead the cap of hair thins out by a very coarse read of its own picture. The arm above a bare wrist takes the colour of the nearest point of the hand. Teeth are dark unless he shouts, fear no longer drops the jaw.
- **Threads.** Wool has a twill and a nap, linen has slubs, and each has its own roughness.
- **Colour** is in `CLOTHS`, `DYED` and `BRIGHT` in `src/shared/look.ts`: three cloths per contingent, one dark, one in its colour, one pale. Count a crowd with `refs/shots/army/crush/count.mjs`. The share of metal hats was kept, because armour follows the look.
- **Under-layers** (`PartFlag.under`) are drawn up to 2.6 cm slimmer between hip and knee when a skirt covers them, so a stride does not push plate through cloth.
- **Steel.** The top byte of dress word 44 is polish, high for whoever wears a breastplate or plate arms. It lowers roughness, tarnish, rust and soot. Dents are a height in metres, one at most per 17 cm cell, turned into a slope with screen derivatives, so they bend whatever the plate reflects. Below the horizon the renderer's reflection is one even colour, so the material adds a bright far edge, dark ground at his feet and legs of others. Dents, the mirrored ground and the bright edge against the sun are not on Low.
- **Who wears it:** `HARNESS` in `src/shared/look.ts`. Combat goes by unit, not by the drawn kit.

## Work in progress

Seven points from the lead, December 24. The comparison is `node refs/shots/army/crush/crush.mjs <folder>`: he runs into 900 men, same seed and input every time, stills at fixed ticks. `PACK=<assets tree>` looks at a pack before it goes live. Backs at rest: `crush/backs.mjs` through `demo/stage.mjs`.

1. Cloth from behind, 2. hair and heads, 3. colours by contingent: see above.
   Sheet: `refs/shots/army/crush/sheet.jpg`. High, `army=press` (120 men close): 8.93 ms before, 9.54 ms after. Always shoot with `drs=0`: with a floating resolution the picture gets soft as soon as something else uses the GPU, and it looks like bad cloth.
   Weak: Low has the seams but no relief, knees come through a skirt when a man kneels, cloak collars stand off in front, blood has not been judged at half a metre.
4. Life before contact, and a real start: heads first, then weapons. Open. Clips exist (`life.py`), never judged in the game.
5. `shock()` is called on explosions since December 24.
6. Close-ups at a metre: `node refs/shots/army/crush/job.mjs` (six men in a row, the dryer of mission 1, the netter of mission 3). Hems at 2 m and faces: `ONLY=hem,faces`. `hem@new` loads `material-new.ts` of the private copy, so one turn shows two versions. `far`: the king, a knight and the netter at 2, 6, 10 and 15 m, where the near material changes into the one of the ranks behind. Weak: loose threads hardly show at 2 m.
7. Atlas for the lean renderer. Open.

Hoods, apron, cloak, trunks and sleeves and the commanders Champion, king, Herald and Archivist come from a cloud session (branch `cloud/army-looks`, its STATUS.md says what is worn over what). Live since December 24. A commander's own pieces are in `OWN` in `outfit.ts`: `look.ts` keeps the ordinary kind (plate, cap, robe), because armour, sound and the small renderer ask for that. See them with `crush/lords.mjs` through `demo/stage.mjs`.

## Who speaks, and to whom

A voice line that is played goes through `voiced()` in `src/client/core/voices.ts` (called by the mixer). `Dialogue` in `speech.ts` listens, finds the soldier who said it and gives his mouth the loudness curve of that very line, for every man within 16 m. `voices()` in `index.ts` turns eyes and head: a man who begs looks at whom he begs, two who quarrel look at each other (`Man.mate`), the others glance over. Loud lines are a shout: a negative `m.speech`, and only then do the teeth show. A man who begs without a line of his own moves his mouth in `murmur()`.
A line is only matched to a man if it starts where he stands. Mission lines of ordinary speakers get the place of the goal in `stage/lines.ts`, `locate()`, so nobody's mouth moves for them.

## In front of the lens

`between()` in `index.ts` thins out whoever stands between the lens and the player, or fills the lens, to 86 % at most. That limit is the lead's. While the player himself is `downed`, a man within 0.9 m of the lens, or up to 4 m from it between the lens and the player, goes altogether in 0.15 s, stays gone for half a second after that, and comes back as fast (`atLens()`). One share for all of him (`Man.veil`): his horse, what he holds and, from half on, his shadow go with him. Both fades are off while a film runs. Whoever stands beside or behind the player stays. Only on WebGPU: the small renderers thin nobody out. His shield goes altogether from 40 % on (`Man.bared`) and is back below 20 %: a flat board at a seventh of its pixels leaves a patch of blur with a straight edge.

`motion/hooks/army.patch` is in since December 24: feet that stand, weight, hooves. The new walk is the default since that evening, and it switches on `weight` (soldiers lean into starts and stops, a blow costs them their balance) and `rise` (getting up blends slower) for soldiers as well, on the processor only: the shaders are the same to the letter. `?gait=1` is without both. `ranks` and `horse` are off, and `ranks` has not been seen on a graphics chip yet.

## Clips that interrupt each other

Only two clips can be mixed. When a third comes before the last change is half done, `pose()` keeps the clip before the last and replaces the newer one, because he still mostly shows the older. Until December 24 it dropped the older one, and a man stood upright out of his blow within one picture. `refs/shots/army/crush/jumps.mjs` measures it on the real clips without a browser: one interruption in ten moved a joint by more than 84 cm in a picture before, 37 now, 23 if nothing interrupts.

## Passive poses

The simulation's pose values 1 through 7 select sitting, eating, guarding, working, talking, spectating and fleeing. Spectators sit with staggered cheers. For staging-only changes, including sleeping and kneeling, use the same id and context.

```ts
import { stageSoldier } from '../characters/index.ts';
stageSoldier(ctx, id, 'sleep');
stageSoldier(ctx, id, 'snapshot'); // clear the override
```

The available names are `sit`, `eat`, `guard`, `work`, `talk`, `spectate`, `flee`, `kneel`, `cheer`, `sleep` and `snapshot`. The override lasts until cleared or reset. The foot position should be on the floor beneath a bench. Sitting puts the hips about 49 cm above it. Sleeping needs about 1.9 m of lateral room. Animation does not change whether a soldier is hostile. Use the mission's own passive flags for that.

## Player mounts and loose horses

The gameplay army owns horse vehicles. Stage companies leave them to the gameplay army. The vehicles module skips them. Vehicle ids have a separate map from soldiers, so id 0 and coincident soldier and vehicle ids work. The local co-op vehicle may already be predicted in both snapshots. Interpolate it once, like the rider. After player animation, carry the player and weapon groups from the nominal seat at (0, 1.50, 0.06) to 13.5 cm above saddle joint 30. A short two-bone solve bends knees forward, seats the ball of the foot on each iron and follows the reins while the rider leans and rises. The correction runs on the shared skinning matrices after the player update and leaves the animator’s own pose unchanged. The 52 and 76 bone player rigs share a correction table. New fingertip bones follow their hand. Shoulder caps follow their upper arm.

The renderer samples a small palette per mount on the CPU, using the packed idle, walk, trot, gallop, rear and death clips. Ground speed controls stride. Airborne height and vertical velocity drive the pitch and tucked legs. The renderer does not add a jump command. A sharp stop or a stationary hit can trigger a rear. Vehicle health changes supply approximate flank wounds on WebGPU. Vehicle snapshots do not include hit coordinates. The hide shader transforms gravity into bind space using the animated skin matrix, with separate streaks and a wet centre on a hit. Final fall poses are baked into the in-memory horse clips at load time. Both the CPU and GPU use the same settled joints. Current and previous poses go into the existing crowd buffers. WebGL2 has the same motion with simpler shading.

In mission 4 the simulation sends the loose herd as five consecutive cavalry ids with flee or guard poses. Network views omit pose and carry the corresponding animation. The renderer recognises that group separately from the squire. The herd's motion spreads each passive step across four simulation ticks. If the simulation changes the group size or assigns nonconsecutive ids this rule will need updating.

## Hits, falls and contacts

The death renderer consumes the ordered shot, soldierHit, explosion and soldierDeath events. A matching shot supplies the weapon and range. When local prediction has filtered that echo, the current local aim line and the impulse magnitude identify the weapon family. Equal knockback values can be ambiguous if several players shoot in the same update. Nothing in this module changes hit tests, health or kill timing.

The render pose tracks incoming velocity. Close bodies inherit it, including velocity over a ledge or from a saddle. The hit adds translation, a push at the struck joint and a turn about the centre of mass. The three shotguns retain their close throw through 8 m. Shove, lift and rotation then taper together through 21 m. A distant hit can buckle the knees without launching the body. Armour reduces displacement. The combat material response already supplies plate sparks. Word 59 in the dress buffer stores the location and side of the most recent chest dent.

The nearest eligible deaths in each batch take free physics slots up to 24 m. Active bodies keep their slots through landing, even if the camera moves. Overflow deaths and distant ranks use a prepared pose on a moving root. Belt-fed hits can end prone, on one shoulder or on the back, including after an immediate head collapse. Nearby prepared bodies use the same pile heights as the joint solver. One in eight eligible isolated torso hits beyond 8 m gets a slower seated reach. An active articulated body samples the local floor, nearby solid panels and water. It can catch a rail, push another body or make someone running through the pile stumble. Collisions are visual only. Resting bodies do not wake when scenery is later destroyed. On missions with moving ground (`level.world.course`) a body at rest follows its place in the simulation, without turning, and is hidden once that place has left the world (`Falls.ride`). Loose helmets there fall again when their floor goes.

Contact sounds are emitted locally at the first landing of a weapon, shield or body, when a loose helmet bounces and when a body splashes. The callback receives the kind, world coordinates in metres and speed in metres per second. It returns no data. Save the unsubscribe function. The army never opens an audio device.

```ts
import { onFallContact } from '../characters/index.ts';
const unsubscribe = onFallContact(ctx, (kind, x, y, z, speed) => {
  // kind is 'helmet', 'shield', 'weapon', 'body' or 'splash'.
});
```

## Dialogue

Both the gameplay army and the staging company share a dialogue queue per scene. A soldier cue uses the numeric entity id and speaker name. An actor cue follows the named commander's stage double. Clearing the stage line or resetting the army cancels pending gestures. Mouth weights follow RMS energy of the packed dialogue, decoded in an offline context. A missing recording uses a reading-time gesture. The curve controls jaw opening without identifying phonemes. The face shader compares the displaced triangle with its neutral plane inside eight metres to adjust the original smooth normal.

## Assets and rendering

The file layout is in [PACK.md](../../../../tools/characters/army/PACK.md) and the joint frame in [SKELETON.md](../../../../tools/characters/army/SKELETON.md). The game loads the characters pack through the asset store. Missing or unreadable assets select a small procedural backup. Use `&armyStandin` to exercise that path.

- The CPU joins snapshots by id, unwraps yaw and looping phase, bins visible soldiers by distance and fills reusable command arrays. Movement clips use metres travelled per stride. Look, wind, fear, injuries, speech, blink and posture modify the base pose.
- WebGPU evaluates local rotations, two-bone leg IK, cloth and inverse binds in compute. A second dispatch rebuilds only the index lists whose kits, visibility or detail changed. Two opaque draws (men close by with both sides of their cloth, the ranks behind with front sides only), one cutout draw for hair, damaged shields and detail changes and one shadow draw per active cascade cover the meshes. Each packed vertex id contains 14 local vertex bits, 5 kit bits, 12 slot bits and one crossfade bit. The previous and current palettes use the same slot across reordered and culled frames.
- Distance changes use complementary pixel masks. Living commanders and specialists have priority over passive ranks when the tier fills up. Their final mesh fades out between 120 and 123 m. Beyond the mesh budget an instanced atlas draws unlit material masks through the same daylight, weather and fog pipeline. `outline()` in `ranks.ts` picks one of 8 bodies (headgear and skirt, eight step positions each) and one of 16 loads (shield, pole, ladder, lamp, banner and so on) from the kit the man really wears, so he keeps his outline when the mesh takes over. Cloth and house colour share one instance attribute: whole steps and fraction. The atlas is 576 x 960, 2.9 MB with mipmaps, against 2.1 MB before, and costs two texture reads instead of one.
- WebGL2 samples a two-frame bone texture filled from the same clips. It uses four ordinary outfits plus dedicated specialist and commander meshes, with 48 reserved extra palette rows. It supports the talk morph and omits the WebGPU cloth, other facial morphs, wounds and physical falls.
- Nearby deaths use a bounded joint-distance solver with terrain contacts and a coarse height cache for body piles. Limits are 6, 10 and 16 active bodies on Low, Medium and High. More distant deaths use a baked fall. Sleeping bodies stop generating pose commands and stay in the shared draw lists. Their indices and vertices are still processed when visible. Loose helmets have 96 extra slots.
- Reset clears slot ownership, wounds, pose history, physical bodies, helmets and support instances. An already-dead soldier with phase 1 goes directly to the last frame. The protocol does not carry the prior client's physical pose or detached equipment, so those details cannot be reconstructed on join.

## Checks

From the repository root, run the focused checks and the game with the shared GPU harness.

```sh
node --experimental-strip-types --test src/client/characters/army/*.test.ts
node refs/shots/army/force/build.mjs
node refs/shots/army/force/capture.mjs all
node refs/shots/army/force/capture.mjs volley
sh refs/shots/army/mounts/record.sh
npm run bench -- --query 'only=render,characters&army=ride&armyProfile&hour=11' --still --tiers low,high --frames 128 --out refs/shots/army/mounts/cost
node tools/bench/shot.mjs --query 'only=render,terrain,characters,combat,ui&play&mission=yard&tier=low' --out refs/shots/army/yard.png
node tools/bench/shot.mjs --query 'only=render,characters&army=wall&distance=5&webgl&tier=low' --out refs/shots/army/webgl.png
npm run bench -- --query 'only=render,characters&army=ranks&hour=11' --still --tiers low,medium,high --frames 110 --out refs/shots/army/final-bench
```

After every change of `compute.ts` run `node tools/characters/there.mjs --out folder`: the chip may refuse a shader that every test accepts, and then nobody is drawn.

The close-crowd timing source is `army=press`. It animates 120 soldiers in ten rows within 15 m, leaving the camera still. Add `armyProfile` for timestamp queries around the pose and triangle dispatch. The renderer begins its frame timing later, so add the separate Army compute value to the scene and moving-shadow costs. The player module is omitted in free-camera army drills and remains enabled in missions.

```sh
npm run bench -- --query 'only=render,characters&army=press&armyProfile&hour=11' --still --tiers low --frames 288
```

The other free-camera sources are `army=column`, `charge`, `wall`, `rout` and `ranks`. They only run with `only` and without `play`. The distance parameter places the first row in metres. Ranks start at 42 m and use the full tier count of 600, 1,500 or 3,000. The near animation budgets are 60, 120 and 220. The triangle budget can move a soldier to a cheaper mesh before the animation budget is exhausted.

## Speed

Measured December 24 with `refs/shots/army/crush/parts.mjs`: High, 1920x1200, a frozen moment among 900 men, variants interleaved in one GPU turn. Main pass in the crush, in milliseconds.

| Idea | Effect | |
|---|---|---|
| No discard in the opaque pass (`nearFade = false`) | 24.6 to 16.9 | in |
| Detail by height on screen, with a number of men per level | 14.5 to 12.5 for the last step, 2.1 before | in |
| Front sides only | 0.7 for everybody | in, for the ranks behind |
| Last frame's place from the strongest bone | 0.3 | in |
| One texture read instead of four past 19 m | 0 | out |
| No seams, patches or steel extras at all | 0.1 at most | they stay |

All together, old against new in one page (`parts-3`): the army's share of the frame falls from 18.5 to 4.5 ms in the crush and from 7.1 to 2.2 from afar. That run was on a tired Mac, where the town alone took 15.9 instead of 12.9 ms, so compare shares, not totals. On Low nothing changed: a dense crowd already has its own ladder there.

The faces and cloth of the evening of December 24 make the opaque fragment shader longer in text (first version; now, on High, 89,385 to 109,751 near and 96,147 behind), the vertex shader 5 %, with the same eight texture bindings. Length is not time. Timed on December 25 with `crush/cost.mjs` (900 men in 30 ranks on open ground, 42 near and 831 behind, High, 1920x1200, no town, 3 x 30 s each, alternating in one page), main pass, median / 95 % in milliseconds:

| Material | Main pass | Dearer than before |
|---|---|---|
| Before that evening | 5.21 / 5.60 | |
| Hem and blood | 5.64 / 5.93 | 0.43 / 0.33 |
| Hem, blood, king, stubble, wrist (first version) | 5.87 / 6.22 | 0.66 / 0.62 |

The limit of the lead is 0.5. So cloth takes its stains with one read instead of two, and `fragmentStage(cards, close)` builds the ranks behind (`rear`: 831 of the 900) without single hairs, drops, nails, creases and threads. Beard, stubble and brows are flat colours there. At 6, 10 and 15 m no difference can be seen. Timed again, five rounds of 30 s each, old and new in turn: median of the five pairs **+0.17 ms** in the main pass (0.17, 0.36, 0.07, -0.20, 0.32) and +0.27 for the whole frame, 95 % value of the main pass +0.19.

The first version differed by 0.43, 0.52 and 1.03 in its three rounds: do not trust tenths, and compare pairs, not totals. `shader.test.ts` builds the shaders of all three levels without a graphics chip and fails on a `discard` in an opaque pass; `ARMY_MATERIAL=<file>` builds another version for comparison, `ARMY_WGSL=<folder>/<name>` writes the text.

**Never let a discard, an alpha test or a mask into the opaque army material.** One is enough to make this chip shade every man behind another. Fades belong in the cards list. Triangles are the next cost: about 2 ms per million. The town without any soldier is 12.9 to 13.5 ms of the same frame.

## Limits

Frustum and distance selection are CPU-side. Shadow-only geometry uses the coarsest mesh. Rapid movement and dense overlaps can still reveal detail changes or cause temporal blur. Knees, elbows, skirts and some weapons can intersect shields or outer layers. Fallen limbs have no modelled cut surfaces. Terrain height samples do not resolve every stair, bridge or stacked interior. The joint solver runs separately from loose prop physics. Contact correction is cosmetic, capped at 22 cm to limit mismatch with game hit volumes. Stagger uses damped joint motion on top of a clip. Full-body physics is reserved for deaths. Horses and dogs select the matching packed bodies and tack on WebGPU when supplied. A procedural gait fills in for missing motion clips. Without these meshes, the fallback has moving legs, hooves or paws, collars, tack and reins. The vehicles module owns animated siege models. Character-only tests use static fallback machines with one crew position per simulation slot. Combat owns the falcon during a hunt and the fire particles. Seats use a generic pose, and deck motion comes from the snapshot.
