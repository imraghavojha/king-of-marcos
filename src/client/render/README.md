# Rendering conventions

Everything here is imported from one place:

```ts
import { render, surface, markStatic, nits } from '../render/api.ts';
```

`render` exists as soon as the file is imported. Lights, decals and passes registered before the render module starts are kept and used later. Always include `render` in `?only=`.

## The short version

1. Use `MeshStandardNodeMaterial` (or `MeshPhysicalNodeMaterial`). Sun, sky, local lights, shadows, probes, exposure and fog are added for you. Do not add your own sun, ambient light, environment map, fog, tone mapping or shadow settings when `render` is loaded.
2. Call `markStatic(object)` on everything that never moves. It is what makes shadows cheap.
3. Lamps, fires and flashes go through `render.lights`, never through a new kind of three.js light.
4. Emissive colour is in nits. A value of 2 is a candle-lit wall, not a glow.
5. Wrap world and character materials in `surface()` so they get wet, snowy, dirty and bloody.
6. If your vertex shader moves things, tell us where they were last frame (see Motion).

## Units

World units are metres. Light is physical:

| Thing | Unit | Typical values |
|---|---|---|
| Sun | lux | noon 100,000; low sun 5,000 to 30,000. Set by the sky, not by you |
| Local lights | candela | candle 1; torch 60; campfire 300; burning car 4,000; street light 2,500; stadium bank 400,000; muzzle flash 30,000; grenade 800,000 |
| `emissive` × `emissiveIntensity` | nits | lit window at night 60 to 200; phone or TV 300; neon tube 3,000; lamp globe 8,000; flame 5,000 to 15,000; headlight lens 50,000 |

`nits(color, value)` returns an emissive node. A lamp needs both: an emissive globe you can see, and a light that lights the ground.

**Unlit materials** (`MeshBasicNodeMaterial`) are the exception. They are display-referred: 1 is paper white at any time of day, because that is how sprites are authored. Values above 1 bloom. This goes by material class, so `MeshBasicNodeMaterial`, `SpriteNodeMaterial`, points and lines are unlit whatever their `lights` flag says. For something that should look dim by day and blinding at night, wrap its colour in `nits(color, value)`.

## Exposure

You never touch it. Exposure is measured from the picture, the way a camera does it: the middle counts most, the sky and small bright things such as windows and lamps count less. It takes about a second to get used to a dark room and a third of that to get used to daylight. Outdoors the weather steadies it, so looking at a black wall at noon does not wash the picture out. At night outdoors, firelight and floodlights set the exposure wherever they stand in the picture, and the last few stops of darkness are only half made up for: black stays black. Things that glow with a fixed number of nits, such as hand-made light beams, can still turn white when the player's eye has got used to the dark.

- Light rooms with real values and they will read: 300 to 500 lux for an office, 100 to 200 for a home in the evening, 5 to 20 for candles. A window next to a lit room may still bloom.
- Night stays darker than day on purpose. There is a trace of light everywhere, so an unlit cellar is dark but not blank.
- White balance follows the weather: cloud is neutral, low sun keeps most of its gold, lamps keep their colour.
- Do not brighten textures or add fill lights to fix a dark scene. Tell the render owner instead.

## Albedo

Linear reflectance (after sRGB decoding) must stay between 0.02 and 0.85. In sRGB bytes:

| Material | sRGB grey |
|---|---|
| Fresh asphalt, coal | 45 to 60 |
| Worn asphalt, wet soil | 80 to 105 |
| Dry soil, bark, brick | 100 to 140 |
| Concrete, limestone | 150 to 190 |
| White paint, clean stucco | 200 to 235 |
| Snow | do not author it, `surface()` adds it |

No lighting, shadows or occlusion painted into albedo. Metals use `metalness` 1 and a base colour between 170 and 255.

## Textures

