# Aquarena strip, Spring Lake and Sewell Park

Fifteen compiled heroes claim twenty survey footprints. Follow the name in each row for the world coordinates of entrances, play areas and props. The counts are from the packed meshes. Near and glass are separate. Indoor pieces load on approach. The glass column counts glass triangles in the building mesh. The 284 clear shop and motel panes are instanced separately. The cloud and spring cuts, wildlife, animated sand and vehicle team’s boat are also separate draws.

| Places | Building ID | Panels | Near | Glass | Inside | Far | Tested routes |
|---|---:|---:|---:|---:|---:|---:|---:|
| [lake-hall](../lake-hall/PLACES.md) | 436 | 479 | 43,628 | 828 | 8,160 | 36 | 2 |
| [lake-landing](../lake-landing/PLACES.md) | 3488 | 134 | 18,908 | 96 | 112 | 12 | 3 |
| [lake-ticket](../lake-ticket/PLACES.md) | 3910 | 61 | 3,144 | 168 | 136 | 12 | 1 |
| [river-center](../river-center/PLACES.md) | 505 | 453 | 29,302 | 108 | 6,240 | 36 | 5 |
| [river-hire](../river-hire/PLACES.md) | 4911 | 36 | 1,896 | 48 | 4,032 | 12 | 1 |
| [strip-burger](../strip-burger/PLACES.md) | 1053 | 105 | 28,719 | 0 | 4,176 | 156 | 2 |
| [strip-chicken](../strip-chicken/PLACES.md) | 529 | 153 | 22,021 | 0 | 4,176 | 288 | 2 |
| [strip-coffee](../strip-coffee/PLACES.md) | 992 | 81 | 17,047 | 0 | 4,824 | 84 | 2 |
| [strip-drive](../strip-drive/PLACES.md) | 632 | 97 | 25,134 | 0 | 360 | 48 | 2 |
| [strip-exxen](../strip-exxen/PLACES.md) | 976 | 78 | 21,065 | 0 | 1,836 | 48 | 2 |
| [strip-quality](../strip-quality/PLACES.md) | 119 | 612 | 41,189 | 0 | 12,440 | 24 | 3 |
| [strip-quinta](../strip-quinta/PLACES.md) | 93 | 777 | 53,577 | 0 | 13,416 | 48 | 3 |
| [strip-stripes](../strip-stripes/PLACES.md) | 1013 | 86 | 20,904 | 0 | 1,836 | 96 | 2 |
| [strip-tapo](../strip-tapo/PLACES.md) | 1965 | 261 | 25,777 | 24 | 36,354 | 48 | 8 |
| [strip-university](../strip-university/PLACES.md) | 56 | 577 | 29,345 | 0 | 7,196 | 48 | 1 |
| Total | | 3,990 | 381,656 | 1,272 | 105,294 | 996 | 39 |

## Mission connections

- **Toll Road.** The bridge has no building footprint. Its two independent named sets belong to building 1965, `strip-tapo`. Use `toll` and `camp`. The truck gap is at (2575.7, −25.51, −424). The deck remains terrain. Removing either set leaves the other standing. The gap, flag and ranks follow the mission axis. The toll cart remains a mission prop.
- **Dine In.** The store opens to the northwest. Its floor is at −32.29. The storefront leaves are 72 and 73, the rear pair 44 and 45, cooler release 174 and 249, strapped cases 224 plus the carried-along seat and table panels 74, 11 and 22 and suspended rack 75. The side entrance allows a second approach. The leaves stand open at the edges of the openings, so removing them does not remove the lintels. The hatch has a 1.6 m opening. The mission registers the ladder. The booth, menu tallies, throne, supper and cooking fixtures are geometry. Decorations and small props fall with their parent panels. They have no separate rigid bodies.
- **Still Water.** The paired landings, boathouse and submerged shelves belong to `lake-landing`. The physical cut in the bed and sky is a pair of narrow irregular surfaces with the same inverted skyline and a low-intensity light. Empty stirrups hang in rows beneath the cut. The fountain grains run in reverse at the central spring. Two boats are stationary at the hotel. The moving boat belongs to the vehicle and mission modules. The review rig uses the installed vehicle renderer and its glass floor, positioning the boat at the fourth vent. It does not play the entire chase.
- **High Water.** The three crib roots are panels 108, 109 and 110 on building 505, `river-center`. Each drops two plates and two floats. For resets or undamaged variants use `span-1`, `span-2`, `span-3` and `ramps`. Call the public city set API on the client and keep the same panel set on the host. The mission controls water drawdown through the terrain API. The mission now references the crib roots directly. The comparison uses a hidden centre span to show the gap. The structural test destroys all three cribs in sequence.

