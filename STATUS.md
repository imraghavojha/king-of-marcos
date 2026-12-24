state: working
step: kit and material for the things, then mission 8 (theatre)

# The things missions play with

## Take over

- Everything is in `src/client/stage/things/` and `tests/stage/things.test.ts`. No mission, score or shared file is touched.
- Nothing of my earlier work is missing in `build`: the four building folders are identical there; only my old `STATUS.md` was dropped.
- `build` had squashed my branch, so a plain push was refused. I tied the old branch in with `git merge -s ours` (b09bc5a, no file changes) instead of forcing.

## Tested

- `tools/cloud/setup.sh` on `build` 77ac5f7, before any change of mine: 644 tests, 633 pass, 11 fail. Those 11 were there before.

## Pictures, please

None yet.

## Needs from others

Nothing yet.

## Open

Order: 8, 9, 10, 6, 5, 7, then what missions 2 and 3 still need.