- Colour: sRGB, alpha is cutout opacity. Use `alphaTest` or `alphaHash`, not `transparent`, for leaves, chain link and hair.
- **ORM**: linear. R occlusion, G roughness, B metalness. Same layout as glTF, so `aoMap`, `roughnessMap` and `metalnessMap` can be one texture.
- **Normal**: linear, OpenGL direction (green up). RG is enough. Rebuild Z in the shader if you pack height in B.
- **Height**: linear, 0 low to 1 high. Give it to `surface()`; it decides where water and snow settle.
- Mipmaps always. Block compressed (KTX2 or raw BC7/ASTC) for anything above 512. Use arrays or atlases to share one material across many meshes.
- Budgets: ground and walls about 512 texels per metre up close, props 256, distant buildings 64.

## Materials: `surface()`

```ts
const material = surface(new THREE.MeshStandardNodeMaterial({ map, normalMap, roughnessMap }), {
  porosity: 0.8,   // 0 metal, glass, glazed tile; 0.4 painted; 0.8 concrete, brick, asphalt; 1 soil, cloth
  height,          // optional node, 0..1, from your height map
  puddles: 1,      // 0..1, flat ground only
  snow: 1,         // 0..1, how much falls here; 0 for interiors
  dirt: 0.3,       // 0..1 or a node
  soot: 0,         // 0..1 or a node
  blood: 0,        // 0..1 or a node
  sheltered: false // true for interiors: no rain, no snow, whatever the sky does
});
```

It wraps the colour, roughness, metalness and normal the material already has, so call it last. Rain and snow only land where the sky can see: roofs, awnings and porches keep the ground below dry without any work from you. Characters pass their own per-instance nodes for `dirt`, `blood` and `soot`.

Water collects by itself: puddles in low places from a wetness of about 0.5, soaked edges around them, and pale patches where higher ground has dried. `seep` (0 to 1) says how readily water stands in the dips of the material itself, for example footprints in mud; it uses `height`. Turf turns to mud in patches above a wetness of 0.3 (`world/terrain/land.ts`). `basin` puts water where it should run instead of where the noise wants it. Car parks with their drains, trails and dry spots are a table in `world/terrain/lots.ts`; only the one next to the camera is drawn that way.

Do not add your own wetness or snow on top. If you need the raw values: `environment.wetness`, `environment.snow`, `environment.rain`, `environment.wind`, `environment.time`, `environment.sunDirection` are uniform nodes, and `skyOpen(positionWorld)` is 1 under open sky and 0 under cover.

### Textures left for you

The smallest devices we support read 16 textures in one shader, and a pipeline that asks for more fails to build and draws nothing. Lighting takes 8 of them, `surface()` included. That leaves 8 for your material and its vertex data. Pack channels and use arrays.

### Close to the lens

Plants dissolve when they come within about a metre of the camera, so they never fill the view. Another double-sided opaque material (a curtain, a flag) does the same if it asks with `material.userData.nearFade = true`; ask only when the camera really gets there, because such a material can no longer be skipped when something hides it, and that costs a lot in a crowd or a furnished street.

### No shader may be made during play

three.js writes a shader in JavaScript the first time a material meets a new kind of mesh or pass. That stops the game for 20 to 100 ms on a fast Mac and up to a second on a small laptop. While the title card is up, `warm.ts` draws a stand-in of everything in the scene, hidden or not. To stay covered:

- **Share materials.** One per look, not one per object. `material.clone()` is fine and shares the shader, also after `surface()`.
- **Put values in properties, not in nodes.** `emissive` and `emissiveIntensity` cost nothing per colour. `nits(0xffc27a, 620)` in a node makes a new shader for every colour.
- **Create meshes at load, hidden,** rather than when they are first needed. If that is not possible, call `render.prepare(mesh)` with one example while loading.

`tools/perf/live.mjs --made 20` lists every shader written after the first view, with its owner.

### Many still meshes

`src/client/world/arena.ts` draws any number of meshes with one material as a few objects. three.js needs about as long for one object as the chip for 100,000 triangles, so use it for anything that comes in dozens and does not move. `render.groundChanged(box)` tells the height map about new ground without redrawing any shadow; `staticChanged(box)` is for things that cast one. Always give the box.

## Layers

