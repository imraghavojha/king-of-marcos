# Combat integration

Import `SOCKETS[weapon]` from `./sockets.ts`. All positions are Three local metres, +Y up, -Z aim, +X shooter's right. The weapon origin is the right palm **grip centre**, not the wrist. Align that point to the right hand and solve left palm IK to `left` (null on one-handed props). `muzzle`, `sight`, `port`, `magazine` are also local triples. The stock extends about 0.32 m back toward the shoulder. `sockets.json` is the Blender source of truth (forward length, bore height, support reach, support height).

Combat draws the gun. For precise player poses register a Three Object3D named `weaponMount:<playerId>` in the scene at the grip with -Z pointing downrange. Combat follows it, or falls back to player pose. Guns are hidden in vehicles unless the mount has `userData.armed` set, which the characters module does for a passenger who is shooting. The active model is named `weapon:<playerId>`. Its child sockets `right`, `left`, `muzzle`, `port`, `magazine`, `sight` reflect mechanical movement.

## Hooks

Use `combatFor(ctx)` after combat initializes. It returns undefined when that module is excluded. Consumers that initialize earlier can look it up during their first update.

- Audio can register `combat.cues.add(listener)` and remove it with `combat.cues.delete(listener)`. The synchronous listener receives a borrowed `soldierHit` event following the local player's shot. The simulation does not supply a shooter on hits, so co-op attribution depends on event order. No audio plays in this module.
- The character module owns the hit reaction and IK. The simulation already supplies stagger, impulse and armor. The range animates its own plate targets.
- Buildings can set `combat.panel = (building, panel) => ({ center, surface })` using compiled panels. Return undefined for missing panels. This supplies the surface for a panel break and positions for collapse debris. Combat never changes the simulation's collision geometry.
- Call `combat.fx.debris.burst(position, impulse, surface, seed, count, size)` for cosmetic fragments. Impulse is a velocity in metres per second, size in metres. The pools hold 96, 180 or 320 pieces. They raycast the current surface under moving brass, with a bounded refresh budget for smaller fragments. Split persistent chunks belong to the building owner.
- For a nearby loose object, preload `const pool = await combat.props()` once, then call `pool.release(object, halfExtents, velocity, angularVelocity, floorSurface, seconds)`. The object's pivot is its centre, its parent must be the scene. Returns false beyond 42 m. Rapier uses pooled boxes, a floor plane per slot, prop-to-prop contact and 60 Hz substeps. The last transform stays on the object after it sleeps, times out or its slot is reused. There are 6, 10 or 15 slots. This path is optional and does not affect gameplay.
- Call `combat.fx.ignite(position, radius, seconds, seed)` for a cart or other burning prop. Vehicle wrecks, burning soldiers and snapshot fires update automatically. Flames, smoke and lights are cosmetic. The sim owns fire spread.
- Particle capacities are 720, 1260 and 2100. The shared renderer owns static decals, including panel ownership and removal. Arrow and missile slots number 384 on Low, 1152 otherwise. The oldest slots are recycled first. Pool meshes reuse buffers across shots. High adds viewport distortion over the muzzle. When available, the renderer API supplies a pool of local lights, projected decals, particle lighting, depth fades and heat-haze sampling. The isolated range without the renderer still draws particle batches, but projected decals and local light spill require the renderer.

## Live play

The muzzle and port follow the player's hand mount. The simulation supplies authoritative hit events. The client reprojects short contacts through `ctx.world.raycast` and attaches static marks to a building and panel when available. It uses `soldierPose(ctx, id)` to place hits on the animated head or torso. Directional spray checks nearby soldiers against the distance to the first solid surface. Only a short mist and a few drops come off one soldier on a pellet burst. Pooled blood grows over a third of a minute using the renderer's low-roughness blood material, spreading farther when wet. A contact behind an actor creates a brief spray and drips, leaving the character module in charge of persistent clothing wounds.

**Blood tells what happened** (`wounds.ts`). On a wall: near it a torn stain, further off or along it a spray drawn out the way the round flew, at most .78 m, sometimes a few lines that run down. On the ground: a spray behind him. Under the dead: shot or cut, an uneven pool that grows for some twenty seconds, never wider than .95 m, small for one in five; thrown by a blast or a car, a smear the way he slid; beside a wall, a smear down it. Grass, earth and cloth drink most of it. `decals.add({ along })` says which way a mark points. The ground's own stamp (`terrain/scars.ts`, one round metre under every hit) is only for a build without marks of the renderer.

