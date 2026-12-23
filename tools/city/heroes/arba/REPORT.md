# Arba, handover

Five models: building 2 with the roommates' flat (`arba`), buildings 1, 3 and 4 (`arba-one`, `arba-three`, `arba-four`), clubhouse with pool courtyard (`arba-club`). Coordinates are in [PLACES.md](PLACES.md).

## Counts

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
