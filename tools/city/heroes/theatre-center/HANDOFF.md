# Campus buildings and mission cues

The city compiler discovers 19 model folders. The Theatre Center also supplies the PAC footprint. Chautauqua and Gaillardia share their survey outline. Each site has a PLACES.md with world coordinates and a site.json with the same marks, test paths and cameras. See [the panel and triangle counts](COUNTS.md).

## Where these hooks belong

The city build supplies meshes, collision and breakable panels. The stage host in src/client/stage/venues.ts already mounts the Theatre Center on day 8 and Kellam on day 9. The mission owner still needs to issue the cues below. The three residence sets can be loaded on approach on day 14. They are exercised through the fixture here. Use the city's numeric ID for the source in hero.json, never the temporary ID in the screenshot fixture. Screen tests use the live game’s buildings module, level World and controls through walk.js.

Import install from show.mjs in the client stage. Once the buildings module has initialized, await install(ctx, slug, buildings). The result implements ClientModule. Forward update(dt), events(events), reset(broken) and call dispose() on unload. Start the set for theatre-center, jc-kellam, dorm-jackson, dorm-tower or dorm-san-jacinto when entering its area. The probes and light lists are bundled by Vite. The fly meshes come from the installed hero mesh. Set occupied(false) to remove standards, power(false) to cut lights and baked light, and reverse those calls on restoration. The existing engine can shade at most four probe volumes at once.

The current host supplies a copy of the initial context with level set to null to keep prediction separate. In that mode use **campus.tick(dt, f.s)** so the stage gets the live soldier and player positions for footlight shadows. Passing the current context directly also works. The latest optional argument is typed in show.d.mts. The furnishings and room lights are built into the scene or the loaded set. The occupation flag controls standards. Use a separate set instance per building. Call dispose when leaving its mission.

### Command Performance

- From the west shore follow West bridge through the double doors. Cross the lobby toward the wings. The stage has ramps on either side and two exits to the scene dock. An upper walk connects the booth, side catwalks and ring.
- The stage top is at world Y −33.67. World.collapse(fx, id, [487]) or [507] opens a 2 m square trap with a 1.62 m fall. The corresponding fly cues remove bars 524, 526 and 528. The support graph drops flats 525, 527 and 529. The fly array records impact points. Forward the resulting sim events so the painted panels descend. The lowered artwork is visual. Missions own damage and enemy reactions.
- The circular inset spins at 0.19 rad/s. Call revolve(0) to stop or use a signed angular speed. Spotlights sweep the set when powered. The inset is visual and does not impart velocity to actors.

- Wing drops, painted strokes and timber braces are part of the breakable panels. Wardrobe mirrors use one horizontally reversed in-game capture of the opposite costume rail, saved as vanity.jpg. It is static. Audience placement belongs to the mission. All 90 chairs are empty by default. The beam is translucent geometry. Footlights project approximate shadows onto the stage deck for up to 32 actors in view.
- The west ticket entrance, shop, two dressing rooms, studio, prompt corner and lighting booth are dressed. The lobby posters, fly weights, costume rails, makeup, scripts, gaff tape, dressing-room layout and studio infrastructure are interpretive. Mirror capture can be regenerated from the mirror view of the game using the fixture below.

### Top Down

Send mission phase `kellam/warn/0` through `kellam/warn/6` or call `campus.warn(step)` about 1.5 seconds before the corresponding strike. These are alternatives. Dust is a visual advance cue at both stair landings and does not trigger collapse. The subsequent real wall and window break events trigger the debris, water and electrical effects automatically. A saved game restores damage without replaying those bursts. No mission timetable is assumed.

Use applyStage(world, fx, id, site, step) from ../jc-kellam/lean.mjs with site from ../jc-kellam/site.json. Trigger on the authority in order. The matching client listens for the complete set of lost panels and leans the remaining upper shell. The staged deformation moves rigid collider centres and shears the near mesh. Core ranges stay fixed. The last step is for after evacuation.

| Step | Loss | Panels removed including cascades | Standing |
|---|---|---:|---:|
| 0 | Pond corner | 49 | 1,793 |
| 1 | Hill corner | 54 | 1,739 |
| 2 | Crown | 142 | 1,597 |
| 3 | Levels ten and nine | 217 | 1,380 |
| 4 | Levels eight and seven | 246 | 1,134 |
| 5 | Level six | 131 | 1,003 |
| 6 | Evacuated base and cores | 1,003 | 0 |

