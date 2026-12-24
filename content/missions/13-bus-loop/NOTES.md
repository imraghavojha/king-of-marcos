# Bus Loop: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts, marks, the ways people, tower and bus take. The people's ways come from a search over the real floor |
| `crowd.ts` | The three groups, the arrows on the queue, the tower, the bus. All memory is in saved counters |
| `index.ts` | The five acts |
| `lines.ts` | What is said |
| `map.py` | Draws plan.png, and those of 14 and 15 |
| `src/client/stage/missions/13.ts` | Everybody in the line, cable, lamps, passengers |
| `src/client/stage/film/scenes/bus-loop.ts` | Opening and closing scene |
| `tests/missions/west.test.ts` | One test for each way the mission can be played wrongly |
| `tests/missions/west-film.mjs` | Records a whole run, silently |

**Rules that are easy to break**
- `tower` has only the tower's foot as its region. With the loop as region, everybody who walks onto the loop would skip `queue`.
- `out` must not contain the loop, for the same reason.
- The ending is `counted` in `ENDS`. The act of that name lasts one second and only stops the bus and the men.
- `film/topple` plays when the tower goes. It is refused when somebody dangerous is within 12 m, so `scatter` sends them off first.
- Every group that reaches the queue is saved (`checkpoint` in crowd.ts). Before, a restart lost all of them.
- The opening act is quiet until somebody is seen, is loud, or has gone 45 m. The film needs 12.6 s.
- People are moved along `groups[].way` by `crowd.ts`, not by the engine's follow mode, whose map ends after 32 m.
- The tower only loses health to explosives. `crowd.ts` gives back whatever less than 100 took away in one step. The bus cannot be destroyed before act `out`.
- `structures` in places.ts is a pavement over a trench 9 m deep behind the student centre. Remove it when the ground cut of `lbj-center` fits the building.
- An empty bus drives itself, waits for people within 40 m, and goes home after 40 s without anybody. The engine's patrol starts its route again at the end, so `steer` takes the route away there.
- No porters indoors: they are too wide for the doors and walk on the spot.
