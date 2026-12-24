# Mission 11, the state with the rule for roads

dacea312 of `cloud/try-11-16`, clean checkout, `setup.sh --no-check`. Beside it c6c73111, the state of `m11-new.md`. Nothing was repaired.

## 1. The tests

| file | tests | pass | fail |
|---|---|---|---|
| `tests/missions/last-mile.test.ts` | 25 | 24 | **1** |
| `tests/missions/life-11.test.ts` | 21 | 21 | 0 |
| `tests/missions/wagons-11.test.ts` | 23 | 23 | 0 |
| `tests/sim/roads.test.ts` | 6 | 6 | 0 |

**"half a wagon in the street stops nobody for long"**, `tests/missions/last-mile.test.ts:276`: `The expression evaluated to a falsy value: assert.ok(g.world.hp[w] > 0)`. It also fails when it runs alone.

The fault is in the test and not in the mission: `start()` in the test file builds its little world with `structures: []`, so there is no wagon in it, at none of the eleven places. In the real level all eleven stand, each with 130. On a copy of the test with `structures: mile.structures` it passes, so the wagon does give way as it should.

The one in `wagons-11` that failed on c6c73111 passes.
