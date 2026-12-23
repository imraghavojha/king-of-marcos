# The siege at the Quad, waiting for its new home

This was mission 14. It becomes the first half of the finale (docs/PLAYBOOK.md, number 16). It still plays as `16-quad`, in the campaign between 13 and `16-first-day`, until First Day has taken in what it wants. Then delete this folder, its line in `index.ts` and `titles.ts`, `src/client/stage/missions/16-quad.ts`, and the `16-quad` branches in `src/sim/structures.ts`, `runtime.ts` and `index.ts`.

## Worth keeping

| What | Where | Why it works |
|---|---|---|
| Three trebuchets you turn on their own walls | `siege.ts`, `batteries` in `places.ts` | You take the best weapon on the field and choose which wall opens. Each side opens to other enemies. |
| The rolling siege tower as moving cover | `column.ts` | You sprint between volleys and the cover is something you push. |
| Fortifications as compiled panels | `fortifications` in `places.ts` | Host, prediction and picture agree on what is broken. |
| 1,710 soldiers in rank and file | `ranks.ts` | The only view in the campaign of the whole host standing. `watchExits` is also used by 12, 13 and First Day. |
| The white sheet between two kneeling files | `column.ts`, `index.ts` | Nobody shoots for two minutes, and it is the best thing in it. |
| Captains who are there or not, by what you did earlier | `Campaign.captains` | |

## Drop

The chain of steps in `index.ts`: it is the old structure. Rewrite it as acts.
