state: ready
step: second brief done: film sounds, voices of the friends and the phone, signals of all missions, the bosses' tells, the siege tower
## Take over
**Step 1, the cost.** `src/client/audio/`, `tools/audio/`. A battle on the small laptop costs 8.0 M cycles a frame, it was 65.3 (the audio thread alone 3.2, it was 56.7); the table with all scenes is in `src/client/audio/README.md`. `master.ts` is gone, `core.ts`, `dsp.ts`, `worklet.ts`, `packer.ts` are new.
**Step 2, hits on exact frames, new mechanics.** `src/client/audio/`, `tools/audio/`. New files `steel.ts` (their blades, which had no sound at all, and the doors they hack at) and `stunt.ts` (hang, pull, leap, climb, squeeze, slide, swept off, held by a hand, and the `heave` pieces). New sounds for them in `tools/audio/sfx/acts.py`, all synthesised. **On the Mac, once, before the pack is built:** `python tools/audio/sfx/acts.py && python tools/audio/pack.py sfx`. Until then these names are missing and the game is silent there, nothing breaks.
**Step 3, the big crowd.** `src/client/audio/`, `tools/audio/`. New `tide.ts`: a far layer from 26 to 260 m with four moods, and the drum with the "Ho!" of the ranks on the ticks of the shield wall. `mass.ts` keeps the near men. New sounds in `tools/audio/sfx/ranks.py`, all synthesised, computed throats. **On the Mac, once:** `python tools/audio/sfx/ranks.py && python tools/audio/pack.py sfx`.
**Step 4, music that follows the director.** `src/client/audio/music.ts`. Build holds back, peak opens everything, fade takes away, rest is silence first. Three ways to play each, never the same twice in a row. No new sounds needed.
**Step 5, a picture for each mission.** `src/client/audio/`, `tools/audio/`. New `picture.ts`: two or three leading sounds, what is silent, how it begins and ends for all 16, and big moments in five steps (warning, first hit, worse, finish, quiet) from the signals that are there already. The table is in the README. New sounds in `tools/audio/sfx/places.py`, all synthesised. **On the Mac, once:** `python tools/audio/sfx/places.py && python tools/audio/pack.py sfx`.
**Step 6, rooms and speech.** `src/client/audio/`, `tools/audio/`. Words have a bus of their own and room is made for them only in the band where words live (`speak` in `dsp.ts`). Walls count by their material, open doors and corners let sound through. New rooms: a library that rings for 3 s, the wet tunnel under the stadium, a dry field. No new sounds needed.
**After step 6, the director's signals.** `src/client/audio/`, `tools/audio/`. New `calls.ts`: a call of its own for each of the 8 goals and 8 habits, for the phases of a band and for one that breaks; `music.ts` takes the colour of the goal. The table is in the README. New sounds in `tools/audio/sfx/calls.py`, all synthesised; until they are packed, sounds of today's pack stand in for them. Also mended in `mixer.ts`: the later beats of a call were lost the first time, while its sound was still being decoded.
**Second brief.** Only `src/client/audio/` and `tools/audio/`. `origin/build` up to `8529f1c` is merged in.
- Film scenes: `film.ts`, sounds in `sfx/scenes.py` (20).
- Friends, phone, answers: `cues.ts` picks who speaks, `voice/make.py` makes the voices. It also found that `script.py` had only seen 108 of the lines: most missions write `say('aadin', '...')`. It finds 900 now, with four friends each for `player`. The 26 kinds of people who had no voice are cast.
- Signals: `signals.ts` (5, 6, 7, 11) and `told.ts` (all others), sounds in `sfx/signals.py` (50).
- Bosses: `tells.ts`, sounds in `sfx/tells.py` (27). Your own breath near the Archivist is in `body.ts`.
- The siege tower from the list in the README: `siege.ts`, sounds in `sfx/siege.py` (14).

**On the Mac, once.** The sounds, no recordings needed, about two minutes:

```sh
cd tools/audio && for s in calls scenes tells signals siege; do python sfx/$s.py || break; done && python pack.py sfx
```

The voices, with the environment that made the other voices. Can be stopped and started again; `new` instead of nothing makes only friends, phone and film scenes, `--quick` the calm voices in minutes:

```sh
python tools/audio/voice/make.py
```

