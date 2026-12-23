# Ground implementation report

## Scope

The compiler consumes the existing geo survey. The generated pack totals 96,748,635 bytes before pack compression. The 46,016,620-byte simulation file contains two terrain grids, 25 cm pavement and land-use runs, water stages and 239,746 extruded collision records in world coordinates. The client adds 235,374 paint strokes, 4,539 furniture placements, broad luminance, a depression mask, polygon contours, wheel paths, and 12 CC0 scans split across two BC7 arrays. The same pack works on all three tiers.

The terrain and road crown share one continuous triangulated surface. Intersecting pavement masks are resolved in the build. Lane markings share the pavement depth. Separate solids model decks, parapets, girders, railings, supports, stairs, abutments, raised walks, kerbs, tracks, parking stops and mapped barriers. The client ray query tests top, bottom and side triangles. The simulation has access to the same data without a rendering dependency. See the [client notes](../../../src/client/world/terrain/README.md) for host integration, mission controls and the asset credit table.

## Fifth pass · winter cover and clean shoulders

The 25 cm run table reports 193,941 m² of winter rye over 7,832,658 m² of open turf. Green fell from 35.51% to 2.476%. No green sample falls under a mapped crown. The mapped playing fields and concentrated high-infrared patches stay olive. The scan midpoint now produces about (0.130, 0.169, 0.050) in linear light, inside the range of the vegetation blades. Stain varies the colour and the roll spans 1.6 m. Non-turf classes use four one-hot weights per terrain vertex. A transition between two classes cannot select an unrelated intermediate scan.

The footprint pass keeps sunlit hard surfaces and limits asphalt to mapped motor lanes, lots and traced vehicle aprons. It constrains candidate outlines to nearby surveyed axes within 15°, rounds the corners, opens necks below 1.22 m, drops islands below 10 m² and closes holes below 4 m². These rules apply to inferred outlines, with mapped details taking precedence. The four-lane portion of West Sessom uses a 13.3 m carriageway based on the aerial width and lane count. The two-lane west end retains its original width. Red and black kerb blocks were repeated drain placements. The final build hashes neighbours independently and uses dark iron.

The private review in `refs/shots/terrain/v5/REVIEW.md` covers all 15 requested views and the five survey rows. The one camera batch had zero browser errors. The I-35 slope bands and bright green beneath trees were absent. R51 and R52 retained the wooded character, slope and asphalt width of the survey. The square and Sewell bridge read clearly. Two trunks still meet the walk at R05 without wells. The garage islands remain angular and the Holland field is uniformly cut. The final underlay change occurred after the pictures. Probes at R13, R16 and R66 went from 1,686 uncovered samples to zero across 3,866 positions. No second GPU batch was taken.

All 13 ground tests, 4,413 routes, 108 landings, 54,434 access samples and 126 mast checks passed on the final files. The lowest mast clearance was 0.66 m. All 476,623 tested top triangles face up. Near tiles add four normalised bytes per vertex, with no additional texture fetches, triangles or draw calls. The render budget remains with the assembled-build performance owner. No new external assets were used. Source credits for the earlier passes still apply.

## Fourth pass · street surfaces and signal clearance

The new cover step interprets 53,040,000 cells from the USDA NAIP flight of 22 August 2024. Red, green, blue and near-infrared values separate straw, actively growing turf, soil, dark paving and light paving. The survey supplies the water polygons and roof exclusions. Multi-scale voting fills shadow, and shared-edge simplification produces 25,378 hard-surface outlines. The initial classified hardscape spans 4.184 km² before combining it with mapped roads, lots, paths, access lanes and downtown frontages. No image texture is projected onto the ground.

**Street-level changes.** Shopfront paving extends to the walls around the Square. Two north parking bays follow the oblique Hopkins curb, with angled marks, three planted breaks, parking meters and narrow brick courses. The ground shader scores panels, and street chunks add drain grates and casting covers. The road builder identified 1,226 possible driveway stations across planted verges. These are samples, so a single wide entrance can contribute several. Kerb ends turn away from the lane and roll down to a 14 mm lip. The gutter follows the return. Wheel polish now breaks at intersecting approaches and repairs, with a maximum 9% darkening and 0.024 reduction in roughness. Steep approach banks use jointed aggregate with the texture projected up the face.

**Masts and signs.** Two connected spans put the letters in Edward Gary in the opposite order. The labels use the spelling on both adjoining spans and the Edward Gary Street Garage. The post-build audit checks the final float32 bases against every motor segment at a compatible elevation. All 126 clear the carriageways, including the 25 listed by the critic. The tightest centre-to-edge clearance is 0.660 m before allowing for the 0.23 m footing radius. At 121 masts both roads are named. Three University Drive crossings, one Aquarena Springs Drive entrance and one East Hopkins Street crossing have no second named road within 48 m. Those signs carry the one mapped name. A single indexed draw and a 1024 × 672 atlas reuse 41 unique labels across 247 two-sided blades.