## Lighting and integration

The city compiler discovers the GLBs. The shared stage loader now mounts the district controller in missions 02, 03, 05 and 07. The shot rig mounts it explicitly in walk mode. These installations activate the extra lights, four probe files, clear window surfaces and animated details. The example below mounts only the lake.

```ts
import { city } from '../world/buildings/api.ts';
import { install } from '../../../tools/city/heroes/strip-kit/districts.js';

const district = await install(ctx, city, 'lake-');
```

Forward damage events to `district.events(events)`, checkpoint panel maps to `district.reset(broken)`, and power changes to `district.setPower(on)`. Release resources with `district.dispose()`. The adapter uses the existing light manager, building power state and probe atlas. Candles and firelight survive the grid going down. A broken owner panel extinguishes its fixture. The stage also has its own temporary crack cue and fill lights. The shot rig isolates the environmental contribution. Power bakes use the actual solid exterior and interior triangles, 1.55 m spacing, two bounces and 96 rays at the mission hour. Probe data is static after structural damage.

## Reproduction

Run from the repository root. Pass any desired list of hero slugs to `make.sh`. The regular full city build preserves the surrounding town.

```sh
kit=tools/city/heroes/strip-kit
node "$kit/survey.mjs"
sh "$kit/make.sh" --city
node --experimental-strip-types --test "$kit/detail.test.mjs" "$kit/access.test.mjs"
tools/heavy.sh node --experimental-strip-types "$kit/routes.mjs"
node "$kit/critic.mjs" daylight
tools/geo/.venv/bin/python "$kit/critic-sheets.py" daylight
node "$kit/review.mjs" review strip lake sewell
tools/geo/.venv/bin/python "$kit/sheets.py" review strip lake sewell
node --experimental-strip-types "$kit/cost.mjs"
```

The survey check transforms all 20 local rings back to the stored world coordinates within 2 mm. This tests the coordinate systems. Models simplify minor wall offsets. The route check uses packed city tiles including neighbouring buildings, terrain and both capsule sizes. It samples 10,042 positions in each size, over 39 routes walked in both directions. It also checks the mission's trap IDs, ladder clearance, single-wall stability, named sets, three independent crib failures and triangle budgets. This is a collision test. It does not exercise squad decisions, a full boss fight or a full boat crossing.

## Third pass

The corrected captures are in `refs/shots/strip/critic/daylight`. The parent directory contains the comparisons in `shops.jpg`, `access.jpg`, `context.jpg` and `springs.jpg`, the supplemental interiors in `inside.jpg` and the surveyed lane overlays in `approaches.jpg`. The route uses the review team’s High settings, day 5 at 14:00, clear weather, 1600 × 900 and 60° lens. I05 keeps the recorded 0.65 internal scale. The walk rig mounts the district controller to show mission glass and metal finishes. The camera files also include S01 and S07 as context. Their models are owned by the apartment and stadium teams. B01, B02 and B03 in `water-views.json` are new fixed views. The local frozen scripts under `refs/shots/lake/old` reproduce the previous underwater meshes in the same renderer. The moving wildlife and light patterns vary by frame. The daylight rig pauses the simulation on a walk snapshot. It adds C01 and C02 for the supper table and coffee-shop interior. Those supplementary views do not have original critic frames.

