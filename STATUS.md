state: ready
step: measured the answers to habits in missions 11 to 13 at commit c77885ae (`balance3/`); balance of 09 to 12 and the river-side buildings are finished, see below
## Answers to habits, missions 11 to 13
Commit c77885ae of `build`, `tools/lab/answers.ts`, one player, 12 minutes at most, seeds 1 and 2, four pairs of habits, four games at a time. All games are in
`balance3/answers-11 12 13.txt`, the table is `balance3/sum-11 12 13.txt`. All 24 games ran to the end, no error, nothing stopped.

```
mission                   games  seen in  groups sent  two at once
11-last-mile                  8       0%          0.0          0 s
12-quiet-floor                8      50%          0.6          0 s
13-bus-loop                   8      38%          0.8          0 s
all                          24      29%          0.5          0 s
```

- "Seen in" counts any answer. Only 3 of the 7 were for a habit the player was given: `12` roof,indoors seed 1 (indoors, 7:04), `13` still,blast seed 2 (still, 3:11),
  `13` far,officer seed 2 (officer, 3:37). The other 4 answered something the bot showed by itself: indoors three times in `12`, still once in `13`.
- Never seen: blast, far, roof, run, wheels.
- Mission 11: no answer in 8 games, and in 7 of them the army never wanted one. In the eighth (run,wheels, seed 1) it wanted one for 459 s and sent nobody.
- In all 24 games: wanted in 17, sent in 8 (11 groups), seen in 7. In 9 games it wanted one for 4.5 to 10 minutes and no group carried it.
- From the code, not measured: habits brought along start at 0.5, `regular` answers from 0.75 (three fights with evidence), and two fights without a sign halve the
  habit. So the bot has to show the habit again in this mission. The bots of the lab are not told to play by the habits they are given.
- Nothing was repaired.
## Balance of missions 09 to 12
Commit 68df7536 of `build`, `tools/lab/downs.ts`, five minutes of play at most, crews of 1 to 4, seeds 1 to 3, four games at a time. All games are in
`balance2/all-09-12.txt`, the table is `balance2/sum-09-12.txt`. Asked for 144 games, 143 ended without an error.

```
                          games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen
09-top-down                  36                  3.4               10.2          1%         1%        47     19%
10-epiphany                  36                  2.4                8.1          0%         1%        35     30%
11-last-mile                 35                  1.9                3.8          0%         0%        23     34%
12-quiet-floor               36                  0.8                9.6          0%         0%        15     21%
all                         143                  2.1                7.9          0%         1%        30     26%
easy, 1 player               12                  1.5                5.8          0%         0%        28     39%
easy, 2 players              12                  2.2                5.5          0%         0%        32     23%
easy, 3 players              12                  2.3                6.1          0%         3%        27     31%
easy, 4 players              12                  1.2                7.4          0%         0%        23     27%
hard, 1 player               12                  3.7                7.6          0%         0%        49     17%
hard, 2 players              12                  2.7                7.2          0%         0%        33     24%
hard, 3 players              12                  2.3               10.8          2%         2%        31     26%
hard, 4 players              12                  2.6               10.3          0%         0%        34     24%
regular, 1 player            12                  3.1                6.6          0%         0%        40     14%
regular, 2 players           12                  2.0                8.0          0%         0%        32     30%
regular, 3 players           11                  1.2                9.8          0%         0%        21     21%
regular, 4 players           12                  1.6                9.7          0%         2%        25     31%
```

- Did not end: `11-last-mile`, regular, 3 players, seed 3. Stopped after four minutes with no output, so it is missing above. It happens
  again: played with `--minutes` 1, 2 and 3 it ends as usual, with 4 it was still running after 95 s. So it gets stuck, or nearly so, between minute 3 and 4.
- No other game failed or was stopped by an error. Slow, but complete: `09-top-down` easy, 3 players, seed 1 (136 s); `11-last-mile` regular, 2 players, seed 2
  (126 s); `11-last-mile` easy, 2 players, seed 2 (120 s). Half of all games took 34 s or less.
