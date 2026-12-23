# Client staging

The module is a presentation consumer. It never sends input, sets objectives, moves the camera, edits simulation snapshots, plays sound or draws prompts. The game owns the lifetime of the scene and reloads it on mission change.

## Cue flow

Each mission has a score under [missions](missions). A score reads the current [Frame](score.ts) and describes visible objects by stable key. The client reconciles that list each frame. An absent item is removed, including its local light or skeleton. Keys describe props, never network entities. A string placement resolves a snapshot prop first, then an authored mission area. A missing mark produces no object. Use explicit props for moving targets. A shot prop's position is its aim point, whereas a use area is often a standing position.

The timeline uses the 30 Hz simulation tick. A reset clears the previous cues, actors, local lights and speech. A new frame reads the objective, props, people, vehicle pose, boss phase, ladders, duel and pickups. Survival progress gives an absolute clock. At a mid-script join the next unique timed line or mission signal recovers the missing start tick. This correction backdates earlier unconditional signals without republishing old dialogue. A conditional trigger or repeated signal cannot identify the clock. When no script age is replicated there can be an interval of incorrect staging before that first unambiguous cue.

## Buildings and controllers

[SetState](sets.ts) copies the booleans in snapshot.heroSets. On the first snapshot and after the buildings module restores broken panels, every entry reaches city.showSet or city.hideSet. Subsequent updates send only changes, including distant buildings and new set names. A packet without heroSets leaves the last state intact. These city API calls also update local prediction. Staging makes no independent decisions about collision panels or when an area is cleared.

[Venues](venues.ts) applies the same switches to portable equipment, actors, occupation lights and controller power. The stadium companion takes its tournament or prison option at installation, so a change replaces that controller while retaining incoming damage events. The theatre and Kellam companion receives a private copy of the relevant panel centres for the lean. The courthouse and east block have separate controllers so the forge and courtyard fires can go out independently. Both receive the same power and broken-pane events. The [campus host](campus.ts) reads the Quad and Old Main light lists, culls distant lamps and registers each on/off probe volume only within its room footprint and storey. The animated casting replaces the library’s static bell under its fixed beam.

The vehicle renderer now fades the local glass boat roof. Legacy boats without that controller can still substitute a canopy-free index list at downward pitches of at least 0.06 radians. A shared draw with another boat stays intact. For a carried person [carry.ts](carry.ts) reads the current shoulder matrix of the render rig. A player without a loaded rig uses the carrier's stance and heading until that socket becomes available. [Reach](reach.ts) solves upper arm and forearm rotations for civilian grips in the actor’s local frame, subject to actual arm lengths.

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
tools/heavy.sh node --experimental-strip-types tests/stage/play.mjs 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15
TAG=-after tools/heavy.sh node --experimental-strip-types tests/stage/play.mjs 9 8 10 5 2
node tests/stage/bench.mjs final
```

The 24-byte part vertices keep the army position, normal, indices and weights. The UV word becomes sampled RGB plus the material number. The last three bytes hold a signed talk displacement. Joint rotations are signed 16-bit local quaternions, twelve samples per cycle with a pelvis translation. The wardrobe and motion data are local Vite assets. No external host or runtime model download is needed.
