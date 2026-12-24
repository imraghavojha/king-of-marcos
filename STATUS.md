state: ready
step: Live Oak is finished (`tools/city/heroes/river-live-oak`); now building Freeman
## Take over
- `tools/city/heroes/river-live-oak` with `tools/city/heroes/river-kit` (the shared parts and `fall.ts`, the collapse test). Run `python3 tools/city/heroes/river-live-oak/model.py`, then compile.
## Tested
- `tools/cloud/setup.sh`: Ready after 118 s (types, sim tests, lab 01).
- Live Oak: staged; 11 routes walked with the game's movement; every place reached with and without the army (three rooms have one easy door: booth, editing, costume room); no hole to the sky from indoors (1 ray of 178,000); 560 single walls, posts and floors taken out one at a time, worst case 7 panels fall; rows of posts bring the roof down. 34,650 triangles outside, 68,851 inside, far 202, 899 panels. Seen only in a preview without the game's light.
## Pictures, please
- river-live-oak 1, glass corner from the east: camera 201.2, -33.2, -145.2, target 190.0, -31.7, -166.5
- river-live-oak 2, road front: camera 158.3, -32.2, -150.7, target 173.6, -31.2, -168.4
- river-live-oak 3, yard with the great door: camera 136.6, -32.2, -178.1, target 159.6, -32.2, -182.3
- river-live-oak 4, garden court and stair: camera 177.2, -31.2, -203.4, target 183.7, -31.2, -183.8
- river-live-oak 5, plywood hall from the camera (indoors): camera 156.0, -33.2, -179.8, target 169.7, -33.3, -175.2
- river-live-oak 6, stage B from the catwalk (indoors): camera 177.7, -29.0, -177.7, target 183.7, -34.0, -166.8
## Needs from others
- `content/names.ts`: `'LIVE OAK': 'LIVE OAT'`. The signs already read LIVE OAT HALL.
## Open
Freeman, physical plant, east chill plant, tennis, pump house, round tank, Jowers annexes.