`rangedWarning` (`Warning` in `hazards.ts`): whoever can see the archer sees it on him, the drawn bow and a glint on the point of the arrow that grows until he looses and is as large to the eye at 40 m as at 10. Only if he is outside the picture, behind something or deep in dust, a thin line on the very edge of the screen points to him. Never a patch of light in the picture. Audio already receives the warning event. Censer emitters follow their soldier IDs. The moving river front creates foam and spray at wet terrain samples. A Kellam warning probes ceilings above the camera and sheds plaster before collapse. Fires take their positions from authoritative snapshots. There are separate shared light slots for sustained fires and bursts so a blaze cannot starve the local muzzle flash.

`reset(broken, ctx)` clears the projectile, warning, smoke, drip, fragment, loose prop, specialist, light and prediction state. The renderer clears its own marks, the world and buildings restore collision and geometry. The rig stays bound to its cached model assets.

### Co-op

The network input path can call `predictLocalShot(ctx, frame, emit)` from `prediction.ts` after movement prediction. The callback puts the borrowed event in the same frame's pending queue so the camera, hands, audio and combat consume it together. Filter only incoming network batches through `filterLocalEchoes(ctx, events)` before dispatch. This drops a matching local report and preserves all impacts, deaths, remote shots and damage. The filtered array is borrowed until the next call. Solo uses authoritative worker events. A transport without these hooks can still predict local gun presentation from movement buttons. It cannot advance the other modules' independent event listeners.

The wire carries no shot input sequence, so local reports are paired FIFO by shooter and weapon with a latency-dependent expiry. The server's acknowledged ammo and pending local rounds bound the prediction. A rejected shot can leave a brief visual flash. It cannot damage anything.

## A shot, frame by frame

Frame 0 is the frame in which the `shot` event is handed out. The kick of gun, hands and camera, the flash and its light all belong to that frame. The blow back is complete there, the climb of the muzzle a third done. `signatures.ts` holds the numbers for each gun, with `view` for the camera.

| When | What | For sound |
| --- | --- | --- |
| frame 0 | Flash, light, kick, slide or bolt back, impact, mist or sparks | the `shot` and `soldierHit` events, `moments`: `steel`, `flesh`, `shield` |
| 40 to 68 ms | Flash gone. It changes shape in every frame until then | |
| 70 to 85 ms | Its light gone | |
| `eject` seconds | Case leaves the port. 0 on self-loading guns | |
| 110 ms | The hand starts on pump, bolt or lever | `cycle` |
| when it lands | Case on the ground for the first time, about 0.8 s | `case`, strength 0 to 1, with the weapon |
| reload | Gun opens, each round or magazine is home, action closes | `open`, `insert` (once per round), `chamber` |

Subscribe with `combat.fx.moments.add((moment, position, strength, weapon) => ...)`. The listener runs in the frame the thing is first drawn. The position is borrowed.

**Mist or sparks.** One rule for every gun and every armour. Red mist: the round went in. It is a hand wide where he was hit and stands behind him, never over him: how he takes it is what the player looks at. A star, white sparks that skip over the ground and pale dust: it did not. Several pellets on one man in one frame make one clang. Blood marks the ground when the drops would land, 0.25 s or more later.

`fx.png` is 8 x 8 tiles, named in `TILE` in `particles.ts` and drawn by `bake/atlas.py`, the muzzle fire (16 to 31) by `bake/flash.py` alone, which needs only NumPy and Pillow. These tiles are multiplied by about seven and read as linear light: paint their edges nearly black, or thin rays turn into fingers.

