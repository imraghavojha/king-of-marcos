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
| `planted.mjs` | Adds what buildings ask for, and gives neighbours different variants. Run it after any of the others; it can be repeated |

A building asks for plants with `planting.py` (see the top of that file) and writes `plants.json` next to its `model.py`. Do not model leaves in a building.

A bush is three things: `core()`, a closed dark body with a picture of leaves in shade, drawn first so that nothing behind it is shaded; sprays of leaves standing out of it with normals that make it round; and stems at the foot. Leaves on a card must have their real size (box 2 to 2.5 cm, yaupon 2 to 3 cm). Smaller ones look like juniper.

## Working on it without disturbing anybody

```sh
tools/models/vegetation/stage.sh                                    # private copy: own code, own plant files
node tools/models/vegetation/grow.mjs /tmp/king-of-marcos-plants/assets/built/vegetation
node tools/models/vegetation/planted.mjs /tmp/king-of-marcos-plants/assets/built/vegetation
node tools/models/vegetation/look.mjs /tmp/plants/after yard,hedge  # pictures at the places that matter
tools/models/vegetation/stage.sh publish                            # plant files into assets/built; copy the code by hand
```

Cost: `node tools/models/vegetation/look.mjs --paths`, then `npm run bench -- --query "only=render,terrain,buildings,vegetation&hour=10" --tiers high --path /tmp/plants/path-arba.json` (and `path-quad.json` at 15).
