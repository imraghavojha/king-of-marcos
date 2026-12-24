state: ready
step: 2 of 5, the outside. Going on with 3 (rooms and lobby).

## Take over
- `tools/city/heroes/landmark-blanco/`: new frame in `hero.json` (turned to the portal front, y toward the lawn), `model.py` with `frame.py`, `plan.py`, `outside.py`, `places.py`, `routes.py`. It replaces the shell. The rooms are still empty.
- `hero.json` now cuts the hill in two levels. Two of five floors look out at the back only.
- New: portals with openwork brick, hoods and name, ledges and piers on the wings, paving, benches, stone beds, handrail, bicycles, the roof with vents, fans and the builders' shelter.

## Tested
- `try.sh landmark-blanco`: compiles, nothing floats. 2,958 panels, 54,700 triangles outside, 32,200 inside, 494 far.
- `quad-kit/walk.ts landmark-blanco`: 11 of 11 ways, up and down three stairs from the cellar to the roof, all five corridors from end to end.
- `science-kit/walk.sh`, doors open from the lawn: all named places. Doors shut, from the lobby: everything indoors and the roof; the balconies and the outdoors lie behind glass doors.
- `landmark-blanco/moves.ts` (new, with jumps, falls and lines of sight): three stacks of balconies climbed from the lawn to the top floor, the laundry chute from the top floor to the laundry, longest view in a corridor 37 m.
- `supports.ts`, run on step 1 only: one missing wall or column costs at most 9 panels. With the lowest storey gone 1,926 panels fall; what stays stands on the hill.
- Seen in pictures drawn here on the processor with `look.mjs` from `cloud/north-halls` (run from /tmp, not taken into this branch): lawn, back, roof, portals. It shows no wall textures and no plants, so material and trees are not judged.
- Setup ended NOT READY because of faults that were there before: three type errors and 5 of 592 sim tests, all in missions 11 and 12.

## Pictures, please
All `clear`, once in the game's real light with textures and trees:
1. Lawn: from -1292.3, 22.5, 181.2 to -1324.8, 28.1, 211.0, hour 11. Do the live oaks leave the portals and the name free? Is the brick too orange beside the cream?
2. Garage side: from -1362.3, 23.1, 234.7 to -1352.9, 25.1, 208.6, hour 15. Are the white ledges too hard with the real plaster?
3. Read Street: from -1376.3, 25.1, 143.3 to -1361.8, 27.1, 163.8, hour 16. I guessed this point west of the hall; please move it if the street is elsewhere.
4. Roof: from -1333.0, 33.9, 207.5 to -1351.8, 32.7, 188.1, hour 17. Is the gravel too red?

## Needs from others
- `tools/city/heroes/quad-kit/halls.py:150`, `Block.bay`: the coping runs from the inside to the outside, so `sweep` turns its top face downward and one looks through the parapet from above. It hits every building that passes `coping`. Turning the profile round repairs it: `[(0, hi - 0.06), (0.05, hi - 0.06), (0.05, hi + 0.09), (-t - 0.04, hi + 0.09)]`. Blanco draws its own.
- Mission 15: `heroSets: {'landmark-blanco': {occupied: true}}` once the set exists (step 4). Its area `blanco` ends at world height 27, below the two upper floors (26.5 and 29.4) and the roof (32.3).

## Open
Steps 3 to 5. The portals stand 1.35 m in front of the survey's line, so that the lobby keeps its depth.
