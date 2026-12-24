state: done
step: 5 of 5. Hall, army, places, notes and garage are built and walked. Nobody has played the fight, and the pictures below are still wanted.

## Take over
- `tools/city/heroes/landmark-blanco/`: the hall. New frame in `hero.json` (turned to the portals, y toward the lawn). `model.py` runs `frame.py`, `plan.py`, `outside.py`, `lobby.py`, `dress.py`, `occupied.py`, `places.py`, `routes.py`; `suites.py` says which rooms open and why. It replaces the shell.
- `tools/city/heroes/landmark-blanco-deck/`: the garage. Ground deck, one deck above it, ramp, stair house, and the siege stair of the army from the upper deck to the hall's roof. New frame, turned by 90 degrees. It imports `landmark-matthews/deck`.
- Both have `NOTES.md` (known, guessed, checks, what was taken from which film) and `PLACES.md`. The hall's section "the fight" has 22 places named after what happens there.
- Set `occupied` in both. Circuits in the hall: `floor-1` (cellar) to `floor-5` (top), `lobby`, `outside`, `walk`, `own`, `occupied`.

## Tested
Both buildings in one stage, after the last change:
- `try.sh`: hall 3,511 panels, 56,200 triangles outside, 114,000 inside, 494 far, 335 lights. Garage 1,056 panels, 19,200 outside, 35,200 inside, 62 far, 35 lights. Nothing floats.
- On foot (`science-kit/flood.ts`), set shown and hidden: doors open from the lawn, every named place of the hall. Doors shut from the lobby, every indoor place; the balconies and the outdoors lie behind glass doors that break. Two fire doors are barred by the army (third floor west, top floor middle), each floor has a way past them.
- On foot between the two, doors shut, set shown: garage to every indoor place of the hall, lobby to every place of the garage. Set hidden: no way across, as meant.
- `landmark-blanco/moves.ts` with the game's own movement: three stacks of balconies climbed from the lawn to the top floor, the laundry chute, five corridors end to end with the set hidden. Longest view in a corridor 37 m.
- `quad-kit/walk.ts`: garage 5 of 5. Hall 6 of 6, the three stairs up and down with the set shown.
- `drive.ts`: a pickup from the west end to the top and back. `fall.ts` 3 of 3. No holes in the decks. One leg of any trestle shot away brings its landing and the flights on it down.
- `supports.ts`: hall, one missing panel costs at most 9 more; lowest storey gone, 2,348 fall and what rests on the hill stays, which the script counts as a fault. Garage, at most 10; lowest storey gone, everything falls.
- `ways.sh` (hall, set shown, step 4): 188 places, 71 with one door only, eight of them in the fight, among them the map room, the captain and the switch room.
- `npx tsc --noEmit`: 3 errors in `tests/missions` (missions 11 and 12). `tests/sim`: 587 of 592 pass. The same five fail on plain `build`, so they are not from here. I wrote earlier that these five belong to missions 11 and 12; that was wrong, they are tests of nerve, movement and reviving.
- Mission 15 was not run with the new hall: it does not show the set yet.
- Pictures: the README says nothing is rendered here. I did draw rough ones on the processor with `look.mjs` from `cloud/north-halls`, run from /tmp and not taken into this branch, to find mistakes. They show no wall textures and no plants, so material and trees are not judged. Never looked at: kitchens, study and linen rooms, the builders' stair, the captain's and the students' room, the inside of the garage's stair house.

## Pictures, please
All `clear`, in the game's real light with textures and trees:
1. Lawn: from -1292.3, 22.5, 181.2 to -1324.8, 28.1, 211.0, hour 11. Do the live oaks leave the portals and the name free? Is the brick too orange beside the cream?
2. Garage side: from -1362.3, 23.1, 234.7 to -1352.9, 25.1, 208.6, hour 15. Are the white ledges too hard with the real plaster?
3. Read Street: from -1376.3, 25.1, 143.3 to -1361.8, 27.1, 163.8, hour 16. I guessed this point west of the hall; please move it if the street is elsewhere.
4. Roof: from -1333.0, 33.9, 207.5 to -1351.8, 32.7, 188.1, hour 17, set `occupied`. Is the gravel too red? Does the war banner read?
5. Siege stair: from -1338.0, 19.8, 243.0 to -1315.5, 24.4, 259.7, hour 15, set `occupied` in both buildings. Is it clear at one look that this is the way up?

## Needs from others
- Mission 15: `heroSets: {'landmark-blanco': {occupied: true}, 'landmark-blanco-deck': {occupied: true}}`. Both, or the siege stair ends in the air or is missing.
- Mission 15: its area `blanco` ends at world height 27, below the two upper floors (26.5 and 29.4) and the roof (32.3).
- Mission 15: the points `banner`, `portal`, `wing`, `lawn`, `deck` are better taken from PLACES.md. Upper deck, foot of the siege stair: -1329.0, 22.2, 263.2. Its head at the roof: -1317.7, 33.5, 246.8. `war banner` hangs from the panel `mast`.
- Mission 15, the horse: the lobby has a rail, straw, hay and a trough but no animal. It should be a living one from the sim at the place "horse in the lobby".
- `tools/city/heroes/landmark-kit/catalog.mjs:9` and `:14`: `blanco` and `blancoDeck` should become `existing`, like `rec`, or the next run of that kit writes the shells over these two buildings. `site.json` and `counts.json` in both folders are still the shells'; I left them because tools of that kit read them.
- `tools/city/heroes/quad-kit/halls.py:150`, `Block.bay`: the coping runs from the inside to the outside, so `sweep` turns its top face downward and one looks through the parapet from above. It hits every building that passes `coping`. Turning the profile round repairs it: `[(0, hi - 0.06), (0.05, hi - 0.06), (0.05, hi + 0.09), (-t - 0.04, hi + 0.09)]`. Blanco draws its own.

## Open
- The portals stand 1.35 m in front of the survey's line, so that the lobby keeps its depth.
- Everything about the garage but its outline, its height and its two levels is a guess. Its stair house ends about 2 m above the survey's highest point.
- With the set shown a trestle stands in the middle of the service road behind the hall, so no car gets through there.
- Lanterns in the corridors are spread for light, they do not yet lead past the bars.
- Sunlight seems to come through walls in the rough pictures. Alamito shows the same, so I take it for the tool, but I did not prove it.
