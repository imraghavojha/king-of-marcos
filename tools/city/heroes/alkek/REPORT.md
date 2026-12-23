# Library and bus loop

The three authored heroes replace c27444, c25155 with c23683, and c37669. Each directory has the generator, model, survey, fixture list, KMPB light volume and a PLACES.md with world positions at foot height. The generators share campus.py here. They write glTF directly with Python 3. No third-party geometry, lettering or images were imported. Materials refer to the project's existing palette and its ambientCG CC0 sources. The local dossier pictures and university maps were visual references only.

| Hero | Panels | Near opaque | Glass | Inside | Mid | Far |
|---|---:|---:|---:|---:|---:|---:|
| Alkek | 2,478 | 36,646 | 920 | 113,980 | 34,810 | 96 |
| LBJ Center | 2,165 | 58,336 | 1,560 | 60,398 | 55,505 | 136 |
| LBJ garage | 877 | 29,938 | 160 | 0 | 29,228 | 468 |

Counts are triangles per compiled mesh. The garage decks remain visible from outside. The separate live props add geometry, including up to 5,400 instanced books within 5 m, the scribes and the fixtures. The 99 shelf ranges carry cheap colour groups on their panels. A panel break or collapse replaces a range with a rotating rack and up to 144 scattering volumes. The last nine falls remain. This is a visual effect. Fallen books do not change navigation. The upright ranges are solid.

## Integration

The standard city compiler finds the GLBs. The additional runtime and ground changes need host integration. They are exercised in an isolated copy through the same city loader, WebGPU renderer, input, movement, solo worker and terrain used by the game. No shared source files or shared city index were edited.

1. Call packCampus from pack.mjs with the decoded HeightField and an asset writer before distributing the field. Publish the adjusted height buffer to the client and simulation together. This stages each hero's survey, fixtures and indirect light file under city/buildings/heroes. The original two-metre digital elevation model fills several rooms with the hillside. grade.mjs excavates under the slabs. The transition at the edge of the raster cut still needs landscaping.
2. Call campus from venue.mjs after the renderer and buildings have started. Pass the context, asset store and an object mapping each slug to its actual numeric city building ID. Forward update(dt), events(events) and dispose(). Owners are returned in the supplied order. Each owner's change(power, occupied) controls the grid and the occupation separately. The library starts occupied without power in 12-quiet-floor. Mission signals extinguish the two side lamps and remove the rope. The renderer handles wet surfaces. The garage and center share local wind-driven rain over their approaches. If a global precipitation pass is added, avoid doubling it there.
3. The captures under refs/shots/alkek and refs/shots/lbj use a three-building pack. No other campus buildings, trees, vehicles, crowds or characters were loaded. The only people in the model are the illustrative seated copyists. The sim owns the actual hostile monks. The screenshots do not establish that mission logic, heat, evacuation vehicles or siege AI work end to end.

## Rebuild and verify

Run from the repository root.

```sh
for slug in alkek lbj-center lbj-garage; do
  python3 -B tools/city/heroes/$slug/model.py
done
node --experimental-strip-types tools/city/buildings/hero.ts build alkek lbj-center lbj-garage
node --experimental-strip-types tools/city/heroes/alkek/irradiance.mjs
node --experimental-strip-types tools/city/heroes/alkek/check.mjs
node --experimental-strip-types tools/city/heroes/alkek/test-pack.mjs --native
node tools/city/heroes/alkek/views.mjs
GAME_ROOT="$PWD/refs/shots/alkek/native" GAME_CACHE="$PWD/refs/shots/alkek/native-vite" node tools/bench/shot.mjs --query 'only=render,terrain,buildings&play&mission=walk:-615.64,14.05,-26.66&site=2&tier=low' --size 1280x800 --eval tools/city/heroes/alkek/preview.js --shots refs/shots/alkek/views.json
node tools/city/heroes/alkek/measure.mjs alkek --native
node tools/city/heroes/alkek/measure.mjs lbj --native
```

The bake uses the renderer's bakeProbes with two bounces, 24 directions, 2 m spacing at Alkek and the garage, and 2.2 m at the center. Volumes store electrical bounce. Their probes switch off with the grid. No daytime skylight solution is baked. Daylit transitions and rooms with large windows can be too dark. Some captures predate the 15 cm correction to the east landing. The client enables electrical probes when the camera enters each surveyed footprint so the volume does not black out the sky on the street. This can cause a visible change at thresholds.

