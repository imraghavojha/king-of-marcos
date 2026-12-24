# The lines that connect it

From the root of the repository, all of them:

```bash
git apply src/sim/choice/hooks/*.patch
```

They were made on `build` at 52c317e. If one no longer fits, `git apply --3way` shows the place. As long as they are not in, `tests/sim/choice-world.ts` applies them to a copy in the temporary folder, so the tests run either way and say which patch no longer fits.

| Patch | What |
|---|---|
| `01-index` | `mindTick(this)` once per tick before the director, `recall()` when somebody joins |
| `02-director` | An answer may ask for its group first (`lead`), a sentence may come in halves (`split`), and whoever has landed gets his errand (`landed`). Somebody announced before a rest does not arrive in it |
| `03-choice` | Ordinary men can burn, bar, steal and free. What an officer knows about the players weighs in the choice (`merit`) |
| `04-runtime`, `05-mission` | `ctx.habit()`, and the switches `answers`, `learn` and `habits` |
| `06-nerve`, `07-combat` | Who counts as an officer when he falls: `leads()`, because of the coat |
| `08-lure` | A repair, useful without the rest. A group on the march that heard a noise kept renewing its own pause and stood still for five minutes and more |
| `09-types` | `SessionConfig.players[].habits`, optional |
| `10-missions` | The nine yards |

## Together with the groups

`BANDS` in `choice.ts` waits for plans called `shields`, `drum`, `riders`, `hooks`, `archers`, `falcon` and `smoke`. Those in `cloud/encounter-groups` are called `shieldWall`, `drumOfficer`, `ridersFoot`, `hookmen`, `archersFoot`, `falconDogs` and `smokeRush`, and need other men, a wall for example `pavise`. **As they are, only the engineers would ever come.** Once `src/sim/groups/` is in, after the patches above:

```bash
git apply src/sim/choice/hooks/with-groups/choice.patch
```

It takes them from their own cards, where `fits()` finds room, and only for goals they bring to an end.
