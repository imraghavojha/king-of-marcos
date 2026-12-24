state: working
step: mission 6, Home Court: the acts and the big moment. Mission 5 is finished (see below)
## Take over
Mission 5 is new: `content/missions/05-still-water/`, `src/client/stage/missions/05.ts`, `src/client/stage/film/scenes/still-water.ts`, `tests/missions/still-water.test.ts`, section 05 of SIGNALS.md. NOTES.md says what it is, what was studied and where it differs from the plan.
Mission 6 is being rewritten: its stage, film, tests and notes still speak of the old one, so do not take it over yet.
## Tested
- `npm run lab -- 05 --seeds 3 --budget 300`, build cf527a0f: 41 games, 219 minutes of play. All 41 finished, no broken rule, nobody finished by accident, no unwanted quiet over 25 s. **Nothing is left over.** After that run only the stage, the film, three herons and the seconds of two lines changed.
- `npm run lab -- moments 05 --draw`: all seven players saw it. Lowest: listen 62 %, gives 65 %, slides 62 %, flood 58 % (the second of a pair), out 63 %, below 67 %.
- `tests/missions/still-water.test.ts`: 26 tests, all pass. Every way off the shore, the hall, the ballroom, three bells, the reversal, a late joiner in the slide and on the lake, a crew of four, save and restore in the middle of every act and of the slide, the stage over a whole game, every camera of the film.
- `all`, `b-game`, `every-1` to `every-8`: everything of mission 5 passes. Failing and not mine: `12-quiet-floor starts from any act without stale props`, `13-bus-loop holds four players in every act`. In `stage.test.ts`: `blackout, toppling, active shot points…` (one of the known five). In `c-signals`: missions 1, 3 and 4.
## Pictures, please
Mission 5, three films of real play:
1. From `shore`, 60 s, walking to the hill door. Is the fog dense enough that one looks for the lamp, and are the footprints seen at all?
2. From `hall`, starting at the bandstand, 70 s. Do the lamps on the floor stay on the floor when the room tips? Does the light pillar show where the way out is? Is what passes at the end a back, or four turtles in a row?
3. From `sky`, 45 s, in the boat, looking down half of the time. Are the five faces under the glass readable, and does the crack shine through the water?
One still each of the two scenes once they are registered: `still` at 6.0 s (the hand under the glass), `lamp` at 10 s (the glow on the water).
## Needs from others
- **`src/client/stage/film/index.ts`** (whoever owns it): `import { lamp, still } from './scenes/still-water.ts';`, then `still` in `SCENES`, `'05-still-water': lamp` in `ENDS`, `'05-still-water': ['still']` in `SETS`. The mission already sends `film/still`. Until then it starts and ends without a film, and nothing breaks.
- Mission 12: `tests/missions/c-pilot.ts(5,10)` imports `soundSources`, which `12-quiet-floor/places.ts` does not export. It is the only type error.
- Sound (whoever owns `src/client/audio/cues.ts`): no rule matches `hall/bell`, `bell/0…2`, `hand/rings`, `room/slides`, `room/splash`, `glass/falls`, `deep/takes`. A mission about listening needs at least the bells: `bell.church` for `hall/bell`, the same at three pitches for `bell/n`, something small and quick for `hand/rings`.
- Diving is a prop that carries a swimmer along a line. Real diving in the engine would be better, and nothing here depends on it.
## Open
- Mission 6, all of it.
- Not judged, because nobody here can: whether the shore is long or boring, whether the turn frightens, whether anybody understands without a word that noise now calls something else. The bots show that it works and is fair. They do not show that it is fun.
