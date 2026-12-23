# Stadium, Strahan and Jowers

The three PLACES files list world coordinates and exact mesh counts. Stadium uses c27333 and c27669, Strahan c38384, Jowers c64496. The detached stadium pavilion keeps its own city footprint. Local coordinates are X across the field, Y vertical, Z towards the south end. The source footprint arrays retain the hero compiler's Blender convention.

## Build and check

Run from the project root. The generators use the project's glTF Transform package and emit the same panel extras as the Blender workflow. No additional models or external assets are needed.

```sh
for venue in stadium strahan jowers
do
  node tools/city/heroes/$venue/model.mjs
done
node --experimental-strip-types tools/city/buildings/hero.ts build stadium strahan jowers
node --experimental-strip-types tools/city/heroes/stadium/bake.mjs stadium strahan jowers
node --experimental-strip-types tools/city/heroes/stadium/verify.mjs
node --experimental-strip-types tools/city/heroes/stadium/routes.mjs
node --test tools/city/heroes/stadium/runtime.test.mjs
node tools/city/heroes/stadium/lux.mjs
```

Run the city compiler after the hero build to refresh shared tile panel IDs. The standalone hero command only refreshes the per-hero mesh and panel files.

```sh
node tools/city/heroes/stadium/shots.mjs stadium round5
node tools/city/heroes/stadium/shots.mjs stadium poster3 high
node tools/city/heroes/stadium/shots.mjs strahan round5
node tools/city/heroes/stadium/shots.mjs strahan finish
node tools/city/heroes/stadium/shots.mjs stadium finish
node tools/city/heroes/stadium/compare.mjs compare-v2
node tools/city/heroes/stadium/bench.mjs stadium
node tools/city/heroes/stadium/bench.mjs strahan
```

The screenshot launcher uses the shared muted shot tool and the walk mission. It installs the selected standalone panel files in prediction, stops the original solo worker for the isolated check and moves the player with scripted input. The remaining pictures use fixed cameras for comparison. The launcher uses the shared city renderer when present and can review just the compiled meshes during a city rebuild. The benchmark temporarily wraps the game entry under the ignored shots directory and runs the ordinary bench flythrough.

## Stage integration

The stage adapter in src/client/stage/venues.ts loads `mountVenue(ctx, slug, buildingId, setEnabled)` from client.mjs. Use stadium for 04-new-year or strahan for 06-home-court. Strahan mounts the adjacent Jowers link automatically. Forward mission events, call update with seconds and dispose on unload. Keep the shared material light share in step via city.light. Ten probe binaries are imported as Vite assets.

* Stage drives the power relay, preheats the lamps and forwards stadium/dark, stadium/relay, stadium/floodlights, stadium/colour, stadium/countdown, stadium/salvo and stadium/encore. There are four physical banks. The first four mission bank cues also switch on their lenses. The remaining two legacy cues can advance the encounter without additional lamps. The standalone controller staggers power by 0.84 seconds per bank. It also supplies the two video boards, the haze around the lamps, smoke and the aerial shells. Keep the stage plunger, rack flash and encounter actors.
* Both venues expose score(home, away, clock, title) and power(on). The arena controller accepts strahan/dark and strahan/power. Pane instances and the scoreboards follow panel damage. The GLB contains mullions and breakable window panels. Their translucent surfaces are instanced by the controller to show real interiors. An absent controller therefore leaves open glazing.
* The compiler reads named sets directly from GLB extras. Use city.hideSet or city.showSet for stadium/tournament and strahan/prison, and mirror the panel selection on the authoritative host. For strahan/bleachers the raised, folded front remains behind the extended seats. Hide that set for the retracted configuration and restore it to extend. The state changes discretely. It has no folding animation. Leave aisles clear and change this at a checkpoint before actors enter a bank. The current campaign defaults to extended. Always read the current city index, since panel numbers may change when the geometry changes.
* `selectSet` is a standalone preview helper for the tournament and prison suffixes. To build a GLB without the temporary set, pass --clean to that generator. Either method keeps permanent panel numbers stable.

## Lighting and comparisons

The bake uses the renderer's KMPB writer with 24 directions per probe and three diffuse bounces. Glazing passes sky light. Stadium probes use a Dec 31 night sky and are released in daylight to prevent the night bake from darkening the outside. Strahan and Jowers use a Jan 2 overcast sky. A blackout substitutes empty probe values so outdoor light does not flood the bowl. One diffuser represents a 600 by 1200 mm source of about 4000 lumens. Adjacent pairs share their direct light. The fixture grid fades out of the direct-light list at distance. Run lux.mjs for estimated minimum, median and maximum horizontal lux on a five-by-five grid 85 cm above each floor. Estimates include the nearest baked sample and current luminaire falloff. These are approximations, especially at doorways, since local lights do not cast shadows.