**Glass and steel.** S05 showed the actual opaque rear wall through the clear window opening. The repeated damage came from the default `plaster#e2dace` interior skin, which resolves to PaintedPlaster016. The steel array is generated separately by `made_steel`; the building shader also applies common streak, splash and dirt terms. The strip uses a clean painted interior, a tiled base, shelving and selected openings through the opposite side. Clear panes have a perimeter film, bottom-edge residue, rain streaks and occasional chip fractures that stay on the same owner after other panes break. On High a depth-tested reflection samples the opaque scene. One of every thirteen panes receives a stable crack pattern. A first daylight retake showed the night probe suppressing exterior light at the restaurant. The district now removes each probe outside its bake hours and restores it at the relevant time, including after a checkpoint. Outside the screen, the lighting model supplies its sky mirror. The kitchen has separate brushed skins and hand-oil, abrasion and drip masks at the hoods, splashbacks and drawer fronts.

**Access.** The forecourt outlines and routes follow the NAIP overview and mapped service roads. The taco footprint appears unoccupied in the 2024 aerial. The connecting paving there is inferred. The ground owner added the seven traces to `tools/city/ground/forecourts.json` and uses them in the terrain mask and collision build. That file is now the single source for my approach geometry as well. The mesh builder samples `surfaceAt` and ground elevation before filling any remaining holes. The latest mask already carried pavement at all 54,434 lane samples. Only 266 one-metre edge cells around the lots needed surface infill. Rebuild these stores after changing the ground mask. The helper also resolves the shop and motel aliases registered in `content/names.ts`. The shared sign table takes precedence over previous local spellings.

The access test follows two approaches at each of seven stores, sampling across 3.2 m at 20 cm intervals, with at most 25 cm between stations. It checks the packed infill triangles where the ground surface is unpaved and tests a 1.07 m radius, 1.83 m high envelope at each centre station. This verifies surface coverage and clearance. It does not simulate wheel steering or parked vehicles. A separate ray test checks that mullions, walls and furnishings leave at least one deep view into each unit.

**Water.** Fish now use a tapered continuous body with a dark lateral line, paired fins and forked tail. Turtles have a ribbed shell with radial scutes, a neck, articulated swimming feet, claws and narrow facial stripes. Current-driven leaves are longer and narrower. The sand lips around the boils are uneven, with depth-dependent colour and travelling light. Their local origin still changes between spring stations.

**Remaining visual issues.** The tree in S05 obscures some lettering. The back shelves still repeat and the rightmost cooler wall in I05 has mottled highlights. The triangular grass verge in R09 is between approaches. The lanes follow the curb around it. Sky glare and crossbars obscure part of the boat well in B01. The longer leaves and moving sand cover a finite area around the active vent.

### Third-pass cost

The table counts district companions in one colour pass after distance tests and before frustum culling. The packed models in the first table, the boat, terrain, lighting and post-processing are separate. The kitchen sample is at the poultry rack and includes nearby shop windows. The spring counts include both slits, even when one is behind the camera.

| Location | Low draws | Low triangles | High draws | High triangles |
|---|---:|---:|---:|---:|
| TAPO BELL kitchen | 4 | 5,144 | 4 | 5,144 |
| B01 at the glass | 10 | 54,188 | 10 | 104,480 |
| B02 and B03 submerged, each | 11 | 54,288 | 11 | 104,580 |

A visible storefront adds one draw. All 284 panes together have 568 triangles. The 18 metal skins use 36 triangles in one draw. Their shared 512 × 512 RGBA8 wear map takes 1.33 MiB including mipmaps. The four on/off probe files total 61,376 bytes before the renderer packs the active volumes into its shared atlas.

