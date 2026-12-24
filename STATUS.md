state: ready
step: The words of all sixteen missions. 1 (tool), 3 (rule) and 4 (fifty sentences) are ready, the patches are against the newest build. 2 (table) has 58 of 96 games, the ones with four are being played

## Take over
- `tools/lab/words.ts`: new. One mission: `node --experimental-strip-types --no-warnings tools/lab/words.ts 04`. All, the table and the rule: see the head of the file.
- `tests/needs/words/README.md`: what is in the patches, in which order they go, and what they change. `TABLE.md` next to it: the thirty worst places.

## Tested
- `npx tsc --noEmit`: only what the newest build brings itself (`tools/lab/arrow.ts`, no `dive` in `World`). The same with all patches in.
- With the rule: `tests/client/turns.test.ts` (new, 6), `tests/sim/crew.test.ts`, `tests/net/codec.test.ts` pass. `tools/audio/listen/signals.test.mjs`: 3 fail (written-down signals, voices, signals sent), and the same 3 fail without it. `tests/stage/speakers.test.ts` fails with and without it as well (`tests/needs/speaker.patch`).
- With the new sentences, mission tests so far: `still-water` 70 of 70. The others are running.

## Pictures, please
None. One thing to listen to on the Mac, once `rule.patch` is in: mission 3 from “Off the table!” on, and whether a shout that comes into somebody's sentence sounds like one.

## Needs from others
- **Mission 12, it breaks the game:** whoever is struck down by the blind man while something louder covers his steps, or while he runs barefoot, ends the program (`src/sim/combat.ts:72`, `Cannot read properties of undefined (reading 'self')`). `tests/needs/words/crash-12.patch`, one line. Found with `words.ts 12 --seed 1`, and gone with the patch.
- **Engine:** `tests/needs/words/rule.patch`.
- **Missions 1 to 16:** `tests/needs/words/lines/NN.patch`, and once the rule is in, `must/NN.patch`.
- **Voices:** 48 new sentences to record. `tools/audio/voice/script.py` does not see `content/missions/15-open-gym/blanco.ts`, because that file writes `line('mohit', …)` and not `say(`: eleven sentences there have no voice.
- **A decision:** alone, about a quarter of all sentences are said by a friend who is not in the game (more than half in 5, 7 and 15). They come out of the empty air three metres in front of him. The phone could say them, or nobody. I changed nothing about it.
- **`docs/PLAYBOOK.md` does not say who the four are.** What I read out of their own sentences is in `tests/needs/words/README.md`, part 3. If it is right, it belongs in the playbook.

## Open
- The other games for the table, then more seeds for what is never said in ten games.
- The mission tests with the new sentences.
