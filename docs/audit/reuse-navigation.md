# Reuse, experiment D: finding the way

The rule: [REUSE](../REUSE.md). Ours: `src/sim/navigation.ts`, `land.ts`, `detour.ts` (own code, not the library of that name), `lanes.ts`, `errands.ts`, `entrance.ts`, `horse.ts`, `crowd` in `navigation.ts`. Written by somebody who did not write any of them. I compare and propose, I repair nothing.

## 1. What is needed

Written on 31 December, before anything was measured. **[O]** the owner's principles or acceptance ask for it, **[G]** the game's code demands it, **[P]** my own working number.

### For whoever sees it
| | Need | Fails when |
|---|---|---|
| N1 | A way fits whoever goes it [O] | A body on the straight line between two corners of its way touches something solid. Man: radius 0.29 to 0.31 m, 1.7 m high. Rider: 1.32 m of horse before the saddle and 1.12 m behind it, 0.30 m to each side, 2.25 m high at the saddle. Dog: as a man, 0.9 m high. Shield (mantlet, pavise) and siege engine: 1.0 m to each side [P] |
| N2 | A way is found where there is one, and none where there is none [G] | Out of 1,000 pairs of places per level: a pair that a man of 0.31 m can walk has no way, or a way leads through a wall, over a rail or off an edge of more than 0.5 m |
| N3 | It is about as short as possible [P] | More than 15 % longer than the shortest one known for that pair, for more than 5 % of the pairs |
| N4 | Nobody runs against something for longer than a second [O] | More than 30 ticks in one go with the wish to go on and less than 0.15 m of ground made in them |
| N5 | Nobody leaves his way by a jump [O] | More than 0.5 m in one tick, or put somewhere else |
| N6 | Two who meet, and a column that meets something, get past [O] | A corridor of 1.6 m, a door of 1.0 m, eight men from each side: not all through after 20 s [P]. Forty men and a bus across the road: not all past after 40 s [P] |
| N7 | They stay out of each other [O] | Middles of two men closer than 0.45 m for more than ten ticks [P] |

### For the world
| | Need | Fails when |
|---|---|---|
| N8 | A door, gate or wall that opens, breaks or falls changes the way at once [O] | Later than 0.25 s (8 ticks) after it, or one tick of it takes longer than N12 allows |
| N9 | Cars, parked and driven, moving floors, water [G] | A way goes through a car that has stood for a second; a floor that moves leaves its people without one |
| N10 | Several floors above each other (missions 9, 12, 14) [G] | A way ends on the wrong floor, or a stair is missing |

### For the program
| | Need | Fails when |
|---|---|---|
| N11 | The same in Node and in the browser, to the bit; the same after a copy or a save in the middle [G] | One differing bit in map, way or wanted direction over 300 ticks. State that cannot be read out and put back |
| N12 | 1,500 soldiers at 30 steps a second beside everything else [G] | One tick is 33.3 ms for the whole game. **The budget is what ours costs today**, measured first with the same scene; a candidate may cost that much and no more, in the middle and in the worst of a hundred ticks |
| N13 | Loading [P] | The map of a level of 2 km costs more than 2 s on this Mac when it is built while loading, or more than 1.5 MB over the net (gzip) when it comes ready-made; code included |
| N14 | Memory [P] | More than 60 MB for map and search |
| N15 | Licence MIT, Apache, BSD, ISC, zlib, CC0; no render loop of its own [G] | – |

Bodies are moved by Rapier either way. A library may say where to go and how fast, never where somebody is.

### The course, the same for all
1. Real levels: 04 (stands, streets, 2 km), 06 (rails), 09, 12, 14 (floors), 10 (rails in a market). Solid is what the game says is solid (`World.blocked`, the colliders of `src/physics`), for the judge as for the candidates.
2. The map alone: 1,000 pairs a level, N1 to N3, N10, N13, N14.
3. The search alone: the same map questions, time for one way and for the field of 1,500 men with one goal.
4. The avoidance alone: the same places, the same goals, the same body of Rapier, only the wanted direction from the one or the other. N4 to N7.
5. The known bad cases: (1) riders sent home in mission 4 `Out` under the sloping stands; (2) a railing at a corner in mission 10; (3) men who meet head on in a corridor and in a door; (4) forty men and a bus across the road; (5) from [the list of missions 2, 6, 10, 14](missions-2-6-10-14.md): a rail in the yard of mission 6, the row and the fallen board on the roof of mission 6, the low wall of the market in mission 10.
6. The three are judged apart: map, search, avoidance.

### Candidates
| | Version | Licence, read in the file | What it is |
|---|---|---|---|
| recast-navigation (Recast, Detour, DetourCrowd, TileCache in WebAssembly) | 0.44.0 | MIT, © 2025 Isaac Mason | the one the lead named |
| navcat (the same method written in JavaScript, with a crowd among its blocks; its data are plain objects) | 0.5.0 | MIT, © 2025 Isaac Mason | the second one: no WebAssembly, state that can be copied |
| yuka | 0.7.8 | MIT, © 2022 | looked at only: it builds no navmesh, it reads one made elsewhere; last release 2022 |
