# Campaign performance

From the repository root, use Node 22.18+ with the repository dependencies, desktop Chrome and a complete local `assets/built` tree. The headless browser is muted. Close other GPU applications first. Plug in the laptop, record its chip, RAM, OS, power mode and Chrome version, and repeat on battery. The M1 Max measurements are a proxy until an M2 Air is measured.

```sh
tools/perf/measure.sh
```

The script builds a private production copy in `refs/perf/dist`, verifies packs and landmark geometry, records four-player simulation clips, then replays each clip in Chrome at Low 1280×800, Medium 1600×1000 and High 1920×1200. It uses the shared CPU and GPU queues, releases the GPU between batches, and closes Chrome and Vite when done. The complete sweep takes considerably longer than a spot check. Use one sweep at a time. Each run gets a new folder below `refs/perf/runs`. The terminal prints that path. The report compares with the last successful run, recorded in `refs/perf/last`. Keep several GB free.

For an Intel laptop with Git Bash or WSL, run Chrome and Node on the same OS. On native Windows, run the Node steps below from PowerShell. The shared GPU queue in `tools/bench/page.mjs` needs a writable temporary directory at `/tmp`. Chrome must support WebGPU timestamps for pass costs. The script records the actual backend. Missing timestamps are unknown. Software rasterization cannot establish a hardware budget.

## Short and independent checks

```sh
tools/perf/measure.sh --missions 1,9 --tiers low,high --frames 90
node tools/perf/areas.mjs --check
node tools/perf/build.mjs
node tools/perf/verify.mjs
tools/heavy.sh node tools/perf/install.mjs --repeat 3
tools/heavy.sh node tools/perf/clips.mjs
tools/heavy.sh node tools/perf/damage.mjs
node tools/perf/run.mjs --out refs/perf/current --resume
node tools/perf/report.mjs --out refs/perf/current --previous refs/perf/previous
node tools/perf/compare.mjs --out refs/perf/current --previous refs/perf/previous
node tools/perf/run.mjs --missions 9 --tiers low --drs --paced --out refs/perf/adaptive
node tools/perf/drs.mjs
node tools/perf/heat.mjs --seconds 660
```

On a standalone host without the shell wrapper, invoke `node tools/perf/clips.mjs` and `node tools/perf/damage.mjs` directly. For a partial sweep point `--clips` at its saved clips folder and `--out` at the same results folder. Keep the build and clips fixed across resumes. Use `--dist` for an alternate private build and `--base` for the earlier build in the report. To regenerate area bounds, use `node tools/perf/areas.mjs`. Copy its output into the areas object in the pack rules. Run the check again after moving mission markers. Local missions precede Last Mile so the cross-town route does not own most of the map.

## Reading the evidence

- `report.md` includes tier and pack bytes, before and after medians, the largest component costs, memory, GC, synchronous shader creation, elapsed frame gaps and missing cases. Each mission/tier JSON retains the raw arrays. `components.json` breaks down pass and module costs. Timing samples are in milliseconds. Sizes use decimal MB. Complete download includes page files, service worker and manifest at their stored size. The opening area is only one dependency. Shared terrain, textures, characters, vehicles, audio and weapons also have to load.
- The route uses the mission tests' bots, full city collision and seed 1 by default. Try `--seed 2`, `--players 1` or `--skill 2` when a route stalls. Check the `done` field. Peaks are for that recorded route and party. Crowd uses the maximum soldier slot count including fallen soldiers. Effects use the busiest rolling 12 ticks with five points per broken panel, twelve per blast and one per shot, hit or kill. A clip ending early holds its final pose. Compare only like routes, seeds and builds. The default 120 frames correspond to 60 simulation ticks. Use the same frame count for capture and replay.
- The browser opens a fresh profile, installs the tier through the real installer and navigates to a new page per mission. Load time ends on the first solo snapshot. The simulation column times Game.tick separately in Node, excluding the bot. A paused solo worker stays resident during replay. The client receives the recorded poses and module events every other frame. This samples three short scenes, with cuts and no reconstruction of all preceding damage or combat history. It cannot certify live network latency, continuous play or zero hitches.
- Each view warms for 50 drawn frames and waits up to 3.5 s for city settlement. A false settlement flag means streaming was active. GPU timestamps follow the renderer's pass accounting. CPU totals include the frame callback and event dispatch. Module event calls are timed separately. Frame gaps include queue backpressure and browser scheduling. Unpaced runs are for comparison with `npm run bench`. Use `--paced --drs` for adaptation, with the scale trace in each JSON. Keep the stock benchmark as a cross-check because tracing adds overhead.
- GC pauses come from Chrome timeline events on the main thread. Shader calls time synchronous WebGPU module and pipeline creation. Drivers may compile asynchronously or block later. Memory combines CDP heap and backing storage for each isolate with three.js resource estimates. Native allocations, allocator fragmentation and shared memory prevent this estimate from proving a tab fits in 2.5 GB. Also check Chrome Task Manager and OS memory pressure.
- `compare.mjs` reads matched PNGs, reports RGB differences in `pictures.json` and puts before on the left of each contact sheet in filename order. Motion, weather and temporal sampling vary. Inspect the large differences, especially missing geometry. `verify.mjs` checks the distant meshes and glass byte for byte. `damage.mjs` compares every panel and world revision against the former scan and times nine alternating repetitions.
- The heat check uses the live development page with normal display pacing. It counts draws and ticks on the title card and during solo pause, then records per-minute frame gaps, GPU time and scale in `refs/perf/heat/heat.json`. Use a quiet GPU queue for this long check. Compare minutes 1 and 11 at the same view and ambient temperature. The menu has no game renderer. Confirm real tab switching and multiplayer separately.
- The separate installer check uses the GPU-free install test page with a fresh Chrome context per tier. It requires the real pack files on the same filesystem as `refs/perf`. It verifies progress, zero missing bytes and an offline reload that reads the city index. A 25-second stall fails this check. The rendering sweep can resume an interrupted install in a new tab and logs retries. A successful rendering run alone cannot certify uninterrupted installation.
- `drs.mjs` exercises the resolution controller in Chrome by feeding the real renderer 25 ms GPU and frame times, then 5 ms GPU and normal display timing. It checks the lower bound and size of each transition, and saves three screenshots per tier. Use the separate paced runs for real GPU readings.
