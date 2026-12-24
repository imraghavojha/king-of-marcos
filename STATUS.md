state: ready
step: Live Oak, Freeman, the physical plant, the east chill plant, tennis, the pump house and the round tank (`tools/city/heroes/river-round-tank`) are finished; now building the Jowers annexes and the boiler house
## Take over
- `tools/city/heroes/river-live-oak` with `tools/city/heroes/river-kit` (the shared parts and `fall.ts`, the collapse test). Run `python3 tools/city/heroes/river-live-oak/model.py`, then compile.
- `tools/city/heroes/river-freeman`: `python3 tools/city/heroes/river-freeman/model.py`, then compile.
- `tools/city/heroes/river-physical-plant` (ten houses and the yard, uses `river-kit/yard.py`): `python3 tools/city/heroes/river-physical-plant/model.py`, then compile.
- `tools/city/heroes/river-east-plant`: `python3 tools/city/heroes/river-east-plant/model.py`, then compile.
- `tools/city/heroes/river-tennis` (hall, changing rooms, eight courts, two shelters): `python3 tools/city/heroes/river-tennis/model.py`, then compile.
- `tools/city/heroes/river-pump-house` (pump house, tool shed, canoe shed, boathouse): `python3 tools/city/heroes/river-pump-house/model.py`, then compile.
- `tools/city/heroes/river-round-tank`: `python3 tools/city/heroes/river-round-tank/model.py`, then compile.
## Tested
- `tools/cloud/setup.sh`: Ready after 118 s (types, sim tests, lab 01).
- Live Oak: staged; 11 routes walked with the game's movement; every place reached with and without the army (three rooms have one easy door: booth, editing, costume room); no hole to the sky from indoors (1 ray of 178,000); 560 single walls, posts and floors taken out one at a time, worst case 7 panels fall; rows of posts bring the roof down. 34,650 triangles outside, 68,851 inside, far 202, 899 panels. Seen only in a preview without the game's light.
- Freeman: staged; 18 routes walked; places reached with and without the army (washroom and divers' room have one door); 676 single losses, worst case 4 panels fall; rows of posts bring their roofs down; 14 rays of 140,000 reach the sky, all under a floor edge. 41,105 triangles outside, 106,133 inside, far 214, 1145 panels. Seen only in a preview without the game's light.
- Physical plant: staged; 18 routes walked; places reached with and without the army (the garage roof by walk only, garage office and dispatch have one door); 1313 single losses, worst case 6 panels fall; twelve rows of posts bring their roofs down; 23 rays of 98,000 reach the sky. 59,786 triangles outside, 104,137 inside, far 604, 2321 panels. Seen only in a preview without the game's light.
- East chill plant: staged; 13 routes walked; every place reached with and without the army (the niche of the tunnel and the shed's cellar count as one way); 313 single losses, worst case 5 panels fall; the eleven columns bring the roof down; 9 rays of 31,500 reach the sky. 17,487 triangles outside, 44,816 inside, far 160, 634 panels. Seen only in a preview without the game's light.
- Tennis: staged; 14 routes walked; every place within 14 m of the houses reached with and without the army, the southern courts by walks; 633 single losses, worst case 6 pieces fall; four rows bring roof, gallery or walkway down; 3 rays of 39,200 reach the sky. 37,261 triangles outside, 51,832 inside, far 122, 1139 panels. Seen only in a preview without the game's light.
- Pump house: staged; 10 routes walked; every place reached by at least two ways with and without the army; 313 single losses, worst case one more piece falls; three rows bring down loft, shed roof or house roof; 15 rays of 21,700 reach the sky along the eaves. 9,096 triangles outside, 19,895 inside, far 80, 427 panels.
- Round tank: staged; 6 routes walked; every place reached by at least two ways with and without the army; 179 single losses, worst case the scaffold deck and its rails; four rows bring down roof, gangway or scaffold; 179 rays of 17,500 reach the sky, through the roof plate that is off on purpose. 11,982 triangles outside, 19,400 inside, far 354, 373 panels.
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
- river-physical-plant 1, garage and yard from the cart shed: camera 89.1, -15.5, -297.3, target 58.2, -19.0, -306.3
- river-physical-plant 2, lane between carts and workshops: camera 74.4, -20.5, -260.8, target 122.9, -21.5, -288.3
- river-physical-plant 3, dock and lorries: camera 137.5, -20.5, -313.5, target 115.7, -19.5, -320.2
- river-physical-plant 4, office, barn and south gate: camera 78.8, -18.5, -270.6, target 72.8, -22.5, -248.1
- river-physical-plant 5, carpenters with the loft (indoors): camera 102.1, -21.1, -271.0, target 126.3, -21.7, -276.2
- river-physical-plant 6, high racks from the walkway (indoors): camera 113.8, -15.3, -335.1, target 96.4, -17.9, -351.7
- river-east-plant 1, front from the car park: camera 183.2, -33.2, -21.4, target 179.1, -32.7, -49.4
- river-east-plant 2, south stair and shed: camera 156.0, -32.2, -1.7, target 150.0, -31.2, -23.7
- river-east-plant 3, red roof with the white main: camera 151.4, -28.6, -28.9, target 175.9, -30.2, -56.8
- river-east-plant 4, cooling towers from the road: camera 144.7, -24.2, -50.1, target 169.9, -28.7, -58.8
- river-east-plant 5, machine hall (indoors): camera 183.6, -33.9, -59.5, target 171.8, -34.2, -47.3
- river-east-plant 6, the wet tower (indoors): camera 171.5, -29.2, -68.3, target 179.2, -30.0, -73.0
- river-tennis 1, all courts from above the changing rooms: camera 312.3, -23.6, -169.4, target 310.5, -33.6, -214.1
- river-tennis 2, hall and entrance: camera 353.5, -30.6, -168.3, target 336.0, -33.2, -158.7
- river-tennis 3, centre court and score: camera 292.3, -31.2, -222.3, target 303.4, -32.6, -212.9
- river-tennis 4, red roof and steel stair: camera 300.2, -31.6, -181.4, target 295.2, -32.6, -194.7
- river-tennis 5, indoor courts under the high walk (indoors): camera 303.8, -33.2, -135.9, target 331.1, -33.6, -147.8
- river-tennis 6, gallery (indoors): camera 337.8, -30.5, -155.7, target 324.4, -31.2, -157.3
- river-pump-house 1, house and yard: camera 384.3, -31.0, -161.0, target 382.2, -34.0, -176.5
- river-pump-house 2, workshop wing: camera 365.1, -31.0, -178.5, target 379.1, -34.0, -182.0
- river-pump-house 3, canoe shed: camera 376.8, -34.0, -163.8, target 369.9, -35.0, -166.0
- river-pump-house 4, boathouse: camera 447.7, -35.0, -181.8, target 438.4, -36.0, -183.5
- river-pump-house 5, pit and loft (indoors): camera 376.6, -34.1, -176.6, target 386.5, -34.4, -175.3
- river-pump-house 6, from the tunnel into the pit (indoors): camera 388.1, -37.8, -181.4, target 382.2, -38.2, -175.1
- river-round-tank 1, name over the courts: camera 300.7, -15.2, -262.8, target 332.2, -18.2, -273.0
- river-round-tank 2, yard with the round stair: camera 322.5, -16.2, -308.5, target 329.0, -18.2, -279.5
- river-round-tank 3, west steps: camera 322.8, -19.2, -246.0, target 331.7, -19.2, -269.0
- river-round-tank 4, lookout: camera 337.9, -11.2, -286.4, target 330.5, -12.4, -275.2
- river-round-tank 5, the drum, new half to old half (indoors): camera 343.9, -20.1, -285.7, target 326.0, -19.2, -271.8
- river-round-tank 6, on the gangway (indoors): camera 331.8, -14.4, -273.1, target 336.4, -19.2, -282.6
## Needs from others
- `content/names.ts`: `'LIVE OAK': 'LIVE OAT'` and `'FREEMAN': 'FREEMEN'`. The signs already read LIVE OAT HALL and FREEMEN.
## Open
Jowers annexes.
