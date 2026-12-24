state: ready
step: all six garments are wearable (coat, life jacket, jackets, king, sergeant, tree); costumes for the soldiers on the stage are next
## Missing in build
- My last commit of the job before, `0582f9b6`, was not in `build` (77ac5f7d). It is the three small wishes: the king's cloak in brown, long hems off the road, the Herald's tabard as worn painted linen. Merged into this branch. Pack again: `cloak_king`, `body_king`, `body_archivist`, `over_tabardHerald`.
## Take over
- `src/client/characters/players/wear.ts`, `tools/characters/wear/`, `tests/client/wear.test.ts`.
- `tools/characters/wear/build.sh` makes `wear.json` and `wear_<name>.bin.gz` in `assets/built/characters/players` (needs the soldiers' `human.npz` in ARMY_CACHE).
- The four patches in `tools/characters/army/hooks/`, with `git apply`: `wear-players.patch` (players' index.ts), `wear-mission-07.patch` (one signal), `wear-stage-05.patch` (the shawl that stood in for the coat goes), `wear-stage-08.patch` (the bell, the ribbon and the loose leaves that stood in for the costumes go; those on the rack stay).
- `?wear=` with `brother`, `vest`, `coats`, `king`, `sergeant` or `tree` puts that one on everybody.
## Tested
- `npx tsc --noEmit` clean, also with the patches in.
- Fitting through the game's animator, no picture: 6 garments, 4 players, 14 poses, 3 throws of the dice each, 336 fittings, none over the limits (3 % comes through, no edge longer than 32 cm that was half as long, 10 points before the face). Not counted: a standing collar at the neck, and a bare arm that leaves the open mantle without cloth in it. Tightened by 4 cm on purpose, the check does report the mantle and the sash.
- With the patches in, the real players module dressed and undressed all four in missions 5, 7 and 8, the right garment on the right player. 20 to 40 ms for a change, 0.25 ms a frame for four. That is computing time without a graphics chip.
- `tests/sim`: 633 of 644 pass. The 11 that fail failed in setup.sh on the fresh branch too, and none of them loads a file of mine: 5, 164, 185, 214, 250, 450, 451, 464, 470, 578, 608.
- setup.sh said NOT READY: those 11, and in the lab mission 1, runner, "soldiers stacked, drive, two men in one place for 3 s (3564, -31, -313) 9:55".
## Pictures, please
- `?wear=brother`, `king`, `sergeant`, `tree`, `coats`, `vest`: each from behind at 20 m and from the front at 2 m, standing.
- `king` sprinting, crouched and hanging from an edge (the mantle swings on its own three bones). `brother` at the wheel and sliding. `tree` crouched. `vest` swimming.
- The crown on all four: it widens itself to hair or cap.
## Needs from others
- "Players again": `wear-players.patch`. Stage: `wear-stage-05.patch` and `wear-stage-08.patch`, only together with the players' patch, or nobody has a costume on. Mission 7: `wear-mission-07.patch`; without it a player who joins late sees nobody in the jacket.
## Open
- Lying on the back, the hem of the coat, the mantle and the smock is below the ground by 20 to 45 cm in places. Nobody sees it on a floor, but on a thin deck it can show from below.
- While somebody sits in a car the tree's branches may reach the roof.
- There is no camera in first person in the code. The sleeves follow the arms, so they will be there when it comes.
- Missions 11 and 13 to 15: nothing found that players put on.
