state: ready
step: shield wall, drum and officer, riders with foot, engineers, hookmen, archers with infantry, as real plans of `src/sim/bands.ts`. The rest follows, one after the other
## Take over
- `src/sim/groups/` as a whole, `tests/sim/groups-*.ts`, `content/missions/yard/groups.ts`.
- Then `git apply src/sim/groups/missions.patch` for `?mission=yard-wall`.
- Gone: `core.ts`, my `control.ts`, my `index.ts` (now one import line) and every patch to `army.ts`, `bands.ts` and `index.ts`. **Nothing before this commit should be taken.** Who may strike, how many, how long a warning lasts and what takes control is decided by the base alone.
## Tested
- `node --test tests/sim/groups-*.test.ts`: 68 of 68.
- Every yard on the real map, 30 to 45 s each: forms, comes, and does what it is for, twice or more.
- Not yet done for the plans: `npm run lab`, cost with 300 men, the other tests in `tests/sim`.
## Needs from others
- `content/missions/index.ts`: `src/sim/groups/missions.patch`.
## Open
- The plans still missing, cost and lab.
- After a group breaks, those who come back are ordinary soldiers of the base. A bot dies to them now and then.
