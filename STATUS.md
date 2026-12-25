state: handoff
step: ten small things have real models, fireworks first; waiting for the pictures
## Take over
In this order; each commit builds and passes by itself, so stop wherever you like.
1. 92d0443d the frame: `src/client/stage/real.ts`, `src/client/stage/index.ts` (a few lines), `tests/stage/real.test.ts`, `tools/models/things/`. Alone it changes nothing and has nothing to build.
2. 0b593544 fireworks, 1b68b879 lamp, 0553c496 post, f1ac479a rope, 561984d0 crate, ec726a9f book (`ledger` and `cover`), 2d049d14 paper, 25fceb99 bucket, cc01ee79 parcel, afcb0064 quill: each only `tools/models/things/models.py` and one name in `real.ts`.
3. `docs/handoff/small-things.md`: the list of all 33, and who uses the ten.

**The one command on the Mac, after taking over:** `tools/heavy.sh tools/models/things/make.sh` (20 s here on four cores, Blender, no network). It makes one file, `assets/built/things/things.glb`, 1,617,600 bytes with all ten. An installed build gets it as a pack of its own, `things`, on every tier.
Until the file is there the drawn things stand as today. In the dev server the browser then writes one 404 line for it; the game itself reports no error, and an installed build does not ask.
## Tested
- Built twice with an unchanged workshop: the same bytes. Here sha256 begins bd1f8725fce5d0ff; another processor may round differently, that was not tried.
- Triangles near / middle / far: rockets 2940/1250/932, lamp 2142/1204/560, post 390/100/92, rope 1356/668/100, crate 2164/372/168, ledger 268/136/88, cover 322/164/144, paper 842/352/243, bucket 1390/812/558, parcel 1372/620/284, quill 368/192/96. One material, two pictures of 2048 (1024 on Low).
- `tests/stage/real.test.ts` with the file, for each of the ten commits: 8 of 8. Without the file: 1 passes, the other says that it was skipped.
- `npx tsc --noEmit` clean. `stage.test.ts` 46 pass, 11 skipped (as before), `things`, `pack`, `lean-*` pass (`lean-all` skips all 16 of its tests here).
- `node tests/run.mjs --quick`: two failures, `tools/city/buildings/facade.test.ts` (concrete 74 %) and `tests/client/wear.test.ts` (king, raghav drive). Both fail the same way at 87bef5a3 without my work.
- Low: the lean renderer reads picture, corner colours and `finish` from the mesh; the test holds all three. It was not seen running.
- Merges into cloud/evening-2 of today (07:50 UTC) without a conflict.
## Pictures, please
No wall is between camera and target (asked of the level). People and other things can be. Camera -> target in world metres:
1. **Fireworks**, mission 16, act wall, second 5: -344.3 -2.1 47.0 -> -342.4 -3.0 47.0. Is it a roadside stand now, or still crayons? Can LONE SPAR be read?
2. The same on **Low**. Same thing, same colours?
3. Lamp on a crate, mission 16, act wall, second 5: -351.4 -2.6 40.0 -> -352.4 -3.2 39.0. Does the flame stand between the wires (the glass is gone)?
4. Book, quill, parcel, mission 3, act kitchen, second 5: 2661.2 -30.7 -332.4 -> 2661.2 -31.4 -333.3.
5. Bucket, mission 7, act rain, second 5: 443.7 -40.5 174.5 -> 442.8 -41.1 173.6.
6. Rope, mission 5, act coats, second 5: 843.1 -37.7 -516.7 -> 841.9 -38.4 -517.9.
7. Letter and parcel, mission 6, act yard, just after the signal `father/hides`: 628.1 -34.8 148.3 -> 627.1 -35.4 147.3.
## For the testers
Commit afcb0064 with the file built. Mission 16, act wall, and mission 12, act candles (most books, papers and lamps); 1 player, seed 1, Low and High. Frame time with `things.glb` and without it. Bar: not more than 0.3 ms longer.
## Needs from others
Nothing.
## Open
- How they look in the game's light is a guess until the pictures are there. Easiest to change: colours in `sheet.py`, dirt in `models.py` (`mud`, `reach`, `tint`).
- The other 22 things of props.ts are as they were.
