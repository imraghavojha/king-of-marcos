state: done
step: all three buildings are ready: Chemistry, Student Health Center, Hines; pictures would help

## Take over
- `tools/city/heroes/landmark-chem/`: ready. Run `python3 tools/city/heroes/landmark-chem/model.py`, then the compiler. 2,051 panels, 35,430 triangles near, 116,767 inside, 374 far. The three buildings share `landmark-chem/parts.py` and its checks (`falls.ts`, `leaks.ts`, `ground.ts`, `look.ts`).
- `tools/city/heroes/landmark-health/`: ready. 1,173 panels, 24,481 triangles near, 72,590 inside, 106 far. Sets `barricade` and `occupied`.
- `tools/city/heroes/landmark-hines/`: ready. 1,334 panels, 36,311 triangles near, 107,068 inside, 266 far. Set `occupied`. It reads files of the two others, so take all three folders.

## Tested
- `tools/cloud/setup.sh`: Ready after 89 s (types, tests/sim, lab 01: 1 of 1 on control). `npx tsc --noEmit` is clean.
- Chemistry, staged with the city: every named place can be walked to (145,000 standing places); all but the balance room and the locker room by two ways. One wall or column costs at most 24 floors, roofs and walls; the piers along the Quad together 42, the columns of the street level 76. Nothing falls when `occupied` is hidden.
- Student Health Center, staged with the city: every named place inside can be walked to (94,000 standing places) with and without its sets; one wall or column costs at most 13 panels, the columns of the ground floor together 128. Three places on the flat roofs are reached only by climbing; the heights of that way were checked against the movement code, the climb itself was not played.
- Hines, staged with the city: every named place can be walked to (102,600 standing places) with and without its set; archive, two offices, copies, kitchen and the high roof have one way only. One wall or column costs at most 4 floors, roofs and walls; the columns of the lowest floor together 73, of the street floor 47. Nothing falls when `occupied` is hidden. The climb from the terrace to the roof over the foyer was not played.
- Not tested: how it looks in the game, and the missions.

## Pictures, please
Chemistry, camera and target in world metres (x, y up, z), morning light if possible:

| Picture | Camera | Target |
|---|---|---|
| outside: walk and name wall from the Quad | -66.9, 1.1, -12.4 | -51.7, 3.0, -25.9 |
| outside: end of the walk, north-east side | -14.8, 0.0, -28.1 | -43.6, 4.0, -39.9 |
| outside: State Street, dock, tank | -29.8, -2.5, -84.6 | -61.1, 2.0, -63.1 |
| outside: court behind the passage | -93.2, -4.0, -47.3 | -69.5, 3.0, -52.0 |
| inside: lecture hall with the alchemist's still | -50.2, 1.1, -33.3 | -45.1, -2.5, -46.0 |
| inside: teaching lab with hoods | -62.7, 5.5, -32.3 | -61.5, 4.8, -39.9 |

Student Health Center:

| Picture | Camera | Target |
|---|---|---|
| outside: front with the covered drive and the dormer | -679.0, 11.8, -142.6 | -697.2, 13.8, -155.0 |
| outside: ambulance bay | -673.1, 12.4, -188.3 | -688.2, 11.8, -184.7 |
| outside: back, from West Sessom Drive | -745.9, 12.8, -167.5 | -714.3, 14.2, -169.1 |
| outside: from the south-west | -695.4, 12.2, -119.8 | -705.3, 14.2, -149.4 |
| inside: waiting hall | -699.1, 12.0, -159.5 | -710.1, 12.8, -160.7 |
| inside: gallery, down to the barricade | -709.0, 16.0, -157.6 | -697.0, 15.6, -157.2 |

Hines (with set `occupied`):

| Picture | Camera | Target |
|---|---|---|
| outside: forecourt and folded roof | 54.8, -15.3, -67.0 | 56.6, -16.3, -85.2 |
| outside: sunken stair from the street | 38.6, -15.0, -78.2 | 38.2, -18.7, -85.0 |
| outside: north-east corner, three storeys | 88.5, -21.3, -135.3 | 64.2, -17.3, -107.7 |
| outside: tower and beds, north-west | 12.6, -18.3, -132.5 | 40.2, -17.3, -108.2 |
| inside: gallery, hall and mural | 58.4, -12.9, -89.1 | 63.0, -13.9, -95.6 |
| inside: foyer with drums | 56.9, -17.4, -83.6 | 52.9, -18.7, -88.0 |

## Needs from others
- `quad-centennial/model.py`: its block "N" stands outside Centennial's surveyed outline and inside Chemistry's (local to Chemistry x -42 to -18, y -5 to 13; world x -100 to -82, z -79 to -61). It fills our west rooms and pokes through the wall. Please cut it back to the surveyed outline of c34018.
- `content/names.ts`: add CHEMISTRY → CHYMISTRY, HEALTH → HEARTH (as in STUDENT HEARTH CENTER), HINES → HINDS.
- `src/client/stage/campus.ts`, lines 31 and 35: lights and hero files are only read for `quad-*` and `old-main`. `landmark-*` has to be added or the lamps of these buildings stay dark.
- Simulation: panels named `gas.*` could explode like a propane bottle (`explode(..., 'propane')`), and the places in the group "Safety showers" could put out a burning player.

## Open
- The rooms of all three buildings are guessed; only the outlines, heights and what the brief says are sure. See each NOTES.md.
- Climbing routes on the outside were checked by their heights only.
- Glass fronts and planting beds stand on solid ground and stay when the ground storey is gone (Chemistry and Hines in part, 13 panels in the Health Center).