[collapse.json](../jc-kellam/collapse.json) records each cue’s local panel IDs and the exact list that fell on an otherwise undamaged building. Earlier damage can change cascades. The two exposed shafts are deliberately conspicuous late in the descent. Keep those shafts available until evacuation. The hill bridge is at level three.

## Build and test

Run at the repository root. The authors use glTF Transform with hero_kit axes. Python 3 with fontTools traces the existing OFL typefaces. Ground data must be built first. The secondary halls are generated together by dorm-kit/exteriors.mjs.

```sh
here=tools/city/heroes/theatre-center
for slug in theatre-center jc-kellam dorm-tower dorm-jackson dorm-san-jacinto; do
  tools/heavy.sh node --experimental-strip-types tools/city/heroes/$slug/model.mjs
done
tools/heavy.sh node --experimental-strip-types tools/city/heroes/dorm-kit/exteriors.mjs
tools/heavy.sh node --experimental-strip-types tools/city/buildings/hero.ts build theatre-center jc-kellam dorm-tower dorm-jackson dorm-san-jacinto dorm-alamito dorm-bexar dorm-brogdon dorm-butler dorm-castro dorm-chautauqua dorm-cibolo dorm-college-inn dorm-lantana dorm-laurel dorm-mesquite dorm-retama dorm-san-marcos dorm-sterry
tools/heavy.sh node --experimental-strip-types "$here/bake.mjs" theatre-center jc-kellam dorm-tower dorm-jackson dorm-san-jacinto
tools/heavy.sh node --experimental-strip-types "$here/check.mjs" theatre-center jc-kellam dorm-tower dorm-jackson dorm-san-jacinto
tools/heavy.sh node --experimental-strip-types "$here/audit.mjs"
tools/heavy.sh node --experimental-strip-types "$here/fixture.mjs" theatre theatre-center jc-kellam dorm-tower dorm-jackson dorm-san-jacinto
node "$here/capture.mjs" theatre repeat theatre-center
```

The fixture creates a private Vite root under refs/shots. It packs the real compiled panels and looks into private tiles and links the terrain and mesh assets. This avoids replacing the active city during parallel development. Rebuild the full city before release. The shared index may predate the latest models.

## Evidence and limits

The physical route sweep uses the packed panels and terrain, a 0.33 m soldier radius and the live player stepper. It checks 59 routes, including both gallery connections, both approaches to the booth and the two dressing rooms. Both stairs run from the roof to ground again after each nonfinal collapse. All 117 marked foot positions in those five places are checked for clear headroom and floor height. The audit also tests removal of every single wall in isolation and checks triangle caps, probe headers, stair angles and door widths.

- Theatre comparisons used the west gate photograph, both west-bridge panorama angles, the northwest shore and the PAC street view. The two production photos do not confirm the venue. Changes included doorway alignment, repeated arch plates, clearing the terrain rail conflict, stage and dressing-room access, and warm footlights. The trees and spray remain stylized, and the terrain island shows below the terrace.
- Kellam comparisons used the current entrance, pond, bridge and campus-sign sightlines plus the 2024 lobby, banquet, boardroom, viewing room and restroom. Historical interiors were excluded. Changes included arch reveals, one-sided glass, ceiling lights, the curve and screen, chairs and the hill landing. The actual level plans and stair locations remain unverified. The hill and parking approaches need surrounding scenery.
- Tower, Jackson and San Jacinto use the housing photographs, published room sizes, plans and street views. The real photographs do not cover four independent exterior angles per hall. Camera checks include inferred views. Furniture arrangements and belongings are original. Some furnishings are visual props only. San Jacinto uses simplified inset windows and an inferred court. Other halls are exterior studies with estimated entrances. The secondary halls received one approach view per pass.
- The two compiler height warnings are expected. The PAC roof reaches 29.55 m above the theatre origin. The theatre itself reaches 23.07 m. Castro uses seven levels and a 25.6 m parapet estimate, above its 22.55 m survey guess.
- Generated models contain no reference photographs. Typefaces are Bebas Neue Regular and Old Standard Bold, SIL Open Font License, from the repository’s square-fonts folder. Brick, stone, tile, fabric and timber use the existing city palette. External comparisons remain outside game assets.

