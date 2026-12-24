state: ready
step: Live Oak (`tools/city/heroes/river-live-oak`) and Freeman (`tools/city/heroes/river-freeman`) are finished; now building the physical plant
## Take over
- `tools/city/heroes/river-live-oak` with `tools/city/heroes/river-kit` (the shared parts and `fall.ts`, the collapse test). Run `python3 tools/city/heroes/river-live-oak/model.py`, then compile.
- `tools/city/heroes/river-freeman`: `python3 tools/city/heroes/river-freeman/model.py`, then compile.
## Tested
- `tools/cloud/setup.sh`: Ready after 118 s (types, sim tests, lab 01).
- Live Oak: staged; 11 routes walked with the game's movement; every place reached with and without the army (three rooms have one easy door: booth, editing, costume room); no hole to the sky from indoors (1 ray of 178,000); 560 single walls, posts and floors taken out one at a time, worst case 7 panels fall; rows of posts bring the roof down. 34,650 triangles outside, 68,851 inside, far 202, 899 panels. Seen only in a preview without the game's light.
- Freeman: staged; 18 routes walked; places reached with and without the army (washroom and divers' room have one door); 676 single losses, worst case 4 panels fall; rows of posts bring their roofs down; 14 rays of 140,000 reach the sky, all under a floor edge. 41,105 triangles outside, 106,133 inside, far 214, 1145 panels. Seen only in a preview without the game's light.
## Pictures, please
- river-live-oak 1, glass corner from the east: camera 201.2, -33.2, -145.2, target 190.0, -31.7, -166.5
- river-live-oak 2, road front: camera 158.3, -32.2, -150.7, target 173.6, -31.2, -168.4
- river-live-oak 3, yard with the great door: camera 136.6, -32.2, -178.1, target 159.6, -32.2, -182.3
- river-live-oak 4, garden court and stair: camera 177.2, -31.2, -203.4, target 183.7, -31.2, -183.8
- river-live-oak 5, plywood hall from the camera (indoors): camera 156.0, -33.2, -179.8, target 169.7, -33.3, -175.2
- river-live-oak 6, stage B from the catwalk (indoors): camera 177.7, -29.0, -177.7, target 183.7, -34.0, -166.8
- river-freeman 1, car park side: camera 333.9, -31.1, -73.8, target 308.0, -35.1, -44.9
- river-freeman 2, boat door and terrace: camera 339.3, -33.1, -6.6, target 312.7, -36.1, -34.3
- river-freeman 3, raceways and the old hatchery: camera 246.3, -34.1, -4.5, target 268.5, -38.1, -19.8
- river-freeman 4, court between the ruin and the houses: camera 278.5, -35.1, -32.0, target 265.8, -35.5, -38.3
- river-freeman 5, wet hall from the catwalk (indoors): camera 302.4, -32.7, -48.3, target 284.9, -37.1, -37.9
- river-freeman 6, collection of jars (indoors): camera 314.6, -35.2, -43.1, target 311.4, -35.8, -55.6
## Needs from others
- `content/names.ts`: `'LIVE OAK': 'LIVE OAT'` and `'FREEMAN': 'FREEMEN'`. The signs already read LIVE OAT HALL and FREEMEN.
## Open
Physical plant, east chill plant, tennis, pump house, round tank, Jowers annexes.
