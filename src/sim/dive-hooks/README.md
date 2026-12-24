# What diving needs in files of others

The branch has all of it in place. These are the same changes as patches, for files that have gone on since: `git apply --3way src/sim/dive-hooks/<name>` from the top of the project. First take `src/shared/dive.ts`, `src/sim/dive.ts` and `tools/lab/dive.ts`, which belong to nobody else.

| Patch | Files | What it does |
|---|---|---|
| `movement.patch` | `src/shared/movement.ts` | one line hands a diver to `stepDive`; two more forget `under` and `air` when the server no longer sends them; the water is asked for at the height of his chest |
| `sim.patch` | `src/sim/index.ts`, `players.ts` | sets the world up, one tick of its own, hides divers from the army and from what flies; no weapon under water |
| `mission.patch` | `src/sim/mission.ts` | `dive`, `pockets`, `breath` on a mission, `ctx.breath()` |
| `client.patch` | `src/client/core`: `level`, `camera`, `context`, `game` | the same world on the player's machine, the lens under water, `ctx.local.depth` |
| `lab.patch` | `tools/lab`: `route`, `players`, `person` | routes and bots |

`movement`, `sim` and `mission` go together, and `client` with them. `lab` can come later.

Two more are wishes: these files were not in my brief, so the branch does **not** have them.

| Patch | File | What for | Without it |
|---|---|---|---|
| `wish-heave.patch` | `src/sim/heave.ts`, one word | who is caught between two pieces is measured as tall as he is | a diver keeps 40 cm more from a piece that moves above him, and in a gap lower than 1.2 m under one that moves he is hurt though he would fit |
| `wish-animator.patch` | `src/client/characters/players/animator.ts`, one condition | whom a great wave takes under water is drawn swimming | he is drawn falling |
