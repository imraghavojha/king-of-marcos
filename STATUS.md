state: ready
step: shield wall with crossbows works, with its hooks as patches. Next: drum and officer
## Take over
Everything in `src/sim/groups/` (new: `core.ts`, `control.ts`, `index.ts`, `wall.ts`, `SOURCES.md`, `hooks/*.patch`), `content/missions/yard/groups.ts`, `tests/sim/groups-field.ts`, `tests/sim/groups-wall.test.ts`.
Without the patches nothing calls any of it, so it can go in alone. With them: `for p in src/sim/groups/hooks/*.patch; do git apply $p; done`, then `?mission=yard-wall`.
Only the shield wall runs. `enrol` returns null for the other seven for now, and the men then fight as single men.
## Tested
- `node --test tests/sim/groups-wall.test.ts`: 7 of 7. It applies the patches to a copy in the temporary folder as long as `army.ts` does not have them, so it also shows that they fit.
- All other `tests/sim/*.test.ts`, once with the hooks and once on `origin/build`: 319 of 319 both times.
- Cost, 4 players, 300 awake, no group running: mean 0.87 to 0.91 ms before, 0.87 to 0.89 after. Not measured yet with groups running.
- In four real missions (01, 03, 07, 13) it arrives, forms and strikes. In 01 it gives up in front of a building and its men go in one by one.
- Not run yet with the hooks: `npm run lab -- all`. The run before is done, all 16 missions, to compare with.
- Type check fails before any change of mine: `tests/missions/c-pilot.ts(5,10)`, `soundSources` is not exported by `content/missions/12-quiet-floor/places.ts`.
## Pictures, please
Mission `yard-wall`, afternoon, clear.
1. Camera [1458.5, -35.4, -240] towards [1458.3, -36, -266], 13 s and 15 s after the start: does the wall look closed at first, and does everybody see at a glance that it is open 2 s later? This decides whether turning the shields edge on is enough or needs an animation of its own.
2. A film of 20 s from there with sound: is one clack for each step a rhythm, or a nuisance?
## Needs from others
The patches in `src/sim/groups/hooks/`, 45 lines in all:
- `index.patch`: `groupsTick(this)` once a tick, before `armyTick`.
- `army.patch`: `if (a.band[i] && banded(g, i)) continue;` for each man, right after `called`.
- `state.patch`: `army.band` (a number for each man) and `s.bands` (a list).
- `squad.patch`, `walls.patch`, `pressure.patch`: these leave out men with `a.band[i]`.
- `mission.patch`, `runtime.patch`, `acts.patch`, `population.patch`: `{ send: 'shieldWall' }`, `{ band, group }`, `band:` in a population, and `muster(g, units, square, group, contingent, band)` for the director.
- `missions.patch`: the yard in `content/missions/index.ts`.
## Open
Seven groups. Nobody has seen or heard any of it: bots show that it works and can be beaten, not that it is fun.
