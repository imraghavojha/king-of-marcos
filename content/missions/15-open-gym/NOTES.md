# Open Gym: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts and marks. `hall(u, v)` is a point in the courts, which stand at 45 degrees |
| `herd.ts` | Forty-four horses. Where each one is follows from its number, the way out and the seconds since they broke loose. Used by the simulation and by the picture |
| `works.ts` | Doors, herd, line of riders, banner. All memory is in saved counters |
| `index.ts` | The five acts |
| `lines.ts` | What is said |
| `src/client/stage/herd.ts` | Draws the horses, 36, 22 or 12 of them by tier, the nearest first |
| `src/client/stage/missions/15.ts` | Lanterns, dust, the groom, the banner |
| `src/client/stage/film/scenes/open-gym.ts` | Opening and ending |
| `tests/missions/gym.test.ts` | One test for each way it can be played wrongly |

**Built differently from the plan**
- Blanco is a shell today. The officers and their banner are on its lawn, not on its roof, and there is no fight from floor to floor.
- There are 44 horses that run, not 200.
- The sprinklers and the goals on wheels are not there. The cart with a brick and the horses are.
- *A leg up* does not exist in the engine yet.

**Rules that are easy to break**
- `heights` belongs to every act: whoever walks straight up to Holland has not won. Only the banner leads there.
- `officers` and `ridge` must not contain the field, or walking onto the grass would skip the charge.
- The herd takes the front if it is open, then the first open door, and otherwise breaks the arcade gate. Only through the front does it cross the field, and then it rides down its own cavalry. Survivors run after 33 s.
- `last` is one second in which nobody can fight. Without it the player was killed during the ending and the mission started again.
- `film/stampede` gives the player back after 4.5 s, before a horse can reach anybody.
- The two seconds between the noise and the herd are the point of the whole act. Do not shorten them.
- Door panels are found by place, because their numbers change with every build of the gym.
