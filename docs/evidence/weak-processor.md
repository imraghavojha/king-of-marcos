# Low on the XPS 13 · processor, memory and loading

Developer tested, i7-7Y75, HD 615, Linux, Node 22.23.5. Simulation 948060b → d8752e0, January city and tree files.
CPU only, real levels and Rapier. Solo advances Game directly. Four advances the host simulation with four input streams, without sockets or network encoding.
Seed 1, laboratory jump to act, muster 600. These are artificial crowded starts, not playthroughs.
Muster targets live and posed soldiers. The reported slot counts can include retired or fallen soldiers too.
Each tape has staggered turns, reversals and fire, 90 warm steps and 150 measured at 30 Hz game time.
Times are elapsed milliseconds for tick(), with no sleeping, nearest rank. Other services and thermal throttling remain in play.

## Cost per tick

Before changing the simulation I sampled the four-player runs every 500 µs.
In 01, of 18,401 samples, 2,199 were directly in groundHeight, about 1,640 in Course.placed and 1,600 in Course.top.
The army, Rapier contacts and directions asked about the same moving pieces over and over.
04 had the same pattern, 14 spent heavily on floors, 11 on army sight lines and 16 on player movement and map work.
The window pass read every nearby panel for a possible sill, even in cells without a single window.

Course.sampleTops now shares the active placements in order across floor, overlap and ray queries.
Game scopes it to each read-only phase separately. Mission hooks between phases may move a door or take a piece away.
World indexes tall wall openings in the same padded cells and order as before. The live standing and height tests stay in the query.

On a fixed Quiet Hours world with 49 pieces I replayed the same 50,000 floor queries in alternating order.
The median thread CPU times in ms were 335 original, 184 batching alone, 276 sill index alone and 126 combined.
All height arrays matched exactly. The new index had entries in 7,371 of 60,336 occupied cells.

Unprofiled elapsed p95 and maximum in ms. The same input tapes were run in mission order, solo first in each mission.

| Act | Players | Slots | Before p95 | After p95 | Max before | Max after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 run | 1 | 605–608 | 124.6 | 79.4 | 265.5 | 153.7 |
| 01 run | 4 | 600–613 | 78.3 | 91.2 | 110.9 | 135.6 |
| 04 The bowl | 1 | 634–634 | 79.2 | 48.8 | 114.0 | 66.9 |
| 04 The bowl | 4 | 659–659 | 55.8 | 74.6 | 95.5 | 175.3 |
| 11 wagons | 1 | 615–615 | 56.8 | 41.4 | 94.7 | 312.3 |
| 11 wagons | 4 | 619–632 | 34.3 | 49.8 | 53.6 | 83.2 |
| 14 forge | 1 | 600–604 | 45.9 | 27.9 | 82.3 | 45.3 |
| 14 forge | 4 | 600–606 | 46.6 | 54.3 | 74.4 | 89.8 |
| 16 breach | 1 | 1508–1519 | 13.5 | 13.6 | 84.9 | 50.5 |
| 16 breach | 4 | 1473–1484 | 11.0 | 18.9 | 28.5 | 61.9 |

Every patched run missed 12 ms. Four solo p95s improved. All five host p95s worsened in these separate runs.
I also alternated two 01 hosts tick by tick in one Node process, reversing who went first each time.
Restoring the old floor method and bypassing the batch on one host isolated the query change. Checks matched every 30 steps.
New queries saved CPU on 135 of 150 pairs, median 17.1 ms. Wall p95 went from 158.3 to 100.0 ms under this heavier load.

## Determinism and tests

