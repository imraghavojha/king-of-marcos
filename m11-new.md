# Mission 11 after the repair for playing alone

c6c73111 of `cloud/try-11-12`, clean checkout, `setup.sh --no-check`. The before is b588af37. Nothing was repaired.

## 1. The tests

| file | tests | pass | fail |
|---|---|---|---|
| `last-mile.test.ts` | 23 | 23 | 0 |
| `life-11.test.ts` | 21 | 21 | 0 |
| `wagons-11.test.ts` | 23 | 22 | **1** |

**"whoever stands about in a garden is told of a way in, and whoever goes on hears nothing"**, `tests/missions/wagons-11.test.ts:348`: `Expected values to be strictly equal: 3 !== 2`.

On b588af37 the same file passes, 23 of 23, so it comes with the repair. The test counts lines with "Not the yards" or "all the way through" in the first 26 s in a garden and wants two; now there are three. New are the line that `wall.ts` says three seconds after the drum, "They watch the street. Not the yards.", and the one use for each of the two `hints` in `wagons.ts`. Whether three is one too many or the test counts the old way is for the author.
