# Quiet Floor: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground, ways up and down, everybody with ears, the front of the south lobby |
| `ears.ts` | What can be heard and how far, what a brother does about it, the bell, and how it gets quiet again |
| `blind.ts` | The Archivist on floor 5, and the lit floor |
| `door.ts` | "Push until alarm sounds", the four readers, getting out |
| `src/client/stage/missions/12.ts` | Candles, bell, door, sign. `dark()` says whether they are out |
| `src/client/stage/film/scenes/quiet-floor.ts` | The ending. The opening `film/pen` belongs to the film author |
| `tests/missions/quiet-floor.test.ts` | One test for each rule of sound |

**Rules that are easy to break**
- The brothers belong to `ears.ts`, not to the engine: `own()` keeps every other thing from waking them. A bottle still turns their heads, because lure.ts does that.
- A thrown thing never starts the bell. Everything else that is loud does, by way of a man who walks to the rope: hearing 1 s, walking 8 to 12 s, pulling 1.4 s.
- `dark` has only the upper floors as its ground. With the lower ones in it, the act before it is skipped.
- The open stair ends on floor 4. Floor 1 opens only to the hollow under the grand steps, where people get lost. `BOARDS` in places.ts closes it.