Muzzle fire (`blaze()`): half `flash` metres across, a white core with torn spikes and a needle down range, two pictures at 60 Hz, the second smaller and dimmer. `flash` itself stays the strength of the blast: light, smoke, dust. Guns under 450 rounds a minute smoke for half a second, when he stands still: small tufts out of the muzzle where it is now (`wisp()`, from `rig.ts`), so the smoke follows the gun as it comes down. One long thread where the muzzle had been stood in the air like a post. The tufts have a soft edge of their own (`bare` in `particles.ts`). For four or five pictures after a shot the background is torn (`render.shock`), as in every good film of one; his gun and his head stay sharp. A hot barrel smokes in a thread too (`wisp()`): five puffs lie over each other there, so each is only .1 to .17 opaque. The light of a shot is pale and over in .06 s. Cost: one particle more per shot, no texture, no pipeline.

In the same sheet, tiles 0 to 3 are the old round clouds. Asking for one gives torn smoke.

Weapons are announced to the renderer with `render.prepare()`, which draws one of every kind behind the title card. All sheets are decoded and uploaded in `init`. The films and the check for late GPU work go through the real game loop at exactly 60 pictures a second:

```sh
python3 src/client/combat/bake/feel.py refs/shots/combat/feel all 'tier=high&seconds=2.8'
python3 src/client/combat/bake/feel.py refs/shots/combat/feel/hitch all 'tier=high&seconds=1&count'
node --experimental-strip-types --test src/client/combat/bake/feel.test.mjs
```

## The second he lives in: shot, reload, change of weapon

One clock and one body for gun, hands and stance, so nothing can drift apart:

| Piece | Where | Read by |
| --- | --- | --- |
| `Loader`: how far a reload is (`open`, `insert`, `chamber`), what happened in this picture, what an interrupted one had reached | `handling.ts` | rig, animator (`gun.userData.load`) |
| `offHand()`: where the free hand is at that moment. `brought()`: where the magazine or shell is. Same path | `handling.ts` | animator, rig |
| `Brace`: shoulder, chest, head and hips after a shot and during a reload. Springs, fixed steps, hips at most 6 cm | `handling.ts` | animator (`gun.userData.body`) |
| `kickCurve`: muzzle and view, a third in the first picture and climbing for a fifth of the time. `shoveCurve`: straight back, all of it at once | `signatures.ts` | rig, camera |
| the old gun on its way to back or hip, .15 s, cut short by a shot | `rig.ts` `putAway` | |

The numbers follow The Last of Us Part II in the same framing: a 12 bore climbs about 30 degrees in 100 to 150 ms, takes the shoulder along and needs nearly half a second to come back; a pistol jumps and is back after 200 ms; a rifle mostly pushes. Before the next shot can fall the view is back (test).

`bake/hands.ts` shows all this in about three seconds without browser or graphics chip: real animator, rig, camera and models, drawn in software. `--gait` adds the takes of `?gait=2`, `--jumps` prints how far hands and gun leap from one picture to the next.

```sh
node --experimental-strip-types --no-warnings src/client/combat/bake/hands.ts /tmp/x --gun carbine --do "fire@.3-.6 reload@1 swap:pistol@1.8 swap:carbine@2.6" --ammo 0 --aim --dark
```

The host continues an interrupted reload by the same rule (`half` in src/sim/players.ts, tests/sim/reload-half.test.ts).

Films in the real game take several stances in one run: `feel.py OUT 'carbine,carbine.hip,pistol.low.empty,carbine.cut,pistol.swap' 'tier=high&reload&seconds=4.6'`. With `GAME_ROOT` and `GAME_CACHE` it films a private copy. For night the whole run needs `hour=0`.

