# Hero buildings

A hero building is a model you author that takes the place of one or more real footprints. It uses the same panels, materials, damage and collapse as every other building, so the simulation and the renderer need nothing special.

## Runtime API: sets, lights and ground

A **set** is a named group of panels that can be taken away and put back without breaking: the tournament in the stadium, the prison in the arena. The panels, their trim and their collision go together.

Client, from `src/client/world/buildings/api.ts`. Calls made before the city has loaded are kept and applied then.

```ts
import { city } from '../world/buildings/api.ts';
city.showSet('stadium', 'tournament');
city.hideSet('strahan', 'prison');
city.swapSet('example', 'before', 'after');
city.light('strahan', 0);                 // share of rooms with a light on, 0 to 1
city.occupy('hopkins', { center: [-700, 760], radius: 250, level: 2, contingent: 'redBoar' });   // ordinary buildings; level 0 frees them
```

The simulation owns the set state. See [mission setup, actions and stage synchronization](../../../src/sim/MISSIONS-REFERENCE.md#hero-sets). A client follows the complete `snapshot.heroSets` map, including resets and late joins. The shared helpers in `src/shared/city-load.ts` handle individual sets:

```ts
const id = heroId(index, 'stadium');
placePanels(world, id, setPanels(index, 'stadium', 'tournament'), false);   // world is the sim's World
```

- Sets start shown unless the campaign schedule or mission setup says otherwise. An unknown name throws and lists the real ones.
- **Naming a set:** give a panel object, or any parent above it, the custom property `set`. The compiler refuses a permanent panel that rests only on a set, because hiding the set would leave it floating.
- **Ground cuts:** where the surveyed hill runs through your rooms, add `"cuts": [{ "outline": [[x, y], ...], "top": 4.83 }]` to `hero.json`. Outlines use the Blender axes below, `top` is a world height. They end up in `index.json`, and `cutGround(field, index.cuts)` applies them. It must run once on the decoded height field, before the terrain mesh or a World is made from it, on the client and in the simulation alike.

The worked example is `tools/city/heroes/example/`. Copy its `model.py`.

## Steps

Run everything from the repository root.

```sh
# 1. Claim the footprint. Writes tools/city/heroes/old-main/hero.json with the real outline and measured heights.
node --experimental-strip-types tools/city/buildings/hero.ts new old-main c21159

# 2. Model it. Your script writes model.glb next to hero.json.
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 --python tools/city/heroes/old-main/model.py

# 3. Compile it. Stops on errors, lists anything that disagrees with the survey, and puts it into the running city.
tools/heavy.sh node --experimental-strip-types tools/city/buildings/hero.ts build old-main
```

`new` takes several ids when one model covers several footprints. The first id keeps the building's place in the city. The others disappear. The city compiler picks up every folder that has a `model.glb`; until yours does, the ordinary generated building stands there.

`build` rebuilds the tiles your hero stands in together with its mesh, checks the whole city, and swaps it in at the end, so walls and picture always match. If anything is wrong the old city stays. In a full compile an unfinished hero is left out with a message, and the ordinary building stands there. Do not write `.mesh` or `.panels` files into `assets/built/city/buildings` yourself.

You own `tools/city/heroes/<slug>/`. Commit the script, `hero.json` and `model.glb`.

## Space

- Metres. The origin is the middle of the footprint's bounds, at the measured ground height.
- In Blender: x is right, z is up, and **+y is the front**. `new` turns the building so +y faces the nearest street. If the real front is elsewhere, change `yaw` in `hero.json` by a quarter turn (1.5708) and swap the outline to match, or just model it facing another way.
- `hero.footprints` holds the real outlines in these axes. Build on them. Do not invent a plan.
- Ground is rarely flat. Take foundations down to `groundMin`, as the example does.

## Panels

Every object with a custom property named `panel` is one breakable piece. Aim for 2 to 4 m wide and one storey tall. Its origin must be the middle of the panel. In its own space x runs along it, z is up and +y faces outdoors. Turn it about the vertical and tilt it about its own x, nothing else, and apply scale.

| Property | Needed | Meaning |
|---|---|---|
| `panel` | yes | `wall` `window` `door` `floor` `roof` `column` `stair` `parapet` `partition` `rail` |
| `build` | yes | What it is made of, from `BUILDS` in `src/shared/city.ts`. Sets chunks, broken edge, sound, weight and strength |
| `storey` | above ground | 0 for the ground floor. The floor you stand on in storey 1 is `storey` 1. The roof is one more than the top storey |
| `size` | advised | Length, height, thickness for upright panels. Width, depth, thickness for floors and roofs. Without it the mesh bounds are used, which is wrong if trim sticks out |
| `opening` | for holes | `[x0, z0, x1, z1]` from the panel's middle. One per panel. Bullets and people pass through it |
| `outline` | odd shapes | Convex, as x,z pairs for upright panels and x,y pairs for flat ones |
| `supports` | rarely | Names of the panels that hold it up, separated by commas |
| `health` `mass` `need` | rarely | Override the values that follow from `build` and size. `need` is the share of supports that must stand |

Supports are worked out from what touches what. A panel rests on panels of the same or a lower storey directly underneath, within 30 cm. The compiler refuses a panel that touches nothing, and tells you its name. Walls and columns must carry floors: a wide room needs columns or beams, as in the real building.

Windows and doors are separate panels that fill a wall's `opening`.

## Everything else hangs on a panel

Any object without `panel` must be a child of a panel, at any depth: trim, cornices, lamps, railings, furniture, books. It falls when that panel breaks. An object with no panel above it is an error, which is how we avoid floating pieces.

Add `inside = 1` to whatever only shows from indoors. It loads when someone gets close or a wall opens, and children inherit it. Walls between rooms are panels of kind `partition`, normally with `inside = 1` as well.

An object named exactly `far`, with its children, is an optional simple model for distances beyond about 300 m. Leave it out and one is made from the panels. Towers and other landmark shapes are worth doing by hand.

## Furniture collision

A large furnishing can be a breakable panel in its own right. Use a `partition` and give it the full solid size. A loose child may instead set the integer custom property `furniture = 1` on its mesh. Give each piece its own node and parent it to the panel that holds it. The compiler fits an upright oriented box to its transformed bounds. The bottom stays where it was modeled, including for a car raised on a lift. A child box disappears with its parent and has no separate damage pool. Set `furniture = 0` to opt out on a mesh or the owning panel.

The compiler recognizes the existing named desks, counters, lockers, shelves, tables, sofas and similar large pieces. It keeps existing structural panels and adds a hull where a narrow pedestal alone would miss a tabletop. For batched `inside` floor meshes, paired horizontal right triangles sharing a diagonal can supply a separate rectangular table volume. Tops must be 0.5–1.23 m above the floor, 0.85–5 m long and 0.4–1.85 m deep. This keeps aisles open and excludes scattered books and small props. Use explicit nodes for irregular furniture. Client-only dressing created after compilation needs a corresponding authored mesh to become solid.

**Tile format.** Version 1 reserves 16 little-endian 32-bit header words. Words 9 and 10 (zero-based) give the byte offset and row count of an optional table following the four-byte-aligned client payload. Zero rows are valid for an older tile. Each row is nine words (36 bytes). Word 0 is the owner's tile-wide panel index, word 1 is a surface enum index, words 2–4 are the world centre, words 5–7 are the half sizes and word 8 is yaw in radians. The last seven words are float32. Bit 8 of word 1 marks a panel that already supplies the solid itself and the remaining words are unused. This extension preserves the panel array, support ids, named sets, mesh ranges and client payload. Both the hero's standalone panels and its published tile carry the same table. The safe-swap checker compares them.

## Materials

Name the Blender material. Nothing else about it is read, and texture coordinates are generated at true size.

`layer#rrggbb@dirt!glow`, for example `ashlar#c9b896`, `paint#e8e4da@0.6` or `paint#ffd9a0!0.8`.

- `layer` is a name in `src/client/world/buildings/palette.json`. If you need one that is missing, say so in your report.
- `#rrggbb` is the average colour you want to see on the wall, as sRGB. Take it from a photo in shade, not in full sun.
- `@dirt` runs from 0 to 1 and defaults to 0.3. Rain streaks and grime follow it.
- `!glow` is for lamps and lit signs.
- `glass` or `glass#rrggbb` is a pane. Use it only on window and door panels.

Signs are geometry. Each brand has exactly one letter changed, and so does the university.

## Budgets

| | Triangles |
|---|---|
| Outside, near | up to 60,000, or 150,000 for Old Main, the stadium and the courthouse |
| Inside | up to 120,000 |
| `far` | up to 1,500 |

Between 200 and 3,000 panels is normal. Bevel edges that a player can touch. Do not model what the texture already shows, such as mortar joints or siding laps.

## Kit

`hero_kit.py` has the common pieces, and any mesh with the right properties works just as well.

| Call | Makes |
|---|---|
| `Hero(folder)` | Empty scene, `info` from `hero.json`, `footprints` |
| `wall(name, a, b, z0, z1, build, outside, inside, thickness, storey, opening)` | A wall from `a` to `b`. Go clockwise seen from above so outdoors is on the left. `opening` here is measured from the wall's bottom |
| `fill(name, wall, build, kind, frame, pane, bars)` | The window or door in that wall's opening |
| `flat(name, low, high, z, build, top, under, thickness, storey, kind, tilt, turn)` | A floor or roof with its upper face at `z`. `tilt` lowers its +y side |
| `boxes(name, parts, parent, **properties)` | Trim or furniture as `((low), (high), material)` boxes in the parent's space |
| `material(spec)` | A named material, checked against the palette |
| `save()` | `model.glb` |

## Before you hand it over

1. `hero.ts build` prints no `check:` lines, or your report explains each one.
2. One missing wall leaves the building standing. A missing ground storey brings it down. The compiler tests the second.
3. You looked at it at eye height next to a reference photo.
