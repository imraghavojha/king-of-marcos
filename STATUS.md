state: ready
step: mission 8 (theatre) is ready: 17 things and the patch that puts them in. Mission 9 (tower) is next.

# The things missions play with

## Take over

- Everything is in `src/client/stage/things/` and `tests/stage/things.test.ts`. No mission, score or shared file is changed.
- `README.md` there has the table and how to use one. The exact lines are patches in `things/swaps/`, so nobody has to type them.
- Nothing of my earlier work is missing in `build`: the four building folders are identical there; only my old `STATUS.md` was dropped.
- `build` had squashed my branch, so a plain push was refused. I tied the old branch in with `git merge -s ours` (b09bc5a, no file changes) instead of forcing.

## Tested

- `tests/stage/things.test.ts`: 10 of 10. Triangles, sizes, normals, the same twice, nothing inside out, no part that touches nothing, the README's numbers, and that the shader builds as text. It says nothing about how the things look.
- With `shared.patch` and `08.patch` applied: `tsc` is clean, and `tests/stage/stage.test.ts` has the same four failures as without them (23, 34, 36, 56). Both patches were taken out again.
- `tools/cloud/setup.sh` on `build` 77ac5f7, before any change of mine: 644 tests, 633 pass, 11 fail.

## Pictures, please

After applying `shared.patch` and `08.patch`:

1. Mission 8, scene `death`, 4 s after the king has come down. Camera (147.5, -31.6, 266), target (146, -30, 255.5). Night, inside. Is it one king, or a board in front of a pile of blocks?
2. Mission 8, scene `storm`, 1.3 s after `event/wave`. Camera (147.5, -32, 267), target (146.5, -33, 257). Do the waves read as painted sea?
3. The prompter's box from the stage. Camera (145.6, -32.6, 259.3), target (147, -33.4, 262). Does she sit in it, and is her head inside the shell?

## Needs from others

- Coordinator, once: `git apply src/client/stage/things/swaps/shared.patch` (two lines in `score.ts`, two in `index.ts`).
- Author of mission 8: `git apply src/client/stage/things/swaps/08.patch`. It replaces crown, sash, tree, their stands, the prompter's things, the waves with their rail, both kings with mouth, the thunder sheet, the falling weights, the refused bell and the good hat.

## Open

- The king in the shop now stands upright at the place of the trestles, 3 m high and 2.1 m wide, so that the carpenter paints his mouth at 1.5 m. I have not measured whether the shop has a wall closer than that.
- Order: 9, 10, 6, 5, 7, then what missions 2 and 3 still need.
