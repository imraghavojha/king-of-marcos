# Ground implementation report

## Scope

The compiler consumes the existing geo survey. The generated pack totals 87,490,123 bytes before pack compression. The 40,215,516-byte simulation file contains two terrain grids, 25 cm pavement and land-use runs, water stages and 208,750 extruded collision records in world coordinates. The client adds 219,176 paint strokes, 4,519 furniture placements, broad luminance, a depression mask, polygon contours, wheel paths, and 12 CC0 scans split across two BC7 arrays. The same pack works on all three tiers.

The terrain and road crown share one continuous triangulated surface. Intersecting pavement masks are resolved in the build. Lane markings share the pavement depth. Separate solids model decks, parapets, girders, railings, supports, stairs, abutments, raised walks, kerbs, tracks, parking stops and mapped barriers. The client ray query tests top, bottom and side triangles. The simulation has access to the same data without a rendering dependency. See the [client notes](../../../src/client/world/terrain/README.md) for host integration, mission controls and the asset credit table.

## Second pass

The asphalt, concrete, aggregate, brick, gravel, weathered timber forms, riverbed and soft ground now use 1024-pixel scans across roughly 2 m. Colour and height share one array. Normal XY, roughness and occlusion share another. Stochastic overlapping cells shift and blend unstructured scans by their local heights. Oriented brick and broom grooves retain their direction. The [scan register](../../../src/client/world/terrain/README.md#material-scans) lists each image set and its creator. Withered turf, porous limestone and fine limestone gravel are appearance matches for winter Bermuda, local outcrops and caliche. No local species or mineral survey is implied.

Near tiles rasterize simplified road polygons in metres. A height-dependent shader narrows the transition and picks up grass tips. Real crown geometry, surveyed grades and hard collision are unchanged. Lane polish follows offset paths. Streaks, repair lines, tar patches, puddle propensity, chipped score lines, hardware, weeds, leaf groups and litter are seeded or inferred. Higher curbs and the drive surface still meet at the locations fixed by the first build.

The bridge body has one visible tapered cross-section over the existing collision volumes. The outer I-35 shoulders have folded galvanized rails, the median has a concrete barrier, and the spans have expansion joints, drain drops, pads and formwork detail. Cables use a culled ribbon batch with a minimum pixel width and gradual fade. A two-scale normal field refracts the opaque image above gravel and plants, with a damp mineral band along the wall. The camera facing the Sewell bridge is approximately 1.10 m above water, inferred from ref-3. The ordinary walk and drive comparisons are at 1.68 m. See `refs/shots/terrain/v2/REVIEW.md` for image pairs.

## Road check

The camera sampled all 4,413 mapped routes over 420.679 km, with 2,160,835 positions at a maximum interval of 20 cm and eye height of 1.68 m. All 108 connections between ordinary ground and explicit deck or tunnel layers passed. The final run flagged zero unexpected steps above 5 cm, spikes, gaps, overlapping floors or eye-height pier and girder obstructions. Results are in `refs/shots/terrain/roads.json`.

The check uses the shared collision surface and a Three perspective camera with no GPU readback. It samples only the centreline. It bisects steep changes to separate gradual grades from abrupt steps. The 7,984 samples on mapped stairs are excluded from the jump and reversal tests. A spike means a reversal with both legs over 6 cm. The overlap check probes nearly coincident top faces, excluding shared edges. This does not certify clearance for a tall vehicle, the continuity of every sidewalk, or distant rendering.

## Integrated eye-level review

The ten latest `*-lit.png` images under `refs/shots/terrain/v2` include render, terrain and vegetation. They cover the two courthouse surfaces, Bobcat Trail, the Quad, both levels of I-35, the park, the water-level bridge reference, the moving flood and a mark test. The cameras are rebuilt after WebGPU selects its clip and depth conventions. This corrected an initial reversed-depth capture where background triangles occluded foreground objects. The rendering owner should check first-frame projection restoration in gameplay as well. The combined set ran with no browser errors.

The signal furniture and paving remain inferred. Some blades cross onto concrete in the vegetation preview. `surfaceAt` is exported directly and attached to the world query at runtime. Growth suppression still requires the vegetation sampler to use it. Terrain changed neither the vegetation files nor the renderer. The final cable clearance filter rejects inferred runs within 4.8 m of a deck. It was added after the integrated captures.

## First pass eye-level review

All captures are local and private under `refs/shots/terrain/`. In particular, `i35-low.png` shows the underpass, `deck-low.png` the upper roadway and `aquarena-low.png` the Loop 82 viaduct. `sewell-low.png` and `sewell-low-wave.png` show the normal stage and storm wave. `lake-low.png`, `square-low.png`, `bobcat-low.png` and `quad-low.png` cover the other landmarks. `quad-medium.png` exercises the five cosmetic marks. `quad-low-webgl.png` exercises the fallback backend.

The photos in the four place folders prompted wider paths, brick bands, walkway joints, campus lights and banners, a lower edge around the courthouse lawn, east-bank terraces and ladders at Sewell, and skewed pier placement at I-35. The underpass originally had no usable intermediate piers. Two additional obstructions appeared when the camera test began checking eye height on tracks and bike routes. The build now preserves those clearances.

I also checked the Medium terrain and vegetation modules together with one test shadow map. The files `i35-trees.png`, `sewell-trees.png`, `square-trees.png`, `bobcat-trees.png` and `quad-trees.png` show these views. This revealed grass growing through parts of the widened Quad and I-35 sidewalks. The vegetation owner can suppress growth where `ground()?.surfaceAt(x,z,"ground")` returns brick, asphalt or concrete. The combined Quad reached 913 calls including shadows. It needs another budget check with the full renderer.

## Remaining work

* The isolated scenes have test lights. Buildings, other owners' art, rain particles, production lighting and combat are outside those captures. These views still look synthetic. Remaining issues include sparse shoreline vegetation, visible faceting, repetitive lamp spacing and generic signal and sign faces. No real brand text is shown.
* The base mesh is graded at the 2 m survey resolution. Paving, hazards and object placement between samples are estimates. Road widths, inferred sidewalks, cycle striping, stall layouts, crossing directions, furniture and guardrail profiles need local survey review. Some kerb ends are abrupt and some road paint disappears at distance. The quadtree morphs terrain heights. Discrete street objects can still enter the draw range visibly.
* Bathymetry is inferred. The front travels south through a selected reach, with no fluid dynamics, advection, or gameplay damage. Reflections use shading and the environment available to the material, without a second planar scene pass. Water can extend slightly beyond a retaining wall. Steam uses a cold-hour proxy. Tunnel floors are queryable, but the build does not excavate enclosed passages out of the terrain.
* The client now reuses the level’s ground queries. The host supplies the same binary via the simulation options. Mission code must supply matching flood parameters on both ends. Marks use shared renderer decals or an isolated preview fallback. Scars do not alter authoritative collision.
* The pack is city-wide. Hosts loading separate copies of the height field pay for the decoded arrays and spatial indices in each process. Production content packing and memory budgets still need integration checks.

## Second pass measurements

In isolated rain at Sewell Park on the M1 Max, the median GPU costs met the requested 1.2 ms and 2.5 ms shares. Low p95 exceeded 1.2 ms by 0.010 ms. These are terrain-only draws with the comparison rig in muted Chrome, 120 CPU samples and 118 resolved GPU timestamps. Update time is included in CPU. This measurement excludes the renderer’s deferred post-processing, vegetation and gameplay. It does not establish a worst-case budget or confirm M2 Air performance.

| Tier | GPU median / p95 / peak (ms) | CPU with draw median / p95 (ms) | Update median (ms) | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| Low 1280 × 800 | 1.161 / 1.210 / 1.226 | 1.355 / 1.480 | 0.010 | 138 | 174,799 |
| High 1920 × 1200 | 2.194 / 2.226 / 2.328 | 1.310 / 1.475 | 0.010 | 140 | 364,569 |

The terrain-only typecheck, nine targeted tests and road check passed. A full check stalled in network tests after five rejected joins and was stopped. The later repository typecheck found missing mission imports and an unrelated type comparison in the building compiler. The logs in `refs/shots/terrain/v2` are `height.txt`, `check.txt` and `check-final.txt`.

The first integrated round was a separate check. The first combined run hit a renderer shader error and one material exceeded the 16-texture WebGPU limit. Moving survey luminance and the coarse fade to vertex data freed fragment texture slots. The renderer’s lighting fix and the terrain changes allowed the second combined capture to finish without GPU validation errors.

## First pass measurements

The repository check passed 47 tests. The ground-specific suite passed seven more, including an upward ray into the I-35 soffit and a drain and refill check at Sewell Park. WebGPU and WebGL2 screenshots completed without browser errors. An earlier full test run failed the four-player network test while the shared checkout was changing. It passed on rerun.

The script behind `npm run bench` was absent during the first pass. These are direct Three GPUTimer and main-thread measurements through the shared muted Chrome screenshot harness on the M1 Max. The isolated wet Sewell Park camera ran 32 warm-up frames, 120 CPU samples and 118 resolved GPU samples. CPU time includes the terrain update and draw submission. Values are milliseconds. Full game costs and real M2 Air performance remain unverified.

| Tier | Size | GPU median / p95 | CPU median / p95 | Calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| Low | 1280 × 800 | 0.909 / 1.084 | 1.060 / 1.265 | 128 | 278,690 |
| Medium | 1600 × 1000 | 1.224 / 1.261 | 1.145 / 1.390 | 135 | 297,064 |
| High | 1920 × 1200 | 1.541 / 1.566 | 1.075 / 1.390 | 139 | 308,424 |

The moving Low test on the Quad advanced 44 cm per frame. The median and p95 were 0.766 and 0.890 ms GPU, 1.000 and 1.485 ms CPU. The worst CPU frame was 6.470 ms after sharing TSL graphs, down from 18.565 ms in the first run. This still misses the Low 6 ms budget on the worst frame. Terrain update alone peaked at 3.900 ms. Check `quad-low-timing.png` and the three `sewell-*-timing.png` captures for the instrument readings.