- The level reaches the game: `09-top-down`, 2 players, seed 1 gave three different games, and regular twice gave the same one to the byte.
- 39 games ended before the five minutes were over. The table counts the minutes really played.
- Nothing was repaired.
## Take over
- `tools/city/heroes/river-live-oak` with `tools/city/heroes/river-kit` (the shared parts and `fall.ts`, the collapse test). Run `python3 tools/city/heroes/river-live-oak/model.py`, then compile.
- `tools/city/heroes/river-freeman`: `python3 tools/city/heroes/river-freeman/model.py`, then compile.
- `tools/city/heroes/river-physical-plant` (ten houses and the yard, uses `river-kit/yard.py`): `python3 tools/city/heroes/river-physical-plant/model.py`, then compile.
- `tools/city/heroes/river-east-plant`: `python3 tools/city/heroes/river-east-plant/model.py`, then compile.
- `tools/city/heroes/river-tennis` (hall, changing rooms, eight courts, two shelters): `python3 tools/city/heroes/river-tennis/model.py`, then compile.
- `tools/city/heroes/river-pump-house` (pump house, tool shed, canoe shed, boathouse): `python3 tools/city/heroes/river-pump-house/model.py`, then compile.
- `tools/city/heroes/river-round-tank`: `python3 tools/city/heroes/river-round-tank/model.py`, then compile.
- `tools/city/heroes/river-jowers-annex` (climbing tower, annex, boiler house): `python3 tools/city/heroes/river-jowers-annex/model.py`, then compile.
## Tested
- `tools/cloud/setup.sh`: Ready after 118 s (types, sim tests, lab 01).
- Live Oak: staged; 11 routes walked with the game's movement; every place reached with and without the army (three rooms have one easy door: booth, editing, costume room); no hole to the sky from indoors (1 ray of 178,000); 560 single walls, posts and floors taken out one at a time, worst case 7 panels fall; rows of posts bring the roof down. 34,650 triangles outside, 68,851 inside, far 202, 899 panels. Seen only in a preview without the game's light.
- Freeman: staged; 18 routes walked; places reached with and without the army (washroom and divers' room have one door); 676 single losses, worst case 4 panels fall; rows of posts bring their roofs down; 14 rays of 140,000 reach the sky, all under a floor edge. 41,105 triangles outside, 106,133 inside, far 214, 1145 panels. Seen only in a preview without the game's light.
- Physical plant: staged; 18 routes walked; places reached with and without the army (the garage roof by walk only, garage office and dispatch have one door); 1313 single losses, worst case 6 panels fall; twelve rows of posts bring their roofs down; 23 rays of 98,000 reach the sky. 59,786 triangles outside, 104,137 inside, far 604, 2321 panels. Seen only in a preview without the game's light.
- East chill plant: staged; 13 routes walked; every place reached with and without the army (the niche of the tunnel and the shed's cellar count as one way); 313 single losses, worst case 5 panels fall; the eleven columns bring the roof down; 9 rays of 31,500 reach the sky. 17,487 triangles outside, 44,816 inside, far 160, 634 panels. Seen only in a preview without the game's light.
- Tennis: staged; 14 routes walked; every place within 14 m of the houses reached with and without the army, the southern courts by walks; 633 single losses, worst case 6 pieces fall; four rows bring roof, gallery or walkway down; 3 rays of 39,200 reach the sky. 37,261 triangles outside, 51,832 inside, far 122, 1139 panels. Seen only in a preview without the game's light.
- Pump house: staged; 10 routes walked; every place reached by at least two ways with and without the army; 313 single losses, worst case one more piece falls; three rows bring down loft, shed roof or house roof; 15 rays of 21,700 reach the sky along the eaves. 9,096 triangles outside, 19,895 inside, far 80, 427 panels.
- Round tank: staged; 6 routes walked; every place reached by at least two ways with and without the army; 179 single losses, worst case the scaffold deck and its rails; four rows bring down roof, gangway or scaffold; 179 rays of 17,500 reach the sky, through the roof plate that is off on purpose. 11,982 triangles outside, 19,400 inside, far 354, 373 panels.
- Jowers annexes: staged; 8 routes walked; every place reached with and without the army. The flood test says "one way" for galleries 2 and 3 and the tower roof; route a1 gets there without that opening (NOTES.md says why). Four rows bring down what they should, no single loss more than a few pieces. 41 of 34,300 rays reach the sky, nearly all through the stair hole in the roof. 14,932 triangles outside, 33,881 inside, far 200, 468 panels. The jumps up the climbing wall and over the shed to the boiler roof were not tried.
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
- river-jowers-annex 1, mural and tower from the car park: camera 565.9, -30.1, 284.8, target 543.2, -33.1, 282.4
- river-jowers-annex 2, street side with the outside stair: camera 514.8, -29.1, 271.5, target 536.1, -33.1, 275.4
- river-jowers-annex 3, boiler house from the north-east: camera 513.0, -32.1, 250.3, target 514.2, -35.1, 236.2
- river-jowers-annex 4, boiler house from the south: camera 508.3, -33.1, 223.5, target 514.2, -35.1, 236.2
- river-jowers-annex 5, climbing hall from gallery 3 (indoors): camera 544.1, -26.7, 285.5, target 551.3, -31.1, 288.5
- river-jowers-annex 6, the two boilers (indoors): camera 520.4, -35.4, 236.6, target 510.7, -36.1, 235.5
## Needs from others
- `content/names.ts`: `'LIVE OAK': 'LIVE OAT'` and `'FREEMAN': 'FREEMEN'`. The signs already read LIVE OAT HALL and FREEMEN.
## Open
- Nobody has seen any of these buildings in the game itself: there is no graphics chip here. The pictures asked for above are the first real look.
- Heights of the climbing tower and all interiors are guesses, as each NOTES.md says.
