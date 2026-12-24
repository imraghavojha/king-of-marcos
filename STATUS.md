state: done
step: The words of all sixteen missions. The whole brief is finished: tool, table (96 games, and ten of each mission for what is never said), rule, fifty sentences

## Take over
- `tools/lab/words.ts`: new. One mission: `node --experimental-strip-types --no-warnings tools/lab/words.ts 04`. All, the table and the rule: see the head of the file.
- `tests/needs/words/README.md`: what is in the patches, in which order they go, and what they change. `TABLE.md` next to it: the thirty worst places.

## Tested
- `npx tsc --noEmit`: only what the newest build brings itself (`tests/sim/gait.test.ts` and what else it lists). The same list with all patches in.
- All patches together on the newest build: `tests/client/turns.test.ts`, `tests/net/codec.test.ts`, `tests/stage/speakers.test.ts` pass. `tools/audio/listen/signals.test.mjs`: 3 fail (written-down signals, names in the tables, signals sent), and the same 3 fail in build without them.
- The missions: 33 test files in all, every one with my new sentences in. Not all with the same build: missions 3, 5 and 14 on 05868b4 (the newest) with every patch; 1, 2, 4, 8, 9, 11, 12, 13, 15 and 16 on 30f4a17 with every patch, except `last-mile`, `road-04`, `quiet-hours`, `first-day` (older builds, sentences only); 6, 7 and 10 on 0c35d27, sentences only.
- Six tests fail, and the same six fail in build without my patches: `command` (real swords), `home-court` (a camera of the film), `top-down` (room at the torn edge), `life-01` (lamp), `life-04` (Walter's shirt), `tests/sim/crew.test.ts` (see below).
- Not run: `every-1` to `every-8`, and nothing that needs a picture or a sound.

## Pictures, please
None. One thing to listen to on the Mac, now that the rule is in build: mission 3 from “Off the table!” on, and whether a shout that comes into somebody's sentence sounds like one.

## Needs from others
- **Missions 2, 3, 4, 6, 8, 9, 10, 13, 15, first of all:** `tests/needs/words/must/NN.patch`, each after `lines/NN.patch`. The rule is in build and these marks are not, so a question that waits for a nod (3) or the place one has to go to can be dropped like a remark.
- **Engine:** `tests/needs/words/rule.patch`, now only a few lines: what is said about the big moment comes after the silence instead of being lost.
- **Missions 1 to 16:** `tests/needs/words/lines/NN.patch`.
- **Voices:** 48 new sentences to record.
- **A decision:** alone, about a quarter of all sentences are said by a friend who is not in the game (more than half in 5, 7 and 15). They come out of the empty air three metres in front of him. The phone could say them, or nobody. I changed nothing about it.
- **Friends on the phone:** `tests/sim/crew.test.ts` fails in build since 30f4a17 or a little earlier: alone, a friend rings again after less than 90 seconds.
- **`docs/PLAYBOOK.md` does not say who the four are.** What I read out of their own sentences is in `tests/needs/words/README.md`, part 3. If it is right, it belongs in the playbook.

## Open
- The table is of build 1dad490. For the missions rewritten since, `words.ts NN` prints a new game in a few minutes.
- Lab people play, not testers. Conversations that want a nod or an answer are heard less often by them than by a real player, so “never said” (360 of 1252) is where to look first and not yet a verdict.
