# Client staging

The module is a presentation consumer. It never sends input, sets objectives, edits simulation snapshots or plays sound. Only a scene in [film](film) may move the camera, and only on the machine that plays it. Read docs/PLAYBOOK.md first. The game owns the lifetime of the scene and reloads it on mission change.

## Film

A mission starts things with ordinary signals. The simulation runs on and never learns whether anybody watched.

| Signal | What happens |
|---|---|
| `film/<id>` | The scene of that name in [film/index.ts](film/index.ts), with its own camera. Only when the signal arrives live, never after a restore or a late join |
| `moment/<id>` | Something staged around the player, who keeps control. [moments.ts](film/moments.ts) picks the place they are most likely to look at |

**Never wait for a film by counting seconds.** It can be skipped from the first frame by holding Space, E, Enter or the pad's first button, it is refused when somebody dangerous is within 12 m, and it ends when its player is hurt. Wait for a fact instead.

### Openings and endings, the short way

One file per mission in [film/scenes](film/scenes), two exports, one line each in [film/index.ts](film/index.ts). What they should tell is in docs/references/openings-and-endings.md.

```ts
import { arrive, ending, opening, take } from '../compose.ts';

export const open = opening('Toll Road', [
  take(4, { from: [10, 2, 5], to: [9.2, 2, 5], look: [0, 1.4, 0], lens: 'portrait', sharp: [0, 1.4, 0] }),
  take(6, { from: [14, 1.9, 9], look: [-30, 3, -40], lens: 'wide' }),        // behind the players, looking at the goal
], { facing: 1.2, grade: { stops: -0.3 }, noises: [{ at: 0.8, id: 'hazard/click', position: [0, 1, 0] }] });

export const end = ending([
  take(5, { from: [0, 2, 0], to: [-2, 2.4, 0], look: [20, 1, 0] }),
  take(10, { from: [-2, 6, 0], to: [-18, 16, 4], look: [40, 0, 0], lens: 'wide' }),   // back and up, black before it stops
]);
```

- World metres and seconds. Lenses: `wide` 28 mm, `normal` 40, `portrait` 75, `long` 135, or degrees of picture height.
- Send the opening with `{ signal: 'film/<id>' }` in the first act's `arrive`. Register an ending under the mission's id in `ENDS`: it plays when the mission is complete and the menu waits for it. An ending that must come earlier can also be sent as a signal. Nothing may hurt anybody during either.
- An ending leaves the player's own camera without a cut and goes black while something still moves.
- `...arrive(start, yaw, goal)` gives Left 4 Dead's nine seconds: out of the air, down behind the party, into one head.
- `dress` puts things on the set, `star` lets the player's own body act. `place: around()` makes x, y, z mean right, up and behind the player, wherever they are. A place whose `origin` and `yaw` are getters is read every frame, for the camera and for the things on the set. `aboard(ctx, bus, otherwise)` makes one for a vehicle.
- **`dress` runs once, while the mission loads.** Its things stay in the scene, hidden, so that no shader and no texture is made during play. List the scene in `SETS` in film/index.ts; a test checks this against the missions' signals. It returns `{ begin?, update?, end? }`. Lights, smoke and everything else that counts while it exists go on in `begin` and off in `end`.
- `roll` tilts the camera to its side, in degrees. `grade.fill` is the soft light beside the lens: the renderer decides it in play (`render.fill` is null), 0.15 in scenes, close to 0 for a face with a dark side. `spread` 5 to 6 is a real close-up, 2 to 3 a medium shot.
- Look at it: `node tests/stage/film.mjs --mission 02-toll-road --live --scene <id> --seconds 14`, or stills with `--stills 1,4,8`.

### A scene

One file with the shots, and one with the acting if a player performs in it. See [wake.ts](film/scenes/wake.ts) and [wake-acting.ts](film/scenes/wake-acting.ts).

- `place` is the scene's own frame. Everything else is in metres from there, with y up from the floor.
- `shots` start at a time in the scene, not in the shot, so a cut can fall in the middle of an action. `lens` is the height of the picture in degrees: 38 is 35 mm, 27 is 50 mm, 16 is 85 mm. `focus` is a point, `range` what stays sharp around it, `spread` how soft the rest is, `hand` how unsteady the operator.
- `control` is when the player's keys work again. `home` is how long the camera takes to become the player's own. It may start earlier and end later, so there is no visible cut.
- `star` is a performance by the player's own body. Keys say where hips, head, hands and feet are and which way they point. Arms and legs are solved, and breathing, drifting and eye movements are added. `weight` hands the body back to the game's animation at the end.
- `noises` and `lines` go to `onStageSound` in [lines.ts](lines.ts), with a world position. A null means that the scene was skipped and its sounds should stop.
- `grade` is the picture's look during the scene.

### Moments

`spots` are the places where it can happen. Before it starts it may move to a better one, and it starts as soon as somebody looks. After `patience` seconds it plays for the corner of the eye, or with `unseen: 'drop'` not at all. `draw` gets the frame of the scores below, so it uses the same actors, props and lights.

