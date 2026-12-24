// The words at the top of PLACES.md. model.mjs writes them with the table of places.
export const notes = `The Student Recreation Center on Academy Street: 1995 building with the courts, 2009 extension with lobby, climbing towers, weights, two gyms and the natatorium. Built from the survey outline, the 2017 lidar heights, the 2024 aerial and 26 private photographs (\`refs/places/west-campus/photos\` arch-2..12, rec-2, rec-9; \`refs/places/rec-center/photos\`).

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

Main doors, arcade doors and court gate (street), east stair door and roll door (curve), service door, yard door and dock (south), pool door and steps, west corridor door, weights door (fields). Upwards: lobby stair, weights stair, lounge stair, east stair, roof stair; the climbing wall to a ledge and into the upper gym; ladders out of the pool. The track is a full loop. Every route is walked both ways by \`check.mjs\`.

**Level ways for horses,** 4 m wide and 3 m high, checked in three lanes: courts to the lobby and the main doors, courts through the gate to the arcade, courts through the east hall to the roll door. \`site.json\` lists them as \`horse\`, and the panels of each door as \`gates\` (\`front\`, \`court\`, \`east\`, \`lobby\`, \`pool\`).

## Light

The wall behind the arcade is painted darker than the front, because the renderer brightens sheltered walls. Lamps only, no baked volumes. They were tried on 23 December 2026 and taken out. A probe volume is a box along the compass and the hall stands at 45 degrees to it, so the four boxes overlapped: ceilings read probes above the red roof and turned red, paint and steel showed dark blotches, and the front lost its daylight. \`bake.mjs\` still makes them, for the day the renderer can turn a volume.

## Set \`cavalry\`

Off in the winter break. The stalls along both long sides of the courts, mangers, tack on the treadmills, smithy and bedrolls on the weight floor, washing between the climbing towers, guard's table and the king's cloth in the lobby, chapel in the studio, water butts by the pool, hitching rails on the arcade. Its lamps (\`set\` in \`site.json\`) burn only while it is shown. The set keeps the three ways for horses and the middle of the hall free.

A set is shown unless \`src/sim/hero-sets.ts\` says otherwise. To keep it off until mission 15, add \`'landmark-rec': { cavalry: 0 }\` to \`last\` there, and give mission 15 \`heroSets: { 'landmark-rec': { cavalry: true } }\`.

## Commands

\`\`\`
node --experimental-strip-types tools/city/heroes/landmark-rec/model.mjs            model, site.json, this file
node --experimental-strip-types tools/city/heroes/landmark-rec/check.mjs 0/3        routes, places, horse ways (SETS=1 with the set)
node --experimental-strip-types tools/city/heroes/landmark-rec/shots.mjs <run>      the fixed cameras
\`\`\`
`;