## Low and High timings

The benchmark ran 90-frame flights with render, terrain and buildings on a shared M1 Max. Values are whole-scene milliseconds, with median GPU / main thread. The benchmark changed during the runs. The dorm run uses the newer pass aggregation. The benchmark excludes the optional stage module. These timings cover the test fixture and its terrain, with no campaign actors.

| Flight | Low | High | Low GPU p95 | High GPU p95 |
|---|---:|---:|---:|---:|
| Theatre west bridge | 3.71 / 3.27 | 10.33 / 5.33 | 64.60 | 63.85 |
| Kellam entry | 6.45 / 3.56 | 9.73 / 3.52 | 79.09 | 47.37 |
| Tower lobby | 2.60 / 2.14 | 6.78 / 4.05 | 3.96 | 10.51 |

Kellam exceeded the Low GPU target of 5 ms. Earlier runs had large frame spikes. Reports live under refs/shots/{theatre,jck,dorms}/bench. These are historical first-pass figures. Use the second-pass results below for the revised venue.

## Second pass

Every comparison sheet uses a reference at left and an in-game view at right. Look in refs/shots/theatre/pass2/r1 through r7, refs/shots/jck/pass2/r1 through r5, and refs/shots/dorms/pass2/r1 through r5. The full-size sheets end in -compare.jpg. The booth, lobby, viewing angles, office, pin rail, shop, studio, vanity and residence corridors have no confirmed empty-room photos at those exact angles. The production photos, corresponding hall or comparable theatre rooms stand in as layout and materials references. The halls use actual room data, including single bedrooms in the San Jacinto suites. The clothing, folded clothes, wall decorations, books and open bags change with occupancy and room index.

1. First comparison added the shop bench stock, rigging, costume rails, cubicles and personal items. The empty racks, dark office aisles and gaps at the stair turns still read poorly.
2. The second comparison introduced reflected costumes, seated soldiers and the first ceiling grid. The flight ends gained 4 cm of bearing to avoid rounding gaps. Blank corridor walls gained laundry carts and noticeboards.
3. The third comparison adjusted curtain and pin-rail spacing, moved the booth view, introduced paint flecks and varied seat finishes, and corrected the floor and window details in residence rooms. The screens, lobby curve, table frames and carpet pattern were revised.
4. The fourth comparison corrected the mirror face winding, moved the studio view clear of its curtain, improved the window-blind profiles and chair backs, and refined wardrobe and lounge detail. Follow-up captures checked mirror brightness, overlapping lights, the theatre audience and far ends of corridors.

The bake uses three bounces and the scene lamps, with diffuse sky through openings. The work-plane check is `node tools/city/heroes/theatre-center/lux.mjs`. It sums the lamp model and nearest baked probe at 0.76 m using a 0.43 m sampling grid. It estimates installed light. It excludes direct sun, camera-dependent light selection and occlusion by small props. The 0.6 by 1.2 m fixtures are spaced about 2.9 m apart, nominally 1,250 cd with circuit trim. Estimated median lux were 403 for a Kellam office, 412 in the lobby, 357 in the banquet room, 404 at Tower, 413 at Jackson and 392 at San Jacinto. The real campus light levels are unknown.

The stage set culls distant and demolished lights before the renderer bins them. The foreground limit is 16 stationary lights or 6 plus two tracking spots in the theatre. Other lamps still contribute to the bake. Kellam reuses the renderer's city texture arrays, a compacted interior index buffer, and the same particle geometry across strikes. Covered interiors more than two levels away are omitted. The exposed stairs remain visible. The near shell measures 50,172 triangles and 630 glass triangles. The 113,131 interior triangles are the full model before visibility cuts. The temporary dust, paper, tiles, spray and sparks are cosmetic.

### Measured cost

The revised benchmark mounted the set before warm-up, on WebGPU with 120 measured frames. The fixed office view and the moving entry flight include terrain, buildings and the stage companion. No army, player rendering, vehicles or other unrelated city buildings were included. See refs/shots/jck/profile2/entry/report.json and refs/shots/jck/profile2/office/report.json.

