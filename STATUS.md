state: ready
step: shield wall, now a real plan of `src/sim/bands.ts`. The other seven follow, one after the other
## Take over
- `src/sim/groups/` as a whole, `tests/sim/groups-field.ts`, `groups-wall.test.ts`, `groups-all.test.ts`, `content/missions/yard/groups.ts`.
- Then `git apply src/sim/groups/missions.patch` for `?mission=yard-wall`.
- Gone: `core.ts`, my `control.ts`, my `index.ts` (now one import line) and every patch to `army.ts`, `bands.ts` and `index.ts`. **Nothing before this commit should be taken.** Who may strike, how many, how long a warning lasts and what takes control is decided by the base alone.
## Tested
- `node --test tests/sim/groups-*.test.ts`: 14 of 14.
- Yard on the real map, 40 s: forms, walks, three volleys.
## Needs from others
- `content/missions/index.ts`: `src/sim/groups/missions.patch`.
## Open
- Seven plans, the goals beyond `kill` and `hold`, cost and lab.
