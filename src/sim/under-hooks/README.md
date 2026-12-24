# What swimming under water needs in files of others

All of it is against `build` at c18095e3, which has swimming under water with its old name `dive`. The patches take that name out as well. `git apply --3way src/sim/under-hooks/<name>` from the top of the project.

First take the files that belong to nobody else: `src/shared/under.ts`, `src/sim/under.ts`, `src/sim/lost.ts`, `src/client/render/under.ts`, `src/client/render/heart.ts`, `tools/lab/under.ts`, `tests/sim/under.test.ts`, `tests/sim/lost.test.ts`, `tests/net/under.test.ts`, `tests/render/under.test.ts`, `src/sim/UNDER.md`, and remove the same six with `dive` in the name (`DIVING.md`, `dive-hooks/`).

**`movement`, `sim`, `mission`, `client` and `lab` go in together**, because the name changes in all of them. `codec` changes the layout on the wire (version 9); without it everything works and costs a few bytes more.

| Patch | Files | What it does |
|---|---|---|
| `movement.patch` | `src/shared/movement.ts` | the new names; `eyeHeight` of somebody under water, whose stance is no longer `dive`; one line in the branch of `stepStunt`: who hangs is not under water |
| `sim.patch` | `src/sim/index.ts`, `players.ts` | the new names; the army thinks inside `sought()`; torches in the snapshot |
| `mission.patch` | `src/sim/mission.ts` | `under`, `pockets`, `breath` on a mission |
| `client.patch` | `src/client/core`: `level`, `camera`, `context`, `game`, `settings` | the new names; a setting `breathSign` |
| `render.patch` | `src/client/render/index.ts`, `README.md` | makes the water when the mission has `under`, calls its pass between the solid and the transparent picture, and gives transparent things water instead of fog; no rain in front of a lens under water |
| `lab.patch` | `tools/lab`: `route`, `players`, `person` | the new names |
| `codec.patch` | `src/shared/codec.ts` | `under` and `air` in the table of a player |

Wishes. The branch does **not** have them.

| Patch | File | What for | Without it |
|---|---|---|---|
| `wish-heave.patch` | `src/sim/heave.ts`, one word | who is caught between two pieces is measured as tall as he is | he keeps 40 cm more from a piece that moves above him, and in a gap lower than 1.2 m under one that moves he is hurt though he would fit |
| `wish-zero.patch` | `src/shared/movement.ts`, `+ 0` in `onGrid` | heights are rounded up, and that turns 0 into -0 | five tests of `build` fail that ask for exactly 0 |
| `wish-animator.patch` | `src/client/characters/players/animator.ts` | for "Locomotion". Under water he lies along the way he goes, up and down too, hips in the middle of the space he takes up; the legs beat, faster the faster he goes; the arms hurry when less than 230 ticks of air are left; he looks ahead; the weapon stays on the back; a wave that has him under water moves him like a swimmer | he hangs upright in the water, 60 cm too high, and above the bed he seems to float |
| `wish-menu.patch` | `src/client/ui/menu.ts`, two words | a switch for the small sign | the sign appears only for those whose system asks for less motion or more contrast |

[SOUND.md](SOUND.md) says what sound has to do.
