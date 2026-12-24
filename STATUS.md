state: ready
step: the four costumes of mission 8 are ready and look like the ones on the rack; both stage patches made again for build e94549d5
## Missing in build
- Nothing of mine is lost. Newer than what build has: `tools/characters/wear/kit.py`, `fit.ts`, `hooked.ts`, `tests/client/wear.test.ts`, and the stage soldiers (`tools/characters/army/stage.py`, one line in `kit_boss.py`, one in `pack.mjs`).
## Take over
- `tools/characters/wear/kit.py`: king, sergeant and tree are new. Please make the garments from this state, not from the one in build: `tools/characters/wear/build.sh king sergeant tree coats` (`brother` and `vest` are unchanged). Crown, sash and tree now have the form and colours of `stageCrown`, `stageSash` and `treeCostume` on the rack.
- `tools/characters/wear/fit.ts`, `hooked.ts`, `tests/client/wear.test.ts`: quicker, and they wait until everything is loaded.
- `tools/characters/army/hooks/wear-stage-08.patch`: NEW VERSION, the old one no longer applies. The costumes that float over the players go, those on the rack stay. Only together with `wear-players.patch`.
- `tools/characters/army/hooks/stage-extras.patch`, after `wear-stage-08`: soldiers in the storm, the wood and the battle wear costumes too. Needs `pack_stageWave`, `pack_stageWood`, `pack_stageCrowd`: `run.py -- boss pack_stageWave pack_stageWood pack_stageCrowd`, then `publish.sh`, best together with the four repacked ones (`cloak_king`, `body_king`, `body_archivist`, `over_tabardHerald`).
- `wear-players`, `wear-mission-07` and `wear-stage-05` still apply to build as they are.
## Tested
- Fitting through the game's animator, no picture: 6 garments, 4 players, 14 poses, 3 throws of the dice, 336 fittings, none over the limits. The king's mantle was over by 1 cm in a sprint (33 of 32); it now swings from the ribs down and has 23 cm there.
- All five patches on build together: `npx tsc --noEmit` clean, `army.test.ts` and the patch's own test 18 pass, 2 skipped.
- `hooked.ts` in the real players module: missions 5, 7 and 8, the right garment on the right player, also three at once on a busy machine. Without `wear-players.patch` it fails, as it should. Before today it could fail on a busy machine for no reason.
- `tests/client/wear.test.ts`: 12 of 12, 22 s.
- `tests/sim`: 658 of 664 pass. 6 fail, the same with and without my patches: a player who leaves takes the mission along; whoever runs across the floor; a pedestrian and an empty sedan; one carried over the shoulder; a driver turns a boat; a shot brings the nearest.
- `tests/stage`: 51 pass, 7 fail, 11 skipped, the same with and without: 1, 2, 3, 25, 36, 38, 58. `assets/built` here is from the start of the job, which may be the reason for some.
## Pictures, please
- Mission 8, the wardrobe: each costume on its stand and the same one on a player beside it, from 3 m. Are they the same thing?
- All four on the stage from the stalls at 20 m, from behind. Who is who?
- `?wear=king` sprinting from the side (the mantle hangs differently since today), `?wear=tree` from the front at 2 m (is the face free of twigs?).
- With `stage-extras.patch`: storm, wood and battle from the stalls.
## Needs from others
- "Players again": `wear-players.patch`. Stage: `wear-stage-05.patch`, the new `wear-stage-08.patch`, then `stage-extras.patch`. Mission 7: `wear-mission-07.patch`.
- The twigs on the rack's tree reach 0.5 m above the head, those one wears about 0.3 m, so that doors and car roofs stay clear. If the two should match, shorten the one on the rack.
## Open
- When a player is down (the pose `downed`), the hem of the coat, the mantle and the smock is below the ground by 15 to 45 cm in places. Crouched, the mantle's hem dips up to 5 cm.
- The stage soldiers' costumes are stiff and hang on the chest bone; their fit on a moving man was not measured. A soldier gets his when he is first seen: whoever joins after the extras left their places sees them without.
- There is no camera in first person in the code. The sleeves follow the arms, so they will be there when it comes.