**Checks.** At 20 locations the comparison draws the actual simulation query at 25 cm intervals, with buildings masked out. See the local comparison sheets and paired cameras in `refs/shots/terrain/v4/REVIEW.md`. A second check samples 14 traced lanes across seven commercial sites, every 25 cm along each lane and 20 cm laterally. The original 54,434 samples included 23,439 unpaved points and 401 raised obstructions over 5 cm. Both counts fell to zero. All 4,413 route centrelines and 108 landings passed. None of the 476,665 tested top triangles pointed down. The 11 ground tests and the full 312-test project rerun passed. Two network timing tests failed on the first full run and passed separately before the clean rerun. The published grade array is byte-identical to the prior live array, including 1,897 building interior cuts.

**Source and licence.** The [ground credits](../../../src/client/world/terrain/README.md#asset-credits) and [geo register](../../../data/geo/SOURCES.md) apply. The aerial is a US federal public-domain work. Road names and mapped streets come from OpenStreetMap contributors under ODbL 1.0. The seven additional access plans are project-authored traces from the strip kit. The comparison photographs remain private.

**Limits.** Classification cannot identify every material through canopy or distinguish all pale gravel from concrete. The restaurant on the R09 parcel postdates the image. Mapped lot faces share a finish to suppress parked-car artefacts. Unmapped planting islands and some narrow residential drives can be missed. The approach panels conform to the existing two-metre grade, so the silhouette remains faceted. Street hardware placement and ramp shapes are estimates. The clearance audit uses mapped widths and linearly interpolated segment heights. It cannot verify current hardware in the field.

**Eye-level review.** Both 15 m approaches to the test mast show readable Aquarena Springs Dr and Eastwood St labels. R65 and X08 show West Hopkins clear in both directions. In R62 and R63 the new sidewalk reaches the storefronts. In R66 and D18 the lane dividers dominate the wheel paths. R09, R15 and S05 show the restaurant, fuel apron and café access. The initial comparison revealed stop lines and parking marks near the Square planter bases and an imprint of the upper roadway under the interstate. The final build reserves the planter footprints and removes elevated-road projections before layering the mapped routes. Green patches at R71 remain too saturated in sun. The near-concrete edges can still be angular and clusters of nearby named signals look busy.

**Release handoff.** The 101 paired critic views, two 15 m sign tests and 27 revised approach and frontage captures completed with no browser errors. The private viewer uses the revised frames wherever available. The final build removes the overhead deck imprint from between the piers and keeps parking paint off the Square planters. The outer slopes in R13 still show wavy mineral bands, especially where a steep shoulder changes to turf. Some asphalt and concrete boundaries in the interchange are overly angular.

**Rendering cost.** On the close asphalt view, terrain alone submitted 89 draws and 130,263 triangles on Low, and 111 draws and 414,259 triangles on High. A near land fragment reads one mask, four scan array values and four macro values before shared lighting and weather. Far land reads one colour map. Street names use one additional draw with 988 triangles and one atlas sample per visible sign pixel. The atlas is about 3.5 MiB including mipmaps. Both complete BC7 arrays total 32.0 MiB. These counts exclude dynamic mask pages and the renderer’s own targets. The performance owner is measuring the assembled build. Simultaneous camera captures do not establish the GPU time budget.

## Third pass · embankments, banks and High Water

The second half of every split kerb and walk top used the reverse winding. Scored tops now preserve the AC collision diagonal and interpolate the two end distances. `node tools/city/ground/normals.mjs` checked 416,107 nondegenerate top triangles, including 162,672 kerb, 40,100 walk and 118,292 barrier triangles. Zero faced downward. All 4,413 routes and 108 landings still pass. The Aquarena check uses the requested northward view at (1458, −240) at 08:12, with the free camera at 1.68 m. It excludes the player rig.

The bank mesh now shares mitred corners and a turfed shoulder that lands on the surveyed dry ground. The render grid and gameplay field share the revised bed and 2 m stage interpolation. Transmittance varies with angle and depth. Green ribbons follow the channel bend, with flex driven by time. Ladder wakes, rippled foam and instanced drifting leaves are cosmetic. Medium-range turf gains up to 4 cm of cosmetic relief, soft cover boundaries, clumps, mowing bands, duff and foot wear. Long-range colour still falls back to coarse land cover. Submerged plants are simplified ribbons, and water and dry land meet at survey-scale precision. The photo camera height of 1.10 m is an estimate.

**Simulation handoff.** See [MISSION7.md](../../../src/client/world/terrain/MISSION7.md). The probe calls the real flood action, ticks a small fixture with an idle player and passive soldier in the surveyed channel, sends snapshots through the codec and restores a checkpoint. At 1.01 m depth, the player's first-tick speed fell from 2.352 to 1.0584 m/s. Both actors sampled 6 m/s peak drift. The player moved 1.852736 m and the soldier 1.852943 m south. Across 59,616 samples at x = 468, z = 80 to 104, the maximum difference against an independent reconstruction of the GPU row equation was under 0.002 mm. The codec preserved the sampled parameters exactly. These checks cover unobstructed flow, not the authored mission or a GPU readback.

**Movement follow-up.** The simulation now includes wave drift in the position probed before moving. The soldier checks the same maximum 39 cm upward step before accepting the pushed position. The mission author controls the dam object, trigger and objective clock.

**Performance.** Isolated wet Sewell medians were 1.185 ms Low and 2.154 ms High. The respective p95 values were 1.206 and 2.434 ms. Peaks were 1.339 and 2.740 ms. Low has almost no headroom and the 1.2 ms limit is not guaranteed frame by frame. The shared screenshot harness can overlap another capture. The official 90-frame render + terrain flythrough during this pass measured 3.15 / 5.32 ms Low and 7.78 / 11.08 ms High median / p95 for all GPU passes. CPU terrain updates were 0.01 ms median on each tier. That flythrough preceded the final shoulder and culling refinements. See `refs/shots/terrain/v3/` for both measurement methods and comparison captures.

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

## Limits recorded during the first pass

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

The first combined run hit a renderer shader error and one material exceeded the 16-texture WebGPU limit. Moving survey luminance and the coarse fade to vertex data freed fragment texture slots. The renderer’s lighting fix and the terrain changes allowed the second combined capture to finish without GPU validation errors.

### Shared benchmark

The official `npm run bench` flight used 120 measured frames of `only=render,terrain` in WebGPU rain along the Sewell camera path. The renderer was included. Numbers are milliseconds. They include the complete lighting and post-processing pipeline. The GPU pass queries overlap and must not be added together. The isolated test above is the measure of the terrain rig alone. It does not prove that the integrated renderer will meet a per-module allocation.

| Tier | GPU median / p95 | CPU median / p95 | Terrain update median / p95 | Calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| Low | 9.80 / 24.63 | 2.88 / 14.85 | 0.01 / 0.15 | 151 | 176,350 |
| High | 11.14 / 15.44 | 2.82 / 17.82 | 0.01 / 0.13 | 165 | 430,707 |

The Low whole-frame median misses the 5 ms GPU budget. High fits 14 ms at the median. Both p95 times exceed the full-frame targets. There was heavy CPU contention from other shared builds. The Low run saved its numbers and screenshot before the optional reference-sheet step failed when Playwright refused a second page in a single-page context. High ran separately without that option. See `v2/bench.txt`, `v2/bench-high.txt` and `v2/bench/report.json` under the shot directory. The JSON covers High only.

## First pass measurements

The repository check passed 47 tests. The ground-specific suite passed seven more, including an upward ray into the I-35 soffit and a drain and refill check at Sewell Park. WebGPU and WebGL2 screenshots completed without browser errors. An earlier full test run failed the four-player network test while the shared checkout was changing. It passed on rerun.

The script behind `npm run bench` was absent during the first pass. These are direct Three GPUTimer and main-thread measurements through the shared muted Chrome screenshot harness on the M1 Max. The isolated wet Sewell Park camera ran 32 warm-up frames, 120 CPU samples and 118 resolved GPU samples. CPU time includes the terrain update and draw submission. Values are milliseconds. Full game costs and real M2 Air performance remain unverified.

| Tier | Size | GPU median / p95 | CPU median / p95 | Calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| Low | 1280 × 800 | 0.909 / 1.084 | 1.060 / 1.265 | 128 | 278,690 |
| Medium | 1600 × 1000 | 1.224 / 1.261 | 1.145 / 1.390 | 135 | 297,064 |
| High | 1920 × 1200 | 1.541 / 1.566 | 1.075 / 1.390 | 139 | 308,424 |

The moving Low test on the Quad advanced 44 cm per frame. The median and p95 were 0.766 and 0.890 ms GPU, 1.000 and 1.485 ms CPU. The worst CPU frame was 6.470 ms after sharing TSL graphs, down from 18.565 ms in the first run. This still misses the Low 6 ms budget on the worst frame. Terrain update alone peaked at 3.900 ms. Check `quad-low-timing.png` and the three `sewell-*-timing.png` captures for the instrument readings.