The final reference sheets are compare-v2.jpg in each ignored shots directory. The intermediate pairs are round1-compare.jpg through round5-compare.jpg. The arena sheets include late-afternoon overcast shots around 17 solar hours. The street captures provide general context only. Round 1 identified dark suites, blank glazing and underlit timber. Round 2 tested transparent glass, denser seating, the field inlay and new cove lights. Round 3 included a night exposure test of Strahan and brought back the masonry and court detail. Round 4 checked the arena in late afternoon, the folded seats, the lobby and the club furniture. The follow-up view includes thicker three-dimensional welcome letters, additional suite tables, display cases and the revised ceilings. The field emblem is an original symmetrical lynx, with no traced artwork.

The poster3 captures use the campaign's 396 seating positions, spectating pose and real Army renderer in a staged walk view. Wetness and timing are set for that still. During live play the audience can already have fled by midnight. This picture deliberately combines the audience with the later firework cue. The court finish uses a clear-coat layer with projected light reflections and the existing renderer's reflections where supported.

## Reference review and limits

* Stadium geometry follows the existing rotated survey and orthophoto. The playing rectangle measures 109.728 by 48.768 metres. The north arcade and rakers, west ribbons and south terrace were compared with wf-2, ufcu-11 and the field panorama. The terrace, suite, entry and weight room use the patio, wf-11, entry and weight room photographs. Corrections included the north loggia above the stands, kick walls and seat rails, returns, video board supports, terrace columns and the length of the tunnel under the east bank.
* Strahan follows the expanded perimeter with a round element and a diagonal wing. The east entrance and forecourt use ref-1. The west, north and south views have only the aerial and limited street context. The lobby, bowl and changing rooms use ref-2, ref-0, the tour views and ref-10. Corrections closed roof gaps, moved the entry and star into the surveyed recess, added the cove, closed returns and extended the walk over the sharp terrain depression. Jowers follows the mapped exterior, with inferred wall and high gym details.
* No verified interior plans were available. The tunnel, electrical cabinet, loading access, room adjacency, press stairs, accessible circulation and service connection are gameplay layouts. Exact row counts, roof equipment, lettering, exterior materials and the new south wing depth remain approximations. Jowers has a through passage and an exterior shell. Street captures do not establish four matching elevations of either venue. The comparisons use the closest recoverable viewpoints.
* Seats share sloped collision panels per section. Individual backs, decorative bars and small props are attached geometry and disappear with their parent. Fan sections have trapezoidal collision outlines. The timber cells, guard platforms, lists and fireworks crates have separate damage panels. Vehicle checks are clearance sweeps using the game's World, without vehicle suspension or horse animation. No encounter or multiplayer playthrough is implied.
* The shot directories under refs are local review evidence. The campus photos were viewed only. Geometry, lettering and the field emblem are procedural. Surface layers use the existing game palette. No photograph, sponsor asset, font file or third-party model was imported. Map provenance remains in data/geo/SOURCES.md.

## Measurements

The final standalone routes file exercises 42 stadium routes, 16 arena routes and the Jowers passage. It samples at most every 11 cm with radii 0.31 and 0.33 m for people, 0.68 m for the horse and 1.23 m for the pickup. All 59 pass. Removing one wall at a time caused at most 10 secondary failures at the stadium, 36 at Strahan and none at Jowers. Ground-storey removal passes the compiler checks.

WebGPU, 72 measured frames after warmup. These are whole-scene medians in milliseconds with render, terrain, buildings and the venue controller. The full army and effects-heavy poster pose are outside this timing run. The final small furniture and trim changes postdate the Low captures. The shared bench and renderer changed during development. These costs cannot be compared directly to old timing reports.

| Scene | Tier | GPU | Main | Draws |
|---|---|---:|---:|---:|
| New Year | Low | 4.94 | 4.83 | 243 |
| New Year | High | 7.58 | 7.20 | 283 |
| Home Court | Low | 5.63 | 5.23 | 234 |
| Home Court | High | 11.85 | 10.11 | 257 |

The arena exceeded the Low GPU target of 5 ms and the High main-thread target of 8 ms. Stadium medians met both targets but spikes remain. See venue-bench/report.json in each shots directory. Some exterior approaches have incomplete surroundings, the metal and concrete still look too clean and flat, and artificial lighting can look dim against the outdoor exposure in daytime. The measured suite, weight room and hospitality medians are approximately 507, 456 and 385 lux. The arena locker estimate is higher at 1013 lux under the overcast bake. The exact unpublished room plans and the rear of the End Zone Complex remain unconfirmed.