| Layer | Call | For |
|---|---|---|
| 0 | nothing | Everything that can move. Its shadow is redrawn every frame |
| 1 | `markStatic(root)` | Terrain, roads, intact buildings, tree trunks, parked cars. Shadow is cached |
| 2 | `markShadowOnly(mesh)` | Cheap stand-ins that only cast shadows, such as low-poly soldiers |

When static geometry changes (a wall breaks, a tree falls) call `render.staticChanged(box)` with the affected `THREE.Box3`. Only the shadow maps that see the box are redrawn. Moving a marked object without calling this leaves its old shadow behind.

On WebGL2, reading anything back from the graphics chip (`readRows`) stops the main thread until the graphics process has worked off its queue: 30 to 100 ms on a small laptop, with or without a fence. So the eye and the sky are read only now and then there. Do not add readings.

Leave `castShadow` off for anything under about 15 cm, for flat ground, and for interiors that no sun reaches. If the detailed mesh is heavy, turn its `castShadow` off and add a shadow-only stand-in.

## Render order

1. Shadows
2. Opaque (`transparent: false`), front to back
3. Decals
4. Ambient occlusion, bounce light, reflections, sky, fog
5. Transparent (`transparent: true`), back to front, then `renderOrder`
6. Antialiasing and upscaling, motion blur, depth of field, bloom, tone mapping, grading
7. UI (DOM, above the canvas)

`renderOrder` for transparent things: 0 water, 10 glass, 20 smoke and dust, 30 fire and sparks, 40 rain and snow.

Transparent things get fog automatically but no ambient occlusion and no motion vectors. Keep them few and small on screen. Smoke that fills the view is the most expensive thing in the game.

## Motion

The alpha of the antialiased picture is not cover: it holds how near a thing in that pixel was that moved by itself (1 / metres, 0 for what stands still). In dust and flames (`grainy`) the past is thrown away where that thing has moved on, or a plank flying through dust leaves pale copies of itself. The last pass leaves such pixels unsharpened: all there is to sharpen in dust is what remains of its grain, and that looks woven.

Antialiasing and motion blur need to know where each point was last frame. This is automatic for moving `Object3D`s, `InstancedMesh`, `BatchedMesh` and `SkinnedMesh`. If you set `positionNode` yourself:

- Fixed displacement (terrain, camera-facing cards): nothing to do.
- Animation in the vertex shader (crowds, wind): use `material.positionNode = moving(current, previous)`, both local positions. `previous` is the same calculation with last frame's inputs. `environment.timePrevious` helps.

If you get this wrong the object smears or ghosts when it moves.

## Lights

```ts
const lamp = render.lights.add({ position: [x, y, z], color: 0xffb46b, candela: 2500, radius: 22 });
lamp.set({ candela: 0 });
lamp.remove();

render.lights.flash({ position, color: 0xffc27a, candela: 30000, radius: 14, seconds: 0.05 });
render.lights.add({ position, color, candela, radius, direction: [0, -1, 0], angle: 0.9, softness: 0.5 }); // spot
render.lights.add({ position, color, candela, radius, flicker: 0.4 });  // fire
```

- Hundreds are fine. The cost is how many overlap one pixel, so keep `radius` honest: the distance where you stop noticing the light. Aim for at most 8 overlapping.
- A few of them cast shadows: 4 on High, 2 on Medium, 1 on Low, none on WebGL2. They are picked every frame by how much light they put where the player is looking, compared with what the eye is used to, so by day none are drawn. `shadow: true` puts a light first in line, `shadow: false` keeps it out. A point light gets one wide view toward the player's surroundings, not all six sides.
- The rest shine through walls. Put a lamp near the ceiling of its own room and keep the radius inside the walls, or set `room: box` (a `THREE.Box3`) and it will not leak out of it.
- Light that comes back from floors and walls is added for you, more under a roof than outside. Do not add fill lights for it.
- Lights with a radius over 90 m are looked at by every pixel, 8 at most. Keep that for stadium banks.
- `three.js` `PointLight` and `SpotLight` objects in the scene are picked up automatically with their intensity as candela and `distance` as radius. `DirectionalLight`, `HemisphereLight` and `AmbientLight` are ignored.
- Stadium floodlights: `render.lights.floodlight({ position, target, candela, angle })`. These reach far and light the haze.

