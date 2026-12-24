state: working
step: docs/DIRECTOR.md is the design now. The interface of habits.ts and answers.ts is out: src/sim/choice/INTERFACE.md. Next: both files brought in line with sections 2, 3 and 8. **Please take nothing but the interface yet**
## Take over
Steps 2 and 3 of `docs/DIRECTOR.md`, section 9. Your `choice.ts` and `difficulty.ts` stayed as they are; mine of the same name are gone.
- `src/sim/habits.ts`, `src/sim/answers.ts`, `src/sim/tactics.ts`, `src/sim/choice/`, `content/missions/yard/director.ts`, `tests/sim/choice*`, `tests/sim/habits*`.
- Then `git apply src/sim/choice/hooks/*.patch`. What each is for: `src/sim/choice/hooks/README.md`. `08-lure` is a repair that is worth having without the rest.
- After `src/sim/groups/` of `cloud/encounter-groups` is in: `git apply src/sim/choice/hooks/with-groups/choice.patch`. **Without it only the engineers of the eight groups would ever be sent**, because `BANDS` calls the others by different names than their plans.
- What it does, for authors and players: `src/sim/choice/README.md`. Sources and measurements: `src/sim/choice/NOTES.md`.
## Tested
With the patches applied to 52c317e:
- `node tests/run.mjs tests/sim tests/lab`: 457 pass, 1 fails. That is `occupied.test.ts` ("only 3 buildings have the set"), which fails here without my files as well: the city data is not complete in this container.
- Together with the eight groups: 117 of 117 in `groups-*`, `director`, `choice`, `choice-goals`.
- Type check: only `tests/missions/c-pilot.ts(5,10)`, which was there before.
- Cost, 4 players, 300 awake: whole tick 1.20 and 1.22 ms before, 1.24 and 1.23 after. My part alone 0.001 ms, 0.8 to 1 KB in the save, nothing in the snapshot but signals.
- Rest: 190 rests in 220 games, nobody new in any. Damage in 5 of them, in 7 of 205 without my files, never after the first 20 s.
- Difficulty: whoever stands in the street lasts 79, 58 and 52 s; whoever thinks gets through in 93, 89 and 82 of 100. Blows of easy with the officers of hard: 58 s, the other way round 70 s.
- All nine yards on the real map, 100 s each, by a script that stands, turns and shoots who is close.
- Not in yet: `npm run lab -- all` on this build.
## Pictures, please
- `?mission=yard-mantlet`: can one see from 30 m that the planks are blind to the sides?
- `?mission=yard-spread`: do four metres between them look like intention or like a mess?
- `?mission=yard-smoke`: the arms that go up, and the smoke from inside.
- `?mission=yard-decoy`: does the plain man at the back read as the real officer when he shouts?
- `?mission=yard-director`: men running at the truck with fire.
## Needs from others
- **`src/client/core/save.ts`**: per person `habits: number[]`, eight whole numbers from 0 to 100. At the end of a mission comes the signal `habits/<player id>/0.0.0.40.0.12.0.0`; each client keeps the one with its own id and sends it in `SessionConfig.players[].habits` next time, over the hello for whoever joins. The server should take exactly eight numbers from 0 to 100 and drop anything else.
- Voices for eight lines, one for each answer, in `answers.ts`. Sounds for the shout of the real officer (`answer/officer/order`) and for the wheels of the planks.
- `tests/quick.txt`: `choice.test.ts`, `choice-level.test.ts` and `habits-answers.test.ts` take 20 to 40 s each.
- `content/missions/12-quiet-floor/places.ts` does not export `soundSources`. Because of that nobody in the lab can play 11-last-mile by its script.
- One place for the names of the groups, `BANDS` or `groups/list.ts`.
## Open
- **It is a little harder for a careful player too.** 88 of 100 get through instead of 92, over 600 games on each side. No single way of coming is to blame. If that is too much, `judgement` in `WITS` is the number to turn.
- **Fewer rests with the eight groups.** A bot that shoots from afar had 28 rests in 60 games instead of 76. Every peak is followed by a rest as before, but it takes less damage from them and so has fewer peaks, and a rest only follows a peak. People may get closer. Watch it, `director.ts` is yours.
- With the eight groups the same one came back within three encounters 5 times in 632.
- Six of the eight answers change what happens, not how hard it is. Smoke and the watch on the roofs cost a careless bot 9 to 10 of 62 seconds, and a careful one nothing (300 and 100 games each).
- What I cannot judge: whether it is fun, whether people notice that the army has noticed, how any of it looks and sounds. Bots do not look at signs. Nobody has played this with others over a network.