| View | GPU median / p95 ms | Main thread median / p95 ms |
|---|---:|---:|
| Entry Low | 3.82 / 6.12 | 3.38 / 3.92 |
| Entry High | 7.39 / 12.69 | 5.31 / 6.11 |
| Office Low | 3.92 / 5.14 | 3.68 / 4.31 |

The Low median meets the 5 ms target. Both Low p95 times exceed 5 ms. The timing harness changed between passes, so the difference from 6.45 ms cannot be attributed solely to the models.

Two additional tests in ../jc-kellam/effects.test.mjs exercised recovery from a broken panel, reused buffers and the visual-only warning and breach path. The largest visible intact set along the test descent had 53,537 interior triangles of 113,131. Run these tests with node --experimental-strip-types --test tools/city/heroes/jc-kellam/effects.test.mjs after the hero build.

The 14 focused building tests, all 59 paths, all 117 foot marks, the two traps and three fly releases passed. The full check passed typechecking and 178 of 179 tests on two runs. The download resumption assertion in tests/net/install.test.ts failed on both. No shared test or engine files were changed here.

### Visual sources

The existing campus dossiers remain the source for campus-specific features. Additional photographs were used for comparison only, with no rights assumed for redistribution. They remain under the ignored refs tree. No photo data went into the shipped models. The one mirror texture is an original game capture.

