# Room furniture

Run from a complete checkout. The audit reads the published tiles, including the mesh index ranges for the interior of each named building. Output is JSON Lines, one record per building or mission overlay. Several missions can load the same tile.

```sh
mkdir -p reports/furniture
tools/heavy.sh node --experimental-strip-types tools/furniture/audit.mjs >reports/furniture/inventory.jsonl
tools/heavy.sh node --experimental-strip-types tools/furniture/bench.mjs
tools/heavy.sh node --test --import ./tests/fixtures/legacy-speed.mjs --experimental-strip-types --no-warnings tests/missions/room-*.test.* tests/missions/rooms-12.test.ts
```

- `before` lists where the current picture needs collision beyond the base tile. Each entry gives the owner panel and world x, y, z in metres. A chair may have separate seat and back entries. A stage-only item with a null panel is matched to the slab under its centre at load time.
- `remaining` lists unmatched entries after loading. `reserved` identifies seats deliberately kept free for scripted occupants in the named mission. `conditional` reports Arba pieces large enough to matter that are only shown sometimes.
- `bare` flags solids without matching drawing evidence. For batched geometry the check looks for a vertex on the same panel in or within 7 cm of the hull. It can miss a wrong shape next to another mesh. For named props it compares the owner and transformed bounds.
- The count is of candidate volumes, not unique models. Rectangles are recovered from pairs of horizontal triangles on a floor mesh with a foot near the floor. Curved shapes, stage scripts outside the explicit lists, partially covered pieces and transient visibility require inspection in play. Mission membership means the tile was loaded, including nearby scenery.
- `room-marks.test.ts` samples local approaches to declarative placements. It cannot inspect the result of an arbitrary script. Separate tests walk the clubhouse crowd and the ballroom leader's route. `room-doors.test.mjs` checks crossings at the threshold and 30 cm on either side.

## Updating a city or prop list

The city remains read-only. Run these in order and commit the changed shared JSON files together. The generators read the same panel IDs as the client. A new lean build already has the adjusted room positions and writes the `arranged` flag. The old lean packs need the matching displacement at decode time.

```sh
tools/heavy.sh node --experimental-strip-types tools/furniture/packed.mjs --write
tools/heavy.sh node --experimental-strip-types tools/furniture/arrange.mjs
tools/heavy.sh node --experimental-strip-types tools/furniture/catalogue.mjs --write
tools/heavy.sh node --experimental-strip-types tools/furniture/campus.mjs --write
tools/heavy.sh node --experimental-strip-types tests/missions/rooms-12.solids.ts
```

Repeat the audit and tests. Inspect altered passageways at both graphics settings. The campus seating generator also reads the nine recorded library paths. Refresh them as described in `tests/missions/rooms-12.ways.ts` when those routes change.
