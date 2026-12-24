state: working
step: mission 8: crown, sash and tree made like the ones that hang on the rack now; both stage patches made again for the new build
## Missing in build
- My last commit of the job before, `0582f9b6`, was not in `build` (77ac5f7d). It is the three small wishes: the king's cloak in brown, long hems off the road, the Herald's tabard as worn painted linen. Merged into this branch. Pack again: `cloak_king`, `body_king`, `body_archivist`, `over_tabardHerald`.
## Take over
- `src/client/characters/players/wear.ts`, `tools/characters/wear/`, `tests/client/wear.test.ts`.
- `tools/characters/wear/build.sh` makes `wear.json` and `wear_<name>.bin.gz` in `assets/built/characters/players` (needs the soldiers' `human.npz` in ARMY_CACHE).
- The five patches in `tools/characters/army/hooks/`, order and reasons in its README, with `git apply`: `wear-players.patch` (players' index.ts), `wear-mission-07.patch` (one signal), `wear-stage-05.patch` (the shawl that stood in for the coat goes), `wear-stage-08.patch` (the bell, the ribbon and the loose leaves that stood in for the costumes go; those on the rack stay), `stage-extras.patch` (after `wear-stage-08`: soldiers' costumes).
- `tools/characters/army/stage.py` with `pack_stageWave`, `pack_stageWood`, `pack_stageCrowd`. I added one line to `kit_boss.py` that knows them and one triangle budget to `pack.mjs`. Build with `run.py -- boss pack_stageWave pack_stageWood pack_stageCrowd`, then `publish.sh`, together with the four parts named above.
- `?wear=` with `brother`, `vest`, `coats`, `king`, `sergeant` or `tree` puts that one on everybody.
## Tested
- `npx tsc --noEmit` clean, also with the patches in.
- Fitting through the game's animator, no picture: 6 garments, 4 players, 14 poses, 3 throws of the dice each, 336 fittings, none over the limits (3 % comes through, no edge longer than 32 cm that was half as long, 10 points before the face). Not counted: a standing collar at the neck, and a bare arm that leaves the open mantle without cloth in it. Tightened by 4 cm on purpose, the check does report the mantle and the sash.
- With the patches in, the real players module dressed and undressed all four in missions 5, 7 and 8, the right garment on the right player. 20 to 40 ms for a change, 0.25 ms a frame for four. That is computing time without a graphics chip.
- All five patches go on in order and come off again. With them in: `npx tsc --noEmit` clean, `army.test.ts` 17 pass and 2 skipped, the patch's own test passes, `tests/sim` fails the same 11 as without.
- `tests/client/wear.test.ts`: 12 of 12, 23 s.
- `tests/stage/stage.test.ts`: 42 pass, 4 fail, the same four without the patches: 23, 34, 36, 56.
- The soldiers' pack was built once with the three new pieces (190 parts, no error). Their fit on a moving man was not measured: they are stiff and hang on the chest bone.
- `tests/sim`: 633 of 644 pass. setup.sh counted 11 failures on the fresh branch too but did not print their names, so that they are the same ones is likely, not shown. None of my changed files is part of the simulation: 5, 164, 185, 214, 250, 450, 451, 464, 470, 578, 608.
- setup.sh said NOT READY: those 11, and in the lab mission 1, runner, "soldiers stacked, drive, two men in one place for 3 s (3564, -31, -313) 9:55".
## Pictures, please
- `?wear=brother`, `king`, `sergeant`, `tree`, `coats`, `vest`: each from behind at 20 m and from the front at 2 m, standing.
- `king` sprinting, crouched and hanging from an edge (the mantle swings on its own three bones). `brother` at the wheel and sliding. `tree` crouched. `vest` swimming.
- The crown on all four: it widens itself to hair or cap.
- Mission 8 with `stage-extras.patch`: the storm, the wood and the battle from the stalls, and one of these men fighting after a scene has gone wrong.
## Needs from others
- "Players again": `wear-players.patch`. Stage: `wear-stage-05.patch` and `wear-stage-08.patch`, only together with the players' patch, or nobody has a costume on. Mission 7: `wear-mission-07.patch`; without it a player who joins late sees nobody in the jacket.
## Open
- When a player is down (the pose `downed`), the hem of the coat, the mantle and the smock is below the ground by 20 to 45 cm in places. Nobody sees it on a floor, but on a thin deck it can show from below.
- While somebody sits in a car the tree's branches may reach the roof.
- There is no camera in first person in the code. The sleeves follow the arms, so they will be there when it comes.
- A soldier gets his costume when he is first seen, by the place he stands on. Whoever joins after the extras have left their places sees them without.
- An arm raised far back may touch the wave or the stuffed coats.
- Missions 11 and 13 to 15: nothing found that players put on.
