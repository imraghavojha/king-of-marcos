state: ready
step: coat (mission 5) and life jacket (mission 7) are wearable; the four costumes of mission 8 are next
## Missing in build
- My last commit of the job before, `0582f9b6`, was not in `build` (77ac5f7d). It is the three small wishes: the king's cloak in brown, long hems off the road, the Herald's tabard as worn painted linen. Merged into this branch. Pack again: `cloak_king`, `body_king`, `body_archivist`, `over_tabardHerald`.
## Take over
- `src/client/characters/players/wear.ts`, `tools/characters/wear/`, `tests/client/wear.test.ts`.
- `tools/characters/wear/build.sh` makes `wear.json` and `wear_<name>.bin.gz` in `assets/built/characters/players` (needs the soldiers' `human.npz` in ARMY_CACHE).
- The three patches in `tools/characters/army/hooks/`, with `git apply`: `wear-players.patch` (players' index.ts), `wear-mission-07.patch` (one signal), `wear-stage-05.patch` (the shawl that stood in for the coat goes).
- `?wear=brother` or `?wear=vest` puts one on everybody.
## Tested
- `npx tsc --noEmit` clean, also with the patches in.
- Fitting through the game's animator, no picture: 2 garments, 4 players, 14 poses, 3 throws of the dice each. At most 3 % of what lies below comes through, no edge grows past 32 cm, nothing in front of the face. A standing collar at the neck is not counted.
- With the patches in, the real players module dressed and undressed all four (missions 5 and 7), 40 ms and 27 ms for the change, 0.23 ms a frame for four. That is computing time without a graphics chip.
- `tests/sim`: 633 of 644 pass. The 11 that fail failed in setup.sh on the fresh branch too, and none of them loads a file of mine: 5, 164, 185, 214, 250, 450, 451, 464, 470, 578, 608.
- setup.sh said NOT READY: those 11, and in the lab mission 1, runner, "soldiers stacked, drive, two men in one place for 3 s (3564, -31, -313) 9:55".
## Pictures, please
- `?wear=brother`: from behind at 20 m, from the front at 2 m, running, crouched, sliding, at the wheel, hanging from an edge.
- `?wear=vest`: the same, and swimming.
## Needs from others
- "Players again": `wear-players.patch`. Mission 7: `wear-mission-07.patch`; without it a player who joins late sees nobody in the jacket.
## Open
- Lying on his back the coat sinks into the ground by some centimetres.
- There is no camera in first person in the code. The sleeves follow the arms, so they will be there when it comes.
- Missions 11 and 13 to 15: nothing found that players put on.
