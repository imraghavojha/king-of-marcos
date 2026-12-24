# The lines that connect it

From the root of the repository, all of them:

    git apply src/sim/choice/hooks/*.patch

They were made on `build` at 2163f51 and do not depend on each other's order. If one no longer fits, `git apply --3way` shows the place. As long as they are not in, `tests/sim/choice-world.ts` applies them to a copy in the temporary folder, so the tests run either way and say which patch no longer fits.

| Patch | What |
|---|---|
| `1-index` | `mindTick(this)` once per tick before the director, `recall()` when somebody joins |
| `2-director` | `compose(g)` in place of the draw. Size, rests, gifts and calls from `difficulty.ts`. Nobody new in a rest, not even somebody announced before it. A mob has at most two of each specialist |
| `3-runtime` | The action `encounter` and `ctx.habit()` |
| `4-mission` | Their types, and `goals`, `bands`, `things`, `answers`, `learn` in `Pressure` |
| `5-nerve`, `6-combat` | Who counts as an officer when he falls: `leads()`, because of the coat |
| `7-lure` | A repair, useful without the rest. A group on the march that heard a noise kept renewing its own pause and stood still for five minutes and more |
| `8-types` | `SessionConfig.players[].habits`, optional |
| `9-missions` | The nine yards |

Once the groups are ready, one more line where they are registered: `useBands(groups)` from `choice.ts`. They are then chosen with `fits`, `again`, `danger`, `takes` and `warning` like everybody else.
