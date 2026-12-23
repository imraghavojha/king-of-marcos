# Landmark exteriors

The city index resolves 182 authored models on 90 tiles. [Inventory](inventory.md) lists the survey ID, model folder, sign, panels, triangles, height error and transfer estimate for each one. The count includes a replacement of the earlier San Marcos Hall in its original folder. There are 181 new model folders. Each has a PLACES.md approach in world metres and a site.json with the corresponding camera and light positions.

| Area | Models | Breakable panels | Near triangles incl. glass | Far triangles | Mesh and standalone panels, gzip bytes |
|---|---:|---:|---:|---:|---:|
| West campus | 15 | 3,463 | 241,724 | 1,908 | 963,996 |
| Central campus | 15 | 1,577 | 171,734 | 909 | 870,822 |
| Town | 53 | 4,416 | 560,112 | 4,746 | 2,705,715 |
| Aquarena Springs and River Road | 99 | 8,555 | 966,547 | 15,592 | 8,274,891 |
| **Total** | **182** | **18,011** | **1,940,117** | **23,155** | **12,815,424** |

**Estimated transfer is 13.30 MB on each tier.** The same compiled models serve Low and High. The packer compresses each file independently at level 7. [size.mjs](size.mjs) measured 12,361,357 bytes of meshes, 454,067 bytes of standalone panels on this checkout, 455,226 bytes of additional tile data and 27,302 bytes of uncompressed index entries. It estimates the tile contribution by repacking a copy without these models. This excludes shared game code, palette, pack manifests and the optional light module. The raw meshes and standalone panels occupy 137,510,647 bytes. Source GLBs stay in the authoring tree.

## Coverage and evidence

- West includes the recreation center and natatorium, Harris, Blanco, Falls and Sayers, First Five Freedom and O'Shee, San Marcos, Speck Street and its water tower, Academy Street, Blanco, Woods Street and Tower garages. Hilltop II has two unfinished towers, hoists, safety rails, partially finished curtain walls and a dining pavilion. Both existing lattice cranes stay on their surveyed pads. Alkek parking remains underground.
- Central includes Ingram, McCoy, Supple, both Mitte buildings and the Joann Cole wing, Education, Chemistry, Hines, Student Health, Pleasant Street, Matthews and Edward Gary garages, Commons and Jones.
- Town includes the library, both Hopkins groceries, the station, The View, Beacon, The Local, both Parlor footprints, Sanctuary Lofts, Vistas, The Pointe, Ella Lofts, churches, the masjid, two fire stations, the visitor center, jail, Holland Street church and businesses, 12 Treehouse buildings and two Hillside Ranch blocks. Other houses on Holland Street keep their generated architecture. The shops at LBJ and Sessom use the surveyed parcels and a mix of identified and inferred tenants.
- East includes 23 River Oaks Villas, 13 Country Oaks, 16 Villagio, 13 University Heights, 14 Zone, eight Thorpe Lane, nine Blanco Park and three Cypress Gardens buildings. The kit cuts the pitched roof against the actual footprint and changes porches, shutters, siding, railing, masonry and trim by complex.

The source plans, holes, axes and building heights come from the city survey and overrides. Entrance segments were chosen from the orthophotos, street and building photographs where available. Smaller apartments use the street direction and uninterrupted wall length. The far mesh is a simplified silhouette. Arches, facade rhythms, roof pitches, lobby layouts, garage decks and the exact stage of construction are interpretations. The water tower uses the bowl outline as a guide to a revolved shell. The reference for the twin towers is a visual study. The River Road apartment photo is a local example. Aerial comparisons show the site and orientation only. The exact identity and appearance of each storefront, church and repeated apartment elevation remain unverified.

The original compiled city sample is in `refs/shots/landmarks/before/audit.tsv`. The expanded catalog can be compared against a fresh run of the original generator in `before/generated.tsv` and against the city index in `before/current.tsv`. The comparison sheets are private proofing material in `refs/shots/landmarks/`. The four areas use `west-compare.jpg`, `central-compare.jpg`, `town-compare.jpg` and `river-compare.jpg`. Also see `build-compare.jpg` for the generator and replacements and `windows-compare.jpg` for day and evening. The camera positions are representative street views. Seasonal foliage, parked vehicle systems and crowds are disabled in these captures. No reference photographs are shipped.

