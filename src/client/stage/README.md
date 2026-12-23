# Client staging

The module is a presentation consumer. It never sends input, sets objectives, moves the camera, edits simulation snapshots, plays sound or draws prompts. The game owns the lifetime of the scene and reloads it on mission change.

## Cue flow

Each mission has a score under [missions](missions). A score reads the current [Frame](score.ts) and describes visible objects by stable key. The client reconciles that list each frame. An absent item is removed, including its local light or skeleton. Keys describe props, never network entities. A string placement resolves a snapshot prop first, then an authored mission area. A missing mark produces no object. Use explicit props for moving targets. A shot prop's position is its aim point, whereas a use area is often a standing position.

The timeline owns a per-mission map of observed phase names to simulation ticks. The clock uses 30 Hz simulation time, so pausing does not advance a performance. A reset clears the map, characters, transient props and speech. The next snapshot reconstitutes current objective start actions, boss phase entry, prop state, people, ladder state, duel and pickups. A survive objective's replicated progress reconstructs its exact clock, including a batch that delivers multiple cues at once. Script objectives with no elapsed time and optional past branches cannot be reconstructed exactly from those fields. See [the handoff](../../../tests/stage/REPORT.md).

Hero controllers are loaded lazily in [venues.ts](venues.ts). The building API also edits prediction when it changes a set. Until a set is absent from the loaded collision data or its panels have been removed by the host, staging leaves it alone. The theatre and Kellam companion receives its own copy of the Kellam panel centres for the lean. The stage also mounts the stadium, Strahan, Alkek, LBJ, Arba, district and storefront controllers. A collapse, panel break, blackout or reset is delivered to the relevant controller. With the current courthouse bake the deck and striped roof are already on the north side. The controller checks the named awning panels against the bench mark before using that deck. Older packs get a freestanding cloth at the north mark.

The glass boat cutaway substitutes a canopy-free index list on the local occupied hull at pitches of −0.06 radians or lower. The hull, a shared draw with another boat, collision and shadow draw stay intact. For a carried person [carry.ts](carry.ts) reads the current shoulder matrix of the render rig. A player without a loaded rig uses the carrier's stance and heading until that socket becomes available.

## Lines

Audio or a face renderer can import the small event module directly.

```ts
import { onStageLine } from '../stage/lines.ts';

const unsubscribe = onStageLine((cue) => {
  if (!cue) {
    // Cancel pending speech and clear mouth poses on reset.
    return;
  }
  const { mission, speaker, id, tick, position, duration, source, entity } = cue;
  // The receiver resolves its own audio asset and the exact sample length.
});
// On teardown
unsubscribe();
```

One callback per line, in transport order, on the next stage update. The returned position is a copy in world metres at approximate mouth height. Tick is the newest received simulation tick. Duration is a reading-time estimate in seconds. Prefer the clip duration when available. The source is player or soldier with a numeric ID, actor with its stage key, mark for an authored off-camera voice, or party when only a listener location is available. Keep the provided subtitle ID unchanged. The subscription provides metadata only. The local actor rig modulates its talk shape while a line is active.

## Soldiers and the cast

[Company](company.ts) directs live soldiers through the army renderer’s stageSoldier API. [Blocking](blocking.ts) chooses the gesture from the active phase, unit, named boss and passive pose. Leaving a performance, a reset or loss of a soldier returns the slot to its snapshot pose. The trial uses the Pilgrim captain. Named bosses stay in their army draw.

Some roles have no combat slot at the time they appear. They include the Quartermaster before the fight, the stadium herald and marshal, the rescued man in mail and the people at the library tables. These missions also initialize the real Army renderer with a separate presentation context, a short local soldier view and a maximum of 16 staged roles. The renderer uses its Low pack for these roles at every tier. The cast has its own ID space, receives no damage or input, and yields to a live named boss. The extra renderer has a memory cost even when its cast is off camera. The Alkek companion currently batches stationary figures with the furniture. The adapter skips the baked robe and upright quill triangles in the eight work areas and the static bell inside the new moving bronze when the companion mounts. If the building owner separates that geometry, remove the corresponding filter in venues.ts.

## Wardrobe and tests

[people.py](../../../tools/models/props/people.py) takes the packed parts generated by the army pipeline and the existing skin atlas. Set ARMY_CACHE to the directory containing packed and joints.json. Use the army Python environment and run through the shared heavy wrapper.

```sh
tools/heavy.sh tools/characters/army/.venv/bin/python -B tools/models/props/people.py
node_modules/.bin/tsc --noEmit -p tests/stage/tsconfig.json
node --test --experimental-strip-types tests/stage/stage.test.ts
node tests/stage/shots.mjs 01 02 03 04 05
node tests/stage/review.mjs 01 03 04 05 06 07 08 09 10 12 15
node tests/stage/bench.mjs final
```

The 24-byte part vertices keep the army position, normal, indices and weights. The UV word becomes sampled RGB plus the material number. The last three bytes hold a signed talk displacement. Joint rotations are signed 16-bit local quaternions, twelve samples per cycle with a pelvis translation. The wardrobe and motion data are local Vite assets. No external host or runtime model download is needed.
