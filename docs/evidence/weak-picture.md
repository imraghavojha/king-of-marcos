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

## Black rooms in recordings

The lab records with `?film`. Low also read it as a numeric override. The empty string
became zero and disabled tone mapping, leaving a linear picture with clipped highlights.
The Low URL setting is now `?leanFilm=0|1|2`. Direct benchmark assignments to
`knobs.film` still work. Ordinary play keeps its existing shader and curve. I discarded a
stronger curve that raised 16's fifth percentile from 13 to 28 against Medium's 5.

At 1280×800 the moving 01 tape reached tick 2851 without divergence. In 82 one-second
gameplay samples, the median meter error was −0.03 stops (P5 −0.69, P95 +0.38)
against the same weighting on all pixels in the 60 cells. At 25 s it read 0.477 nits
vs 0.488 weighted, 0.599 arithmetic. At 95 s it read 133 vs 169 weighted, 237 arithmetic.
The dawn exposure was still adapted to 8.5 nits there, yet brickwork remained visible.
See `trace/1-95.csv`, `measure.mjs` and `trace.mjs`. Readbacks perturb timing.

The XPS also reproduced the black 01 corridor with the manual film clock and the old
URL parser at 960×540 (`clock/1-25.png`). No fixed film was rerun before handover.
The regression tests compare every Low setting in recording and play and test all
three explicit overrides. Both tests failed on the extracted original parser. TypeScript
and 38 focused tests passed with the fix. The weather fixture needed a missing posts stub.

Mac play without the recording flag on 948060b. Displayed Rec.709 luma, mean / P5 / P95
on 0–255. See `pairs.html` and `pairs.py`. Same poses to 0.01 m except 16 (0.19 m and
3.6 degrees apart). Ticks differ by up to three. The Mac Medium 01 home and 05 shore
stills show cutscenes, so those comparisons remain open.

| Place | Low | Medium |
|---|---|---|
| 01 lamp | 83.1 / 29 / 153 | 85.6 / 24 / 162 |
| 09 stairs | 113.1 / 12 / 204 | 115.9 / 27 / 207 |
| 09 office | 87.2 / 16 / 165 | 75.6 / 10 / 222 |
| 16 night | 49.3 / 13 / 160 | 46.5 / 5 / 176 |

## Open picture issues

- 09 stairs. The lead saw a black face flickering through the wall in 32-pixel blocks.
  Check for coplanar faces. The pattern is visible in the Low still.
- 01 lamp. The bag and box in the passage are absent on Low.
- 09 office. The windows lack the outside view on Low.
- 16 night. The fire and smoke at the towers are absent on Low.

Is the room weight applied twice in `lean/shaders.ts`, and how much does the missing
camera fill on walls matter? Compare `render/probes.ts` and `render/lighting.ts`.
The comparisons above do not justify a blanket lift. No lighting changes retained.

Low deliberately uses cheaper player meshes. Skinned hair took 0.18–0.38 ms on the GPU
(45-frame means across the eight fights). Low discards strands below 0.3 alpha. It skips
Medium's stubble tint. The mask needs only a few multiplies and no extra draw or texture.
The incremental cost and appearance remain untested. I left it unchanged.

The mocked GL test `lean-all` passed all acts of 04 and 16. In 12 names at ticks 90
and 400 both 948060b and the batched build found 14 of 23 expected rows facing forward
and missed two in view 3. The first missing row was a stage actor (unit 26). All
submitted groups had geometry and a draw command. See `army/{base12,12}.log`.
