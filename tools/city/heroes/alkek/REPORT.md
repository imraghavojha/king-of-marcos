# Library and bus loop

The three authored heroes replace c27444, c25155 with c23683, and c37669. Each directory has the generator, model, survey, fixture list, KMPB light volume and a PLACES.md with world positions at foot height. The generators share campus.py here. They write glTF directly with Python 3. No third-party geometry, lettering or images were imported. Materials refer to the project's existing palette and its ambientCG CC0 sources. The local dossier pictures and university maps were visual references only.

| Hero | Panels | Near opaque | Live panes | Inside | Mid | Far |
|---|---:|---:|---:|---:|---:|---:|
| Alkek | 2,511 | 41,222 | 241 | 66,164 | 31,948 | 96 |
| LBJ Center | 2,178 | 58,466 | 396 | 44,188 | 49,576 | 136 |
| LBJ garage | 877 | 51,616 | 48 | 0 | 40,986 | 468 |

Near, inside, mid and far are static triangle counts. The garage decks remain visible from outside. Actual transparent glazing uses two triangles per live pane and follows the associated window panel when it breaks. The static glass mesh is empty so the shared fake-room shader cannot hide the actual library or shops. Mid triangles are the large-piece prefix of the compiled mesh.

## Integration

The standard city compiler finds the GLBs. Rebuild the city after model changes so the panel IDs in the simulation and fixture data agree. No shared source files or shared city index were edited here. The current shared terrain and World already pass all 68 routes without applying any additional grade correction.

1. The library stage controller in src/client/stage/venues.ts already calls installFixtures for mission 12. It should retain that controller. The power and occupation switches are independent. The two wick signals extinguish the side lamps. The clapper signal removes the rope.
2. For mission 13 the stage host still needs to load mountBusLoop(ctx, index) from ../lbj-center/client.mjs and forward update(dt), events(events), change(power) and dispose(). This is necessary for windows, furniture, lighting, signage, and wind-driven rain on the two approaches. It imports the generated fixtures and resolves the probe assets through Vite. The same setup can be used outside missions. The alternate asset-store entry is campus() in venue.mjs. Use only one controller per venue.
3. The screenshots use an isolated pack with the latest shared renderer at capture time and the same city loader, input, movement, solo worker and terrain. The pack includes these three buildings and the modeled planting. Other campus buildings, general vegetation, vehicles and crowds were excluded. The sim owns the actual hostile monks. The seated copyists are scenery. The tests do not establish end-to-end mission, evacuation vehicle or siege AI behavior.

## Lighting and detail pass

The bright shots are powered interiors at 19.5 h. A propped-open entrance, transparent windows and the eastern glass wall admit actual sunlight. The probe bake uses three bounces and 24 directions, with 2 m sampling in the library and garage and 2.2 m in the center. It groups close fixtures for the indirect calculation and includes diffuse sky. Probes switch off for the candle scene. The room volumes toggle at the footprint to avoid darkening the surrounding pavement. This can cause an abrupt transition. A daylight control image demonstrates an outstanding renderer limitation. Global exposure still meters for the exterior in full sun and leaves much of the interior too dark. This work does not override camera exposure.

The regular luminous panels measure 0.6 by 1.2 m on a 2.56 m grid at 1,250 cd. The Low tier pools direct lights around the viewer. Fixtures farther away retain emissive lenses and baked light. lux.mjs estimates unoccluded horizontal illuminance at 81 points across each work area, 75 cm off the floor. It adds the interpolated KMPB response to the lamp distribution. Values estimate the design and exclude furniture shadow, the runtime light cap and postprocessing. They are not readings of the rendered pixels.

| Place | Estimated median lux |
|---|---:|
| Library lobby | 434 |
| Instruction lab 440 | 484 |
| Reading area | 443 |
| LBJ entrance | 389 |
| Market | 378 |
| Ballroom | 432 |
| Garage | 101 |