The sample counts below cover material inputs beyond standard lighting. Glass reads the wear map once and shared noise twice. High adds four scene depth and four opaque colour reads, making 11 samples per fragment. High also requests the renderer’s opaque colour capture if another material has not requested it. Steel uses one mask and one noise read. The spring materials allocate no private textures. Mottled surfaces read noise once, the sand reads it twice and the submerged haze adds one full-screen depth read. The slits have no texture reads.

The performance owner runs assembled timings. The third-pass pictures used a single batch for all 19 views. The two pending exclusive timing runs were cancelled when the project switched to central measurement. Historical measurements below predate this pass.

## Second pass

Run `compare.py` with the project geo Python after all named rounds to assemble the chronology sheets. The six second-pass chronology sheets are in the local `second-pass` folders under `refs/shots/strip`, `refs/shots/lake` and `refs/shots/sewell`. The individual comparison sheets are under `refs/shots/{strip,lake,sewell}/detailN/comparison.jpg`. Each row places a dossier study or a labeled earlier build alongside two game views. The daytime reference collection has no verified restaurant interior, kitchen, motel room or vehicle glass from this exact position. Those rows compare the available materials, proportions and light, or the earlier in-game view. The restaurant used a walk in night rain, the lake used January dawn fog and the river used a storm. Camera positions are in each round’s `views.json`.

| Round | Strip and motel | Lake | River |
|---|---|---|---|
| 1 | Clear views through the storefront, a new line drawing of a ship’s bell and swallows, pendant tables, floor inlay, acoustic grid, griddle, fryers, order slips, sauce packets, drinking fountain, poultry and sacks. | Changed from placeholder hull inspection to the actual vehicle and well. Added current-bent eelgrass, rounded limestone, mottled light and wildlife. The first swim transform was wrong. | Compared pickets and step profiles against the bridge photos. |
| 2 | Updated the visor, rivets, splashback and chain sleeves. Added motel curtains, ice machines and sleeping occupants. New lots were visible but the shared city still had the old car wash. | Corrected animal movement relative to each instance. Added a tile arcade and lake-facing mullions. | Removed duplicate signs and redundant rail geometry. Kept the three collapse triggers. |
| 3 | Replaced c26068 with a two-bay car wash beside the burger store. Added crossed palms, illuminated parking courts, menu boards, bins, headboards and draped gear. | Narrowed the submerged cut, thinned the leaves, added air bubbles and strengthened the shifting light pattern. | Reduced the apparent weight of the pickets and resized the warning plate. |
| 4 | Adjusted the order boards, added looping wash hoses, improved the shrub edges and balanced motel lamp spacing, grille detail and curtains. | Limited spring detail to the nearby submerged area and switched the sand and bubbles to a single active vent. Rechecked the room, well and windows. | Checked the bridge approaches, arch, steps, dam and breach again at eye level. |

The final trim pass removed the buried ends of the bridge rails and replaced solid boxes in the sand-court nets with two-sided strips. The fifth lake view tests a cleaner painted arcade finish, glazed end returns and a closer match to the hotel photograph. The static beds, heating line, pylon heights, coffee service at the mapped doughnut shop, interior circulation, lamp positions and detailed trim are inferred. The theatre was removed. Its remaining fasteners, the location of each boil, the bicycle and ranks of stirrups are visual staging.

### Limits

- The motel occupants are sleeping figures built into the bed panels. They do not wake or join combat. The hens, fish and turtles use procedural movement and have no gameplay AI. Destroying the poultry support removes the birds.
- The inspection tests the real boat and glass at a fixed location. It does not test the full mission, combat, swimming or patrol timing. Underwater dressing is local and can change at the edge of the active area. Dawn glare still reduces contrast through the glass.
- The service fixtures have simple silhouettes and tile repeats. Some vegetation reaches through the arcade or dock. A second rail on the terrain bridge can still make the bridge look dense. The freestanding signs and elevated toll gate account for the strip height warnings against the roof surveys.
- The stage and terrain modules belong to other owners. Their changes are included in whole-scene timings. Geometry alone cannot account for the difference between runs.

