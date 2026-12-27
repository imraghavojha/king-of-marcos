# Arba, handover

Five models: building 2 with the roommates' flat (`arba`), buildings 1, 3 and 4 (`arba-one`, `arba-three`, `arba-four`), clubhouse with pool courtyard (`arba-club`). Coordinates are in [PLACES.md](PLACES.md).

## Third pass, December 24

**A, car park: live.** Bays, numbers, stains, tyre arcs, silt, drains, weeds and one burning lamp at the hedge. Stains are drawn by a multiplying material (`stain` in `arba-props/client.mjs`), because lit ones mirror the sky and get mist added. The lamp has 9,000 candela: the sky at 6:41 is bright enough to hide less.
Checked: city check, `route.ts` (only the known balcony-to-kitchen fault), `baths.ts`, pictures `refs/shots/arba/lot4-*.png`. Plants of the courtyards are asked for in `plants.json`; when the vegetation owner confirms, set `OLD_PLANTS = False` in `grounds.py`.

**B, common building: live.** Seven rooms, each with its own colour, floor and ceiling, dressed in `arba-club/furnish.py` with pieces from `arba-props/club.py`. Cameras: `arba/club.json`. The windows have no pane, because the usual one hides a painted dark room; two are smashed. Battery lamps (`battery=True`, material flag `&always`) burn when the power is off.
Outer doors now sit on the soldiers' path grid: before, both east doors and the games room door to the pool could not be crossed, and from building 4 soldiers walked round the house. `arba/lanes.ts` walks every way mission 1 needs and measures it (all at least 2.3 m wide, 2 m free round the lounge middle). Weak: grass and one tree grow into the rooms (vegetation owner), the gym floor and the lane through the lounge are still plain. Next: C.
**C, wishes of mission 1: live.** Garden doors of all blocks 2.0 m, glazed leaves thrown open (`garden_door`); a battery wall lamp over the west one of building 3 (`garden_lamp`), whose court keeps the run's line free (`garden_trees`, `garden_beds`); the north passage of building 4 is one 6.4 m opening (`mouths`).
Kitchen fault solved: the corner sofa closed the grid cell between living room and hall by 5 cm, so soldiers never got from there to the rest of the flat.
**D, ways: live.** `ways.py` dresses corridors and stair halls of all four blocks (before, only building 2 had anything, whatever this file said). Every floor has its colour (`FLOORS`), doors and pictures are dealt without repeats (`DOORS`, `DECOR`, `Deal`), wear is `WallMarks` in `skins.py`, which also holds the linings of walls, floors and ceilings. New pieces: `arba-props/ways.py`. Cameras: `ways.json`, `doors.json`, `sheet.json`.
Bedroom 2: soldiers slid only along world x and z, Arba stands at 45 degrees. `src/sim/slide.ts` (not ours) solves it; `route.ts` still stops there because its walker is the player's body on the soldiers' grid. Plants come from `plants.json` alone; after a build run `node tools/models/vegetation/planted.mjs`.
Things for one mission in the open: a folder `arba-<name>` with only a `props.live.json`, see "Things in the open" in `arba-props/README.md` (mission 1 uses `arba-run`). `extra.txt` lists pieces to pack that no block places. The rooms round the camera are built at the first frame.
What is drawn from where: `arba-props/see.mjs`, measured without a browser by `arba/reach.mjs` (budget 350,000 in the ways; it also fails when a room loses its own things). Other agents edit `client.mjs` too: read the diff before changing it.
**Waiting for the freeze of December 24 (not live, not seen in a picture):** escape pieces (`arba-props/escape.py`), window states, balconies and the wrecked corridor (`arba/fronts.py`, set `hurt`, signal `run/dressed`), the partition under the stairs and failed lamps, cheaper corridors (`see.mjs`), the front door folded outwards (`home.py`, `front_door`). New `fixtures.json` and `see.mjs` lie in `refs/recovered/arba/after-freeze`; the shared ones are as committed. After the coordinator's word: `build.sh made`, `build.sh pack`, `cp` see.mjs back, run the five models, stage, pictures (`see.json`, `escape.json`, `door.json`), then `make.sh` and `planted.mjs`. Open door leaves for the lens: `leaves.py`.
Traps: a trial build shows the published props unless the address has `trial` (`shots.mjs` adds it); textures must end in `.bin`, or the lab does not copy them and Arba stands empty. Next: point 4 and 5 of the lead's list (view through the clubhouse windows, lounge lane, gym, canopies), then E.

## Second pass, December 23

Everything that stands, hangs or lies about is now drawn by the prop library in [arba-props](../arba-props/README.md) instead of boxes in the building mesh.

| Done | Not yet |
|---|---|
| The flat, its balcony, the neighbour's flat with a balcony of its own | The other car parks, lawns, fences, river edge |
| Corridors, stair halls and galleries of building 2 | Pool deck |
| Laundry with a running dryer, store, steel arrow door | Balconies of the other flats, dressed windows seen from outside |
| Car park between buildings 1 and 2: hedge island with the horse's traces, repairs, bins (`lot.py`) | Building 3 for the run: 2 m openings, clear line, court; steel door of building 4 |
| All ordinary flats, by ten kinds of tenant (`flats.py`); nine in building 2 have an open door | The set `after`, roof hatch, maintenance corner, corner of building 1 |

