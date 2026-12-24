state: ready
step: 4 of 5, the set, lamps, places, notes. Going on with 5 (the garage).

## Take over
- `tools/city/heroes/landmark-blanco/`: new frame in `hero.json` (turned to the portal front, y toward the lawn), `model.py` with `frame.py`, `plan.py`, `outside.py`, `places.py`, `routes.py`. It replaces the shell. `suites.py` says which rooms open and why, `lobby.py` and `dress.py` furnish them.
- `hero.json` now cuts the hill in two levels. Two of five floors look out at the back only.
- New: portals with openwork brick, hoods and name, ledges and piers on the wings, paving, benches, stone beds, handrail, bicycles, the roof with vents, fans and the builders' shelter.

- `occupied.py` with the set `occupied` (243 panels, 23 of the 335 lights): horse rail and sacks in the lobby, shields on the gallery, mess, map room, sleeping hall of eight, captain, armourer in the laundry, saddles in the showers, wounded man, two barred fire doors, sealed and marked doors, the war banner on its mast.
- `NOTES.md` new; `PLACES.md` has a section "the fight" with 22 places named after what happens there.

## Tested
- Step 4, with the set shown and hidden, doors open and shut: every indoor place is reached. With doors shut the two bars hold and each floor still has a way past them. 11 of 11 ways and all balcony climbs with the set shown, except the third and top corridor from end to end, which the bars block on purpose; both pass with the set hidden (`moves.ts`).
- `ways.sh` with the set shown: 188 places, 71 have one door only. Most are bedrooms, balconies and lounges at the end of a way; of the places of the fight it is eight, among them the map room, the captain and the switch room.
- Seen in pictures with the set: lobby, mess, map room, sleeping hall, armourer, showers, wounded man, top corridor, roof, banner from the lawn. Not looked at: kitchens, study and linen rooms, the builders' stair, the captain's and the students' room.
- The next lines are from step 3; the numbers now are 3,508 panels, 56,200 triangles outside, 113,900 inside, 494 far.
- `try.sh landmark-blanco`: compiles, nothing floats. 3,265 panels, 53,400 triangles outside, 95,800 inside, 494 far.
- `quad-kit/walk.ts landmark-blanco`: 11 of 11 ways, up and down three stairs from the cellar to the roof, all five corridors from end to end.
- `science-kit/walk.sh`, doors open from the lawn: all named places. Doors shut, from the lobby: everything indoors and the roof; the balconies and the outdoors lie behind glass doors.
- `landmark-blanco/moves.ts` (new, with jumps, falls and lines of sight): three stacks of balconies climbed from the lawn to the top floor, the laundry chute from the top floor to the laundry, longest view in a corridor 37 m.
- `supports.ts`: one missing wall or column costs at most 9 panels. With the lowest storey gone 2,156 panels fall; what stays stands on the hill.
- Seen in pictures drawn here on the processor with `look.mjs` from `cloud/north-halls` (run from /tmp, not taken into this branch): lawn, back, roof, portals, lounge, gallery, a corridor, a bedroom, a bath, the bicycle room, the switch room. Sunlight seems to come through walls in these pictures; Alamito shows the same, so I take it for the tool. It shows no wall textures and no plants, so material and trees are not judged.
- Setup ended NOT READY because of faults that were there before: three type errors and 5 of 592 sim tests, all in missions 11 and 12.

## Pictures, please
All `clear`, once in the game's real light with textures and trees:
1. Lawn: from -1292.3, 22.5, 181.2 to -1324.8, 28.1, 211.0, hour 11. Do the live oaks leave the portals and the name free? Is the brick too orange beside the cream?
2. Garage side: from -1362.3, 23.1, 234.7 to -1352.9, 25.1, 208.6, hour 15. Are the white ledges too hard with the real plaster?
3. Read Street: from -1376.3, 25.1, 143.3 to -1361.8, 27.1, 163.8, hour 16. I guessed this point west of the hall; please move it if the street is elsewhere.
4. Roof: from -1333.0, 33.9, 207.5 to -1351.8, 32.7, 188.1, hour 17. Is the gravel too red?

## Needs from others
- `tools/city/heroes/quad-kit/halls.py:150`, `Block.bay`: the coping runs from the inside to the outside, so `sweep` turns its top face downward and one looks through the parapet from above. It hits every building that passes `coping`. Turning the profile round repairs it: `[(0, hi - 0.06), (0.05, hi - 0.06), (0.05, hi + 0.09), (-t - 0.04, hi + 0.09)]`. Blanco draws its own.
- Mission 15: `heroSets: {'landmark-blanco': {occupied: true}}` now that the set exists. Its area `blanco` ends at world height 27, below the two upper floors (26.5 and 29.4) and the roof (32.3).

- Mission 15, the horse: the lobby has rail, straw, hay and trough, but no animal. It should be a living one from the sim at the place "horse in the lobby" (PLACES.md); a model of a horse in the building would be a statue.
- Mission 15, its points `banner`, `portal`, `wing`, `lawn`: better taken from PLACES.md, section "the fight" and `war banner`.

## Open
Step 5. The portals stand 1.35 m in front of the survey's line, so that the lobby keeps its depth.
