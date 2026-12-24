# First Day: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts, marks, ways of the towers, lamps, the host in rank and file, the stockade, the ridge boards |
| `night.ts` | Acts 1 and 2: lamps, fire, waves, towers, rockets, the light carrier, both breaches. All memory is in saved counters |
| `friends.ts` | Who was set free, where they stand, and that they hit something |
| `hill.ts` | The host that kneels, or gets up |
| `king.ts` | Old Main, the rope, and the morning |
| `ranks.ts` | Rank and file from lines. Mission 12 uses it too |
| `map.py` | Draws the plans of 11, 12 and 16 |
| `src/client/stage/missions/16-first-day.ts` | Everything that is seen of it. `host-lamps.ts`: lamps and the open sky |
| `src/client/stage/film/scenes/first-day.ts` | Opening, the cut to the morning, a placeholder for the last picture |
| `tests/missions/first-day.test.ts` | One test for each way it can be played wrongly |

**Rules that are easy to break**
- The ranks must be `steady` and `calm`, or every shot wakes them (`still` in night.ts).
- `quad` has no region behind our wall. The engine fills an act's ground with enemies, and our camp is there.
- `king` must not contain `slope`, or whoever breaks through the stockade skips the hill.
- Fleeing men run by themselves. `retreat` only takes them out when they are 58 m away.
- The first half of the film between the hill and the corridor still needs the host: it is removed 7.35 s into act 5.
- The blind passage under Alkek's broad steps (from the north, between Math and Derrick) is closed by a wall in `places.ts`. Without it people crawl in and stay there.
