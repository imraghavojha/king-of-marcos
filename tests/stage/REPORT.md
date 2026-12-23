# Campaign staging review

## Third pass

[play.mjs](play.mjs) runs the mission authors' three pilots at skill 0 in muted Chrome, with the full client, live solo worker, normal collision-tested camera and HUD, WebGPU Low and a 960 × 540 viewport. The pilot sends one input per simulation step, batches rendering, and saves a frame for each objective and at selected moments. It knows the route. This is an automated first-look review of what the player sees, without a human playtester or a multiplayer session. The [run logs and images](../../refs/shots/stage/pass3) are local evidence. Runs used seed 1 except Toll Road, which used the opening film's seed 2. The shared checkout was changing throughout the runs.

## Five moments revisited

| Moment | What the first run showed | What changed and what remains |
|---|---|---|
| 02 · Wave the ambulance through | [Empty road](../../refs/shots/stage/pass3/02-toll-road/030.jpg). The van stopped behind the player. | [The marshal signals](../../refs/shots/stage/pass3/02-toll-road-after/030.jpg) and the [ambulance passes on the right](../../refs/shots/stage/pass3/02-toll-road-after/031.jpg). Added a longer route through the cleared lane, alternating reflections, side lockers, mirrors, grille and headlights. The van remains a simplified prop. |
| 05 · Follow the bubbles | [Fog swallowed the trail](../../refs/shots/stage/pass3/05-still-water/011.jpg). | [Breaking water](../../refs/shots/stage/pass3/05-still-water-final/011.jpg) now forms staggered groups past the starboard rail. The last vent stops on the silence cue. The first revision still lined up with a canopy bar, so the trail starts farther out. |
| 08 · Watch the play | [From the gallery](../../refs/shots/stage/pass3/08-command-performance/006.jpg), the flat almost completely covered the deaths. The truck had drifted away from its carriers. | [Two actors take the truck](../../refs/shots/stage/pass3/08-command-performance-after/006.jpg) by its hand rails and the [last verse](../../refs/shots/stage/pass3/08-command-performance-after/007.jpg) plays downstage of the flat. The audience responds in waves. A post can still frame out the Herald and the cast is small from the rail. |
| 09 · Wait for his keys | [An empty desk](../../refs/shots/stage/pass3/09-top-down/013.jpg) and the back of a head at the bottom of the frame. | The guard takes the open space beside the desk and [pours toward the player](../../refs/shots/stage/pass3/09-top-down-after/013.jpg). His wrists follow the flask, cup and keys. [Close inspection](../../refs/shots/stage/pass3/checks/desk.png) shows that his fingers still intersect the cup rim. |
| 10 · Let the snow settle | [The witness stood inside the player's silhouette](../../refs/shots/stage/pass3/10-epiphany/037.jpg). The lamp vanished as the objective advanced. | [She stands by the kitchen doorway](../../refs/shots/stage/pass3/10-epiphany-final/037.jpg) and reaches to turn the bulb. The [pendant stays lit through the exit](../../refs/shots/stage/pass3/10-epiphany-final/038.jpg), including when the light cue and the next objective arrive together. Smoke can obscure the turn. |

## Solo run evidence

All 15 missions ran from spawn to completion. The first pass recorded 548 frames, including the final view in each mission, and four checkpoint restores. All fifteen original session logs reported no browser errors. Each number below opens a contact sheet in chronological order. The corresponding log lists each frame number, objective, input tick and health. The elapsed time below counts pilot input ticks at 30 Hz, including replays and accelerated passages. It is not a prediction of human play time.

| Sheet | Mission and frame log | Elapsed | Restores |
|---|---|---:|---:|
| [01](../../refs/shots/stage/pass3/01.jpg) | [Quiet Hours](../../refs/shots/stage/pass3/01-quiet-hours/run.log) | 4m 40s | 0 |
| [02](../../refs/shots/stage/pass3/02.jpg) | [Toll Road](../../refs/shots/stage/pass3/02-toll-road/run.log) | 5m 10s | 0 |
| [03](../../refs/shots/stage/pass3/03.jpg) | [Dine In](../../refs/shots/stage/pass3/03-dine-in/run.log) | 5m 16s | 0 |
| [04](../../refs/shots/stage/pass3/04.jpg) | [New Year](../../refs/shots/stage/pass3/04-new-year/run.log) | 7m 07s | 0 |
| [05](../../refs/shots/stage/pass3/05.jpg) | [Still Water](../../refs/shots/stage/pass3/05-still-water/run.log) | 5m 32s | 0 |
| [06](../../refs/shots/stage/pass3/06.jpg) | [Home Court](../../refs/shots/stage/pass3/06-home-court/run.log) | 8m 10s | 1 |
| [07](../../refs/shots/stage/pass3/07.jpg) | [High Water](../../refs/shots/stage/pass3/07-high-water/run.log) | 6m 15s | 0 |
| [08](../../refs/shots/stage/pass3/08.jpg) | [Command Performance](../../refs/shots/stage/pass3/08-command-performance/run.log) | 6m 13s | 1 |
| [09](../../refs/shots/stage/pass3/09.jpg) | [Top Down](../../refs/shots/stage/pass3/09-top-down/run.log) | 7m 03s | 0 |
| [10](../../refs/shots/stage/pass3/10.jpg) | [Epiphany](../../refs/shots/stage/pass3/10-epiphany/run.log) | 9m 32s | 2 |
| [11](../../refs/shots/stage/pass3/11.jpg) | [Last Mile](../../refs/shots/stage/pass3/11-last-mile/run.log) | 12m 14s | 0 |
| [12](../../refs/shots/stage/pass3/12.jpg) | [Quiet Floor](../../refs/shots/stage/pass3/12-quiet-floor/run.log) | 7m 32s | 0 |
| [13](../../refs/shots/stage/pass3/13.jpg) | [Bus Loop](../../refs/shots/stage/pass3/13-bus-loop/run.log) | 8m 33s | 0 |
| [14](../../refs/shots/stage/pass3/14.jpg) | [Office Hours](../../refs/shots/stage/pass3/14-office-hours/run.log) | 10m 27s | 0 |
| [15](../../refs/shots/stage/pass3/15.jpg) | [First Day](../../refs/shots/stage/pass3/15-first-day/run.log) | 10m 51s | 0 |

The [five repeat runs](../../refs/shots/stage/pass3/after.log) and [two last checks](../../refs/shots/stage/pass3/final-pair.log) also finished. The tests use real input, movement and damage. The camera follows the authors' look marks while idle. A wall or rail can still obscure a shot, especially during the fast turn into the dressing room. No camera corrections or input assistance were added to gameplay.

## Commanders and venues

The following are [controlled camera checks](review.mjs) using the mission weather, player view and posed copies of snapshots. The named commanders use the final army models and the existing line subscription. The renderer owns the six expression channels. No sound was played for review.

* [Quartermaster](../../refs/shots/stage/pass3/checks/counting.png) — seated, turning toward the book, pausing to answer, folding the parcel. The army's seated hand animation cannot guarantee precise pen contact.
* [Herald with the terms](../../refs/shots/stage/pass3/checks/terms.png) — the paper rests on a lectern, then he gives the field signal. [Midnight](../../refs/shots/stage/pass3/checks/midnight.png) remains under the stadium controller.
* [Last verse from the house](../../refs/shots/stage/pass3/checks/verse.png) and [audience](../../refs/shots/stage/pass3/checks/laugh.png) — the Herald holds after the falls. The spectators break their silence at different times.
* The [Pilgrim captain](../../refs/shots/stage/pass3/checks/hush.png) sits on the north side opposite the [witness and guards](../../refs/shots/stage/pass3/checks/dock.png). The [roof view](../../refs/shots/stage/pass3/checks/roof.png) shows groups more clearly than faces. The evidence hangs on a clamp. See also [the lamp](../../refs/shots/stage/pass3/checks/bulb.png), [shop panes](../../refs/shots/stage/pass3/checks/panes.png) and [restored lighting](../../refs/shots/stage/pass3/checks/relit.png). The initial close inspection lost the player texture during a shared asset update. The linked replacement captures ran without browser errors.
* [The king](../../refs/shots/stage/pass3/checks/answer.png) lowers his guard in response to lowered weapons. He [works the rope](../../refs/shots/stage/pass3/checks/cleat.png) until the crossing is over. His final walk belongs to the simulation.

The [host](../../src/client/stage/venues.ts) mounts the Square companion, including the independently switched courthouse and forge fires. It restores the damage mask and forwards new panel damage. The [campus adapter](../../src/client/stage/campus.ts) uses the available Old Main and Quad fixture lists and baked rooms. The [set synchronizer](../../src/client/stage/sets.ts) applies every supplied boolean after reset and then only changes, including distant venues. The host schedule controls the sets. The city API applies the matching local collision changes. Checkpoint recovery keeps intact hidden panels distinct from destroyed panels.

A survival clock, the king's crossing progress and the current props are recoverable from snapshots. On a mid-script join the timeline uses the next uniquely timed line or signal to recover the age of the performance without reissuing dialogue. **Missing host data** — the current snapshot has no general objective start tick or history of optional branches. Until the next anchor a new spectator can see an earlier beat. An optional one-shot from before the join cannot always be recovered. Exact first-frame synchronization still needs that information from simulation and transport.

## Verification

All 55 [focused tests](../../refs/shots/stage/pass3/tests.log) passed. They cover 648 mission and cue rewinds, reconstruction at authored objectives and phases, visibility edits and resets, dialogue timing, reaching a grip, the lamp transition and the replacement vehicle hatch. The latest [repository check](../../refs/shots/stage/pass3/verification.log) passed TypeScript and 309 of 310 tests. The remaining failure was the [installer’s interrupted-download assertion](../net/install.test.ts#L123). That test runs outside the staging module. The earlier waiting-room evacuation failure passed in this run.

The [first Low measurement](../../refs/shots/stage/pass3/on/report.json) recorded a 0.06 ms median and 0.08 ms p95 inside stage. With the Square active the whole-scene GPU median was 4.47 ms, versus 3.94 ms in the [control](../../refs/shots/stage/pass3/off/report.json). That 0.53 ms difference is 0.03 ms above the target. The run used 90 frames at 1280 × 800 with rendering, terrain, buildings and characters, a fixed camera at the start of Epiphany and the GPU queue’s exclusive timing slot. Stage added six draws and 7,043 triangles in this view.

I repeated the measurement for 150 frames in reverse order. The [control](../../refs/shots/stage/pass3/repeat-off/report.json) measured 4.58 ms and [stage enabled](../../refs/shots/stage/pass3/repeat-on/report.json) measured 5.12 ms, a difference of 0.54 ms. Stage itself measured 0.06 ms median and 0.09 ms p95 on the CPU. The Low CPU budget held. Neither GPU comparison met 0.5 ms. These are separate whole-renderer measurements on a changing shared checkout. They do not isolate GPU commands or profile the full campaign.

## Sources

| Source | Licence and changes |
|---|---|
| MakeHuman base mesh, targets, game rig, skin and system assets through the existing MPFB and army pipeline | CC0 as identified by the [shared skeleton documentation](../../tools/characters/army/SKELETON.md). Repacked the project's civilian parts, sampled skin colours, kept the talk morph and baked local IK poses. Removing the redundant boss kit reduced the compressed wardrobe from 655 to 266 KiB. No photos used. |
| Project army kit, shared vehicle meshes, building companions and venue marks | Existing project assets. See [army pack](../../tools/characters/army/PACK.md) and [vehicle documentation](../../src/client/vehicles/README.md). No additional third-party models. |
| Props, item geometry, clouds, riderless horse, blocking and motion keys | Original procedural work for this repository. Uses existing Three.js and meshoptimizer dependencies, MIT. |
| Spring Lake and campus photographs in refs/places | Visual reference only. No rights assumed, no source photographs embedded. |