## Tested
`tools/cloud/setup.sh`: inputs, packages, simulation tests and lab 01 ran.
Step 1, all with made-up sounds of the right length and level, because the pack is not here. **Everything below is numbers, nobody has listened:**
- `node --test --experimental-strip-types --no-warnings tools/audio/listen/core.test.mjs`: 9 of 9. Starts on the sample, stops, 21 rooms ring as long as they should at both rates, limiter, ducking.
- `node tools/audio/listen/cost.mjs --tier low --seconds 24`: battle 8.0, storm 8.7, crowd 4.2, empty street 2.9 M cycles a frame, all threads. Before: 65.3, 62.4, 36.8, 19.9.
- `scenes.mjs`, old against new: the loudness of eight scenes is within 1 LU. Low against high: within 0.3 LU.
- `node --experimental-strip-types tools/audio/listen/built.mjs`: works bundled and under the rules of the real server. **It did not before:** `server/static.ts` lets no worklet run that was put together in memory, so on the real server the old last stage (limiter, ducking, night mode, mono) fell back to a plain compressor. It is a file now.
- `play.mjs --missions 5,11`: bot runs without errors.
Step 2, numbers again, **nobody has listened**:
- `exact.test.mjs`: 4 of 4. Every kind of hit from 1 to 44 m starts 0 ms after its frame (it was up to 128 ms late, because sound travelled from 10 m on); beyond 45 m it still travels. The loudest point of a swing is within 4 ms of the tick of the blow at 30, 47, 60 and 144 fps.
- `record.ts` keeps the big moments as the lab plays them, `play.mjs --moments` listens: `yard-tower`, `yard-corner`, `04-new-year` ran without errors, 19 heavy hits, 13 cracks and 11 creaks heard in the tower. `acts.py`: the peak of all 16 swings and thrusts stands at 0.160 s.
- Cost unchanged: low battle 7.7, crowd 4.2 M cycles a frame.
Step 3, numbers again, **nobody has listened**:
- `crowd.test.mjs`: 5 of 5. Strokes and calls within 4 ms of their tick at 30, 47, 60 and 144 fps; walking up to 300 men, never fewer than 270 are heard.
- Scene `ranks`, half-second levels: murmur -21, "Ho!" -16, pressing -16, and -28 in the two seconds after the drummer dies. Scene `approach`, 190 m to 12 m: -31 to -19, no step larger than 2 dB.
- Cost, low: battle 8.9 M cycles a frame (7.7 before the far layer), crowd 4.7, medium battle 16.4. Missions 05, 10 and 16, 100 s each: no errors, nothing clipped, all four moods heard.
Step 4, numbers again, **nobody has listened**:
- `music.test.mjs`: 2 of 2, five games of eight rounds. `power` closed in every build, open 6 s into every peak, one bar of nothing in every `gap`, more than 3 s of nothing in every rest, no section again before two others.
- Scene `arc:music`: build -23, peak -20, rest -36 (tail) in half-second levels. Missions 08 and 14 with the bot: no errors, nothing clipped.
Step 5, numbers again, **nobody has listened**:
- `picture.test.mjs`: 6 of 6. Every sound, act and signal in the table exists; the first sound is alone; the five steps come in order, and the quiet comes even if no signal ends the moment.
- The first 34 to 45 s of all 16 missions with the bot: every one opens with its own sounds, no errors, nothing clipped. Three bugs found this way: birds sang for one frame before they were silenced, mission 01 dripped nowhere, the hawk of 11 was too far to be heard.
- Recorded moments of 01, 04, 09 and 10: nothing clipped. In 01 the loudest bus stands at -18 to -23 before the wing falls and at -25 to -28 after it. In 04 it falls from -16 to -34 when they look back.
- Not reached by the bot, so only tested by signal: the big moments of the other twelve missions.
- Cost, low: battle 9.9 M cycles a frame, empty street 3.6.
Step 6 and everything once more with the real pack (`tools/cloud/setup.sh --audio`), numbers again, **nobody has listened**:
- `speech.py`, six fights, 48 lines: a line stands 8.9 dB above the rest from 300 to 4000 Hz (it was 3.8), the lowest tenth 4.1 (it was -7.8), none below the noise (it was 42 %). The herald of mission 08, with the bot: his worst line went from -4.5 to 4.6 dB.
- Ducking: at most 48 dB a second down and 14 back, only from 330 to 4600 Hz, the deep moves less than 1.5 dB (`core.test.mjs`).
- `rooms.test.mjs`: 5 of 5. `rooms.mjs` on the real maps: the library is a hall in 23 of 25 places, the tunnel is heard in 7 places, all under the stadium.
- The sounds made here stood too loud beside the recordings, up to 9 dB, the pages of the library too quiet. Set right by the levels of 12 missions, 45 s each: no errors, nothing clipped.
- Cost, low, real pack: battle 11.3 M cycles a frame, storm 11.5, crowd 5.4, empty street 3.6, all threads. Step 1 said 8.0 with the stand-in and without the steps after it. Before this task: 65.3, 62.4, 36.8, 19.9.
- All sound tests 34 of 34, `built.mjs` runs bundled on the real server's rules, `tests/net/pack.test.ts` 4 of 4, `tests/sim` 347 of 347.
The director's signals, numbers again, **nobody has listened**:
- `calls.test.mjs`: 10 of 10. The goals and habits are those of `docs/DIRECTOR.md`, every beat sounds and comes from `at`, goals and answers never over each other or over `special/…`, a phase in the frame of its signal. `music.test.mjs`: 4 of 4. All sound tests 46 of 46, `built.mjs` and `tests/net/pack.test.ts` pass.
- Scene `callshot` against `battle`, from 50 m: the best band of each of the 22 calls stands 8 to 19 dB above the middle of the battle. Worked out from the two recordings apart, with the 5 dB the rest steps back.
- Missions 9, 10, 13 and 15 with the bot, 60 s each: `encounter/…/kill` and `/hold` came from the director and were heard, no errors, nothing clipped. **The other six goals, `band/…` and `answer/…` did not occur there** and were only played by script.
- Cost, low: battle with a call every four seconds 12.4 M cycles a frame, without 10.9.
- `crowd.test.mjs` failed about once in eight runs, also before this: it wanted 13 calls where the phrases, drawn by chance, asked for fewer. It now counts what the phrases ask for.
Second brief, numbers again, **nobody has listened**:
- All sound tests: 61 of 61 in eight files, `signals.test.mjs` with 15 is new. `tsc` clean. `built.mjs` runs bundled on the real server's rules.
- `signals.test.mjs`: every entry names a signal, a place and a sound that exist; nothing a boss says in his code is unknown; every bold one has a sound that goes through a crowd; every line of missions, crew and answers is known to the script that makes the voices; the tower falls at the times of its own course.
- `signals.mjs`, loudest 0.3 s of 600 signals at their place: from -47 dB (a hand on a latch) to 5 (the dam). The tower against a shout at -13: rolls -15 near and -27 at 120 m, bridge -8, fall -3, rain after it -33.
- `voice/make.py` ran here from beginning to end with **stand-ins for the speech models**: 72 lines, bad takes made again, phone finished (below 400 Hz 11 dB down, above 3600 Hz 26 or more, line noise at -55 before the first word). **No real voice has been made yet.**
- Bot, 30 to 60 s each: 04, 05, 06, 07, 09, 10, 12, 13, 14. No errors, nothing clipped. The tower itself, the bosses and most of the later signals were not reached by the bot, only played by test.
- Cost, low: battle 8.2, storm 9.1, crowd 3.5, empty street 3.4 M cycles a frame.
## Pictures, please
None. This task is sound.
## Needs from others
**`src/sim/bosses/archivist.ts`**: `archivist/book` carries no `at`. The book falls at `l.book`, but without a place it is heard at him, and that book is there to teach that he goes where a sound was. A place in the signal is enough, the client uses it already.
**`src/sim/director.ts`** sends `encounter/none/leave` without `at`. The horn that goes away then comes from nowhere in particular.
**`tests/TABLE.md:58`** names `tools/audio/listen/master.test.mjs`. It is `core.test.mjs` now.
## Open
- The voices: `voice/make.py` has to run on the Mac. Until then the new lines are only read, and the older 57 that nobody says any more leave the pack when it does.
- Whisper judges words, not feeling. Whether the friend on the phone is tired and fond, and not only quiet, needs an ear.
- Somebody has to listen: the leading sounds of each mission (`play.mjs --missions N --cap 45 --pack reports/whole-audio` writes files; `whole.py` makes that pack here), the "Ho!" of computed throats, and whether the room made for words is noticed.
- `line.dhruv.now-give-it-everything` has 1.7 s of near silence after its last word and holds back the next line for that long.
- Not measured on the small laptop itself, only on a 2.8 GHz Xeon, offline. `node tools/bench/...` with `?audio=file` on the real one would settle it.
- Sound with a head's shadow (HRTF) is gone. Close and urgent sounds get the delay and the shadow of a head from a simple model instead. Whether that is enough on headphones, somebody has to hear.
- `record.ts` (the lab's own player): in `yard-deck` and `13-bus-loop` the moment was not reached in 4 minutes of play, so those two were not listened to. In `yard-tower` he dies again and again from second 24 on.
