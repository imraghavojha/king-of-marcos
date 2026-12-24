# What diving needs in files of others

**`build` has the first five since c18095e3.** They fit `build` at ae4e10e0 and are kept in case one of the files is replaced by a version without them: `git apply --3way src/sim/dive-hooks/<name>` from the top of the project. First take `src/shared/dive.ts`, `src/sim/dive.ts` and `tools/lab/dive.ts`, which belong to nobody else.

| Patch | Files | What it does |
|---|---|---|
| `movement.patch` | `src/shared/movement.ts` | one line hands a diver to `stepDive`; two more forget `under` and `air` when the server no longer sends them; the water is asked for at the height of his chest |
| `sim.patch` | `src/sim/index.ts`, `players.ts` | sets the world up, one tick of its own, hides divers from the army and from what flies; no weapon under water |
| `mission.patch` | `src/sim/mission.ts` | `dive`, `pockets`, `breath` on a mission, `ctx.breath()` |
| `client.patch` | `src/client/core`: `level`, `camera`, `context`, `game` | the same world on the player's machine, the lens under water, `ctx.local.depth` |
| `lab.patch` | `tools/lab`: `route`, `players`, `person` | routes and bots |

`movement`, `sim` and `mission` go together, and `client` with them. `lab` can come later.

Three more are wishes. The branch and `build` do **not** have them.

| Patch | File | What for | Without it |
|---|---|---|---|
| `wish-heave.patch` | `src/sim/heave.ts`, one word | who is caught between two pieces is measured as tall as he is | a diver keeps 40 cm more from a piece that moves above him, and in a gap lower than 1.2 m under one that moves he is hurt though he would fit |
| `wish-zero.patch` | `src/shared/movement.ts`, `+ 0` in `onGrid` | heights are rounded up, and that turns 0 into -0 | five tests of `build` fail that ask for exactly 0: in `together`, `simulation`, `water-and-traps`, `specialists` and `hook`. With it all of them pass |
| `wish-animator.patch` | `src/client/characters/players/animator.ts`, one condition | whom a great wave takes under water is drawn swimming | he is drawn falling |