## Decals

```ts
render.decals.add({ kind: 'bullet', position, normal, size: 0.06, owner: panelKey });
render.decals.add({ kind: 'blood', position, normal, size: 0.8, seed, amount: 0.9 });
render.decals.removeOwner(panelKey);   // when that wall breaks
```

Kinds: `bullet`, `crack`, `blood`, `bloodPool`, `scorch`, `mud`, `soot`, and blood by how it got there: `bloodSpray` (thrown along `along`), `bloodRun` (runs away from `along`, `amount` lets it grow), `bloodSmear` (dragged along `along`). `size` is the diameter in metres. They wrap over whatever static geometry is there, take the lighting, and never land on people. They do not get wet or snowed on yet. A checkpoint reset clears them. Oldest go first when full: 2,048 on Low, 4,096 on Medium, 8,192 on High.

## Particles

```ts
material.colorNode = particleLight(color, { thickness: 0.6 });  // sun, shadow, sky and nearby lights, soft
material.opacityNode = opacity.mul(softEdge(0.5));              // fades over 0.5 m where it meets a surface
```

Use both on an unlit transparent material. `particleLight` is evaluated per vertex, so it is cheap on big sprites. Lamps outside do not reach a sprite under a roof, and lamps with a shadow map are asked for their shadow. A wall outdoors in front of a lamp without a shadow map still lets its light through.

Dense smoke whose sheet stores how much light gets through from the sun's side should use `smokeLight(color, toSun)` instead. It keeps the core dark and lets the edge toward a low sun burn.

Light out of the sun comes from somewhere. `Cover.skyView` says how much sky a place sees and on which side it is open, so the side of a wall that faces the free street is brighter than the side in the corner. What looks down is dark, with a little warm light from the ground. `bodies.ts` keeps a small map around the camera of everybody who stands there, of vehicles and of the dead, painted on the CPU and read once per pixel. It gives the dark contact under feet and cars and between men in a crowd, which screen space occlusion misses. It takes the soldiers from the snapshot. A film or test that draws its own men sets `render.crowd` to that list, and back to null afterwards.

Lamps and fires pass through people and things, all but the four lamps with a shadow map. So Compose takes up to 80 % of their light away as well wherever the occlusion is deep, up to 20 m, gone at 40 m: corners, soles, knees, the underside of cars. The sun is left out, it has its own contact shadow.

`Cover.returned` says what the sun does close by. Below the heights in the same texture lies a map of 256 x 256 cells, 192 m wide. Each cell looks at 20 places on the ground within 11 m and asks the heights whether the sun reaches them, and in 12 directions for the first wall within 28 m. It keeps how much of the ground is sunny, and on which side sunny walls stand. In a street that lies in the shade the ground then only passes on the sky, and the side across from a sunny wall glows with the colour of its stone. The map is drawn again when the heights are, or when the sun has turned by a third of a degree. Low and WebGL do without it and count all ground as sunny.

**Big fires light the place.** Add a light with `fire`, the size of the flames in metres, and keep its `candela` above 0 while it burns. From 1.2 m on, `fires.ts` works out the rest: neighbours within 20 m become one light, the 3 that matter most from where one stands are lit, it stands on the open side of the wall the flames come out of, reaches 21 to 60 m, breathes slowly, the first of them is ahead of all lamps for a shadow, and lights walls, wet ground, mist and the underside of its smoke like any other lamp. Its strength follows the light of the sky, not what the eye is used to (that would grow with the fire, and the fire with it), so the same fire is the key light at dawn, a warm spot by day, and no sheet of white at night. The combat effects do this for every `blaze`, so a mission needs no lamp of its own beside one.

This big light is the far part only, and it is weak on purpose. At four times the strength it painted 85 % of mission 1 brown, whatever the lamps did. What stands beside a flame is lit by the flame itself: the four nearest to the camera carry a small light of 4 to 6 m that flickers with them. A wall between a fire and a place stops the light even where the fire has no shadow map (`Cover.pastHouses`).

