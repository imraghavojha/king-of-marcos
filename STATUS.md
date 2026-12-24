state: ready
step: 1 of 4 is done (structure, floors, stairs, ways in). Going on with the outside
## Take over
`tools/city/heroes/landmark-roy/` as it is: it replaces the shell. All four storeys, the works at yard level, the link, two closed stairs from bottom to roof, grand stairs in the hall, a steel stair in the high bay. Rooms are still bare.
## Tested
- `model.py`: 2660 panels, 21,872 triangles outside, 51,560 inside, far 90. Compiles; one `check:` line (panels still standing without the ground storey), the same one Ingram has.
- `quad-kit/walk.ts landmark-roy`: 11 of 11 routes.
- `science-kit/walk.sh landmark-roy 34,-20,2.5 --shut`: every named place is reached with all closed doors left closed, except the clean room and its gowning room, which are meant to be shut.
- `node --experimental-strip-types tools/city/heroes/landmark-roy/collapse.ts`: the worst single wall or column costs 20 floors, roofs and walls; a row of 12 columns along a corridor takes 76 to 104 of them down through all four storeys.
## Pictures, please
None yet; the outside comes first.
## Needs from others
- `mitte-joann`: the link between the buildings is mine and ends exactly on the shared outline. Its west wall has a pair of glass doors on each floor, 2.2 m wide and 2.4 m high. World position of their middle: x -817.01, z 28.23; floors at y 17.8, 22.6, 27.4 and 32.2. An opening in the twin at the same places joins the two on every floor.
- `content/names.ts`: the brief asks for names on buildings that differ by one letter. Ours is `MITTE: 'MITTA'`; the twin needs the same one.
## Open
- Outside walls are right in size and place but not yet dressed: lamps, sign, plant on the roofs, the long outside stair.
- Rooms, lamps, the set `occupied` follow in steps 3 and 4.
