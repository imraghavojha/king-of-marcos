# The same repairs for the newer build

Made on `3f44bfb3`; on `05868b40` they apply and their own tests pass too. Apply in this order, one after the other. Cause and proof are in the `README.md` above.

| patch | for whom |
|---|---|
| `1b-dragged-on-the-load` | engine, client: `src/client/core` |
| `2-told` | engine: `src/sim/index.ts` |
| `3-locked-door` | engine: `src/sim/vehicles.ts` |
| `5-use-key` | engine: `src/sim/vehicles.ts`, client: `src/client/core/mirror.ts` |
| `6-hung-by-hand` | engine: `src/sim/index.ts`; the author of 02 for information |

**1 and 4 are not needed any more.** `src/sim/own-tick.ts` has cured them: my tests `load.test.ts` and `horse.test.ts` pass on `3f44bfb3` without any patch.
The other half of 1, on the screens (`1b`), is still there: a friend is drawn 2.3 to 2.4 m beside his place on the load. The tests of 2, 3, 5 and 6 fail there too without their patch.

**Checked, all five together on `3f44bfb3`**
- 33 recordings of all sixteen missions: every digit of players, soldiers, cars, props and mission the same in 33 of 33. Two `moved` more, in 11 (1.03 and 0.73 m), both set by hand.
- `tests/net` without `server.test.ts` 101 of 101. In `server.test.ts` "wrong codes, wrong versions and full servers are refused" fails with and without the patches, and the file then hangs.
- `tests/sim` 772 of 774. The two in `crew.test.ts` and `gait.test.ts` fail without the patches too.

One evening each, seed 1:

| | before | after |
|---|---|---|
| 08 `page` at 80, jerks a minute while riding | 209.9 | 0 |
| 15 `ride` at 150, jerks a minute while riding, worst | 14.9, 1.20 m | 13.3, 0.21 m |
| 02, seven minutes at 150, jumps over 1 m on any screen | 63 | 8 |
| 02, false `moved` | 61 | 4 `moved` in all |
| 14, two minutes at 150, jumps over 1 m | 0 | 0 |

02 still has one jump of 8.57 m (friend 1, 277.7 s, riding along), with and without the patches.

**Open: the soldiers in 14.** At 150 ms, six evenings each, a soldier near by was shown in the wrong place 536 times in 543144 looks without the patches (0.10 %) and
771 times in 561126 with them (0.14 %), more often in five of six evenings. No line of the patches touches the way of the soldiers to the screen, so I have no cause for it, but it is not shown to be chance either.