The 99 shelf ranges use shared, procedurally drawn rows. The same outlines, binding wear, colours, label stamps, gaps and leans define each distance strip and its extruded near geometry. A break or collapse replaces a range with a rotating rack and up to 144 scattering volumes. The last nine falls remain. The books are cosmetic and the upright ranges are solid. Furniture uses distance-limited instances of shared beveled tables, chairs, screens, chargers, bottles, jackets, carts and bins. Several signs and fixtures remain attached to the venue as a whole, so they can outlive a damaged wall.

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
node tools/city/heroes/alkek/views.mjs r5
GAME_ROOT="$PWD/refs/shots/alkek/native" GAME_CACHE="$PWD/refs/shots/alkek/native-vite" node tools/bench/shot.mjs --query 'only=render,terrain,buildings&play&mission=walk:-615.64,14.05,-26.66&site=2&tier=low' --size 1280x800 --eval tools/city/heroes/alkek/preview.js --shots refs/shots/alkek/views.json
python3 tools/city/heroes/alkek/sheets.py
node tools/city/heroes/alkek/measure.mjs alkek --native
node tools/city/heroes/alkek/measure.mjs lbj --native
```

All 68 two-way checks passed with and without the auxiliary terrain correction. World.blocked samples are at most 9 cm apart with a 0.33 m radius and 1.74 m height. stepMovement runs both ways. A 3.9 m wide and 12 m high tower has room on the last 24 m to the parapet, with at most 7 mm rise per 25 cm. All three buildings compiled without warnings. Removing each wall separately dropped at most 10, 10 and 18 additional panels respectively. Six hero tests passed. Repository typechecking still stops on missing imports for missions 06, 08 and 09 in tests/missions/b-blockout.ts and a type comparison in buildings/style.ts.

## Visual review and remaining differences

Comparison sheets under refs/shots/alkek and refs/shots/lbj use approximate camera matches. The reference-review sheets show all available indoor photographs. A missing-view label marks a room or viewpoint that lacks an equivalent. The garage has no dedicated indoor photographs. Its footprint and aerial constrain the shape. Its ramp, towers, stall details and shelters are estimates. The garage row in each progress sheet compares to the first in-game ramp view. The loop reference establishes the adjacent context only.

| Review | Library | Student center | Garage |
|---|---|---|---|
| 1 | Dense luminous panels still left a dark desk and dirty-looking piers. Reworked the bounce calculation and pale finishes. | The hall needed continuous lighting, actual glazing and softer furniture. | Added a ceiling grid and a budgeted local lamp pool. |
| 2 | Replaced the block spines, carved desk edges and added the lab screens. | Added the suspended ceiling, signage, posters and dark lounge structure. | Added pipework, color-coded piers, protection stripes and deck markings. |
| 3 | The blank sign and geometric horses led to a backlit mural, lettering, board and plants. | Restored the bookstore header, hall door row and illuminated menu. | Detailed the shelter glazing, printed stop signs and stair rails. |
| 4 | Fixed two superimposed desk names, a carpet overlay on the plaza and notice board alignment. | Removed duplicated fascia lettering, corrected LED alignment and excluded roof plates from the lamp grid. | Added hanging ramp directions and kept the deck edge visible in the overlook shot. |

The final review also prompted upholstered seating in both teaching theaters, extra light on the amphitheater and a setback for ceiling lenses beside the library facade. The private capture folders retain earlier, darker shots for comparison. Use comparison-exteriors.jpg, comparison-interiors.jpg, comparison-other-rooms.jpg and garage-review.jpg for the latest review.

The buildings are playable approximations. They do not match photography at close range. The most visible differences are the simplified wall materials, repetitious furniture, dark exterior recesses, hard ground seams, sparse planting and stylized copyists. The library production, recording, nursing and immersion rooms, some meeting-room configurations and upper office fit-outs have no matching views. The library's end recesses, lobby art, 2026 wraps, theatre rake, unfinished sixth floor, Wittliff rooms, emergency stair layouts and lift banks are estimates. Lifts and the revolving hub are static. Flanking doorways are open. Wider stack gaps of about 1.88 m preserve playable lanes. The LBJ overhang, tenant finishes, upper offices, theatre seating, ramps, shelter positions and garage structure are inferred. Hall and auditorium capacity, movable partitions, individual tenant equipment and working elevators are incomplete. Testing covers the listed routes, not every possible path, clearance or mission target.

## Mission marks

At review time the library mission west mark was 0.56 m above its slab. Its rope mark is in midair as expected for a shot target. The information counter itself is at (-553.86, 9.56, -1.23). The mission owner should use PLACES.md for actual standing positions. The garage tower route here covers the approach from (-590, 13.60, -63.30) to the parapet only. The separate mission spawn on the far side of the garage has no verified tower path to that approach.

## Performance

The second-pass npm run bench runs used 100 WebGPU frames in the isolated pack. Numbers are milliseconds for terrain, rendering and the three modeled buildings on the shared M1 Max. Both Low medians were below the 5 ms GPU proxy budget. Both Low 95th percentiles exceeded it. These are not full-campaign or M2 Air measurements. The benchmark snapshot predates the final trim, paving, hall lights and upholstered theatre seats. It does not measure a full auditorium in view.

| Route | Tier | GPU median / p95 | Main median / p95 | Draws median |
|---|---|---:|---:|---:|
| Library | Low | 4.03 / 7.73 | 3.52 / 3.90 | 159 |
| Library | High | 9.44 / 10.76 | 4.36 / 4.89 | 179 |
| LBJ | Low | 3.68 / 7.34 | 2.79 / 3.98 | 148 |
| LBJ | High | 9.50 / 12.64 | 5.02 / 5.79 | 202 |

Current second-pass reports are in refs/shots/alkek/bench-final and refs/shots/lbj/bench-final.
