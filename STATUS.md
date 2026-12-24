state: ready
step: 2, hits on exact frames and sounds for the new mechanics. Step 1, the cost, is ready
## Take over
**Step 1, the cost.** `src/client/audio/`, `tools/audio/`. A battle on the small laptop costs 8.0 M cycles a frame, it was 65.3 (the audio thread alone 3.2, it was 56.7); the table with all scenes is in `src/client/audio/README.md`. `master.ts` is gone, `core.ts`, `dsp.ts`, `worklet.ts`, `packer.ts` are new.
## Tested
`tools/cloud/setup.sh`: inputs, packages, simulation tests and lab 01 ran. It ends with NOT READY because of one type error that was there before me: `tests/missions/c-pilot.ts(5,10): Module '"../../content/missions/12-quiet-floor/places.ts"' has no exported member 'soundSources'`.
Step 1, all with made-up sounds of the right length and level, because the pack is not here. **Everything below is numbers, nobody has listened:**
- `node --test --experimental-strip-types --no-warnings tools/audio/listen/core.test.mjs`: 9 of 9. Starts on the sample, stops, 21 rooms ring as long as they should at both rates, limiter, ducking.
- `node tools/audio/listen/cost.mjs --tier low --seconds 24`: battle 8.0, storm 8.7, crowd 4.2, empty street 2.9 M cycles a frame, all threads. Before: 65.3, 62.4, 36.8, 19.9.
- `scenes.mjs`, old against new: the loudness of eight scenes is within 1 LU. Low against high: within 0.3 LU.
- `node --experimental-strip-types tools/audio/listen/built.mjs`: works bundled and under the rules of the real server. **It did not before:** `server/static.ts` lets no worklet run that was put together in memory, so on the real server the old last stage (limiter, ducking, night mode, mono) fell back to a plain compressor. It is a file now.
- `play.mjs --missions 5,11`: bot runs without errors.
## Pictures, please
None. This task is sound.
## Needs from others
**The sound pack, to hear in numbers.** From `assets/built/audio` on the Mac, as they are:
- `sounds.json`, `sfx.bin`, `voice.bin` (and `extra.bin` if the folder has one). All of them, because the mix is judged with everything in it. If it must be less, these ids matter most: `mass.*`, `crowd.*`, `gun.*.close`, `tail.*`, `hit.*`, `imp.*`, `kick*`, `drag.loop`, `foot.*`, `drum.*`, `special.*`, `break.*`, `collapse.*`, `rain.*`, `tone.*`, `line.*`.
- `low/*.bin` and `medium-high/{combat,seven,approach,dread,stadium,finale,library,chase}.bin`.
An extra archive `audio` in the release that `tools/cloud/inputs.json` names, unpacked to `assets/built/audio`, is enough.
**`content/missions/12-quiet-floor/places.ts`** no longer exports `soundSources`, which `tests/missions/c-pilot.ts:5` imports: `tsc` fails and the bot of missions 11 to 16 cannot start. My own tools work around it.
**`tests/TABLE.md:58`** names `tools/audio/listen/master.test.mjs`. It is `core.test.mjs` now.
## Open
- Not measured on the small laptop itself, only on a 2.8 GHz Xeon, offline. `node tools/bench/...` with `?audio=file` on the real one would settle it.
- Sound with a head's shadow (HRTF) is gone. Close and urgent sounds get the delay and the shadow of a head from a simple model instead. Whether that is enough on headphones, somebody has to hear.
