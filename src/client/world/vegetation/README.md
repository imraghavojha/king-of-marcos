# Everything that grows

Trees, bushes, grass, fallen leaves, and the map of trodden ground. The place is San Marcos, Texas, 29 December to 13 January: live oaks are dark green, most other trees bare, lawns straw with green rye.

| File | What it does |
|---|---|
| `index.ts` | Loads everything, passes on events and who walks where |
| `batch.ts` | Every plant near the camera: one draw per plant and level, a list per camera (also per shadow cascade) |
| `materials.ts` | How a plant moves (wind, damage, lean) and takes light (through leaves, wet, snow, burnt) |
| `impostors.ts` | Trees from `lod[2]` metres on, as pictures of themselves taken at the start |
| `grass.ts` | Blades and single fallen leaves around the camera. Where lawns are green or worn comes from `../terrain/turf.ts`, so that blades and ground agree |
| `trodden.ts` | Where feet, hooves and wheels went. Grass and ground both read `trodden(p)`; `tread()` writes. It imports neither. `tests/client/trodden.test.ts` |
| `damage.ts`, `particles.ts`, `trunks.ts` | Trees that shed, burn, lean and fall |
| `tiers.ts` | Distances and densities per quality |

## Where the plants come from

`tools/models/vegetation` makes `assets/built/vegetation`:

| Step | |
|---|---|
| `cards.py` (Blender) | Pictures of twigs from real 3D sprays → `data/raw/vegetation/cards` |
| `textures.py` | Grades and compresses them. The order of `FOLIAGE` there is the layer number, `CARD` in `grow.mjs` |
| `grow.mjs` | The meshes, three levels each → `plants.bin`, `plants.json`. **New plants go to the end of `VARIANTS`**: `instances.bin` refers to them by place |
| `place.py`, `settle.mjs`, `patch.mjs` | What stands where in town. `patch.mjs` changes one area and leaves the rest |
| `planted.mjs` | Keeps every room of the town free of plants, adds what buildings ask for, and gives neighbours different variants. `settle.mjs` and `patch.mjs` end with it. Run it yourself after a city build; it can be repeated. Its notes are in `data/raw/vegetation/placed` |
| `rooms.mjs` | What a room is, for `planted.mjs` and for the test `tests/client/indoors.test.ts` |

A building asks for plants with `planting.py` (see the top of that file) and writes `plants.json` next to its `model.py`. Do not model leaves in a building.

A bush is three things: `core()`, a closed dark body with a picture of leaves in shade, drawn first so that nothing behind it is shaded; sprays of leaves standing out of it with normals that make it round; and stems at the foot. Leaves on a card must have their real size (box 2 to 2.5 cm, yaupon 2 to 3 cm). Smaller ones look like juniper.

## Nothing grows indoors

The ground under a building still calls itself a lawn, and plants were first placed by surveyed outlines, a metre or two off the houses as built. So the compiled city decides: where a floor lies on the ground the cover map gets kind 6 and no blade grows; bushes, trunks and trees whose branches reach in step aside or go. A floor whose surface is grass (the stadium) is a lawn. If `indoors.test.ts` fails after a city build, run `planted.mjs`.

## Working on it without disturbing anybody

```sh
tools/models/vegetation/stage.sh                                    # private copy: own code, own plant files
node tools/models/vegetation/grow.mjs /tmp/king-of-marcos-plants/assets/built/vegetation
node tools/models/vegetation/planted.mjs /tmp/king-of-marcos-plants/assets/built/vegetation
node tools/models/vegetation/look.mjs /tmp/plants/after yard,hedge  # pictures at the places that matter
tools/models/vegetation/stage.sh publish                            # shapes and pictures into assets/built, and the rule on the list that is live; copy the code by hand
```

`look.mjs` is also the test for trodden ground: `lawn` and `track` are the same camera without and with a column of thirty men.

Cost: `node tools/models/vegetation/cost.mjs <stage> <stage>` compares two builds in one go and says what grass, near plants and far trees cost, at four places. `shared` is the checkout. Compare only numbers from the same run: the renderer changes daily.

## Not done yet

- Bushes do not react to blasts, shots, horses and people. The events arrive in `index.ts`, `handle()`; only trees use them. Grass bends for people and vehicles.
- Trees between 30 and 300 m (`batch.ts` bands, `impostors.ts`) have not been looked at for popping and shimmer.
- The wild shrubs (`shrub`, `thicket` in `grow.mjs`) still use small leaves and look like juniper from a few metres.
- The far picture of a tree in the small renderer (`src/client/lean/plants.ts`) covers the first 64 kinds only. All trees are among them; keep it so.
