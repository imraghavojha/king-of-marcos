# High Water: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts, marks, the dam, the line of the dry bed. The bed was measured on the real ground |
| `bed.ts` | Three hundred men who move as one body, and what it is like to be among them |
| `dam.ts` | Wedges, crew, the break, the wave, the quiet afterwards. All memory is in saved counters |
| `index.ts` | The four acts |
| `map.py` | Draws plan.png, and those of 5 and 6 |
| `src/client/stage/missions/07.ts` | Dam, torches, fires, the wave, what floats by |
| `src/client/stage/river.ts`, `sprites.ts` | Its models; fire, steam, spray and the body of the wave |
| `src/client/stage/film/scenes/high-water.ts` | Opening and ending |
| `tests/missions/water.test.ts` | One test for each way the mission can be played wrongly |
| `tests/missions/water-look.mjs` | Photographs moments of the live mission |

**Rules that are easy to break**
- The men in the bed are soldiers 0 to 299. `...column` must stay first in `setup`. Hook and stage count on it.
- The acts' regions: `lawn` belongs to every act, so that turning back never moves the mission on. `park` belongs to act 2 only. `after` has only `lawn`, so it can begin through `done` and in no other way.
- The dam is solid while the prop `dam` is active. `settle()` from mission 6 does that for the host and for every screen.
- The water is the terrain's, see `src/client/world/terrain/MISSION7.md`. With a crest above 2 m the stage draws the front, and the terrain leaves twelve metres free for it.
- The hero sets `span-1` to `span-3` and `ramps` are off. The old crossing would block the bed.
- Camps that can be seen from the start need an exact point, or the engine does not place them.
- The wave leaves a player at least one point of health. It carries him south, and he can swim out.

**Numbers.** Wedge 8 s. After the second one 25 s, warning 5 s. Men in the bed 1.15 m/s, 47 m to the dam. Front 12 m/s.
