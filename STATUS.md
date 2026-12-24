state: working
step: 0, looking at what is there; baseline of the lab before anything changes

Mission 7, High Water. Branch `cloud/high-water`.

## Take over
Nothing yet.
## Tested
Machine set up, 24 December, on `build` 2f74582, before any change of mine:
- `node --test 'tests/sim/*.test.ts'`: 319 of 319.
- `npm run lab -- 07 --seeds 1 --budget 120`: 12 of 12 games finished, nobody by accident, 0 s quiet. Two findings: soldiers stacked in `bed` (2 games, runner, (414, -43, 218)), soldier frozen in `dam` (1 game, pacifist, (439, -41, 121)). There is no big moment yet, so none was watched.
- `npx tsc --noEmit` fails once, not in my folders: `tests/missions/c-pilot.ts(5,10): TS2305: '12-quiet-floor/places.ts' has no exported member 'soundSources'`. `tools/cloud/setup.sh` therefore ends with NOT READY.
## Pictures, please
None yet.
## Needs from others
- Mission 12: `tests/missions/c-pilot.ts` imports `soundSources`, which `12-quiet-floor/places.ts` no longer exports. The type check of the whole project is red because of it.
## Open
Everything in the brief.
