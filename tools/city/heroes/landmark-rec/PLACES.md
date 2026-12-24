# Student Recreation Center (SRC)

The Student Recreation Center on Academy Street: 1995 building with the courts, 2009 extension with lobby, climbing towers, weights, two gyms and the natatorium. Built from the survey outline, the 2017 lidar heights, the 2024 aerial and 26 private photographs (`refs/places/west-campus/photos` arch-2..12, rec-2, rec-9; `refs/places/rec-center/photos`).

## Documented

- **Outline, roof heights, tiled skirts, tower position:** survey, lidar, aerial.
- **Street front:** tower with the two-part arched window, cream entrance block with the film (name, sunburst), brick bays with paired window bands, gym with arched blind bays and the row of small square windows (arch-2, night).
- **Lobby:** rail and torch lamps on the curved stone kerb, dark piers, flat landscape murals, white rippling ceiling under a dark deck, leaning window of the studio in a timber box, three-part service desk with stone top and woven front, brick wall with frames (arch-3, arch-4, front-desk, checkout). The piers are dark as in the newest photo; arch-3 of 2009 shows them khaki. The murals are our own pictures in the same place.
- **Climbing:** two rock towers on either side of the tower window with a low bouldering wall between them, published height 16.5 m (arch-7, climbing, climb-banner).
- **Courts:** three courts side by side, round columns, track all round above with white bar rails, hung black hoops, pendant lamps, scoreboard, volleyball net (arch-5, arch-6). **Racquetball** fronts with numbers, table tennis, red and buff carpet (arch-12).
- **Weights:** red floor, star, counter with the round sign, raised cardio deck along the windows, concrete columns (arch-8). **Studios** (arch-9, gx, room-c). **Lockers** (lockers).
- **Natatorium:** six lanes, blocks at the deep end, flags, black window grids, white trusses and fabric duct, leisure pool with ring bench, glazed classroom (arch-10, arch-11, rec-2).

## Inferred

- Where the rooms lie to one another. No public plan was found. Windows in the photos, the outline and the roofs fix the lobby, courts, weights and pool; the changing rooms, corridors, offices, boxing studio, stores, upper corridor, court three and all stairs are our own arrangement.
- Floor heights: the photos show the weight and climbing floors a few steps below the lobby. 0.9 m is a guess.
- Way to the roof, plant room and dock. The aerial shows a loading yard here and a raised block on the roof.
- The gate of the courts to the arcade and the roll door in the curve. They are there for the horses.

## There is no outdoor pool

The 2024 aerial shows a road, two sheds and the soccer field where one could be, and neither the department's page nor the architect's mentions one (looked up on 23 December 2026). "Above ground pool" in the architect's text means that the indoor pool stands on a storey of its own. Nothing was built.

## Ways through

Main doors, arcade doors and court gate (street), east stair door and roll door (curve), service door, yard door and dock (south), pool door and steps, west corridor door, weights door (fields). Upwards: lobby stair, weights stair, lounge stair, east stair, roof stair; the climbing wall to a ledge and into the upper gym; ladders out of the pool. The track is a full loop. Every route is walked both ways by `check.mjs`.

**Level ways for horses,** 4 m wide and 3 m high, checked in three lanes: courts to the lobby and the main doors, courts through the gate to the arcade, courts through the east hall to the roll door. `site.json` lists them as `horse`, and the panels of each door as `gates` (`front`, `court`, `east`, `lobby`, `pool`).

## Light

The wall behind the arcade is painted darker than the front, because the renderer brightens sheltered walls. Lamps only, no baked volumes. They were tried on 23 December 2026 and taken out. A probe volume is a box along the compass and the hall stands at 45 degrees to it, so the four boxes overlapped: ceilings read probes above the red roof and turned red, paint and steel showed dark blotches, and the front lost its daylight. `bake.mjs` still makes them, for the day the renderer can turn a volume.

## Set `cavalry`

Off in the winter break. The stalls along both long sides of the courts, mangers, tack on the treadmills, smithy and bedrolls on the weight floor, washing between the climbing towers, guard's table and the king's cloth in the lobby, chapel in the studio, water butts by the pool, hitching rails on the arcade. Its lamps (`set` in `site.json`) burn only while it is shown. The set keeps the three ways for horses and the middle of the hall free.

A set is shown unless `src/sim/hero-sets.ts` says otherwise. To keep it off until mission 15, add `'landmark-rec': { cavalry: 0 }` to `last` there, and give mission 15 `heroSets: { 'landmark-rec': { cavalry: true } }`.

## Commands

```
node --experimental-strip-types tools/city/heroes/landmark-rec/model.mjs            model, site.json, this file
node --experimental-strip-types tools/city/heroes/landmark-rec/check.mjs 0/3        routes, places, horse ways (SETS=1 with the set)
node --experimental-strip-types tools/city/heroes/landmark-rec/shots.mjs <run>      the fixed cameras
```


World metres, east / up / south. Foot positions unless specified.