All 68 two-way checks passed with the cuts, including every stair flight and vehicle ramp. The test samples World.blocked at 9 cm or less with a soldier radius of 0.33 m and height of 1.74 m, then steers stepMovement both ways. Without the cuts, 55 pass. The tower approach tested clear for 3.9 m width and 12 m height from the east to the garage parapet, with at most 7 mm rise per 25 cm. All three buildings compiled without survey or collapse warnings. Removing each wall separately dropped at most 10, 10 and 18 other panels respectively. The five shared hero tests passed. The repository check failed on unrelated missing mission imports and the type comparison in buildings/style.ts. A separate test run reported 107 passing tests and five online joins rejected as bad-request. The server test process was stopped after it failed to exit.

## Visual review and remaining differences

The comparison sheets under refs/shots/alkek and refs/shots/lbj use approximate camera matches. No surveyed camera transforms or indoor scans are available. I compared the library east face, near steps, breezeway, west plaza, lobby, coffee counter, study tables and computers. For LBJ I used the southeast view, porch, mall, loop side, red hall, bookstore, market, grand ballroom and lounge. The garage has no separate set of four exterior or interior references. Its footprint, decks and aerial were the basis for its shape.

The first review led to a continuous crown, more pronounced glazed bands, column wraps, a moved star wall and wider transom. The second exposed a floating circle, obstructed gallery, weak interior lighting and missing edge routes. I added paving and retaining walls, corrected circulation, changed lighting and filled out the book rows. The third exposed white book instances, a displaced star, weak door framing, and an unlit section of the hall. I corrected the instancing and framing, adjusted the fin and added the suspended ceiling. A later spill review caught book pieces inheriting the small scale of shelf spines. The final run exercises the corrected scale.

The buildings are playable approximations. They do not match photography at close range. The most visible differences are the simplified wall materials, repetitious furniture, dark exterior recesses, hard ground seams, sparse planting and stylized copyists. The library's end recesses, lobby art, 2026 wraps, theatre rake, unfinished sixth floor, Wittliff rooms, emergency stair layouts and lift banks are estimates. Lifts and the revolving hub are static. Flanking doorways are open. Wider stack gaps of about 1.88 m preserve playable lanes. The LBJ overhang, tenant finishes, upper offices, theatre seating, ramps, shelter positions and garage structure are inferred. Hall and auditorium capacity, movable partitions, individual tenant equipment and working elevators are incomplete. Testing covers the listed routes, not every possible path, clearance or mission target.

## Mission marks

At review time the library mission west mark was 0.56 m above its slab. Its rope mark is in midair as expected for a shot target. The center mission desk trigger is over the lower vaulted stair. Its four-metre radius extends to level two. The information counter itself is at (-553.86, 9.56, -1.23). The mission owner should use PLACES.md for actual standing positions. The garage tower route here covers the approach from (-590, 13.60, -63.30) to the parapet only. The separate mission spawn on the far side of the garage has no verified tower path to that approach.

## Performance

The runs used npm run bench on 100 WebGPU frames in the isolated pack. These are total frame times in ms on the shared M1 Max. They include terrain and rendering. The cameras follow the stacks and the storm route across LBJ. Measurements preceded the last localized runoff strips, lamp adjustments and minor landing corrections. Low exceeded the 5 ms GPU proxy budget on both routes. High median met its target, with substantial spikes on both tiers.

| Route | Tier | GPU median / p95 | Main median / p95 | Draws median |
|---|---|---:|---:|---:|
| Library | Low | 7.89 / 19.62 | 3.10 / 15.10 | 148 |
| Library | High | 12.79 / 30.93 | 3.48 / 18.55 | 163 |
| LBJ | Low | 12.48 / 38.19 | 4.00 / 16.82 | 144 |
| LBJ | High | 12.67 / 37.75 | 4.46 / 35.54 | 190 |

Reports are in refs/shots/alkek/bench and refs/shots/lbj/bench-final. The older LBJ benchmark used a development snapshot with a broken shared glass shader. The rerun used the corrected shader.
