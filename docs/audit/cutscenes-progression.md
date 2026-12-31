# Cutscenes and progression

## Before changes

Quiet Hours, Still Water and First Day ran through `tools/play` on Low at 960 × 540, muted. Each run started at the beginning. I waited 19 seconds and held Tab for one second. Times below are seconds on the play tool's clock. I looked at the first picture, the sheets sampled every 0.85 seconds and the last picture of each order. These are samples. The film clock was already ahead when the game took the first picture. The settling period advances the camera while the simulation is paused. The initial ~3 seconds of each film need another look.

* **01 Quiet Hours, wake, bedroom.** At 0.1 s his arm already reaches for the phone. At 6.9 s the phone is edge-on between spread fingers. At 9.45 s the jamb enters the right of the picture. From 10.1 to 20.1 s it covers about 455 of 960 pixels. The body is still at the bed, the lens 1.53 m away. At eye height I measured 3.09 m of clear space behind his spine and just 0.97 m behind his right shoulder. At 20.1 s Tab shows no task or marker. A line about the kitchen appears independently.
* **05 Still Water, still, boat and shore.** At 0.1–0.95 s the lamp sits in a sharply bounded rectangle with a flat white wedge in the reflection. The gloved fist overlaps the bar in projection around 2.65 s. These pictures do not establish physical contact. At 5.2–8.6 s the view comes back through branches to a clear shoulder. The bell instruction is absent on return. At 20.1 s Tab does show “Follow the bell” and 90 m.
* **16 First Day, siege, soup table.** At 0.1 s the light cuts the cook's face into dark and orange triangles. The high-visibility jacket and table behind him are distinct.

## Comparisons and sources

* [The Last of Us Part I navigation assistance](https://blog.playstation.com/2022/08/26/the-last-of-us-part-i-full-list-of-accessibility-features/) gives an on-demand bearing. Keep movement available while people talk. A player who asks for the goal should get an answer even during a quiet act.
* [Valve's Chet Faliszek on lighting and routes in Left 4 Dead](https://primagames.com/news/interview-valves-chet-faliszek) describes light as a guide. A useful return from a film shows the route at once. A safe room is a useful model for choosing a retry point with room to move.
* [Kingmakers](https://store.steampowered.com/app/2109770) is a reference for four people sharing a battlefield. Check the whole party before taking the camera. The half-second handoff and five-second retry targets come from this project.
* Read the licence and implementation at each revision. [Theatre core](https://github.com/theatre-js/theatre/blob/6ea82b938ea49609489f6377ded693ccc6ee8f5b/packages/core/src/sequences/Sequence.ts) (Apache 2.0) separates playback position from the clock. [Phantom Camera](https://github.com/ramokz/phantom-camera/blob/83f3b1a780460bb484e0732dfede9a1f9f6f1e9f/addons/phantom_camera/scripts/phantom_camera_host/phantom_camera_host.gd) (MIT) handles interrupted transitions and camera ownership explicitly. [Dialogue Manager](https://github.com/nathanhoad/godot_dialogue_manager/blob/4a6d1707640e78fdb2d4cdf1b0397e8bf613829a/addons/dialogue_manager/dialogue_manager.gd) (MIT) separates line lookup from ending the conversation. [Zustand persist](https://github.com/pmndrs/zustand/blob/6fd8b3920fcfeab8d3b977db40e548ff66e5264b/src/middleware/persist.ts) (MIT) checks version and guards against stale asynchronous loads. These are design references. No code, package, media or original game interface was imported.

## Baseline simulation findings

The checkout contains **143 acts**, enumerated from the campaign. In eight short batches on the real map a solo simulation entered and round-tripped each act through an in-memory save, a trial tick and a restore. All 143 returned the same act, tick, crew count and player positions. This does not exercise browser storage or show that the act can be finished.

* Blocked starts on direct entry at 02 ines and 05 house. The initial height of 05 shore also differs from the ground before settling.
* 03 wash and hide both leave on the first tick of direct entry. Check what is missing from the preceding act.
* Conditional waits without an explicit deadline in 03 supper (roof, through, down), 09 lean (slides, hangs and falls), 10 star (falls, bridge, sinks, planks, down) and 14 site (out).
* No direct navigation grid path on entry in 04 The road, 05 reeds and far, 09 ward, 10 houses, court and names, 11 wagons, bed and porch, 14 forge, store and gun. In 05 lake, sky and house there is no grid point near the beacon. Some require swimming, climbing, a vehicle or a later change to the world. A grid warning alone does not prove a dead end.
* 12 rope and silence disable each other in either order. This is intentional. The same rope can be cut or shot and the mission accepts either.