| File | What it holds |
|---|---|
| `home.py` | The roommates' and the neighbour's flat |
| `flats.py` | Tenants and the furniture of every other flat |
| `ways.py` | Corridors, stair halls, laundry, arrow door |
| `dress.py` | Placing pieces, painting walls, who can see which room |

| | High | Low |
|---|---:|---:|
| Prop triangles in reach, in the flat | 556,000 to 595,000 | about 153,000 to 175,000 |
| The same in a corridor | up to 784,000 | about 210,000 |
| The same from the car park | 306,000 | 41,000 |
| Merged rooms in the flat, one or two draws each | 39 to 46 | 25 to 32 |
| Prop textures on the GPU | 55 MB | 14 MB |

In reach means before off-screen parts are left out. The buildings' own indoor meshes shrank from 62,628 to 132,802 triangles a block to 32,584 to 45,080. Frame time was not measured.

`try.sh` builds a private copy without touching the shared city, `make.sh` publishes. The prop list that belongs to the published building is kept as `props.live.json`; the game takes whichever list fits the city. `baths.ts` checks that a body gets in and out of every bathroom. `route.ts` walks every route there, `shots.mjs` with `VIEWS=./cameras.json`, `close.json` or `break.json` takes pictures.

Known: the balcony-to-kitchen walk has no soldier path from the exact spot in the door, and a walker slides along the door jamb of bedroom 2 for four seconds. Both were so before this pass.
Pieces on a broken panel vanish with it. They do not fall as loose objects.

## Counts of the first pass

| Model | Panels | Outside | Glass | Inside |
|---|---:|---:|---:|---:|
| Building 2 | 2,883 | 70,020 | 1,208 | 132,802 |
| Building 1 | 2,106 | 52,098 | 824 | 62,628 |
| Building 3 | 2,853 | 76,376 | 1,240 | 82,495 |
| Building 4 | 2,731 | 67,492 | 1,128 | 83,079 |
| Clubhouse and courtyard | 676 | 58,614 | 180 | 25,526 |

Buildings 2, 3 and 4 are over the 60,000 outdoor budget by 12 to 27 per cent, building 2 is over the 120,000 indoor budget by 11 per cent. Both in-game walks held 60 frames a second on Low on the M1 Max. A slower machine was not tried.

## Build

```sh
tools/city/heroes/arba/make.sh arba arba-one arba-three arba-four arba-club   # models and compile, about 10 s, no Blender
python3 tools/city/heroes/arba/places.py                                      # PLACES.md
tools/city/heroes/arba/bake.sh arba:home arba:block arba-club:club            # light, after any change to geometry or lamps
tools/city/heroes/arba/stage.sh <slugs>                                       # private copy in /tmp/king-of-marcos-arba
GAME_ROOT=/tmp/king-of-marcos-arba node --experimental-strip-types tools/city/heroes/arba/route.ts
tools/city/heroes/arba/pictures.sh <round> <view,view> ...                    # views.json, into refs/shots/arba
```

The models are plain Python (`mini.py` writes the glb), so nothing waits for a Blender slot. `glyphs.mjs` needs to run again only for a new letter.

**Panel names are an interface.** `content/missions/01-quiet-hours/places.ts` reads `arba-club/names.json`. Keep the names of `cf.*` and `pf.*`, and rebuild the city after any change so ids agree.

## Light

`client.mjs` has three states: `change('on')`, `change('night')` (screens, string lights, fridge, hood light, every other corridor lamp, stair lamps) and `change('off')`. Skylight, small lamps and room lamps are baked apart and added in the page, so the same files serve any hour and weather. Median light on a table with the power on: living room 440 lux, bedroom 446, hall 410, neighbour 394, lounge 387, games room 392, corridor 160.

The renderer has room for 40,960 lamp entries across its screen cells and silently drops the rest, which shows as hard-edged bright blocks. `client.mjs` therefore keeps lamps within a budget. Other venues with many lamps near the camera may meet the same limit.

## Needed from others

1. **Ground cuts.** `cutGround` is still called only by tests. Until the game applies `index.cuts`, the ground fills the pool. The private copy used for the pictures has the cut applied. Building floors do not need it.
2. **Swimming.** `HeightField.waterLevel` does not know this pool. It can be walked through, 1.2 m deep, with a beach at the clubhouse end, but nobody swims or slows down.

## Guessed, not confirmed

- Everything indoors in the four blocks: corridors, both stair halls, the open galleries, number and shape of flats. The roommates' flat follows the published four-bedroom layout in its rooms, mirrored and about 8 per cent larger, with a wider hall so that a fight works.
- Bays, balconies and red corners on buildings 1 and 4. The city drew them as bare outlines, so they repeat building 2's rhythm.
- The well outlines are plain rectangles. The survey shows stepped corners.
- Room arrangement in the clubhouse, fire pit, mail room, both signs and the hose post. The spa is drawn as a raised ring; the photo shows its rim nearly level with the deck.
- Floors lie 8 to 24 cm above the surveyed base, because the ground rises that far inside the outlines.

## Still looks wrong

- Plants and boulders are low in detail close up. Hedges read as mounds.
- Ambient occlusion leaves dark speckles where walls meet ceilings on Low.
- Sand and hard court have little surface texture. There are no footprints or loose stones.
- In midday sun from the south, the faces towards the pool are much darker than in the photographs.
- After the opening stone, the bay above and its gable come down too: ten more panels. Nothing else falls.