### Performance work

Each food unit and gas station has a paved approach, order board, lighted service bin, lane markings, island planting and a sales floor. The compiler batches static trim with its owner. The modelling helper strips buried finish faces. The strip uses a shared glass plane, shared material and one draw per visible storefront. The three animated birds share a single merged mesh. The lake uses five reusable batches for clumps, ledges, pebbles, fish and turtles, plus a single instanced bubble column and a bounded sand draw. Low keeps up to 78 grass clumps, 62 rounded stones, 124 pebbles, ten fish and one turtle in the close view. The lake landing’s static exterior went from 29,256 to 18,895 triangles. The river centre went from 58,884 to 29,314. The more detailed shop interiors cost additional triangles at close range.

## Sources and rights

Geometry and staging were authored for the project. The existing project palette, Blender's built-in font converted to outlines, and the vehicle team's local boat were used. No photo, outside mesh or third-party logo was embedded. The survey data is from the City of San Marcos building inventory, USGS 3DEP and OpenStreetMap contributors. Retain the notices and redistribution qualifications in [the project source register](../../../../data/geo/SOURCES.md), including ODbL for the OpenStreetMap-derived data. Dossier and Street View images stay in the private reference tree.

## Verification

The city compiled after the initial support-loop error was resolved in the shared build. All 15 district entries loaded as heroes. The standalone and packed route checks both passed, including the exact mission 02 and 03 collapse lists, the hatch and the three mission 07 triggers. The focused fixture tests passed. They check break and reset behaviour, shared geometry, the eight spring positions, underwater bounds, draw culling and disposal. The shared type check and 312 project tests passed. All 19 focused access and material tests passed.

## Second-pass measurement

The bench flies the camera through each area for 90 frames per tier in the mission weather. These figures cover render, terrain, buildings and vegetation together. The bench does not load the shot rig's companion, stage cues, actors or combat. GPU times are from the shared M1 Max. Low is a proxy for M2 Air, with a 5 ms GPU and 6 ms main-thread target. High targets 14 ms GPU and 8 ms main thread. Frame timings are not isolated costs of these assets.

| Area | Tier | GPU median / p95 ms | Main median / p95 ms | Draws | Triangles |
|---|---|---:|---:|---:|---:|
| Strip | low | 2.96 / 8.37 | 5.88 / 8.96 | 503 | 367,361 |
| Strip | high | 6.56 / 8.00 | 5.61 / 9.02 | 560 | 1,198,384 |
| Lake | low | 4.09 / 7.81 | 5.40 / 12.19 | 541 | 297,019 |
| Lake | high | 8.54 / 9.94 | 8.22 / 12.68 | 1035 | 1,125,619 |
| Sewell | low | 5.54 / 8.49 | 5.96 / 9.64 | 562 | 549,168 |
| Sewell after trim | low | 5.24 / 8.58 | 5.31 / 8.95 | 559 | 522,137 |
| Sewell | high | 8.47 / 10.39 | 8.37 / 11.63 | 1018 | 1,450,176 |

The first Low GPU medians were 5.95 ms for the strip, 5.14 ms for the lake and 7.07 ms for Sewell. The revised strip and lake meet the Low median limits. Sewell remains 0.24 ms above the GPU target after the final trim. All three Low p95s exceed the proxy targets. High GPU medians meet the target. High main-thread medians are over by 0.22 ms at the lake and 0.37 ms at Sewell, and both exceed the 900-draw target. Measurements span shared changes in the renderer, vegetation and nearby buildings. Do not attribute the change in whole-scene timings exclusively to these assets.

Raw results are in each area's private `bench-detail` directory. The original lake High run hit a stale Vite cache. Its successful, isolated retry is in `lake/bench-high`. The final Sewell Low run is in `sewell/bench-trim`.
