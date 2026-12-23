# Opening missions playtest

All five scripts reached completion solo and with four players in the compiled city. Across 300 runs, 293 finished. **The 12–20 minute first-play target remains unverified.** These bots know the way, know both trap solutions and never explore. They still get through the restaurant and the stadium so quickly that both need a human pacing pass.

## Reproduce

Run from the repository root with the city height field, index and tiles installed.

```sh
node --experimental-strip-types --test tests/missions/opening.test.ts
node --experimental-strip-types tests/missions/opening-runs.ts 10 city
node --experimental-strip-types tests/missions/opening-runs.ts 1 4 city trace
node tools/bench/shot.mjs --query 'play&mission=04-new-year&debug=bodies&tier=low&only=render,terrain,buildings,vehicles' --size 960x540 --eval tests/missions/opening-eye.js --out tests/missions/04-review.png
npm run bench -- --query 'play&mission=04-new-year&debug=bodies&only=render,terrain,buildings,vehicles' --still --tiers low,high --frames 60
```

Omit `city` for the terrain-only comparison. The full runs use normal input at 30 Hz with no extra ammo, health or position writes. The separate branch tests arrange state to test individual choices. Odd seeds favour discretion and even seeds take risks. The pilot refreshes aim every nine, five or two ticks with decreasing angular error. Players share a simulation locally. This does not test networking. A second checkpoint reset, 125 seconds on one objective (240 for the courtyard) or 20 minutes overall ends the trial. The wall time averaged 0.02 to 2.14 seconds per run across the different groups under shared load.

## Outcomes

Each cell gives mean simulated seconds among successes and failures out of ten. Times include time lost on retries. Quiet is the range of mean longest intervals without player fire or damage across the six groups.

| Mission | Solo novice | Solo regular | Solo expert | Four novice | Four regular | Four expert | Quiet, seconds |
|---|---|---|---|---|---|---|---|
| [Quiet Hours](01-review.png) | 157 / 0 | 156 / 0 | 157 / 0 | 156 / 0 | 156 / 0 | 158 / 0 | 12–28 |
| [Toll Road](02-review.png) | 120 / 4 | 110 / 1 | 108 / 0 | 113 / 0 | 108 / 0 | 104 / 0 | 17–27 |
| [Dine In](03-review.png) | 42 / 0 | 42 / 0 | 42 / 0 | 41 / 0 | 44 / 0 | 39 / 1 | 33–34 |
| [New Year](04-review.png) | 47 / 0 | 47 / 0 | 48 / 0 | 50 / 0 | 47 / 1 | 48 / 0 | 17–25 |
| [Still Water](05-review.png) | 138 / 0 | 138 / 0 | 138 / 0 | 139 / 0 | 140 / 0 | 139 / 0 | 120–133 |

- **Quiet Hours** finished 60/60. The first crowd appears at the court. Moving the turn past a partition stopped the team from firing through a support and getting crushed. The generic shell still offers a fall through a breach where a proper stair descent belongs. Refit the wall, neighbour, landing, rails, ladder feet, door and poolside approach when Building 2 and the clubhouse ship. The pale balconies and blue pool in Arba ref-4 are missing from this build.
- **Toll Road** finished 55/60. Four solo novices stopped at the lower span and one regular at the drive up. Crossbow pressure while fighting the ram is the biggest early spike. This is the one mission where four players clearly make the encounter easier. The deck and lower road are separate and driveable. The median and wet lane markings read weakly compared with sv-overpass-c.
- **Dine In** finished 59/60. One expert team failed at the Quartermaster. The long supper and early break lead to different numbers of guards. The camera shows a generic stair in the dining room, no meal or visible rack. This makes the solution too dependent on knowing the coordinates. Recheck c247026 panel pairs 72/73 and 44/45 when replacing the provisional doors. Remove those cutouts once accessible doors are available.
- **New Year** finished 59/60. One regular team failed at the final trap. The stadium breaker, tunnel and fireworks match the venue survey. A pavilion blocked the original field reveal. Moving the control point clear of it exposed the lists and west ranks in the repeat capture. The displays and banks still look dark against ufcu-0. The cavalry pass and named boss are separate entities. The hand control and shootable fuse need visible dressing.
- **Still Water** finished 60/60. Quiet passage can avoid firing altogether. Fast wakes call the shore watch. The glass boat follows wet cells through both bends. The fog is visible but the camera shows a capsule over water without the viewing well, sky crack or divers. The rescue route currently walks the lakebed. Recheck the dock, booth guard and far lamp when the landing model arrives.

Mean solo shots per run were 96, 56, 13, 44 and 7 respectively. No live player sampled once a second had run out of every ranged weapon. The restaurant and stadium leave a generous reserve. The tests cannot establish that ammunition feels scarce. Soldier obstruction counters above 90 ticks occurred at the apartments, interchange and stadium. Some soldiers pursued a teammate left behind or bunched against the lists. No required kill group permanently blocked the successful runs. A clean navigation pass remains open.

## Integration requests

1. **Simulation** — expose an authored noncombatant or neutral pose with a truce shared by a group, a way to observe melee and weapon posture, and persistent role changes for named bosses. The Quartermaster needs to remain at the table before combat and the Champion needs the same identity on horseback and on foot.
2. **Simulation** — add swimming, boat deck occupancy and surfaced/submerged diver movement. Let a driver inspect the well without leaving the boat. Allow disabling a specific ladder at runtime. Support a firework explosion kind on scripted blasts. Today a scripted blast always emits a boulder.
3. **Client and world** — consume the mission signals for residents, food and ledger, breakable props, stadium controls, diver silhouettes and the view through the glass. The vehicle client was empty at capture time. Render the truck and boat, and restore cue state at checkpoints. Keep the existing objective text and first-use prompt.
4. **Navigation** — distinguish the nearest reachable player on stacked floors and across the tournament divider. A reachable player a few metres farther away should win over an inaccessible target.

## Checks

The focused TypeScript check and all 12 opening tests passed. The repository check stopped at missing mission 6, 8 and 9 placement imports and an unrelated building material comparison. The independent suite reported 106/112 passes. The install range-resume assertion failed and five server tests reported bad-request. The server test process remained open after a minute and was stopped.

The muted browser harness drove the solo worker to a key beat in each mission. Several first captures and the bench emitted a material shader error at material.ts line 188. The stadium repeat and lake captures had no page errors. Treat the measurements as diagnostic. On the shared M1 Max, the stationary New Year start gave the following results with debug bodies.

| Tier | Median GPU / p95 ms | Median main / p95 ms | Draws | Triangles |
|---|---|---|---|---|
| Low | 8.50 / 13.05 | 3.27 / 4.22 | 154 | 232,617 |
| High | 20.94 / 28.61 | 3.56 / 3.77 | 178 | 752,190 |

Both median GPU times exceed budget. These samples measure the current whole scene at the starting position. No M2 Air measurements were made. No external assets were added.
