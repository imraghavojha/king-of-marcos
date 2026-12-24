# The lines that connect it

From the root of the repository, all of them:

```bash
git apply src/sim/choice/hooks/*.patch
```

They were made on `build` at 52c317e. If one no longer fits, `git apply --3way` shows the place. As long as they are not in, `tests/sim/choice-world.ts` applies them to a copy in the temporary folder, so the tests run either way and say which patch no longer fits.

| Patch | What |
|---|---|
| `01-index` | `habitsTick`, `tell` and `answersTick` once per tick before the director, `recall()` when somebody joins |
| `02-director` | `answered()` around the list for an ordinary group and a second front, `placed()` after `muster()` |
| `03-runtime`, `04-mission` | `ctx.habit()`, and the switches `answers`, `learn` and `habits` |
| `05-nerve`, `06-combat` | Who counts as an officer when he falls: `leads()`, because of the coat |
| `07-types` | `SessionConfig.players[].habits`, optional |
| `08-missions` | The nine yards |

`choice.ts` and `difficulty.ts` stay as they are.

`../offer/lure.patch` is a repair for `lure.ts`, and not needed here. A group on the march that heard a noise kept renewing its own pause and stood still for five minutes and more. It is not in the set because it shifts every game from the first noise on: in the lab one mission got further than before (09, 17 of 19 and not 15), and three others had one new note each.