### Walks: one shot from behind, and the player plays

For a way that should look like a film and must not be one ([walk.ts](film/walk.ts), used by [gladiator.ts](film/scenes/gladiator.ts)). The player keeps every control. While `on(frame)` is true the camera comes closer on its own line, so it cannot end up in a wall, the lens gets longer and `look(frame)` sets the light, for example white for half a second when a gate opens. It fades in and out without an edge.

### Quiet scenes

Whoever stands still and looks at something that matters gets it closer: [gaze.ts](film/gaze.ts). Only the lens moves, never the view. A step ends it, and with reduced motion it does not happen. `worth()` in [morning.ts](film/morning.ts) lists what is worth it in mission 1, with the metres of world that belong in the picture.

While nobody is armed and nothing is wrong, people walk at half the stick unless they sprint, and [touch.ts](film/touch.ts) lets a hand trail along a wall or rest on a railing. `HOLDS` lists places worth touching.

### Recording

```sh
node tests/stage/film.mjs --scene wake --live --walk wake --seconds 54 --out refs/shots/stage/film/opening
tests/stage/film-stills.sh wake 0.6,3.1,8.4 --tier low        # half a minute: it skips what nobody looks at
node tests/stage/film.mjs --scene wake --live --walk balcony --from 26 --seconds 48   # walks there, then films
node --test --experimental-strip-types tests/stage/film/film.test.ts
node tests/stage/film/run.mjs scenes.test.ts
node --experimental-strip-types tests/stage/film/route.mjs wake
node --experimental-strip-types --no-warnings tests/stage/film/way.ts 04-new-year tunnel 0.4   # a whole walk in the real simulation, in seconds and without the GPU
```

The recorder steps the page's clock one frame at a time, so the result has its real speed however busy the machine is. `--live` uses the real mission. `route.mjs` walks the recorder's route through the real collision first.

## People

`f.actor(key, role, place, pose, yaw)`. The key decides who somebody is and stays that person until the mission starts again. **Nobody appears twice** while there is anybody else for the part, so four `student`s are four different students.

| Roles | |
|---|---|
| `someone` | Anybody, a different one for every key |
| `woken` | Out of bed a minute ago: dressing gown, coat over pyjamas, blanket, bare legs, one shoe |
| `resident` | The woken and people who are already dressed |
| `sprinter` | Who runs for their life: only people who can, nobody over fifty. When all are out, one is seen twice |
| `elder`, `nurse`, `coach`, `janitor`, `courier`, `rancher`, `office` | What they say |
| `neighbour`, `student`, `roommate`, `prisoner`, `mechanic`, `owner`, `cook`, `held0` to `held7` | As before, with new people |
| Any id from [cast.py](../../../tools/characters/people/cast.py), such as `robe` or `shawl` | Exactly this one |

| Poses | |
|---|---|
| `wait` | They live: weight from one leg to the other, a look at the fire and away, a hand over the mouth, arms round themselves, some film. What they choose depends on fire and soldiers near them. **The best choice for most** |
| `stand` | Only stands |
| `cold`, `mouth`, `head` (both hands on it), `shawl`, `film` (phone up), `call`, `talk`, `point`, `beckon`, `help` (both arms), `cough`, `breathless`, `bang` (on a door), `listen` (at a door), `child`, `bag`, `comfort` (an arm round somebody on the left) | Standing |
| `hug` | Two within 2.6 m who both ask for it hold on to each other. They find each other. Never ask for `hugged`: it is what the second one becomes, and nobody answers it |
| `kerb`, `despair` (kerb, head in the hands), `huddle` (kerb, wrapped up), `floor`, `floorHug`, `sit` (chair height, as before), `tend` (kneels, hands at work), `lie` (on the back, hurt), `hide`, `cower`, `yield` (on the knees, hands on the head) | Low |
| `lead` with `led` | One pulls the other along by the hand. Put them within 2.6 m of each other: `led` is placed behind `lead` and goes the same way. **`lead` alone has a child at the hand** |
| `clutch` | Holds on to the arm of whoever is nearest, with both hands |
| `case` | Drags a suitcase that is too heavy, and brings it along. `yaw` is the way they go; moving, they walk backwards with the face to it |
| `push` | Leans into the back of a car and heaves three times, without moving. The hands are 0.6 m ahead at the height of the chest |
| `lines` | Learns lines: eyes on a script, then up with the words on the lips. The script is in the hands |
| `shake` | Arms round themselves and cannot stop trembling. With `comfort` 0.42 m to the right of them somebody holds them |
| `bread` | Kneels, tears a piece of bread and holds the larger half out, once in eleven seconds. Give it for one or two rounds at a time |
| `sitShake`, `sitHold` | On a seat, in a car or a bus: trembles, and holds somebody who sits 0.46 m to the left |
| `asleep` | Asleep on the floor, sunk to the left on to somebody who sits there (`floorHug`) with them 0.4 m to the right |
| `hark` | Stands and looks up to where a noise comes from. For some seconds |
| `start` | Sits in a car, turns the key, hits the wheel. The place is 0.5 m below the hips on the driver's seat, `yaw` the car's |
| `startle` | A fright: each a little later than the other they duck with the arms over the head, then stare towards `yaw`. All are up again after 1.45 s. Move them after that and it becomes `flee` by itself |
| `frozen` | Stands rooted, hands half up. Runs as soon as you move them |
| `trip` | Stumbles at a run, is on hands and knees after 0.7 s (slide the place 1.5 m meanwhile) and looks back until the pose changes |
| `haul` with `hauled` | One pulls the other up, 1.6 s, both at the same moment and within 2.6 m. The fallen one keeps the place, the helper is put 1 m in front. The times are in `FRIGHT`, folk/mind.ts |
| `urge` | Runs, looks back over the shoulder and waves the others on. For one or two seconds. Standing still they wave towards you |
| `against` | With the back against something that will not open. `yaw` away from it, 0.15 m in front of it |
| `walk`, `run`, `flee` (looks back), `glance` (walks quickly and looks back), `limp`, `pace`, `support` (an arm round somebody beside them), `carry` | Moving. The steps follow the distance covered, so any speed works, and most standing poses keep their arms while walking |

