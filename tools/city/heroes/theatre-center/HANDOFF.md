# Campus buildings and mission cues

The city compiler discovers 19 model folders. The Theatre Center also supplies the PAC footprint. Chautauqua and Gaillardia share their survey outline. Each site has a PLACES.md with world coordinates and a site.json with the same marks, test paths and cameras. See [the panel and triangle counts](COUNTS.md).

## Where these hooks belong

The city build supplies static meshes, collision and breakable panels. The mission and stage owners still need to register the controls. No changes to their folders were made here. Use the city's numeric ID for the source in hero.json, never the temporary ID in the screenshot fixture. Screen tests use the live game’s buildings module, level World and controls through walk.js.

Import install from show.mjs in the client stage. Once the buildings module has initialized, await install(ctx, slug, buildings). The result implements ClientModule. Forward update(dt), events(events), reset(broken) and call dispose() on unload. Start the set for theatre-center, jc-kellam, dorm-jackson, dorm-tower or dorm-san-jacinto when entering its area. The probes and light lists are bundled by Vite. The fly meshes come from the installed hero mesh. Set occupied(false) to remove standards, power(false) to cut lights and baked light, and reverse those calls on restoration. The existing engine can shade at most four probe volumes at once.

### Command Performance

- From the west shore follow West bridge through the double doors. Cross the lobby toward the wings. The stage has ramps on either side and two exits to the scene dock. An upper walk connects the booth, side catwalks and ring.
- The stage top is at world Y −33.67. World.collapse(fx, id, [487]) or [507] opens a 2 m square trap with a 1.62 m fall. The corresponding fly cues remove bars 524, 526 and 528. The support graph drops flats 525, 527 and 529. The fly array records impact points. Forward the resulting sim events so the painted panels descend. The lowered artwork is visual. Missions own damage and enemy reactions.
- The circular inset spins at 0.19 rad/s. Call revolve(0) to stop or use a signed angular speed. Spotlights sweep the set when powered. The inset is visual and does not impart velocity to actors.

### Top Down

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
- Generated models contain no reference photographs. Typefaces are Bebas Neue Regular and Old Standard Bold, SIL Open Font License, from the repository’s square-fonts folder. Brick, stone, tile, fabric and timber use the existing city palette. No new outside assets were downloaded.

## Low and High timings

The benchmark ran 90-frame flights with render, terrain and buildings on a shared M1 Max. Values are whole-scene milliseconds, with median GPU / main thread. The benchmark changed during the runs. The dorm run uses the newer pass aggregation. The benchmark excludes the optional stage module. These timings cover the test fixture and its terrain, with no campaign actors.

| Flight | Low | High | Low GPU p95 | High GPU p95 |
|---|---:|---:|---:|---:|
| Theatre west bridge | 3.71 / 3.27 | 10.33 / 5.33 | 64.60 | 63.85 |
| Kellam entry | 6.45 / 3.56 | 9.73 / 3.52 | 79.09 | 47.37 |
| Tower lobby | 2.60 / 2.14 | 6.78 / 4.05 | 3.96 | 10.51 |

Kellam exceeded the Low GPU target of 5 ms. Earlier runs had large frame spikes. Reports live under refs/shots/{theatre,jck,dorms}/bench. The 13 focused city tests passed. The shared typecheck failed on missing mission places modules and a comparison in the shared building style generator.
