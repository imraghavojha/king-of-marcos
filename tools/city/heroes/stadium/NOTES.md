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
```

Run the city compiler after the hero build to refresh shared tile panel IDs. The standalone hero command only refreshes the per-hero mesh and panel files.

```sh
node tools/city/heroes/stadium/shots.mjs stadium set
node tools/city/heroes/stadium/shots.mjs stadium night
node tools/city/heroes/stadium/shots.mjs strahan set
node tools/city/heroes/stadium/shots.mjs strahan final
node tools/city/heroes/stadium/bench.mjs stadium
node tools/city/heroes/stadium/bench.mjs strahan
```

The screenshot launcher uses the shared muted shot tool and the walk mission. It installs the selected standalone panel files in prediction, stops the original solo worker for the isolated check and moves the player with scripted input. The remaining pictures use fixed cameras for comparison. The launcher uses the shared city renderer when present and can review just the compiled meshes during a city rebuild. The benchmark temporarily wraps the game entry under the ignored shots directory and runs the ordinary bench flythrough.

## Runtime connection

Import `mountVenue` from `client.mjs` in the building owner. On loading a hero call `await mountVenue(ctx, slug, buildingId, setEnabled)`, forward the returned controller's `events(events)` and `update(dt)`, then call `dispose()` on unloading. The function returns null for unrelated buildings. Keep the building material light share in step with house power via the building module's `light(id, share)`. The renderer, campaign and asset pack entry points live outside these three folders. They must connect this controller for effects to run outside the review. Include the volume assets in the offline pack.

The stadium listens for the mission phases stadium/dark, stadium/relay, stadium/floodlights, stadium/colour, stadium/countdown, stadium/salvo and stadium/encore. It restores six banks sequentially, runs the red pass and changes the two displays. The arena has a four-sided display and accepts strahan/dark and strahan/power. Both expose `score(home, away, clock, title)` and `power(on)`. The panel mask gates displays and floodlights. House lights and the baked indirect light follow room power as a group. The bake traces 36 equal-solid-angle directions per sample against permanent geometry, including visibility to the local sources. Temporary set pieces are excluded.

The shipped GLBs here include the tournament and prison. For an ordinary game use `selectSet(data, building, meshes, false)` from `runtime.mjs` on the host and client before creating World and the mesh buffers. Data is the corresponding venue.json. Passing true preserves the whole set. Use a null mesh argument on the host. Clean mid-distance geometry reuses the clipped near geometry because the simplified mesh has no panel ranges. Alternatively pass `--clean` to a model generator and rebuild. Both sets occupy a contiguous suffix of the panel list. The clean build preserves all permanent panel IDs. Court seats show the retractable units deployed, with no folding animation.

## Reference review and limits

* Stadium geometry follows the existing rotated survey and orthophoto. The playing rectangle measures 109.728 by 48.768 metres. The north arcade and rakers, west ribbons and south terrace were compared with wf-2, ufcu-11 and the field panorama. The terrace, suite, entry and weight room use the patio, wf-11, entry and weight room photographs. Corrections included the north loggia above the stands, kick walls and seat rails, returns, video board supports, terrace columns and the length of the tunnel under the east bank.
* Strahan follows the expanded perimeter with a round element and a diagonal wing. The east entrance and forecourt use ref-1. The west, north and south views have only the aerial and limited street context. The lobby, bowl and changing rooms use ref-2, ref-0, the tour views and ref-10. Corrections closed roof gaps, moved the entry and star into the surveyed recess, added the cove, closed returns and extended the walk over the sharp terrain depression. Jowers follows the mapped exterior, with inferred wall and high gym details.
* No verified interior plans were available. The tunnel, electrical cabinet, loading access, room adjacency, press stairs, accessible circulation and service connection are gameplay layouts. Exact row counts, roof equipment, lettering, exterior materials and the new south wing depth remain approximations. Jowers has a through passage and an exterior shell. Street captures do not establish four matching elevations of either venue. The comparisons use the closest recoverable viewpoints.
* Seats share sloped collision panels per section. Individual backs, decorative bars and small props are attached geometry and disappear with their parent. Fan sections have trapezoidal collision outlines. The timber cells, guard platforms, lists and fireworks crates have separate damage panels. Vehicle checks are clearance sweeps using the game's World, without vehicle suspension or horse animation. No encounter or multiplayer playthrough is implied.
* The shot directories under refs are local review evidence. The campus photos were viewed only. Geometry, lettering and the field emblem are procedural. Surface layers use the existing game palette. No photograph, sponsor asset, font file or third-party model was imported. Map provenance remains in data/geo/SOURCES.md.

## Measurements

The final standalone routes file exercises 42 stadium routes, 16 arena routes and the Jowers passage. It samples at most every 11 cm with radii 0.31 and 0.33 m for people, 0.68 m for the horse and 1.23 m for the pickup. All 59 pass. Removing one wall at a time caused at most 10 secondary failures at the stadium, 36 at Strahan and none at Jowers. Ground-storey removal passes the compiler checks.

WebGPU, 72 measured frames after warmup, complete render/terrain/buildings scene in the shared checkout. Medians in milliseconds. These are development snapshots. Renderer and city assets were changing, and the last east gallery and court lighting adjustments postdate some captures. They are whole-frame costs and cannot isolate the venues.

| Scene | Tier | GPU | Main | Draws |
|---|---|---:|---:|---:|
| New Year | Low | 12.52 | 4.49 | 237 |
| New Year | High | 29.38 | 4.96 | 272 |
| Home Court | Low | 14.25 | 4.68 | 238 |
| Home Court | High | 15.74 | 4.79 | 253 |

GPU time exceeds the 5 ms Low and 14 ms High targets on this checkout. The Low arena result comes from the clean rerun in benchlow. Discard the earlier Low sample in the two-tier arena report because the game entry changed during testing. Current screenshots are in the final, prison and night series. Early development shots and comparisons include the darker first lighting pass. The press glazing reads too dark, the arena exposure changes sharply between lobby and outside, and adjoining terrain and landscape detail are unfinished.

## Stage integration, second pass

Stage owns the calls to mountVenue and the city API. Register stadium for 04-new-year and strahan plus jowers for 06-home-court. The named sets are stadium/tournament and strahan/prison. Call city.hideSet when absent and city.showSet when present. Use the matching set list in authoritative simulation as well. Strahan's lower units are named bleachers and can be hidden for a retracted bank. Its folded backing stays in place in both states. The public mountVenue(ctx,slug,buildingId,setEnabled) signature is stable. The controller consumes the mission event array without a translation layer. Forward dt in seconds, including during power-up and the midnight salvo. No outside lighting or firework implementation is needed for this venue. Use city.light to switch light-emitting material surfaces as well. The first argument can be a slug. Rebuild the city index after changes to hero panels.
