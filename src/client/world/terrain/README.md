# San Marcos ground

## Build and verification

Run from the repository root after the geo build. Retain the four-band mosaic at `data/raw/naip.npy` as well as `data/geo/`. The scripts use the geo environment. The eleven generated files go to `assets/built/city/ground/` and must ship together.

```sh
tools/heavy.sh tools/geo/.venv/bin/python tools/city/ground/build.py
node --test --experimental-strip-types tools/city/ground/height.test.ts
node --experimental-strip-types tools/city/ground/check.mjs
node tools/city/ground/access.mjs
node tools/city/ground/normals.mjs
node tools/city/ground/shots.mjs
node tools/bench/shot.mjs --query 'only=render,terrain,vegetation&tier=low&res=1280x800&hour=14' --size 1280x800 --shots refs/shots/terrain/v2/views.json
```

Reserve timings for the assembled build with the performance owner. Use a single muted shot batch per picture pass.

The eye rig also accepts `stream`, `concrete`, `asphalt`, `i35`, `deck`, `aquarena`, `square`, `quad`, `bobcat` and `lake`. Use `&webgl` for WebGL2, `&drive&timing` for the moving test, `&scars` to lay out the five marks and `&drain=88` for the mid-wave view. No test lights are added when the scene already contains a light.

The first texture build downloads only the 1K diffuse, OpenGL normal, packed ARM and displacement JPEGs from Poly Haven. Metadata and verified source images are cached outside the project scripts in `refs/shots/terrain/raw/`. Builds can run offline once these are present. The ground compiler reuses the BC7 encoder in `tools/city/buildings/textures.py`. The 12-layer colour and relief arrays include all 11 mip levels. The fallback expands the 512-pixel mip of the same file in memory. Use `&rawGround` to test this path on hardware that supports BC7.

The street and terrain materials use the renderer's `surface` hook for weather, and the water samples its opaque picture for refraction. When testing terrain in isolation the comparison rig supplies lights and a simple wetness preview. Packed masks and scan data are never fetched from third parties at runtime.

## Street review

The classifier uses visible colour and near-infrared reflectance at 0.6 m, excludes building footprints, fills tree shade from nearby unshadowed ground, and restores surveyed water. The material contours are simplified together to preserve shared edges. Mapped road widths, courtyards, access lanes, walks and planted breaks take precedence. The height file contains 25 cm material runs and a two-metre far field. Near tiles draw the same vector outlines. The street atlas uses the names in `blades.json` and their mast offsets in `props.bin`. Keep those files from the same build.

`forecourts.json` is a data-only export of the seven local `layout` traces in the strip kit. That kit imports an already compiled elevation field, so the clean ground build cannot import it. Refresh the export if those parcels change. Use `access.mjs` to test the lane widths against simulation surfaces and kerb heights.

Where two soils meet, `soil.ts` gives every survey point the mean of the points around it, without the paved ones, so a bed reaches up to its path instead of ending in a strip of grass. Noise then moves the line by up to a metre, and over about that width the second soil shows between the grains of the first. This costs no reading more: `sampleGround` takes the second soil in place of its second look at the first. Paving, kerbs and paint keep their exact edges. On leaf litter steeper than about 13% rain has washed runs down to the gravel (seven readings of `macro`, only on those pixels), and at the foot of a slope some of the litter is gravel.

Wet bare soil has real depth on High. `relief.ts` follows the line of sight into the height of the scan, boot prints and clods, 14 steps at most, up to 7.6 m from the camera and only where there is mud. The mesh and the physics stay flat. `sampleGround` takes the flat place as its argument `flat`, so that the size of a pixel is not measured across the edges of a print.

For a cover-only iteration, `sh tools/city/ground/rebuild.sh` stages the map under the private review directory. Check that directory's height file with `check.mjs` and `access.mjs` before running `tools/geo/.venv/bin/python tools/city/ground/publish.py`. This path preserves existing building floor cuts and both texture arrays. Use the full build whenever the terrain survey, grading or scans change.

The following comparison requires the private critic route, the original reference stills, and the geo mosaic. It writes paired views and two survey sheets to `refs/shots/terrain/v4/`.

```sh
tools/geo/.venv/bin/python tools/city/ground/audit.py
node tools/city/ground/review.mjs
node tools/bench/shot.mjs --query 'play&mission=walk:0,0,0&tier=high&hour=14' --size 1600x900 --shots refs/shots/terrain/v4/shots.json
tools/geo/.venv/bin/python tools/city/ground/sheets.py
```

## Winter review

Generate the 15 matched winter viewpoints using `node tools/city/ground/review.mjs --winter` and run the muted shot command above on `refs/shots/terrain/v5/shots.json`. Use `GROUND_REVIEW=refs/shots/terrain/v5` with the audit and contact print scripts. The local comparison uses the v4 images and a copy of the preceding height file at `refs/shots/terrain/v5/prior.bin`. The audit writes the five survey rows with the current topmost shared surface. `node tools/city/ground/winter-check.mjs` measures the winter cover across all quarter-metre samples. `node tools/city/ground/lips.mjs` checks the concrete below kerb returns at three of the cameras.

For a new map-only staging directory, set `GROUND_OUT` to the same path when running the rebuild, audit and publish commands. Publish only a completed build. The height field samples the original elevation array and existing building cuts. Lane widths on the four-lane portion of West Sessom use the corrected half width in `winter.py`.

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
| Land cover, access plans and large-scale luminance | [USDA NAIP](https://www.fpacbc.usda.gov/geospatial-services/customer-services) 2024 RGB and near infrared. Only interpreted outlines and blurred colour reach the game | US federal public domain |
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

Sown lawns are winter lawns: dormant straw, green rye in patches, old trodden lines. `turf.ts` says where, for the ground, its far version and the blades in `vegetation/grass.ts`, so change it only there. Water (`lows`) and the shade north of houses keep the rye green. No texture is read for it except the map of heights that the lighting has anyway.