Turning, looking, starting at shots and stepping out of the way of a running player are done for you. Nobody turns to the player with the whole body: `yaw` is where they stand, the head does the rest. One exception: whoever says a line in `wait`, `stand` or `talk` with the player behind him turns round for it and back again afterwards, unless the mission has put him face to face with somebody: then he is speaking to that one. `f.actor(..., { pitch: 1.5 })` or `roll` still lays somebody down stiffly.

How somebody flees depends on who they are and how fast you move them: above 4.6 m/s a sprint or one with flailing arms (up to 7.4), below that five others, two of them for people without shoes. Whoever is over 60 walks fast up to 3.4 m/s. `limp` above 1.9 m/s is a hobbling run.

**Something terrible near by:** [shock.ts](shock.ts) runs over the finished notes of every mission, so nothing has to be written for it. Within 0.3 to 0.9 s people duck, step back, freeze, raise a hand to the mouth or pull a neighbour down, and go on looking there. Some leave for a corner that hides them, stop with their hands up when a soldier would come within 2 m, and come back after a good minute. A scene that needs its people as they are sets `f.nerve = 'eyes'` (only eyes and head) or `'still'` (nothing) for as long as it lasts, or `nerve` on one note. Whoever sits on a loose `chair` stays on it.

**A whole crowd in panic:** [panic.ts](panic.ts). Say what they run from, which ways are free, where it is over and who is there, and call `panic(f, 'street', PLAN, f.age('signal'))` in every picture. Who ducks how late, who freezes (at most one in five) and is dragged along, who falls and is pulled up, who runs into whom and who holds whom in the end follows from `seed`. Keep the plan a constant: it is rehearsed once. `node --experimental-strip-types tests/stage/panic-plan.mjs <module with export plan> out.png` shows it from above in a second. Then ask the real level whether anybody goes through something solid, stops in a gap or runs towards the danger: `tools/cloud/send.sh node --experimental-strip-types --no-warnings tests/stage/panic-walls.ts <mission> <module with export plan> [act]`. An example is `tests/stage/plans/car-park.ts`. The check knows the level as the act begins: doors that open later and cars that drive are not in it.

The simulation often stops two people metres apart. [meet.ts](meet.ts) walks them the rest of the way, on the stage only: `embrace(f, 'father', noteA, noteB, seconds)` brings both to their middle, lets them hold each other and says how long ago they let go; `approach` stops at any distance you name; `along(way, metres)` leads somebody round a counter; `since(f, key, now)` remembers when something was first true. All of it is forgotten when the clock goes back.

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

One callback per line, in transport order, on the next stage update. The returned position is a copy in world metres at approximate mouth height. Tick is the newest received simulation tick. Duration is a reading-time estimate in seconds. Prefer the clip duration when available. The source is player or soldier with a numeric ID, actor with its stage key, thing (a telephone, a radio, a door somebody stands behind), air (off the screen on purpose), or party when nobody is there: from the players' side, quietly. It is never the goal, because a voice leads people on. Keep the provided subtitle ID unchanged. The subscription provides metadata only. The local actor rig modulates its talk shape while a line is active.

**Whose mouth it is.** A line comes out of somebody who is there. If the speaker's name is the key or the role of somebody on the stage, nothing has to be done. Otherwise the mission says it in `voices`, by speaker or by the whole sentence: a group of soldiers (`gate`, `gate*`, `gate:sergeant`), a person (`mate`, `runner*`), a thing (`@radio`) or `air`. Of several the nearest one speaks. See [voices.ts](../../sim/voices.ts). When a soldier dies in the middle of his sentence, `onStageCut` tells voice and subtitle to stop. Every line of a mission with who says it, without pictures: `node --experimental-strip-types --no-warnings tools/lab/speakers.ts 03 --seconds 40 --crews 1`. A `?` means that nobody of that name was there and the nearest one said it.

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
