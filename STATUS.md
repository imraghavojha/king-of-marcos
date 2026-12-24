state: ready
step: 1 of 6, the list for the owner of the engine is in src/shared/CAR.md. Building the model (2) meanwhile
## Take over
- `src/shared/CAR.md`, `src/shared/car-grid.ts`: every field of a car with range, precision and rounding. Nothing uses them yet, the game is unchanged.
## Tested
- `tools/cloud/setup.sh` on build 1dad490, before any change of mine: type check fails in `tests/needs/speed/ways.ts(5,16)` (no exported member 'Ways'); 731 of 733 tests in tests/sim pass; lab 01 plays 10 games, 1 broken rule (two men in one place). None of it mine.
## Pictures, please
Nothing yet.
## Needs from others
- **Owner of the engine:** please read "For the owner of the engine" in `src/shared/CAR.md` and say if a field does not suit you. Prediction is exact with today's codec, because the new state is a list of whole numbers. A `Kind` for `chassis` in `src/shared/codec.ts` would save bytes. Not urgent.
## Open
- The model itself. Numbers in the list may grow by a field or two at the end, never change place.
