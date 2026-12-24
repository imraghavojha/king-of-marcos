# Campaign performance

## Assembled release

Only the performance owner runs timings on the shared Mac. With the checkout and local assets matching an assembled release, use one command.

```sh
tools/perf/release.sh dist
```

Omit `dist` to make a private production build with hidden source maps. The command keeps a copy of the release under `refs/perf/releases`, verifies the opening resources, records the campaign, measures a fresh 50 Mbit/s visit and all 135 moments, profiles the missions containing the ten slowest Low moments, then checks the first minute of every installed mission. There is one GPU request at a time. Each batch yields after its current mission once 30 seconds have elapsed. Each minute visit gets a separate turn. Use the folder printed at the start to resume with `RUN=refs/perf/releases/… tools/perf/release.sh`. Set `PREVIOUS` to override the comparison folder, and `FRAMES` to override 90. Keep the frame count and input data fixed across resumes.

Set `PREPARE_ONLY=1` for pack checks, clips and byte counts without starting Chrome or joining the GPU queue. A completed measurement creates `release.md`, links to the detailed reports and retains raw samples and matching screenshots. Failed budgets are reported separately from missing or invalid captures. Profiles from production builds use source maps when available and bundle locations otherwise.

Each release folder includes both the assembled `dist` and a private snapshot of `assets/built`. Set `BUILT` to the matching raw assets if measuring a release saved earlier. This prevents a running texture or audio bake from changing the input to the byte checks and clip generation. Keep the source checkout fixed during preparation. Delete both copies when the run will no longer need to resume.

## Shorter campaign sweep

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

## First minute, first visit and CPU profiles

Use a separate output folder for each build. Start with the production copy produced by `measure.sh`. These checks run separately because recording CPU samples changes the cost of every frame and a real-time minute per mission takes at least 15 minutes. Keep the machine idle during a run. The shared GPU queue can add hours to a complete run when other tests are taking turns.

```sh
BUILT=assets/built DIST=refs/perf/dist node --test tools/perf/load.test.mjs
node tools/perf/visit.mjs --out refs/perf/cold --rate 50 --missions 1 --seconds 60
node tools/perf/visit.mjs --out refs/perf/visits --resume
node tools/perf/minutes.mjs --out refs/perf/visits --base refs/perf/earlier-visits
node tools/perf/compare.mjs --visits --out refs/perf/visits --previous refs/perf/earlier-visits
```

The visit check runs a private loopback server with cross-origin isolation. With `--rate 50` every response shares one 50 Mbit/s limit, including the shell, service worker and packs. The profile starts empty. This adds no artificial round-trip delay or packet loss. Without a rate it first installs that tier into a fresh storage partition. It opens the real title, clicks Start and remains at spawn. Change `--tier low` or `--missions 1,2` as needed. The viewport is 1280×800 with normal pacing and dynamic resolution. A fresh storage partition does not clear the OS graphics driver cache. Keep both cold and repeated timings.

Each JSON records actual response body bytes sent by the server before Start appeared (`startBytes`, breakdown in `packs`), total bytes sent by the end of play, and times in ms since navigation. `ready` marks the button appearing and `started` the click. The progress trace is the displayed percentage, including initialization and first-view work. The frame trace stores start time, gap, main-thread duration, simulation tick, resolution scale and last GPU time. Check for errors, missing missions and unusually few frames. The minute report lists every gap over 50 ms, previous callback time, events and synchronous pipeline submissions. A stationary player will not reach later battles. Use the campaign replays to measure those.

```sh
run=$(cat refs/perf/last)
tools/heavy.sh node tools/perf/build.mjs --profile --dist refs/perf/profile-dist
node tools/perf/run.mjs --profile --dist refs/perf/profile-dist --clips "$run/clips" --out "$run/profiles" --tiers low --noShots --resume
node tools/perf/profile.mjs --base "$run" --out "$run/profiles"
```

Use the original `--frames` value in both runs. The unminified diagnostic build preserves function names. The CPU profiler requests a 250 µs interval, and the report excludes warm-up by intersecting samples with Chrome timeline markers. It ranks the ten slowest Low moments by median main-thread duration in the production run, then lists the hottest functions and draw counts in the corresponding diagnostic capture. Load any saved `.cpuprofile` in DevTools to inspect callers. The file and line numbers refer to that diagnostic bundle. The instrumented run is for attribution only.

Use `--batchSeconds 80 --waitSeconds 3600` to let a batch finish its current mission after 80 seconds and then give other GPU jobs a turn. The wait limit is per turn. Keep `--resume` for interruptions. Check that every run uses the same source, asset snapshot, mission clips and browser version before comparing.

## Real fights on a real machine

`inputs.mjs` plays a mission with its pilot in Node and records every input. `live.mjs` replays them in Chrome with the real simulation worker, so the same fight can be measured on any machine, and stops if the replay leaves the recording. It needs only `playwright-core`, the recorded inputs and a server. The inputs belong to one build: record them again after any change to the simulation or a mission.

```sh
tools/heavy.sh node --experimental-strip-types tools/perf/inputs.mjs --mission 4 --out refs/perf/inputs
node live.mjs --inputs 04-new-year.json --from 4500 --seconds 12 --backend gl --passes --census --cpu out/m4.cpuprofile --out out/m4.json
node tools/perf/hot.mjs --profile out/m4.cpuprofile --maps dist/assets --late 40
node tools/perf/mac.mjs --list runs.json
node chip.mjs
```

`hot.mjs` names functions through the source maps, and `--late` keeps only the slow frames. `mac.mjs` takes a turn in the GPU queue. `chip.mjs` measures the graphics chip without the game. On a small laptop always read the watts and clocks next to the frame rate: a cool run and a hot one differ by half.

### Comparing two versions fairly

- `shell.mjs` builds only the page's code from a private source folder and joins it with the packs of a finished release, in about two seconds. Two builds then differ in nothing but the code.
- `--freeze` stops time at the wanted tick, so two builds draw the very same moment. Without it a slow machine ends up somewhere else in each run. Use it for drawing cost, and full runs for frame gaps.
- Look at the picture of every run before quoting its numbers. A build that forgot the town is very fast.
- `yardstick` is a fixed job timed before and after the sample: about 1.6 ms on a quiet M1 Max, 9 ms on the XPS. If it reads more, someone else is using the machine and the run does not count.
- `live.mjs` refuses to measure if the page runs another build than the server has. An installed game keeps its old code until it updates itself.
- `objects.mjs` sums a `--census` by owner.
- `live.mjs --freeze --knock --query drs=0` hides one kind of thing after the other while time stands still, and says what each costs in every pass and on the main thread. The costs do not add up to the whole, because things hide each other. Read the `repeats` first: they are the same picture measured several times, and a difference smaller than their spread means nothing.
- `walk.mjs --areas hill,arba` writes a walk through Explore areas in the form `live.mjs` plays.
- On a machine that other programs are using, compare processor time (the second number of each thread, times the length of a frame) and time on the graphics chip. Frame rates say more about the other programs.
