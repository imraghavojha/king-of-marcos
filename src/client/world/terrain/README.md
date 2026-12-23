# San Marcos ground

## Build and verification

Run from the repository root after the geo build. The scripts use its pinned Python dependencies. The ten generated files go to `assets/built/city/ground/` and must ship together.

```sh
tools/geo/.venv/bin/python tools/city/ground/build.py
node --test --experimental-strip-types tools/city/ground/height.test.ts
node --experimental-strip-types tools/city/ground/check.mjs
node tools/city/ground/shots.mjs
node tools/bench/shot.mjs --query 'only=render,terrain,vegetation&tier=low&res=1280x800&hour=14' --size 1280x800 --shots refs/shots/terrain/v2/views.json
npm run bench -- --query 'only=render,terrain&hour=13&weather=rain&wetness=1' --tiers low,high --frames 120 --path tools/city/ground/sewell.json --out refs/shots/terrain/v2/bench
node tools/bench/shot.mjs --query 'only=terrain&tier=low&place=sewell&rain&timing' --size 1280x800 --out refs/shots/terrain/sewell-low-timing.png --eval tools/city/ground/eye.js
```

The eye rig also accepts `stream`, `concrete`, `asphalt`, `i35`, `deck`, `aquarena`, `square`, `quad`, `bobcat` and `lake`. Use `&webgl` for WebGL2, `&drive&timing` for the moving test, `&scars` to lay out the five marks and `&drain=88` for the mid-wave view. No test lights are added when the scene already contains a light.

The first texture build downloads only the 1K diffuse, OpenGL normal, packed ARM and displacement JPEGs from Poly Haven. Metadata and verified source images are cached outside the project scripts in `refs/shots/terrain/raw/`. Builds can run offline once these are present. The ground compiler reuses the BC7 encoder in `tools/city/buildings/textures.py`. The 12-layer colour and relief arrays include all 11 mip levels. The fallback expands the 512-pixel mip of the same file in memory. Use `&rawGround` to test this path on hardware that supports BC7.

The street and terrain materials use the renderer's `surface` hook for weather, and the water samples its opaque picture for refraction. When testing terrain in isolation the comparison rig supplies lights and a simple wetness preview. Packed masks and scan data are never fetched from third parties at runtime.

## Simulation and mission hooks

Pass `await assets.buffer(GROUND_PATH)` to `loadHeight` from `src/shared/height.ts`. In a host, pass the resulting field or the ArrayBuffer itself in `createSim(config, {ground})`. The terrain client reuses the prediction field when a level is loaded. Only isolated shots load their own field. Avoid transferring a buffer still in use by another reader.

* `heightAt(x,z,layer)`, `surfaceAt`, `slopeAt` and `sample` share the layer argument. Use `'top'` to include decks, `'ground'` below bridges, `'terrain'` for the graded bare earth and `'tunnel'` inside a portal. A numeric foot Y accepts a floor up to 40 cm higher. Slope is in radians. Ground elevation in water means the bed. `waterLevel` returns negative infinity away from water. `waterDepth` defaults to the lower layer.
* `nearby(x,z)` returns offsets into `solids` for the 16 m cell. Deduplicate offsets when querying a larger area. Each record is 16 floats. The first 12 are world XYZ corners in perimeter order, split along AC. The remaining fields are downward extrusion depth, index into `solidKinds`, index into `materials`, and render tint. `solidHeight(offset,x,z)` returns negative infinity outside the top. Retain the underside when building triangle colliders. Terrain cells split from southwest to northeast.
* In mission 7, set `Object.assign(ground.flood, {drawdown:3, crest:1.35, frontZ:32})` on the host. Pass the same values to `setRiver` on the client. Increase `frontZ` from the mission clock in both places, for example `32 + seconds * 12`. Once the front passes `endZ + 4`, clear drawdown and crest. The default reach covers z = 42 to 265. The surface is analytic with an eight-metre transition. This does not transport objects or deal damage by itself.
* For vegetation, `surfaceAt(x,z)` is exported by `terrain/index.ts`. The same function is attached to the client world at runtime. Skip growth where this returns asphalt, concrete, brick, tile, wood or water. This includes abutments' walk approaches and the widened campus paths. For a bridge check `ground()?.surfaceAt(x,z,'top')`.
* `markGround({kind,position,radius,yaw,seed})` creates a mark. `useGroundDecals(sink)` after init replaces the terrain-only implementation. Supported kinds are `crater`, `mud`, `rut`, `blood` and `scorch`. They are cosmetic. Hit and explosion events and wet-weather soldier and vehicle snapshots feed the same path.

## Asset credits

| Asset | Creator and source | Licence |
| --- | --- | --- |
| Ground network, land use, water, crossings, signals and barriers | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via the geo dataset | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Retain credit and share applicable derived data under ODbL |
| Local elevations and horizon | USGS 3DEP, TX Central B1 2017 lidar and 1/3 arc-second DEM | US federal public domain |
| Large-scale luminance | USDA NAIP 2024, downsampled and blurred to remove photographic detail | US federal public domain |
| Loop 82 profile | U.S. DOT BTS and FHWA, National Bridge Inventory, structure 141060001609442 | Federal work, unrestricted use |
| Building clearance checks | City of San Marcos GIS building outlines via the geo dataset | Open data as-is. Confirm redistribution compatibility before release |
| Meshes, road wear, noise fields, water shading and marks | Original project work | Project-owned |

Preserve the complete notices and source links in `data/geo/SOURCES.md`. The private reference photos supply visual comparisons only. No private photo, brand mark or downloaded model is embedded.

### Material scans

All the following Poly Haven assets are [CC0 1.0](https://polyhaven.com/license). Their mid-tones and height ranges are adjusted for the project. The turf is a dormant-grass analogue. The limestone and caliche are visual proxies for local stone.

| Use | Source | Artist |
| --- | --- | --- |
| Dormant turf and tinted rye | [Withered Grass](https://polyhaven.com/a/withered_grass) | Charlotte Baglioni |
| Oak duff | [Forest Leaves 04](https://polyhaven.com/a/forest_leaves_04) | Rob Tuytel |
| Caliche proxy | [Stadium Limestone Gravel Floor](https://polyhaven.com/a/stadium_limestone_gravel_floor) | Dimitrios Savva |
| Wet mud | [Brown Mud 02](https://polyhaven.com/a/brown_mud_02) | Rob Tuytel |
| Porous limestone | [Coral Ground 02](https://polyhaven.com/a/coral_ground_02) | Rob Tuytel |
| Pavement aggregate | [Worn Asphalt](https://polyhaven.com/a/worn_asphalt) | Amal Kumar |
| Broom concrete | [Brushed Concrete 03](https://polyhaven.com/a/brushed_concrete_03) | Amal Kumar |
| Campus brick courses | [Brick Pavement 04](https://polyhaven.com/a/brick_pavement_04) | Charlotte Baglioni |
| Gravel and ballast | [Gravel Floor 02](https://polyhaven.com/a/gravel_floor_02) | Jenelle van Heerden, Dimitrios Savva |
| Exposed aggregate | [Concrete Floor 01](https://polyhaven.com/a/concrete_floor_01) | Rob Tuytel |
| Board-formed faces | [Wood Textured Concrete](https://polyhaven.com/a/wood_textured_concrete) | Dimitrios Savva |
| Riverbed | [Gravel Stones](https://polyhaven.com/a/gravel_stones) | Amal Kumar |
