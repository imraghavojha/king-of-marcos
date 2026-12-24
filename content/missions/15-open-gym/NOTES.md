# Open Gym: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts and marks. `hall(u, v)` is a point in the courts, which stand at 45 degrees |
| `herd.ts` | Forty-four horses. Where each one is follows from its number, the way out and the seconds since they broke loose. Used by the simulation and by the picture |
| `ride.ts` | The big moment: the way through the building, four pens that carry the horses, eight steps |
| `works.ts` | The three jobs, doors, herd, line of riders, captain, banner. All memory is in saved counters |
| `index.ts` | The nine acts: stable, ready, stampede, ride, field, duel, officers, ridge, last |
| `lines.ts` | What is said |
| `src/client/stage/herd.ts` | Draws the horses, 36, 22 or 12 of them by tier, the nearest first |
| `src/client/stage/missions/15.ts` | Lanterns, dust, the groom, the banner |
| `src/client/stage/film/scenes/open-gym.ts` | Opening and ending |
| `tests/missions/gym.test.ts` | One test for each way it can be played wrongly |

**Built differently from the plan**
- There are 44 horses that run, not 200.
- The sprinklers and the goals on wheels are not there. The cart with a brick and the horses are.
- *A leg up* does not exist in the engine yet.

**The ride**
- Whatever stands on a piece of the course goes with it, vehicles too. So each horse stands in a pen nobody sees, its rider stays in the saddle with both hands free, and nothing in the engine had to change.
- The pens stay level. Tilted, the horses slide out of them on the ramps.
- The hooves must stay on the deck of the pool until its edge. If the pen sinks earlier, the deck holds the horse back and it falls out behind.
- `AT` holds the seconds at which the first horse reaches door, corner, pool, glass, grass and field. Steps, sounds and pictures take their times from it, so the way can be moved without touching them.

**The captain** is the finished boss in src/sim/bosses/rider.ts. The act ends when he is beaten or after two minutes, sooner for somebody he has already ridden down.

**Blanco:** both sets, hall and garage, have to be on, or the siege stair is missing. The soldiers' map ends at its glass doors, so the men inside are placed one by one in `house`.

**Rules that are easy to break**
- `heights` belongs to every act: whoever walks straight up to Holland has not won. Only the banner leads there.
- `officers` and `ridge` must not contain the field, or walking onto the grass would skip the charge.
- The herd takes the front if it is open, then the first open door, and otherwise breaks the arcade gate. Only through the front does it cross the field, and then it rides down its own cavalry. Survivors run after 33 s.
- `last` is one second in which nobody can fight. Without it the player was killed during the ending and the mission started again.
- `film/stampede` gives the player back after 4.5 s, before a horse can reach anybody.
- The two seconds between the noise and the herd are the point of the whole act. Do not shorten them.
- Door panels are found by place, because their numbers change with every build of the gym.
