# Handover: is something in the way during a big moment?

**The order is done** (25 December). Code up to `ad4475df` on `cloud/lens-check`. The table for missions 4, 6, 9, 13 and 16, and where to repair, is in `STATUS.md`. Nothing is half finished.

## What the lead decided, 24 December 20:05
1. A picture counts as blocked when something nearer than 1.5 m to the lens covers a third of the player, or a quarter of the rays sent to the falling thing.
2. The check reports, it does not fail a build. It stands in the moments report as its own line, bar under 5 % of a step's pictures. After the first round of repairs in 4, 6, 9, 13 and 16 it may become part of "yes / not yet".

Files of this order: `tools/lab/moments.ts`, `tools/lab/view.ts`, `tests/lab/lens.test.ts`, the row about moments in `tools/lab/README.md`, section 1 of `docs/TESTERS.md` (120 lines at most, it has 120). Nothing in `src/` or `content/`.

## How it works
- `view.ts`, `inTheWay()`: one picture. Rays to head, chest and hip of the player and to the points of the near sides of the thing (`sight()` hands them out through `sent`), each through `met()` of `blocked.ts` with a limit of 1.5 m. Only points inside the picture get a ray.
- Never in the way: the piece that matters itself (`gaze.on`, without a gaze the piece of that step), whoever drags or hooks the player, everybody within 1.2 m of him while he is in other hands, soldiers whom the game thins out (`thinned()`, inside `met()`).
- `view.ts`, `named()`: what to look for in the code. A piece: its id, the block with number, place and size, and the hit in metres of the piece. A house: its number, panel, storey and size. `housesOf()` in `moments.ts` adds the folder in `tools/city/heroes`, or the name a mission gives to its own structure.
- `Audience.after()` looks at every third step and keeps `Seen.ways`. `watch()` runs the mission's stage script (`Stage` in `witness.ts`) beside the game, so people of the script count too, with their keys (`ours/10`).
- `moments.ts`: `ways()` adds up all tries of one game, `lensOf()` all games, `lensText()` prints. Over the bar: 5 % or more in two of three seeds, all kinds of player together.
- `--out` has it as `lens`: step, seeds, kinds, things with their worst picture.

## What to know
- `view.ts` and `blocked.ts` import each other. That works as long as neither uses the other while it loads, only inside functions.
- A block with `look: 'none'` counts and is marked. Often a model is drawn there (mast in 4, board in 6), sometimes nothing is.
- The game fades only the player's own body, and only with the lens inside it (`clear()` in `src/client/characters/players/index.ts`). Friends and stage people are drawn solid, so they count. If that ever changes, `inTheWay()` has to follow.
- A machine with `LAB_LANES=4` needs between half a minute (mission 4) and five minutes (16) for three seeds. The check itself costs 1 to 14 % more.
- `moments` ends with code 1 when a moment is missed, as before. That has nothing to do with this check.

## Next, if somebody orders it
1. After the repairs in 6 (`snaps`) and 16 (`meet`, `hand`): the same run again for these two, `npm run lab -- moments 06 --draw --seeds 3 --out x.json`, as an order for the testers.
2. To make it part of "yes / not yet": `moments()` in `moments.ts`, last line, `near.some((l) => l.over)`; then also the sentence in `tools/lab/README.md` and in `docs/TESTERS.md` that says it only reports.
3. The other eleven missions have not been looked at.