**Flames are not sprites.** `flames.ts` draws every light with `fire` from 0.3 m on (`LEAST`; the light on the place around it still starts at 1.2 m, `BIG` in `fires.ts`): free flames in three widths and two heights, one of them leaning with the wind, with the foot inside whatever burns and the top torn off into the smoke. Up to 6 of the windows within reach of it burn too, one after the other, and get soot above them. A fire more than 1.6 m above the ground needs a wall beside it, or it is drawn on the nearest one. From 5 m towards the lens a flame is eaten away from its rim and stays torn, and within 2 m nothing of it is drawn. Where it is thin it is orange: thin yellow over a cold wall is green. They need the full picture's distance at their edge, so on High a small extra pass is drawn while one is in sight. Low keeps the sprites; `render.flames` says which it is.

Small flames, below about 1 m, are short, pale yellow and without soot. A fire has to stand on something: `combat/seat.ts` looks for the wood that burns at that place, gives the foot and the size that wood can feed, and says when the wood is gone, so that only embers on the ground are left. A fire with nothing below it is not drawn.

**Fire lies behind dust.** `dust.ts` draws the share of light that dust and smoke let through at four distances, a quarter of the picture wide and high. Flames, sparks and glowing bits ask `dustLeftAt` how much of them is left, and what the dust swallows comes back as a soft glow in it ("Fire in dust"). A texture coordinate made from the screen has to be `screenUV.div(frame.scale)` in every pass that may run at a smaller size, or it reads the wrong place as soon as the picture is scaled down.

A dawn that is shown darker than it is (`stops` under `mist`) does not take the lamps down with it: `lights.spared` gives them back most of that outdoors. `RIFTS` in `grade.ts` opens one torn, bright strip of sky under a closed deck, by compass bearing, so that something black can stand in front of it (mission 13, the siege tower). In mission 1 the sun of the drive stands turned (`SUN_TURN` in `grade.ts`) until the cut to the title, because the road runs away from the real sunrise.

Great columns of smoke from fires out of sight are not sprites. `render.setSmoke([{ position, width: 30, height: 260, soot: 0.9 }])` draws up to 8 of them in the distance. Each mission starts with the ones listed under `FIRES` in `grade.ts`. They stand broad and dark on the ground, lean with the wind and show fire at the foot. Give the height of the thick part; the thin top rises about half as far again.

## Indirect light

Outdoors, light from the sky is automatic, including darkness under roofs and awnings. Real interiors need a baked probe volume:

```ts
import { bakeProbes } from '../render/bake.ts';      // browser, worker or Node, no DOM
const bytes = await bakeProbes({ triangles, albedo, bounds, spacing: 1.5, sun, lights });

render.probes.add('arba-stairwell', bytes);          // at load time
render.probes.remove('arba-stairwell');
```

Or from the shell: `node tools/bench/bake-probes.mjs --mesh room.json --out assets/built/probes/room.bin --spacing 1.5`. Spacing of 1 to 2 m indoors and 3 to 4 m for streets is right. Up to 4 volumes light one frame, nearest first.

Do not guess how bright the sky is for the part of a bake that comes from outside. Scale it with `render.skyNits`, the mean of the sky as it is drawn right now, red, green and blue in nits. A formula based on the height of the sun is black long before the real sky is.

## Custom passes

```ts
render.addPass({
  name: 'heat haze',              // shows up in the bench
  stage: 'afterTransparent',      // 'beforeOpaque' | 'afterOpaque' | 'afterTransparent' | 'afterTonemap'
  render({ renderer, camera, color, depth, dt }) { /* draw into `color`, a render target, or null for the canvas */ },
});
```

`sceneColor(uv)` and `sceneDistance(uv)` read the opaque image and its distance in metres. Use them in water, glass and heat haze instead of `viewportSharedTexture` and `viewportDepthTexture`.

## Under water

`under.ts`, only in a mission with `under`. Elsewhere not one shader differs. It draws while the lens is less than 10 cm above the water or below it, for two seconds after it has come up, while somebody is short of breath, and in an air pocket. Otherwise it is skipped.

