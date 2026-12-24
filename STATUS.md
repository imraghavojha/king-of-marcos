state: working
step: diving, first step: movement under water with collision and prediction

## Take over
Nothing yet. Begun on `build` 77ac5f7.

**Missing in `build` from my last job** (commit dbe1529 and the numbers after it, both under this branch; nothing in the game depends on them): in `content/missions/yard/bosses.ts` the fourth pen stands at `[-1222, 34]`, 2 m from the way of the new ride in mission 15; it was moved to `[-1216, 6]`. With it `src/sim/bosses/README.md` ("How long they last"), `hooks/15-rider.patch` and `hooks/README.md`. Mission 15 in `build` uses the captain without pens, so only the yard is concerned. `git checkout dbe1529 -- content/missions/yard/bosses.ts` and `git checkout 1d359cd -- src/sim/bosses/README.md src/sim/bosses/hooks` bring it back.

## Tested
`tools/cloud/setup.sh` says NOT READY on plain `build` 77ac5f7 with the new packs: 11 of 644 tests in `tests/sim` fail before I have changed anything.

## Pictures, please
None yet.

## Needs from others

## Open