Still open here: the free hand grips a magazine with open fingers (hands belong to the players' modules). The camera stands further back than in the references, from the hip most of all. The big pack hides the left elbow, so an arm reaching behind the back cannot be read. Reloading while running, in vehicles and with `?gait=2` has not been looked at.

Seen on 24 December (`film11`, `film14`, `film15`, `corner`, `thread`, `low`, `pots`, `indoors` in `refs/shots/combat/`): the dust of a falling corner is grey, hides the street and most of the heap for about three seconds and lets the broken edge appear before the heap. Smoke pots hide who stands behind them. Hits, cases and light of a shot hold up at dusk and on Low. An orange patch high in the dust came from small clouds in the last sun; they are grey now while the dust stands (`dull` in `haze.ts`), not seen yet. Not seen: the thread of smoke after a shot out of doors at dusk (indoors it shows), Low indoors, and the repaired shot in a real fight. The brown clouds four metres wide that rise with the first shot in the test range are no effect of a gun: a few men throw smoke at whoever shoots (`src/sim/squad.ts`).

Cost: no new pipeline, texture or upload, one extra gun drawn for .15 s after a change of weapon, a few springs per player on the processor. Not measured in milliseconds.

## An explosion, step by step

`effects.ts` `explosion()` directs, `bursts.ts` plays the two baked sheets, `haze.ts` holds what stays in the air for a moment.

| When | What |
| --- | --- |
| frame 0 | White flash for three pictures (the `wide` glare gives way to the ground behind it, men stand dark in front of it), light from above head height, the camera jumps once, the dead leave the ground, the pressure ring starts |
| 0 to 0.6 s | A shell, stick or stone throws a column of earth with no fire. Petrol and propane burn: white, orange folds, black. Clods fly ahead of the dust |
| 0.5 to 1.5 s | Holes open in the column, grains rain down. After a second and a half one sees through what is left. Petrol burns a little longer |
| up to 3 s | A few torn wisps drift off with the wind. Petrol leaves a fire at the foot, with a little dark smoke |

The colour comes from the ground: black earth from soil, grey dust from paving, red from brick, spray from water. Sizes hang on the event's `radius`: a stick of dynamite throws earth about 3.4 times its radius high on soil, less on paving.

`earth.png` and `fire.png` are 8 x 8 pictures of 256 px, two variants of 32 each, 2048 x 2048 (about 21 MB each on the GPU with mipmaps). Red and green hold the light that gets through from the right and the left, blue the heat, alpha the density. `reach()` in `bursts.ts` follows the speeds in `burst.py`: two pictures are brought to the same size before they blend. Change both together.

```sh
tools/heavy.sh python3 src/client/combat/bake/burst.py earth /tmp/look.npy   # six pictures, about 20 s
tools/heavy.sh python3 src/client/combat/bake/burst.py earth                 # the sheet; `fire` can run beside it
python3 src/client/combat/bake/feel.py OUT dynamite 'tier=high&seconds=3.6&near=20&lob=.1&on=grass&hour=16.9&units=levy,knight,...'
python3 src/client/combat/bake/feel.py OUT pistol 'tier=high&seconds=3.6&near=18&fake=propane&on=grass'
```

`lob` throws once and starts the strip at the blast. The log then says after how many pictures each of the dead had moved. `fake` shows a kind nobody can set off alone: looks only, nobody is hurt.

### Dust must not hide the fight

Everything a fight throws into the air goes through `fx.haze.puff(position, velocity, size, seconds, colour, alpha, growth, long)`. It is drawn from noise in the shader, not from a picture: torn, drawn out along the way it flies (`long`), dark in the middle, lit through its thin parts. The old round clouds of `plumes.ts` are only for tall columns of burning vehicles and buildings.

- **Smoke of a pot** (`w.pot` in `haze.ts`): billows one to three metres wide that are soft inside, frayed only at the rim, dark below. The light sees the billows without the fray (`soft`), or it looks like combed wool; each piece lies at its own angle and turns slowly, or all of it has one grain. The lowest pieces are the darkest.
- **Smoke of petrol** (`bursts.ts`): eaten away in pieces from the rim inwards, and what is left has a depth and hides what is behind it. Thinned evenly it stood in the sky like dark glass: a sixth of a bright sky through black smoke is blue. The clouds that drift off afterwards (`effects.ts`, step 5) are drawn like a pot's smoke (`w.pot` without `w.stays`); as loose dust they looked like combed hair.
- **The eye first.** `openView()` in `haze.ts` clears clouds right in front of the lens, and those nearer than about 17 m around the middle of the picture, more so while aiming. Any material for smoke should multiply its opacity by it.
- **A limit.** If dust covers more than 30% of the picture for half a second, all of it wears off faster, up to six times. `fx.haze.cover` is the share right now.
- **Rain.** Dust shrinks to a seventh, water and mud jump up instead, and what smoke there is gets pressed down.
- On Low there is no such shader. The torn sprites of the atlas stand in.
- `fx.ignite(position, size, seconds, seed, column?)`: `true` sends up a tall black column, `false` never does. Left out, fires of 2.5 m and more do.

### The dust of a house

Three layers, one front. `src/sim/gust.ts` decides where it is and whom it reaches; pictures only follow.

1. **The volume** (`pall.ts`, class `Pall`): a dome of dust on the ground, worked out in the shader for every pixel, that rolls over cars, rubble, the player and the lens. 32 rays to the houses around it (`ways()`) say how far it can run on each side. Inside it stands in billows of two to five metres (the sky's own noise volume, `render.shapes`) that roll towards whoever looks, over him and past him: bright where there is less dust a step nearer to the sun, dark in the hollows and towards the ground. Everything is hidden for about a second, and 1.5 s after the crash the way out can be seen: heap and road first, then the broken edge above. After 6 s there is a haze. `fx.haze.roll(from, {far, speed, high, thick, tint}, age)` starts one; two at the same place within 1.6 s are one. Curves: `pall` in `wear.ts`; `mean()` there is the same dust without its lumps, for the clouds behind it and for `bake/dust.ts`.
2. **Its torn edge**: 16 + 6 + 8 clouds of `fx.haze.collapse()`; `alone` gives the older 16 + 20 + 8 without a volume.
3. **Low** has no volume: there are fewer clouds, gone after 6 s, and `veil.ts` over the picture from the moment the front reaches the lens: two drifting sheets of painted billows that open from above on the same clock, with a hole for his body and his head. Painted while loading, nothing in a fight.

Who has a front of his own (`stage/heave-gust.ts`) hands it to `roll()` too. No second kind of dust for falling things. While somebody stands in the thick part nobody strikes him (`choked()` in `sim/gust.ts`): men turn, look and shield their faces (`THICK`, 1.5 s from when its edge has passed). Whoever stands in it coughs, and now and then one calls out: the moments `cough` and `lost`, played by `audio/touch.ts`.

Cost: at most two full-screen passes with 9 steps on High, 6 below, for up to 10.5 s, and the depth of the scene drawn at full size for as long (`render.sharp`). Warmed behind the title: nothing is compiled or uploaded in play. `node src/client/combat/bake/cost.mjs` measures it.

`node --experimental-strip-types src/client/combat/bake/dust.ts 14` prints how much of the view is blocked, without a picture.

### Smoke may frighten, never blind

`clear.ts` is the one rule for everything that hangs in the air (`haze`, `pall`, `particles`, `bursts`, `plumes`): what is between the lens and him thins to 4 % in a cone round him, what is behind him stays. So he is dark and solid in the thickest dust, and whoever hides behind it is still hidden. Off in vehicles. A second fall while the dust of the first still hangs is half as thick.

The smoke pots of the soldiers (`censer` in `specialists.ts`) well up in pieces of every size with an outline bent out of round, dark below and bright towards the sun (`pot` in `haze.ts`). They hang as long as `sim/squad.ts` says, because the soldiers behind them are hard to hit for that long.

### A wall before it goes

`strain.ts` keeps the same sum as the simulation: every `impact` on a panel carries the energy it lost. At 28% it cracks, at 55% its skin comes off, at 80% crumbs and dust run out of it until it breaks. The moment `wall` (strength 0.33, 0.67, 1) is there for sound, and `audio/touch.ts` plays it.

### Rubble

What breaks while it falls (`rubble(…, falling)`) is there within a tenth of a second and already on its way down; without that a falling corner was gone for .3 s. No sheet of board is wider than .66 m or .9 m from corner to corner, also when a whole house falls: then half of them are left out and crumbs take their place. Their five outlines (`SHEETS` in `pieces.ts`) have one or two straight factory edges, the others are broken in steps.

`world/buildings/chunks.ts` cuts a panel into what it is made of: single bricks and toothed lumps of courses, boards snapped across the grain, plaster and board with an uneven edge, small glass. `debris.ts` lets it fall. A piece touches down with its lowest corner, topples, and lies on the two highest points on either side of its middle. The height of the rubble is kept in cells of 40 cm on top of whatever is there: ground, floor, roof of a car. If a floor goes, what lay on it falls on. `knocks.add((what, position, kilograms, speed) => ...)` from `debris.ts` reports the heaviest landings, five in a picture at most, for sound.

```sh
node --experimental-strip-types --test src/client/world/buildings/debris.test.ts
python3 src/client/combat/bake/feel.py OUT beltFed 'tier=high&seconds=4.4&soldiers=0&wall=studBrick&away=6'   # finds the nearest such wall and shoots it down
node tests/stage/heave.mjs --mission yard-corner --play watch --seconds 10 --out OUT                          # the falling corner
```

`heave(event, ctx)` in `heave.ts` is the dust and splinters of a big moving piece. Where it strikes water, `drench` (`drench.ts`) throws up a wall of water instead, never under a roof.

`shock(men, event)` in `characters/army/impact.ts` pushes and ducks those the blast does not wound. The army module has to call it when it handles an explosion.

## Specialist actions

The local simulation supplies smoke volumes, birds, blindness, nets, lights-out timers and per-quadrant shield state on snapshots. The specialist presenter consumes these plus attack animation and phase. It uses the nearest player's position for windups without an explicit aim point. A canceled windup can leave a short-lived visual miss. A caught net follows the actual player. Mirror blindness uses the local player's timer only. World lamp owners can subscribe with `combat.specialists.blackout.add(off => ...)` to extinguish and restore their light and globe together.

Porters and looters reuse boulder and bolt events. Combat matches the origin to a nearby soldier of the corresponding unit before replacing the visual. Door versus cover and the stolen gun's appearance use the soldier look seed because the wire omits the item. The simulated projectile velocity determines the throw and bad aim. Tank rupture follows the sim's propane event at the siphoneer's back. Sapper excavation follows the attack pose, and panel damage stays authoritative. The sim owns player movement, impairment and visibility rules. Clients that receive only the basic soldier arrays cannot reconstruct omitted optional status fields.

Audio can subscribe to `combat.fx.reports.add((shot, signature, looted) => ...)` for unique report IDs. Events are borrowed for that callback. Avoid also playing the raw shot. The combat module never plays audio. `signatures.ts` defines per-weapon flash geometry, smoke count, recoil return curve, roll, case timing, colour, size and ejection speed. Immediate hit effects use the most recent shot's response factor for 75 ms. Balance and ammunition costs remain in the shared simulation.

## Firing range

Use `?only=combat&range=action&light=day&tier=high`. Set light to `rain` or `night`, mode to `range=heavy` or `range=inspect&weapon=huntingRifle`. Add `&pause` for manual firing. Space fires, left/right switch weapons, R toggles reload, B triggers a blast, V sends a volley, X breaks the wall and P toggles automatic events. The range has independent lighting, a floor, a rack of the 21 surface samples, three armored dummies and a destructible wall. Its purpose is to isolate combat and it has no geographic meaning.

Use `?only=combat&range=army&pause` and press E to step through the 14 specialist demonstrations, or omit pause for autoplay. The sheet in the private review folder reads left to right, top to bottom.

| Row | First | Second | Third | Fourth |
| --- | --- | --- | --- | --- |
| 1 | Liquid fire | Tank rupture | Censer | Weighted net |
| 2 | Hook | Grapple | Pavise planted | Broken quadrant |
| 3 | Topple | Mirror | Lamp out | Falcon dive |
| 4 | Sapper dust | Car door | Manhole cover | Looted gun |

## Smoke bake

The original 96³ finite difference solver advects velocity, smoke and temperature over 96 substeps. A Jacobi pressure projection reduces divergence. Buoyancy and a moving multiscale vector field add turbulent detail. Ray integration yields 48 frames with left/right sun transmittance, heat, density and two components of projected motion. The shader warps both adjacent frames along the flow before blending, then relights the result for the view and solar angle. Volumes are layered billboards, so large camera rotations and overlapping sources can still expose flat intersections.

```sh
mkdir -p refs/shots/combat
clang++ -O3 -std=c++17 src/client/combat/bake/plume.cpp -o refs/shots/combat/plume
refs/shots/combat/plume | python3 src/client/combat/bake/pack.py
node tools/bench/shot.mjs --query 'only=combat,&tier=high' --eval src/client/combat/bake/snapshot.js --wait 10
node tools/bench/shot.mjs --query 'only=combat&range=army&pause' --size 2560x1440 --eval src/client/combat/bake/review.js --out refs/shots/combat/army-day.png --wait 10
node tools/bench/shot.mjs --query 'only=render,terrain,combat&scene=blast&t=.29' --size 1280x720 --eval src/client/combat/bake/terrain.js --out refs/shots/combat/integration.png --wait 10
```

## Rebuild and verification

From the project root, run Blender with `-b --factory-startup -P tools/models/weapons/build.py`, then `python3 tools/models/weapons/atlas.py` with NumPy and Pillow. The generated gzip payload uses the suffix `.bin` to avoid automatic server decompression. Each part starts with a 24-byte weapon name, a 16-byte part name, then uint32 vertex and index counts. Each vertex stores three int16 coordinates at 20,000 units/metre, three signed normalized bytes of normal, three sRGB bytes and one material id. Indices are uint16. All multi-byte values are little-endian. Vite fingerprints both the mesh payload and the atlas.

The following commands use the shared muted browser runner. The check sheet keeps five samples per sequence in weapon order, surface order, then grenade, dynamite, propane, fire pot, boulder and firework. It also checks Rapier and socket transforms. Capture uses 72 frames at 24 fps with no audio.

```sh
sh tools/models/weapons/capture.sh
node tools/bench/shot.mjs --query 'only=combat&range=inspect&pause&light=rain' --size 2560x3312 --eval tools/models/weapons/check.js --wait 10 --out refs/shots/combat/sequences-rain.png
node tools/bench/shot.mjs --query 'only=combat&range=action&pause&light=night' --size 1600x900 --eval tools/models/weapons/still.js --wait 10 --out refs/shots/combat/night.png
node tools/bench/shot.mjs --query 'only=combat&range=heavy&tier=high&shadows' --size 1920x1200 --eval tools/models/weapons/timing.js --wait 10 --out refs/shots/combat/bench-high.png
```

Timing uses WebGPU timestamps on paired half-float targets with identical range geometry and alternating draw order. It samples 180 pairs after 50 warm-up frames. GPU cost is the difference between drawing the scene with and without combat meshes and lights. CPU cost measures the combat update including fake event generation, excluding renderer submission, network decoding and other modules. The statistics are printed on the captured image. The runner's later animation-frame sampling is idle after these controlled captures.

## Asset credits

| Asset | Creator and source | Licence |
| --- | --- | --- |
| All 19 weapon meshes and finishes | Original project work, Blender script and procedural finish in this folder | Project-owned |
| Smoke, flame, sparks, splashes, stains and blast atlas | Original project work, procedural atlas script | Project-owned |
| Plume maps, motion vectors, nets, hooks, shields, falcon and thrown props | Original project solver and procedural geometry | Project-owned |
| Projectiles, debris, armor dummies and range | Original procedural geometry | Project-owned |

No external art, audio, branding or video frames are included in the game. The two supplied videos are private visual references only. Existing dependencies include Three.js (MIT) and Rapier (Apache-2.0).

## Mission and benchmark checks

All captures use muted Chrome. Run the following from the repository root.

```sh
node --experimental-strip-types --test src/client/combat/bake/prediction.test.mjs
node tools/bench/shot.mjs --query 'only=render,terrain,buildings,characters,combat,ui&play&mission=yard&tier=low' --size 1280x800 --eval src/client/combat/bake/checkpoint.js --wait 10
python3 src/client/combat/bake/record.py 'close:yard:target&approach=12&track&slot=3' 'shield:yard:target&approach=10&slot=1' 'apartment:01-quiet-hours:pitch=-.065' 'overpass:02-toll-road:target' 'lamp:04-new-year:target&pitch=-.05'
python3 src/client/combat/bake/compare.py
npm run bench -- --query 'only=render,terrain,buildings,characters,combat,ui&play&mission=yard&combatLoad' --tiers low,high --frames 205 --still --out refs/shots/combat/third/heavy
npm run bench -- --query 'only=render,terrain,buildings,characters,ui&play&mission=yard&combatLoad' --tiers low,high --frames 205 --still --out refs/shots/combat/third/control
```

The recordings use scripted player input against the actual worker, then sample the rendered canvas before the DOM HUD. Each frame is selected by elapsed time at 24 fps. The private comparisons put the supplied reference on the left and the game on the right. They are motion references from different settings, with no shared assets. The separate benchmark adds a repeatable 60 Hz cosmetic workload to the yard, with 15 belt-fed reports and impacts per second, 56 incoming arrows and a grenade every 96 frames. The control omits combat. The two full-scene GPU medians include natural run-to-run variation. The combat update row includes generated events and excludes draw submission.

## Earlier isolated range report

The muted Chrome WebGPU run on the development M1 Max measured the following in milliseconds with shadows enabled. Low is an estimate for the M2 Air. The test ran at a simulated 60 Hz with 14 shots per second, a 144-projectile volley every two seconds, repeated blasts, a wall break and two established smoke columns. A separate WebGL2 Low run completed without browser errors.

| Tier | Internal size | Combat update median / p95 | Added GPU median / p95 |
| --- | --- | --- | --- |
| Low | 1280 × 800 | 0.160 / 0.230 | 0.399 / 0.509 |
| High | 1920 × 1200 | 0.240 / 0.305 | 1.378 / 2.295 |

The optional Rapier pool was checked separately. The update numbers include the range's fake events. Rerun with the full city, characters and post stack before using the estimates as a shipping budget. Weapon event code reuses its pools and scratch data. The tests verify pool identity and capacity but do not measure allocations in the browser, world query or renderer.

Private evidence is in `refs/shots/combat/`. The day, rain and night PNGs and MP4s show the action. The models and sequences sheets show the isolated review. The comparison image places reference frames from the supplied videos alongside the range. The final-low and final-high PNGs contain the paired measurements after dirt jet tuning. The specialist gallery is a separate stress case. The controls and integration path were tested separately with `tools/models/weapons/events.js` via the runner's `--eval`, using `?only=combat,&tier=high` to omit the synthetic scene.

The close view still shows angular transitions and repeated detailing. Smoke and flames use layered sprites which can intersect surfaces and brighten through intervening smoke. Projectile endpoints are inferred from terrain, raycasts and proximity because terminal events do not carry projectile IDs. Small cases and chips use bounded raycasts, so they can miss moving props and very narrow steps. Stuck shafts and marks are world-space and oldest-first evicted. Actor attachment, actual hit sound playback, full-scene light integration and real mission weather depend on the corresponding modules. The range is an isolated fixture and does not demonstrate final character animation or the stadium.

The full-renderer smoke test uses `node tools/bench/shot.mjs --query 'only=render,terrain,combat&tier=low&hour=15&res=1280x720' --size 2560x1440 --eval src/client/combat/bake/integrated.js --wait 10 --out refs/shots/combat/real.png`. It requires an active draw loop and the renderer API. Check browser errors before accepting a capture. The latest private review, lighting qualifications and matched reference timestamps are in `refs/shots/combat/REVIEW.md`. The 4-second specialist clip has 96 frames and no audio stream.

## Contact strips

The inspection harness runs the production renderer, soldier poses, weapon rig and combat effects without a HUD. It steps the game's firing and damage code at 30 Hz and the presentation at 60 Hz. It uses stationary targets and an adjustable diagnostic lens at 5, 20 and 60 metres. It does not alter health, penetration, shot spread or range. Against a protected target it opens on the torso, then aims for the visor when needed. A shot beyond maximum range is recorded as a miss. For camera recovery a separate run uses the shoulder camera and makes a small manual correction 100 ms after firing.

The cover tests use controlled panels with the building module's chunk cutter and debris simulation. The car uses a parked collision hull with the sedan renderer. The frame window starts five frames before the first break or vehicle contact and continues long enough for the fuel to ignite. The recorder steps each frame without relying on vsync.

From the project root, use the shared picture queue. The captures and viewer are private review artifacts under `refs/shots/combat/fourth/`.

```sh
tools/heavy.sh python3 src/client/combat/bake/strips.py all extra
python3 src/client/combat/bake/strip-deck.py
node --experimental-strip-types --test src/client/combat/bake/flight.test.mjs src/client/combat/bake/prediction.test.mjs
```

The flight batches borrow the weapons' uploaded geometry and material, including the first LOD as it becomes available. Rockets track the velocity along their local negative Z axis. Thrown charges tumble, and the hand grenade rebounds more than the dynamite bundle on early visual contact. The simulation currently detonates both on impact. An authoritative explosion always ends the visual flight immediately. Propane position stays with the snapshot, with rotation derived from displacement.