- Two passes, `Water rays` (a sixteenth of the pixels) and `Under water`, between the finished solid picture and everything transparent. They read depth, so nothing has to know about them.
- The water takes red first, then blue, and gives back its own green. The numbers for each mission are in `LOOKS`; `3 / murk` is about how many metres one sees.
- From below the surface is worked out, not drawn: refraction in a hole 48 degrees to every side with the whole sky in it, a mirror around it. What stands above is found on the screen, so a hull that is not in the picture is not in the hole either. Every lamp of `render.lights` breaks up in it.
- Transparent things below the surface get water instead of fog by themselves. Those above it are left out for a lens under water, and so is any mesh that draws the lake.
- `Underwater.release(at, count, size, spread)` lets bubbles go. Divers breathe out by themselves.
- Want of breath closes the picture in from the edge, in time with `pulse()`. With "reduce motion" it closes without a beat.

## Water in rooms

`waters.ts` and `room-water.ts`. A lake mirrors the sky, and a room has none. Where water stands in a room, the surface of the lake is left out and the room gets its own sheet: dark, clear, slow.

- `ROOMS` in `waters.ts` says which rooms a mission has: middle, turn, half the inside, level, and how high the ceiling is. That is all it needs. The sheet, the view of it from below, the plants and the steam follow from it.
- What it mirrors is first looked for in the picture (18 steps on high, 9 on medium, none on low). What is not in the picture is worked out from the room itself: `roomSight` gives the wall or ceiling a line of sight meets, in the light of the lamps that are there. So a mirror never shows sky, and nothing jumps at the edge of the picture.
- Down through it one sees what is really there, bent, without its red after a metre and without anything after four. Lamps under water make it glow.
- Day comes through a gap in the ceiling (`GAP`). `net()` gives the moving lines that light makes on its way through or back from small waves. The walls in `stage/drowned.ts` use the same gap and the same waves, so the lines on the ceiling move when somebody moves.
- `Ripples` is one surface for all missions: 12.8 m around the lens, 5 cm from point to point. Whoever wades, swims or stands in it makes rings and a wake, hands part it, and the walls of a room throw it back. `stirred(p)` gives its height and slope to any material. It costs nothing while nobody is in the water, and low does without.
- The gap is the only daylight in a room. While the lens is in one, an almost empty light volume (`night` in `under.ts`) and a low `render.fill` take the sky's light away. What is left is the leaning sheet of light under the gap (`inBeam`, `beamNits`), its stripe on the water, the lines it throws back on walls and ceiling, and lamps that stand there. Dust and falling drops show only inside that sheet (`beams` in `stage/drowned.ts`).
- A flood that comes over a place is not a room. The mission writes its wave into `flood`, and `floodOver(x, z)` tells the lens how high the water stands there.
- `?plain=rooms` shows it all as it was before, to compare and to measure.

## Weather and time

Set `ctx.environment` and the look follows. `weather` blends over `render.weatherSeconds` (20 by default); `render.snapWeather()` jumps. The first snapshot of a mission always jumps. `wetness` and `snow` follow the weather by themselves (rain soaks the ground in under a minute, it dries over several) and the result is written back to `ctx.environment`. Set either one yourself and it stays yours. 

Two weathers belong to the early morning. `mist` changes with the hour: a dark blue dawn at 6.68 with a layer of mist 2 to 3 m deep that lies on the low ground like water, the sun over the edge at 6.95 and above the roofs at 7.28. When a mission sets a later hour in it, the picture glides there in fifteen seconds. `sunrise` is the gold minute after that and does not change. The mist finds its height from the ground around the start of the mission.

Before dawn the picture is dark and blue, but only outdoors. In a room its lamps decide: most of what the camera sees must be under a roof, so a balcony or a tree does not count. In a room with baked light the world behind the window keeps its night (`environment.outdoors`), the exposure ignores it, and the soft light beside the lens steps back so that corners without a lamp stay dark. Films may set `render.fill` (0 to 1) for less soft light beside the lens, and must put it back to `null`; `environment.fill` itself is written every frame.

What makes a dark street look like a film and not like fog:

