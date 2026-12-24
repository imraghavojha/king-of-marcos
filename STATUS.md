state: ready
step: mission 1 stands on the shared state again, a patch for the engine, and the critique of all sixteen openings

## Take over
- `content/missions/01-quiet-hours/life.ts`: two lines, `gestures(c)` in every tick.
- `tests/needs/gestures.patch`: for `src/sim/index.ts`, with one new test. See "Needs from others".
- `critique/openings.md`: the table, the three that begin alike, one change for each.

## Why they stood still
Commit `894f210`, `content/missions/10-epiphany/cast.ts:72`. None of the suspects. Since then not only `sleep` and `chalk` are real gestures there but also `pray`, `drink`, `laces` and `tend`. Whoever has begun one gets up only if the mission calls `gestures()` in every tick (`GESTURES.md`, line 7), and `gesture(…, null)` says "not yet" until then. Mission 1 never called it, so its men knelt down once and for ever.
Proof: with only `cast.ts` put back, 17 of 17. With my two lines, 17 of 17.

The same thing stood still in three other missions. Seven failing tests, one cause:

| | before | with the patch |
|---|---|---|
| life-01 | 14 of 17 | 17 of 17 |
| life-04 | 43 of 44 (`life/falls`) | 44 of 44 |
| life-13 | 27 of 29 (`lamp`, `hours`) | 29 of 29 |
| life-15 | 38 of 39 (`life/beds`) | 39 of 39 |

In mission 15 `life/groom`, `life/tread` and `life/wash` stood still as well, and no test noticed.
Before the patch 11, 12, 14 and 16 were green (21, 27, 37, 41), and so were top-down-life, water-life and water-shallows.

## Tested
The run of all simulation tests with the patch is still going; its numbers follow in the next commit.

## Pictures, please
None.

## Needs from others
- **Whoever owns `src/sim/index.ts`:** `git apply tests/needs/gestures.patch`. The engine then asks once per tick itself, after `takeLanes`. (Before `takeLanes` it breaks the man who is carried over a shoulder; I tried that first.) It mends 4, 13 and 15 at once, and no mission can forget it again.
- **Or, without the engine, the authors of 4, 13 and 15:** `gestures(c)` at the top of `life(c)`, as in mission 1.
- **Author of 14:** `gatemen` in `site` from `northStreet` to `woodsWest`. In three of six games they shoot the player during the opening film.
- **Author of 12:** the monk `steps` begins at `[-390, 3.18, 48]`. Now he sees the player at second 0, under the film.
- The critiques of 05 to 08 are with their authors, in `critique/`.

## Open
- `npx tsc --noEmit` has one error that is not mine and was there before: `tests/needs/speed/ways.ts(5,16)`, no exported member `Ways`.
