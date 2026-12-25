**Closed by the coordinator: stair-14 is settled, Locomotion played 112 games with each lens and the same dice, no difference beyond chance.** What follows is what I had counted before that order (another measure: the one scripted stair scene).

**Result: MISSES the bar on falls. e0750b1cc: at least one fall in 41 of 48 seeds, against 11 of 48 on 28c721a35. Arrival: 46 of 48 against 48 of 48 (two games do not show a difference).**

Order 2. Copy of the test "the stair breaks above him" (tests/lab/players.test.ts) in tools/lab/zz-stair.ts (not committed), seeds 1 to 48 on both commits, 96 games, no crash, none left out.
Reading taken: one "fall" is one drop of more than 2 m within half a second, counted once until he stops going down (the test itself counts ticks; both are in the table). Game limit 150 s as in the test.
Packs (same inputs.json on both): core cloud-inputs-1224-2228, meshes and arba cloud-inputs-1224-2101, models cloud-inputs-1224-2211; assets/built/city/buildings/index.json 95284147.

| | e0750b1cc (new) | 28c721a35 (before) |
|---|---|---|
| arrived | 46/48 | 48/48 |
| seconds to arrive, median (fastest to slowest) | 83.0 (48.0 to 105.1) | 48.9 (47.2 to 106.1) |
| seeds with a fall | 41/48 | 11/48 |
| falls in all | 93 | 28 |
| ticks with the test's rule true | 406 | 235 |
| seeds where the test would be red | 41/48 | 11/48 |
| arrived without any fall | 7/48 | 37/48 |

**By chance?** Seeds with a fall, 41 against 11: p is about 0.000000001 (Fisher); seed by seed 35 fell only on the new commit and 5 only on the old one, p about 0.000001. Not chance. Arrival 46 against 48: p = 0.5, proves nothing either way.

**Always the same edge?** Nearly always the same line, and it is the same one on both commits: z = 289 (287.5 to 290.5), x from -819 to -815.5, one stairwell, stacked over several floors. 90 of 93 falls on the new commit, 27 of 28 on the old one. What changed is how often, not where.
- New: 83 of 93 falls are 4 m (one flight down), mostly from heights 9 m (35) and 14 m (34).
- Old: the heights are spread out from -2 to 18 m, drops 2 to 19.5 m.
- 31 of 48 seeds on the new commit have the very same two falls: 0:29.0 from [-818.2,13.6,288.9] and 0:35.4 from [-818.1,8.9,288.9]. So 41/48 is largely one and the same stumble, not 41 separate ones.
- The falls not on that line (new): seed 13 1:59.8, from [-810.3,6.2,296.0]; seed 23 1:48.3, from [-824.2,11.1,286.2]; one more near x -819.6, z 291.1 (seed 13, 1:43.8, 18.5 m).

The two that did not arrive (new): seed 13 ends at [-815.9,17.0,289.7], seed 23 at [-809.3,21.5,283.1], each after 5 falls.

## Seconds to look at (mission 14, act "site", player raghav, column broken at 0:03)
| commit | seed | time | what happens |
|---|---|---|---|
| e0750b1cc | 1 | 0:29.0 | falls 4 m, [-818.2,13.6,288.9] to y 9.6 (the common first fall) |
| e0750b1cc | 1 | 0:35.4 | falls again, y 8.9 to 5.2 |
| e0750b1cc | 1 | 1:03.5 | third fall, [-816.8,16.9,288.9] to y 12.8 |
| e0750b1cc | 13 | 0:59.8 | falls 28 m, [-817.8,22.6,287.4] to y -5.6; never arrives |
| 28c721a35 | 27 | 0:32.0 to 1:10.8 | worst old game: 6 falls on the same line, still arrives at 1:46 |

## Not covered
One player (raghav) and no soldiers shooting, as in the test. Nothing here says why he falls. Raw lines: stair-14-e0750b1cc.jsonl and stair-14-28c721a35.jsonl (every fall with time, from, to).