- **Clear air near the camera.** The mist on the ground begins to count some 24 m out (`CLEARING` in `fog.ts`), and before sunrise it hardly has light of its own. One sees it where a lamp or a fire stands in it (`environment.halo`), so whoever stands between the camera and a light becomes a dark shape.
- **Warm light stays warm.** The picture is pushed to blue before sunrise and by `navy` in a grade. Whatever is clearly warm is left out of that push (`warmth` in the last step of `post.ts`). Weak firelight that goes through it turns pink.
- **People are never holes.** Before sunrise the soft light beside the lens is 2.6 times as strong on whatever moves (`environment.body`), and only there. Walls and ground stay dark.
- **The hour must not be darker than the air.** Clear air has no light of its own. `stops` of the first hours in `weather.ts` was made for glowing mist, and without it a street without a fire became a black sheet. Look at a place without any fire after every change there.
- **The dark side is lit by the sky, not by lamps.** Before sunrise light from the sky counts five times, more in blue than in red (`environment.dawn`), and a street never sees less than a small part of it. Indoors that part runs out towards the dark end and on ceilings. Black is lifted a little, cold. The measure for the first act of mission 1: under 15 % of the picture below 20 of 255, the darkest 5 % around 16.
- Lights that belong to flames should use 0xffaa4b. A deeper orange turns salmon in a dark picture.

A light may say how wide the thing is that glows (`wide`, metres). Nearer than that it hardly gets stronger. Muzzle flashes need it, or they burn out the shoulder beside them. Big fires throw their light in moving tongues (`eachLight` in `lights.ts`), because an evenly lit wall looks like a stage.

Rain is thin, short and faint close to the lens, and it is lit by lamps far more than by the sky. Lightning is a hard stroke of three pictures from one side and a weaker one a tenth of a second later. It gives almost nothing to fog and sky, or the whole picture would turn white.

For testing: `?weather=storm&hour=17.5&day=2&wetness=1&snow=0`. Values in the address win over the mission. Mission colour: `render.setGrade({ ... })`, or `render.setGrade('02-toll-road')` for a preset.

### A low sun

`environment.drama` runs from 0 to 1. It is 1 while a clear sun stands about 4 degrees over the horizon and 0 at noon, at night and under full cloud. With it:

- the sky lights the shade less, and bright skies and deep shade are no longer pulled toward the middle, so the side away from the sun stays dark;
- cloth, hair, leaves and worn stone get a bright edge when the sun is behind them (`lighting.ts`). Faces that look down get none. Up to about 26 m one extra shadow lookup finds light that comes past the edge; it is off right at the lens, where it would leak through a face;
- the sky glows around the sun, and there is more haze. The air is peach and nearly white around the sun and blue grey away from it (`farGlow` in `fog.ts`);
- the last step (`drain` in `post.ts`) takes most of the colour out of deep shade and turns yellow light toward orange. In the films this is measured against, the darkest third of a picture is almost grey. Blue is left alone.

- whoever turns his back to the sun is lit by what stands in front of him: grass, clods, people and walls all show him their sunny side. If the ground in front lies in shadow itself, only a fifth of it is left. Strength: `environment.bounce`, 2.3;
- the extra contrast spares the deepest shade (`look.foot` in `post.ts`), so dark cloth keeps its colour and folds. Dark coats end up around 20 of 255, common wool around 28.

Polished metal keeps the dot of sun on it up to about 60 m, at any hour. `metalness` above 0.8 with `roughness` 0.35 to 0.5 shines brightest and steadiest there; smoother metal has a dot smaller than a pixel and flickers a little.

Nothing has to be set by hand. A mission gets this look through its hour and its weather.

### Dusk and dawn

A mission may set any hour at any time. The picture then glides there: 28 seconds, or 15 in `mist`. Only a step of more than three hours is a cut, with the whole sky painted in one frame, so put it behind a fade. The game itself uses the new hour at once.

- One picture of the clouds takes 256 small tiles. While the hour glides, four tiles are painted per frame instead of one, about 0.6 ms more on High.
- Clouds are stored as a share of the light of the moment (`cloudLevel` in `sky.ts`) and get today's light when they are shown. In absolute numbers the white clouds of an hour ago would hang in a black sky.
- `deckShare` says how closed the grey cover is, by day and by night. Haze in front of it takes the colour of the cover, not of the clear sky above it.