| Place | X | Y | Z |
|---|---:|---:|---:|
| Pool steps foot | -1205.71 | 18.29 | 69.543 |
| Pool door outside | -1198.063 | 21.05 | 62.476 |
| West corridor door inside | -1169.869 | 21.09 | 35.503 |
| West corridor door outside | -1172.437 | 21.39 | 32.979 |
| Service door inside | -1145.709 | 21.09 | 90.097 |
| Service door outside | -1148.232 | 20.79 | 92.665 |
| East stair door inside | -1056.096 | 21.09 | 100.496 |
| East stair door outside | -1053.432 | 20.84 | 97.786 |
| Lap pool steps foot | -1200.693 | 19.74 | 77.278 |
| Lap pool steps head | -1203.403 | 21.09 | 74.614 |
| Leisure pool steps foot | -1204.102 | 19.99 | 83.742 |
| Leisure pool steps head | -1202.21 | 21.09 | 81.817 |
| Weight floor ramp foot | -1134.577 | 20.19 | 52.664 |
| Weight floor ramp head | -1141.096 | 21.09 | 59.297 |
| Climbing steps foot | -1118.808 | 20.19 | 44.467 |
| Climbing steps head | -1117.381 | 21.09 | 45.869 |
| Lobby stair foot | -1146.846 | 21.09 | 64.862 |
| Lobby stair head | -1152.454 | 24.99 | 70.568 |
| Weights stair foot | -1167.518 | 20.19 | 29.401 |
| Weights stair head | -1161.209 | 24.99 | 22.983 |
| Fields ramp foot | -1155.99 | 20.19 | 21.382 |
| Fields ramp head | -1158.7 | 20.74 | 18.718 |
| Corridor steps foot | -1152.388 | 20.19 | 45.393 |
| Corridor steps head | -1153.79 | 21.09 | 46.82 |
| Cardio steps foot | -1132.717 | 20.19 | 30.515 |
| Cardio steps head | -1131.315 | 21.09 | 29.089 |
| Cardio steps west foot | -1144.984 | 20.19 | 18.458 |
| Cardio steps west head | -1143.582 | 21.09 | 17.032 |
| East stair foot | -1066.864 | 21.09 | 106.458 |
| East stair head | -1061.536 | 24.99 | 101.038 |
| Lounge stair foot | -1099.929 | 21.09 | 126.119 |
| Lounge stair head | -1094.742 | 24.99 | 120.841 |
| Plant stair foot | -1163.529 | 17.19 | 81.836 |
| Plant stair head | -1158.482 | 21.09 | 76.701 |
| Roof stair lower foot | -1115.851 | 24.99 | 108.366 |
| Roof stair lower head | -1111.002 | 28.84 | 113.133 |
| Roof stair upper foot | -1112.965 | 28.84 | 115.13 |
| Roof stair upper head | -1117.814 | 32.73 | 110.363 |
| Main doors | -1108.574 | 20.89 | 42.186 |
| Lobby | -1128.506 | 21.09 | 59.612 |
| Front desk | -1135.499 | 21.09 | 68.724 |
| Lobby opening to the courts | -1125.926 | 21.09 | 63.55 |
| Climbing floor | -1119.752 | 20.19 | 41.576 |
| Climbing ledge | -1119.225 | 24.99 | 37.045 |
| Court centre 1 | -1111.076 | 21.09 | 71.837 |
| Court centre 2 | -1096.812 | 21.09 | 85.856 |
| Court centre 3 | -1082.548 | 21.09 | 99.876 |
| Court gate inside | -1089.187 | 21.09 | 72.178 |
| Court gate outside | -1083.579 | 20.84 | 66.473 |
| East hall | -1068.19 | 21.09 | 116.652 |
| East roll door inside | -1061.926 | 21.09 | 121.407 |
| East roll door outside | -1056.803 | 20.74 | 125.039 |
| Track corner north | -1106.958 | 24.99 | 49.102 |
| Track corner east | -1060.601 | 24.99 | 94.666 |
| Track corner south | -1087.378 | 24.99 | 121.909 |
| Track corner west | -1133.736 | 24.99 | 76.346 |
| Weight floor star | -1144.306 | 20.19 | 31.464 |
| Weights fields door | -1159.057 | 20.74 | 18.368 |
| Weights fields door outside | -1160.982 | 20.69 | 16.475 |
| Upstairs gym | -1143.581 | 24.99 | 33.579 |
| Court three | -1172.345 | 24.99 | 59.991 |
| Room A over the lobby | -1140.435 | 24.99 | 70.322 |
| Room C | -1067.885 | 24.99 | 119.195 |
| Pool deck corner north | -1194.802 | 21.09 | 63.438 |
| Pool deck corner east | -1172.546 | 21.09 | 85.874 |
| Pool deck corner south | -1206.678 | 21.09 | 96.634 |
| Pool deck corner west | -1217.516 | 21.09 | 86.262 |
| Wet classroom | -1168.389 | 21.09 | 75.938 |
| Locker room one | -1170.876 | 21.09 | 49.937 |
| Locker room two | -1154.473 | 21.09 | 66.059 |
| Racquetball lounge | -1123.714 | 21.09 | 90.402 |
| Boxing studio | -1113.912 | 21.09 | 111.814 |
| Plant room | -1155.62 | 17.19 | 80.636 |
| Service yard | -1160.763 | 17.09 | 91.005 |
| Roof by the stair | -1120.096 | 32.69 | 108.12 |
| Roof over the courts | -1102.167 | 32.69 | 79.892 |
