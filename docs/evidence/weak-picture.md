# Low on the XPS 13

**Developer tested. The play target failed.** Eight fights on an i7-7Y75 with Intel HD 615,
8 GB, Mesa, headless Chrome 158, ANGLE GL ES, 1280×800. Low uses LeanRenderer (WebGL2).
The Medium and High paths are separate. Nothing here certifies a mission.

## Drawing

Before / after. 948060b / 30921c6 with the first trial of the shadow lift (0.53 in the film table).
Each pass and total is GPU ms, median of three consecutive 60-picture means from
EXT_disjoint_timer_query_webgl2. Calls count actual WebGL draws in another frame including
the final pass, with a multi-draw counted once. Other columns use the live run below.

| Mission and act | Tick | Calls | Objects | Town | Depth | Men | Moving shadows | Plants | Ground/sky | Clear | Last | Total | Live fps | Worst ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 4 The bowl | 94/92 | 522/267 | 3.8/3.7 | 0.6/0.6 | 0.2/0.2 | 3.7/3.9 | 2.1/2.2 | 0.0/0.0 | 0.5/0.5 | 0.4/0.4 | 1.0/1.0 | 12.4/12.6 | 23.5/24.3 | 217/235 |
| 12 fire | 90/90 | 441/409 | 5.5/3.4 | 4.6/3.7 | 0.3/0.3 | 0.7/0.6 | 0.0/0.0 | 0.2/0.1 | 0.4/0.3 | 0.1/0.1 | 1.5/1.3 | 13.4/9.8 | 30.0/30.0 | 40/37 |
| 16 quad | 96/93 | 614/374 | 5.6/6.1 | 3.0/2.8 | 1.1/0.8 | 3.9/4.2 | 1.7/1.6 | 1.1/1.0 | 1.5/1.3 | 0.2/0.2 | 1.6/1.4 | 19.1/19.7 | 11.9/15.8 | 246/162 |
| 14 gun | 91/91 | 537/418 | 3.9/4.5 | 7.2/8.1 | 1.2/1.2 | 1.0/1.1 | 0.9/0.8 | 0.3/0.3 | 0.3/0.3 | 0.2/0.1 | 1.5/1.4 | 16.4/18.1 | 17.3/11.1 | 326/621 |
| 6 dark | 96/97 | 564/488 | 3.9/5.0 | 4.8/6.9 | 0.7/1.2 | 0.8/1.3 | 1.5/2.1 | 0.1/0.1 | 0.2/0.5 | 0.3/0.5 | 1.1/1.6 | 13.4/19.1 | 14.0/16.9 | 292/128 |
| 9 ward | 97/97 | 687/579 | 5.7/4.1 | 4.6/4.4 | 0.9/0.8 | 2.9/2.8 | 1.5/1.5 | 0.2/0.2 | 0.3/0.3 | 0.4/0.3 | 1.1/1.0 | 17.6/15.7 | 13.8/16.4 | 226/323 |
| 11 wagons | 91/92 | 359/337 | 3.0/3.8 | 1.0/1.2 | 0.3/0.3 | 0.1/0.1 | 0.8/0.9 | 1.9/2.1 | 1.3/1.4 | 0.1/0.2 | 1.8/1.9 | 10.3/11.8 | 28.6/27.9 | 55/86 |
| 15 field | 90/91 | 255/238 | 2.0/1.3 | 1.0/0.7 | 0.1/0.1 | 0.5/0.4 | 0.9/0.8 | 0.2/0.2 | 2.0/1.8 | 0.1/0.1 | 2.0/1.8 | 8.8/7.3 | 29.5/30.0 | 55/40 |

Vite production code with raw built assets, seed 1, lab, go, act as above. Five minutes
of continuous rendering in 04 before sampling. Later batches followed other load on the hot
machine. Frozen after tick 90 with no input, share 1 (1214×759 before the final pass).
Tick overshoot, streaming and throttling varied. Static shadow refreshes are intermittent.
Live = next 90 pictures after resuming the fight, automatic resolution, no movement input.
These are short samples. They miss routes, camera turns and later stalls.

Objects were the biggest aggregate cost. The bridge now uses three.js Frustum for rigid
spheres and scaled patches, leaving animated bounds conservative and retaining shadow casters.
It avoids duplicate program and lamp binds. Town, crowd and shadow draws use WEBGL_multi_draw
as in three.js (MIT), with per-draw pose offsets and the original fallback. No lower detail.
On the same frozen frame, switching between cube/sphere and single/batched submissions
changed zero RGB pixels in all eight comparisons. I inspected all eight pairs at full size.
Fewer calls held everywhere. GPU time did not consistently fall. The worst live frame was
621 ms in 14. Next, correlate live gaps with main thread and worker traces in 14, 09 and 16.

Local evidence in `reports/weak-picture/` includes `before/`, `after/`, the pass samples,
GL counts, paired readbacks, pictures, and the harness (`run.mjs`, `pair.mjs`, `results.py`).

## Dark rooms and lost detail

The lead's Low films show silhouettes in 01 home and 09 knocking and a yellow wall in 01 run.
On the XPS, jumping to 01 run and both 09 cameras and letting the eye settle gave readable
pictures. That does not reproduce a moving entrance. In `src/client/lean/module.ts` the
first 30 frames and snaps discard the meter. Then `renderer.ts` samples every fourth frame
eight times, then every sixteenth. The horizon and rooms are estimated by rays in `eye.ts`.
`trace.mjs` logs the displayed picture and the full pre-film buffer against that meter
each second of a tape. `light.mjs` and `view.json` give fixed views for both renderers.
The Mac Medium shots are in `mac/`. 01 home and 05 shore there are opening films, unusable
as references for play. The XPS initially had truncated Medium building textures.

In `lean/shaders.ts` the volume already returns light weighted by its share. The caller
multiplies that light by the share a second time and by sky access. A closed room thus
loses its baked light. Walls also miss the near-camera fill. Compare `render/probes.ts`
and `render/lighting.ts`. These differences alone do not establish the cause in motion.

Low deliberately loads the cheaper player head and face. Skinned hair already took
0.18–0.38 ms on the GPU (45-frame means in the eight split runs). Low discards thin
strands below 0.3 alpha. The face shader skips Medium's stubble tint. Reusing the existing
mask would take a few multiplies, no new texture or draw. Its incremental cost is unmeasured.

The mocked GL test `lean-all` passed all acts of 04 and 16. In 12 names at ticks 90
and 400 it found 14 of 23 expected people looking forward. The missing rows were stage
actors (unit 26). Every submitted crowd group had its geometry and draw command.