## Cost

Milliseconds of GPU time on an M1 Max at full clock, median of a 120 frame flight with `only=render,terrain`. `Scene` is the drawing of the terrain with all lighting; the rest is fixed cost.

| Pass | Low 1280x800 | Medium 1600x1000 | High 1920x1200 |
|---|---|---|---|
| Scene | 0.48 | 0.98 | 1.14 |
| Compose | 0.22 | 0.54 | 0.80 |
| Antialias | 0.24 | 0.44 | 0.46 |
| Bloom | 0.19 | 0.33 | 0.34 |
| Occlusion | 0.06 | 0.14 | 0.31 |
| Motion blur |  | 0.20 | 0.26 |
| Clouds | 0.15 | 0.23 | 0.20 |
| Shadows, moving | 0.08 | 0.13 | 0.23 |
| Shafts | 0.08 | 0.15 | 0.23 |
| Tone | 0.09 | 0.16 | 0.18 |
| Transparent | 0.05 | 0.13 | 0.15 |
| Occlusion settle |  | 0.06 | 0.08 |
| Motion tiles |  | 0.09 | 0.09 |
| Distance | 0.03 | 0.04 | 0.06 |
| Meter | 0.05 | 0.05 | 0.04 |
| Reflections |  | 0.03 | 0.05 |
| Shadows, still | 0.02 | 0.04 | 0.05 |
| Sky mirror | 0.03 | 0.05 | 0.03 |
| Sky plain | 0.00 | 0.01 | 0.02 |
| Sky probe | 0.00 | 0.00 | 0.00 |
| Cover | 0.01 | 0.00 | 0.00 |
| **All** | **1.70** | **3.79** | **4.78** |
| All without Scene | 1.22 | 2.81 | 3.64 |
| Main thread | 2.21 | 2.83 | 2.78 |

At a steady 60 fps the GPU lowers its clock and the same work reads about twice as high. Medians of single passes do not add up exactly to the median of the whole.

## Measuring

```sh
node tools/bench/shot.mjs --query "only=render,terrain&tier=low" --out refs/shots/you/a.png
npm run bench -- --query "only=render,terrain" --tiers low,high
```

`shot.mjs` is quick. It takes several pictures from one page load with `--shots list.json`, and two such runs can share the GPU. Its frame times only show whether 60 fps was held.

`node tools/bench/moments.mjs --missions 4,8 --tier high --out refs/shots/you` plays real missions with their own pilots and photographs the start and two key moments of each. `--ask "render.frame.exposure.value"` prints a value at each picture.

`?plain=edges,lamps,rim,returned` in the address puts single effects back to their simple form, to time them on one build: `edges` is the fine soft edge of sun shadows on High, `lamps` the soft lamp shadows (the simple form has 4 compares and one fixed blur), `rim` the bright edge against a low sun. The words can be used alone. They count from page load. `returned` is the map of light that sunny ground and walls send back. Four more are cuts for the gate, off unless asked for: `faint` (a lamp whose share of a pixel nobody can see is not asked for its shadow or its shine), `sky` (2 looks instead of 4 at how much sky a place sees), `mirrors` (shine does not ask whether a house stands before the sky), `shafts` (9 instead of 16 steps through the haze).

`npm run bench` is what to quote. It has the GPU to itself and reports GPU time per pass, main-thread time per module, memory and a fixed flight. Two things to know when you read GPU times from anywhere:

- **The clock moves.** At a steady 60 fps this GPU slows down until it is just fast enough, and the same frame takes about twice as many milliseconds. The bench keeps it busy so that it runs at full speed. `--paced` shows the other number.
- **Passes overlap.** A pass is on the clock while it waits for the one before it. Subtracting start from end counts work twice. The bench charges each pass from where the last one ended, so the lines add up.

In the page, `await __render.jump({ hour: 16.4, weather: 'clear', wetness: 0.7 })` changes time and weather at once, which is handy in `--shots`.
