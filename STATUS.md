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
With the patch: all life files (table above; 11 21, 12 27, 14 37, 16 41, top-down-life 15, water-life 22), epiphany 72 of 72, and all 78 files in `tests/sim`: 732 pass, 2 fail.
The two fail in exactly the same way without the patch, so they are on the shared state already:
- `tests/sim/course.test.ts` 16, "whoever is stuck on a bad line is not crushed by a floor that has moved on without him": "he stands on it again, at 0".
- `tests/sim/pressure.test.ts` 2, "in the thick of them the ring closes, with the same limits": 0.864 and 26.34.
Not looked into. The new test in the patch fails without the engine line and passes with it.

## Pictures, please
None.

## Needs from others
- **Whoever owns `src/sim/index.ts`:** `git apply tests/needs/gestures.patch`. The engine then asks once per tick itself, after `takeLanes`. (Before `takeLanes` it breaks the man who is carried over a shoulder; I tried that first.) It mends 4, 13 and 15 at once, and no mission can forget it again.
- **Or, without the engine, the authors of 4, 13 and 15:** `gestures(c)` at the top of `life(c)`, as in mission 1.
- **Author of 14:** `gatemen` in `site` from `northStreet` to `woodsWest`. In three of six games they shoot the player during the opening film.
- **Author of 12:** the monk `steps` begins at `[-390, 3.18, 48]`. Now he sees the player at second 0, under the film.
- **Whoever owns `src/sim`:** the two red tests above, `course` 16 and `pressure` 2.
- The critiques of 05 to 08 are with their authors, in `critique/`.

## Open
- `npx tsc --noEmit` has one error that is not mine and was there before: `tests/needs/speed/ways.ts(5,16)`, no exported member `Ways`.