The ten tapes matched through 2,400 steps. In 01 and 04 the original V8 byte hashes matched directly.
The first comparison of 11 and 14 flagged 13 isolated ticks. V8 can store the same integer as a double or a small integer.
On rerun, all 13 decoded value pairs and their serialized bytes were identical. The original discrepancies did not reproduce.
I also compared 11, 14 and 16 in full with explicit binary64 encoding on both revisions, using the same inputs.
The private Rapier heap is outside this check. Hashing can change collection frequency.
83 checks passed, one pack test initially skipped. With DIST set, all 36 loading, save and performance checks passed.
The page change passed 100 camera, view, loading and related tests. TypeScript passed before each commit.

## Loading and the page

Chrome 158, Intel HD 615 confirmed with ANGLE, 1280 × 720. Fresh headless profile, muted audio.
Local Vite production build, Low packs, no installer groups or separate skyline bake. Direct range requests on loopback.
Arba reports missing furniture binaries in tools/city/heroes/arba-props. The run lacks those props.
The 01 opening uses its normal crowd. Click Start, hold Enter and W for three seconds. Observe 15 seconds.
Movement is the first unheld snapshot displaced horizontally by over 3 cm. No wait for a person to read the card is intended.
Frame time covers the whole animation callback with a draw. Gaps include browser scheduling and GPU waits.
Memory is proportional resident size summed over Chrome processes at Start and every three seconds in play.
This includes browser overhead and may miss transient peaks. The JS heap alone is insufficient.

The d8752e0 page waited for the solo worker before initializing any scene modules.
52ba976 overlaps both jobs in game.ts and solo.ts, then waits for both before restoring selections or sending input.

| 01 opening | Start visible s | Click to movement s | Page p95 ms | Gaps >100 ms | Worst gap ms | Renderer + GPU GB | Chrome GB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Serial, first | 78.3 | 1.41 | 53.0 | 38 | 446 | 2.29 | 2.55 |
| Concurrent | 67.7 | 0.91 | 67.0 | 34 | 555 | 2.29 | 2.55 |
| Serial, repeat | 76.6 | 0.88 | 42.2 | 8 | 174 | 2.39 | 2.65 |
| Concurrent + page batching | 76.1 | 0.94 | 47.4 | 8 | 235 | 2.25 | 2.50 |

All but the first measured module times too. Last row Chrome PSS was 2,499,682,304 bytes, too close to call.
Start to movement fits 20 s. Navigation to movement (69–80 s) misses it. The 15 ms and 100 ms budgets also failed.

The CPU profile of 01 startup points to Land building 118,398 cells. Four reconstructions gave identical link and height hashes.
Batching during construction took 14.0 and 12.5 CPU seconds against 12.4 and 18.2 without it. I left that code alone.

Camera sweeps and character and vehicle poses each get a separate synchronous placement batch in game.ts.
In 12 s Chrome profiles, samples directly in Course.placed fell from 443 of 9,358 to 84 of 9,474.
Profiled renderer + GPU PSS reached 2.507 GB (Chrome 2.76 GB), so 2.5 GB is not assured.
I alternated the paths in groups of four frames, old/new/new/old. After 3 s, 143 old and 144 new frames remained.
Median camera time went from 8.63 to 4.69 ms, characters 6.57 to 4.35, vehicles 2.80 to 2.40.
Next, isolate the remaining wall rays and stage update and remeasure all five hosts with interleaved runs.
Restore the missing props and repeat at the busiest tile crossings. No memory claim for all missions.

## Repeating the check

Keep assets, Node version and harness fixed. Run each command alone under `flock /tmp/kom-measure.lock timeout 575`.
Use `node --no-warnings --experimental-strip-types tools/perf/crowded.mjs OUT`.
Before edits set `PARTY=4 PROFILE=1` for profiles, then `CHECK=1` for base. After edits use `CHECK=1 REPLAY=base`.
For plain timings on both revisions use only `REPLAY=base`. Give each run a different OUT.
CHECK hashes game.s and events after every tick including warmup, using SHA-256, binary64 numbers and raw typed bytes.
It compares the entire sequence and reports the first mismatch on each tape.
Local evidence under reports/weak-processor contains tapes, timings, hashes and V8 profiles.