## What still needs attention

These are exterior models. Some upper windows and entry doors are solid facade details. Display rooms behind the breakable shop windows are shallow. They have clear central panes and reflective transoms to keep furniture visible through the city's opaque window shader. There is no full indoor circulation behind them. Replacing a procedural shell also replaces any generic interior it contained. The worst visible differences are repeated upper windows, simplified wings, stark bases on sloped ground, minimal landscaping, plain garage ramps and the missing fine trim on distant roofs. The northeast tower of Hilltop and the lower cladding use estimated colors. These comparisons do not establish a photographic match.

The regular city mesh includes emissive light fixtures, pool markings, shelves, counters, furniture and lit window accents. The stage now installs [client.mjs](client.mjs) in campaign missions and forwards power changes and updates. The module chooses up to 12 nearby lights from 200 fixtures within 33 m. Its power switch affects the added lights. Static emissive materials stay visible. The capture harness mounts this module. The production stage is outside this folder.

The theatre has no decorative soldiers. [The seat chart](../theatre-center/HANDOFF.md#mainstage-seats) includes all 90 positions. To keep the mission's count of 60, use seats 2–7 and 12–17 in each of the five rows. The mission now reads individual audience positions.

## Street revisions

The low-tier daytime shots from the first pass are superseded by the December art-review views in `refs/shots/pass3/`. The eastern apartments now have varying sash widths and interior blinds, parallax glazing, utility boxes, doors, balconies with folding chairs, planters and drying laundry, wheeled bins and packages. There are 79 recessed stair bays with collision and short upper landings. Five covered vehicles occupy spaces traced on the orthophotos at River Oaks, Country Oaks and Villagio. They are breakable scenery. The vehicle owner supplies other parked cars. Exterior stairs stop at closed doors and the remaining residential wings are shells.

Run `tools/heavy.sh node --experimental-strip-types tools/city/heroes/landmark-kit/routes.mjs` after the city compile to test all stair flights against World with the current terrain and a 0.33 m soldier radius. All 79 flights and all 158 player walks between each street approach and upper landing passed, including the return direction. The earlier 21.08 MB estimate used the old mesh encoding. The shared compiler now stores more compact geometry.

## Checks

- The full city compiler indexed all 182 replacements. The packed audit checked each surveyed outline and maximum height within 1 m, panel ranges, 60,000 near and 1,500 far triangle limits and removal of the ground supports. It tested 11,821 individual wall removals. The largest cascade was 17.9% of one building. No detached upper panels survived support removal.
- Low WebGPU street views used the game renderer, city tiles and terrain with scripted movement before positioning the camera. The revisions corrected street-facing entrances, garage piers, construction detail, roof closure and sign placement. No browser errors were reported in the final sweep. A west campus walk over 110 frames with the standard game lights gave GPU median / p95 of 3.21 / 5.76 ms on Low and 5.79 / 10.83 ms on High. Main thread was 3.69 / 5.87 and 6.54 / 10.64 ms. Low GPU p95 exceeded 5 ms. High main thread p95 exceeded 8 ms. See `refs/shots/landmarks/bench/report.json`. This sampled the district during development, with no combat, vegetation or optional shop light host.
- Fourteen focused building tests passed. The theatre simulation checked all 90 seat positions with a 0.33 m radius, 3,185 route samples, both trap openings and three fly releases. The earlier shared run passed type checking and 228 of 230 tests. The interrupted download test failed its resume assertion. The stage snapshot test kept mission props but replaced the area map with a subset missing marks such as `bar2`, so reading the center failed at tests/stage/stage.test.ts line 16. The stage test also failed in isolation. Both test files are outside these model folders. See `refs/shots/landmarks/check-final.log`.

## Rebuild from the repository root

The usual city build discovers the GLBs directly. For an authoring change run the kit first. The argument can be a group, variant or individual key from [catalog.mjs](catalog.mjs). A full city compile also updates the shared index and simulation tiles.

```sh
tools/heavy.sh node --experimental-strip-types tools/city/heroes/landmark-kit/build.mjs all
tools/heavy.sh node --experimental-strip-types tools/city/buildings/compile.ts
tools/heavy.sh node --experimental-strip-types tools/city/heroes/landmark-kit/audit.mjs
tools/heavy.sh node --experimental-strip-types tools/city/heroes/landmark-kit/size.mjs
mkdir -p refs/shots/landmarks
node --experimental-strip-types tools/city/heroes/landmark-kit/views.mjs
node tools/city/heroes/landmark-kit/photo.mjs verify rec ingram lib oaks
```

For an isolated comparison before the shared index has been rebuilt, run `tools/heavy.sh node --experimental-strip-types tools/city/heroes/landmark-kit/fixture.mjs` after the kit build. It overlays the replacements on local copies of affected tiles under the ignored shots directory. Remove the temporary game directory after comparison so subsequent runs use the normal city.

## Viewing references

The west-campus and dorms dossiers provide the recreation tower, Blanco Hall, San Marcos courtyard and Hilltop construction and design views. All plans in these sheets are local city orthophotos annotated with survey segments. Additional public reference pages used in the sheets follow.

**West campus**

[Falls and Sayers halls](https://www.thebluebook.com/iProView/755767/spawglass/general-contractors/construction-projects/texas-state-university-falls-and-sayers-residence-halls-156571)

**Central campus**

[Ingram Hall](https://ruddandadams.com/texas-state-university-bruce-gloria-ingram-hall) · [McCoy Hall](https://www.mccoy.txst.edu/graduate/dba.html) · [Supple Science](https://www.bio.txst.edu/contact-us.html) · [Roy F. Mitte](https://www.msec.txst.edu/contact.html) · [Joann Cole Mitte](https://www.finearts.txst.edu/Art/resources.html) · [Education](https://www.gradcollege.txst.edu/programs/special-ed.html) · [Chemistry](https://www.txst.edu/chemistry/research/chemie-reu.html) · [Edward Gary Street Garage](https://www.finearts.txst.edu/friends/helpful-information.html) · [Commons Dining Hall](https://www.leelewis.com/projects/texas-state-university-commons-dining-hall) · [Jones Dining Center](https://www.colemanandassoc.com/projects/texas-state-university-jones-dining-hall-renovation)

**San Marcos**

[Public library](https://www.sanmarcostx.gov/3879/Library) · [East Hopkins market](https://www.mysanantonio.com/business/article/heb-san-marcos-21347258.php) · [West Hopkins market](https://www.heb.com/heb-store/tx/san-marcos/west-hopkins-h-e-b-455) · [The View on the Square](https://www.theviewonthesquare.com/apartments/tx/san-marcos/gallery) · [Sanctuary Lofts](https://momarkdevelopment.com/project/the-sanctuary-lofts/) · [First United Methodist](https://www.pinterest.com/pin/churches--211174965993028/) · [Fire Station 2](https://www.sanmarcostx.gov/CivicAlerts.aspx) · [Visitor center](https://www.visitsanmarcos.com/listing/san-marcos-tourist-information-center/677/) · [Hays County Jail](https://www.jailexchange.com/city-and-county-jails/texas/hays-county/hays-county-jail/inmate-search-and-mugshots) · [Grins](https://www.visitsanmarcos.com/listing/grins-restaurant/149/) · [Hillside Ranch](https://hillsideranchtx.prospectportal.com/)

**Aquarena Springs and River Road**

[River Oaks Villas](https://www.har.com/river-oaks-villas-san-marcos-tx/apartment_6952A?print=1) · [Country Oaks](https://www.umovefree.com/Apartment/country-oaks-apartments-san-marcos-tx/) · [River Road](https://www.zillow.com/b/river-road-san-marcos-tx-5XqzPh/)
