# Brief: is something in the way during a big moment?

Rule of the lead: "during a big moment nothing stays in the picture within 1.5 m of the lens, and the thing that falls is in the picture. The check counts pictures where something nearer than 1.5 m covers the player or the falling thing; bar: under 5 % of the step."

Files: `tools/lab/moments.ts`, `tools/lab/view.ts`, a new `tests/lab/lens.test.ts`, the row about moments in `tools/lab/README.md`, section 1 of `docs/TESTERS.md` (120 lines at most). Nothing else.

**What is there already**
- `watch()` in moments.ts plays one kind of player and calls `audience.after(...)` once a step with the picture of each player (`w.look`) and what matters just now (`mattersNow(game)`). `Audience` in view.ts keeps one `Seen` for each step of the moment.
- `sight()` in view.ts sends 25 rays to every near side of the falling thing and says how many arrive (`reached`), but not what stopped the others. It also gives `middle` (null: nothing of it is in the picture).
- `met()` in blocked.ts names the first thing on a ray: wall or furniture, ground, parked car, piece of the course, vehicle, horse, siege engine, soldier or person, with its distance. `bodies()` makes the list of people it needs. Its limit `far` can be 1.5.
- `NEARBY = 1.5` and `filled()` in blocked.ts are another measure (more than half of the picture), not this one.

**To build**
1. Every third step of the game (ten pictures a second) for each player: rays from the lens to the player (head, chest, hip) and to the falling thing (the points of `sight()`), each through `met()` with `far` 1.5. A picture is "in the way" if one of the player's three points or more than a tenth of the rays to the thing are stopped by something nearer than 1.5 m. That tenth is my proposal, the lead has not set it.
2. Leave out: the player, the thing itself (its own piece), whoever carries the player.
3. For each step of the moment and each kind of player: share of pictures in the way, the thing that did it most, with its name and its place, and the share of pictures with the falling thing in them (`middle` not null).
4. Print one line for each step that is over 5 % in two of three seeds, and the numbers of all in `--out`. Do not change what the exit code means today; tell the coordinator, the lead decides whether this check fails a build.
5. Always print this sentence below it: "Only what the simulation knows is counted. Things that are only drawn (ropes, curtains, dust, smoke, flags) can hide the picture and are not in these numbers."

**Tests:** a box 1 m before the lens counts, one at 2 m does not; the falling thing itself never counts; a soldier 1 m before the lens is named; nothing of the thing in the picture gives 0 %.
**Trap:** `blocked.ts` thins out soldiers of the crowd that the game itself fades before the lens (`thinned`). Keep that.
**Cost:** three seeds of one mission take about four minutes now. Measure it again; more than a quarter longer is too much.
**First users:** missions 4, 6, 9, 13, 16.

## Decided by the lead, 24 December 20:05
1. A picture counts as blocked when something nearer than 1.5 m to the lens covers a third of the player, or a quarter of the rays sent to the falling thing (a tenth is too strict: a rail in the corner of the picture is good framing).
2. The check reports, it does not fail a build. It stands in the moments report as its own line, bar under 5 % of a step's pictures. After the first round of repairs in 4, 6, 9, 13 and 16 it may become part of "yes / not yet".
