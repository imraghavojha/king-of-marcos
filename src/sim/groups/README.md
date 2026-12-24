# Groups with an idea

Each file here is one plan of the frame in [bands.ts](../bands.ts), and registers itself. How plans work is in [BANDS.md](../BANDS.md), what the director wants from them in [DIRECTOR.md](../../../docs/DIRECTOR.md), section 4. Where the ideas come from: [SOURCES.md](SOURCES.md).

| File | |
|---|---|
| `index.ts` | one import line for each plan, nothing else |
| `wall.ts` and the others | the plans |
| `ground.ts` | geometry they share: the middle of a formation, a step of it, free ground. It gives no orders and remembers nothing |
| `types.ts`, `list.ts` | a card for each plan, data only: who comes, which goals, how dangerous, what it needs, what helps against it |
| `fits.ts` | `fits(g, id, at, player)`: 0 to 1, how well a place suits a plan. About 40 looks at the ground |
| `missions.patch` | the lines of the yard for `content/missions/index.ts` |

## For whoever chooses

```ts
import { list, card } from './groups/list.ts';
import { fits } from './groups/fits.ts';

{ send: card('shieldWall').units(2, 'regular'), from: 'north gate', plan: 'shieldWall' }
{ band: 'wall', plan: 'shieldWall', goal: 'hold', about: { at: [16, 0, -26] } }
```

1. A plan whose card has the goal, and `fits` over 0.4 for the place where they will fight, not where they come from.
2. Not two at once whose cards say `takes`.
3. `danger` against how the players are doing. `again` is how many seconds it should not come back for.

## Goals

`kill`: at the player. `hold`: they keep the place `about`, or where they formed. With any other goal they go to the thing it is about and stay there. What each plan does there beyond that is in its file.

## Phases

The sound and the picture hang on `band/<plan>/<phase>`. `loose` means nobody has beaten them: the ground is not made for it, and they come on as ordinary men.