- [University of Lethbridge dressing room](https://www.ulethbridge.ca/fine-arts/space/university-theatre)
- [Southeast Missouri State performance labs](https://semo.edu/colleges-departments/arts-media/music/performance-labs)
- [University of Oregon scene shop at Hult Center](https://hultcenter.org/blog/university-theatre-survives-during-covid-19-pandemic-dorothee-ostmeier-head-of-uo-theatre-arts-department/)
- [Wells Theatre pin rail and sandbags](https://theatresafetyblog.blogspot.com/2010/12/hemp-house-rigging-old-fashioned-way.html)
- [Velvet curtain study](https://www.pinterest.com/pin/empty-stage-with-red-curtains-and-lights--4855512093049874/)
- [University of Calgary office reference](https://www.haworth.com/ap/zh-cn/spaces/%E5%AE%A2%E6%88%B7%E7%A9%BA%E9%97%B4/universtity-of-calgary.html)
- [Penn State theatre booth](https://arts.psu.edu/degrees/theatre-minor/)
- [University of Massachusetts Fine Arts Center](https://www.creativeground.org/profile/university-massachusetts-fine-arts-center)
- [Pace Hall corridor](https://uwf.edu/academic-engagement-and-student-affairs/departments/housing-and-residence-life/living-options/pace-hall/)

## Mainstage seats

The house is empty until mission 8 supplies the soldiers. A is closest to the stage, E is at the back. All face yaw 0.145 radians. Each coordinate is a world-space foot mark on the riser under the seat centre. For 60 soldiers with a central aisle, fill seats 2 to 7 and 12 to 17 in each row. See [seats.json](seats.json) for the full list. Use one spawn per occupied seat with pose `sit`, passive and fixed both true, a common group and the listed yaw. Use the group action with pose `join` to release them.

| Seat | X | Y | Z |
|---|---:|---:|---:|
| A1 | 141.641 | -33.67 | 266.936 |
| A2 | 142.344 | -33.67 | 266.834 |
| A3 | 143.047 | -33.67 | 266.731 |
| A4 | 143.749 | -33.67 | 266.629 |
| A5 | 144.452 | -33.67 | 266.526 |
| A6 | 145.154 | -33.67 | 266.423 |
| A7 | 145.857 | -33.67 | 266.321 |
| A8 | 146.559 | -33.67 | 266.218 |
| A9 | 147.262 | -33.67 | 266.116 |
| A10 | 147.964 | -33.67 | 266.013 |
| A11 | 148.667 | -33.67 | 265.911 |
| A12 | 149.369 | -33.67 | 265.808 |
| A13 | 150.072 | -33.67 | 265.705 |
| A14 | 150.775 | -33.67 | 265.603 |
| A15 | 151.477 | -33.67 | 265.5 |
| A16 | 152.18 | -33.67 | 265.398 |
| A17 | 152.882 | -33.67 | 265.295 |
| A18 | 153.585 | -33.67 | 265.192 |
| B1 | 141.786 | -33.37 | 267.926 |
| B2 | 142.488 | -33.37 | 267.823 |
| B3 | 143.191 | -33.37 | 267.721 |
| B4 | 143.894 | -33.37 | 267.618 |
| B5 | 144.596 | -33.37 | 267.516 |
| B6 | 145.299 | -33.37 | 267.413 |
| B7 | 146.001 | -33.37 | 267.31 |
| B8 | 146.704 | -33.37 | 267.208 |
| B9 | 147.406 | -33.37 | 267.105 |
| B10 | 148.109 | -33.37 | 267.003 |
| B11 | 148.811 | -33.37 | 266.9 |
| B12 | 149.514 | -33.37 | 266.797 |
| B13 | 150.216 | -33.37 | 266.695 |
| B14 | 150.919 | -33.37 | 266.592 |
| B15 | 151.622 | -33.37 | 266.49 |
| B16 | 152.324 | -33.37 | 266.387 |
| B17 | 153.027 | -33.37 | 266.284 |
| B18 | 153.729 | -33.37 | 266.182 |
| C1 | 141.93 | -33.07 | 268.915 |
| C2 | 142.633 | -33.07 | 268.813 |
| C3 | 143.335 | -33.07 | 268.71 |
| C4 | 144.038 | -33.07 | 268.608 |
| C5 | 144.741 | -33.07 | 268.505 |
| C6 | 145.443 | -33.07 | 268.402 |
| C7 | 146.146 | -33.07 | 268.3 |
| C8 | 146.848 | -33.07 | 268.197 |
| C9 | 147.551 | -33.07 | 268.095 |
| C10 | 148.253 | -33.07 | 267.992 |
| C11 | 148.956 | -33.07 | 267.89 |
| C12 | 149.658 | -33.07 | 267.787 |
| C13 | 150.361 | -33.07 | 267.684 |
| C14 | 151.064 | -33.07 | 267.582 |
| C15 | 151.766 | -33.07 | 267.479 |
| C16 | 152.469 | -33.07 | 267.377 |
| C17 | 153.171 | -33.07 | 267.274 |
| C18 | 153.874 | -33.07 | 267.171 |
| D1 | 142.075 | -32.77 | 269.905 |
| D2 | 142.777 | -32.77 | 269.802 |
| D3 | 143.48 | -32.77 | 269.7 |
| D4 | 144.183 | -32.77 | 269.597 |
| D5 | 144.885 | -32.77 | 269.495 |
| D6 | 145.588 | -32.77 | 269.392 |
| D7 | 146.29 | -32.77 | 269.289 |
| D8 | 146.993 | -32.77 | 269.187 |
| D9 | 147.695 | -32.77 | 269.084 |
| D10 | 148.398 | -32.77 | 268.982 |
| D11 | 149.1 | -32.77 | 268.879 |
| D12 | 149.803 | -32.77 | 268.776 |
| D13 | 150.505 | -32.77 | 268.674 |
| D14 | 151.208 | -32.77 | 268.571 |
| D15 | 151.911 | -32.77 | 268.469 |
| D16 | 152.613 | -32.77 | 268.366 |
| D17 | 153.316 | -32.77 | 268.264 |
| D18 | 154.018 | -32.77 | 268.161 |
| E1 | 142.219 | -32.47 | 270.894 |
| E2 | 142.922 | -32.47 | 270.792 |
| E3 | 143.624 | -32.47 | 270.689 |
| E4 | 144.327 | -32.47 | 270.587 |
| E5 | 145.03 | -32.47 | 270.484 |
| E6 | 145.732 | -32.47 | 270.381 |
| E7 | 146.435 | -32.47 | 270.279 |
| E8 | 147.137 | -32.47 | 270.176 |
| E9 | 147.84 | -32.47 | 270.074 |
| E10 | 148.542 | -32.47 | 269.971 |
| E11 | 149.245 | -32.47 | 269.869 |
| E12 | 149.947 | -32.47 | 269.766 |
| E13 | 150.65 | -32.47 | 269.663 |
| E14 | 151.353 | -32.47 | 269.561 |
| E15 | 152.055 | -32.47 | 269.458 |
| E16 | 152.758 | -32.47 | 269.356 |
| E17 | 153.46 | -32.47 | 269.253 |
| E18 | 154.163 | -32.47 | 269.15 |
