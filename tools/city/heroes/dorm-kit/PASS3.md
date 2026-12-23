# Walking-camera revisions

## What changed

**Naming.** [The project table](../../../../content/names.ts) now includes 437 entries covering university and team marks, businesses, vehicle makes, models and the unchanged chant. The city generator uses the longest matching registered brand, retaining suffixes such as FUEL and SAN MARCOS. It preserves civic names and road names. The duplicate signs section in building overrides is gone. JavaScript and TypeScript generators import the table. The campus and Square Python models also read it through [sign_names.py](../../buildings/sign_names.py). Baked lettering was rebuilt, including the stadium, arena, library, student center, theatre, residence halls and shops.

Run `node --experimental-strip-types tools/city/buildings/check-names.mjs`. The check reads strings in the city and model sources, display values in asset metadata, and actual sign strings in every compiled city tile. It compares the latter with the current survey, detects unregistered retail signs, and checks vehicle badge declarations. A source-only run works before the first city build. It cannot recognize lettering from pixels or reconstruct words from anonymous triangles, so the authored generators and camera retakes matter. New brands outside surveyed retail still need registration. Old Main, Quad, strip, players and vehicles remain with their owners.

**The rooms.** Fabric profiles replace the flat bed boxes. Mattresses sag at centre, pillows have seams, and a raised fold runs across each quilt before the free hem drops. The study desks have charging leads, papers and cups. Loose shoes, cases with clothes, a sweater, jeans, reminder notes and a desk drawer left open vary with room and bed. The colours, posters, schedule and student belongings are invented.

Both shared bathrooms now have wall cabinets and dark plinths under stone counters, white bowl interiors, drains, chrome taps with separate handles, toothpaste cups, soap and folded towels. The San Jacinto vanity now sits on the side wall and clears the bedroom entrance. The two reverse views are static. They show fixed room shapes and cannot reflect a moving player. A small, colour-quantized version is embedded in the mesh for walk mode. The campaign uses a higher-resolution surface when close to a mirror.

**Kellam.** The banquet level uses cooler direct lights, smaller carpet stripes, darker slats, new ceiling crossmembers, black mullions and a solar shade at the top of the view. An interior filter attenuates the view through nine glazing panels. Each pane disappears when its panel breaks and follows the building lean. The reference is the facilities photograph in the Kellam dossier. The reference was shot in different light. The overcast retake used mission 09 at hour 11.3 and the critic’s camera. The blue-grey sample from the in-game comparison was selected for the runtime material. It restores the skyline in the window wall. The end window remains bright, and the seats and carpet are darker than the facilities reference.

**Street approaches.** See [the exterior report](../landmark-kit/REPORT.md) and [inventory](../landmark-kit/inventory.md). Each of the 79 added flights has a real ramp and landing collision surface, an entry apron and a flush sill. The upper doors are scenery. There are five fixed covered cars in traced parking spaces. Additional cars belong to the shared vehicle system. Ground materials and vegetation in these views include other contributors’ work.

## Verification

The actual simulation found an office desk across the hill entry and two consoles crowding the booth path after furniture collision became available. Those are moved clear. The final collapse test checks the owner of each furniture collider because child volumes remain in the spatial index after the owning panel breaks.

| Check | Result |
|---|---|
| Kellam | 25,166 route samples, seven releases, both cores clear until final evacuation |
| Theatre | 3,185 samples, 90 seat positions, two traps, three fly releases |
| Jackson / Tower / San Jacinto | 572 / 641 / 2,062 samples |
| Apartments | 79 soldier checks over 61 points per flight and 158 two-way player runs |
| Geometry | [Interior counts](../theatre-center/COUNTS.md) and [landmark counts](../landmark-kit/inventory.md) |
| Tests | 27 focused name, mirror, city, stage-effects and stadium checks passed |

The Square east and west builds still report 71 and 26 unsupported panels respectively when the ground floor is destroyed. East also exceeds the near-triangle target and survey height. This pass changed lettering on those blocks. The Theatre Center fly tower and Castro Hall retain their documented height discrepancies.

## Performance and captures

On the shared M1 Max, a 96-frame WebGPU camera pass from Tower room I37 to the bathroom I38 and back gave the following results. It includes the renderer, terrain and buildings. It excludes the campaign cast and runtime mirror overlay. The Low run preceded the final mesh reflection bake. High followed the bake.

| Tier | GPU median / p95 | Main thread median / p95 | Draw calls | Triangles |
|---|---:|---:|---:|---:|
| Low 1280 × 800 | 3.48 / 6.50 ms | 2.59 / 3.88 ms | 134 | 637,370 |
| High 1920 × 1200 | 6.08 / 9.40 ms | 3.44 / 5.04 ms | 169 | 1,037,589 |

The 5 ms Low GPU target was exceeded at p95. No M2 Air measurement is available. See `refs/shots/pass3/bench/report.json`. The proof sheets are `dorms-compare.jpg`, `signs-compare.jpg`, `town-compare.jpg` and `kellam-compare.jpg` under `refs/shots/pass3/`. They put the critic's captures on the left. The new room shots include the runtime mirror module using the actual reverse camera frames from the same capture run. The unlit, mesh-only reflection is coarser.

The final shared check passed type checking and all 341 tests. The separate sign scanner reported 617 compiled sign strings and no tile mismatches. Its remaining 23 findings were all in the independently owned vehicle files, including BOBKAT, BOBKATS, TXSTOTE, TOYOTO, FORB, Escort LS, Escalope and Econoline. See `refs/shots/pass3/names.log`.

## Reproduce

Run at the repository root. Cameras and reference comparisons in `refs/` are private working files. The reverse captures must be checked before baking, because a room that has yet to stream in can expose outdoor ground behind it.

```sh
node tools/city/heroes/dorm-kit/retake.mjs final tower san-jacinto I38 I41 I40 I37 I34 I19 I39 I33 I36 R05 R07 R54 R70 landmark-oaks-c21268:approach AI19
tools/heavy.sh python3 -B tools/city/heroes/dorm-kit/capture.py
for building in dorm-tower dorm-jackson dorm-san-jacinto jc-kellam theatre-center
do
  tools/heavy.sh node --experimental-strip-types tools/city/heroes/$building/model.mjs
done
tools/heavy.sh node --experimental-strip-types tools/city/buildings/hero.ts build dorm-tower dorm-jackson dorm-san-jacinto jc-kellam theatre-center
tools/heavy.sh node --experimental-strip-types tools/city/heroes/theatre-center/bake.mjs dorm-tower dorm-jackson dorm-san-jacinto jc-kellam theatre-center
tools/heavy.sh node --experimental-strip-types tools/city/heroes/theatre-center/check.mjs dorm-tower dorm-jackson dorm-san-jacinto jc-kellam theatre-center
tools/heavy.sh node --experimental-strip-types tools/city/heroes/landmark-kit/routes.mjs
node --experimental-strip-types --test tests/core/names.test.ts tools/city/buildings/check-names.test.mjs tools/city/heroes/jc-kellam/effects.test.mjs
```
