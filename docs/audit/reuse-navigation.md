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

## 2. Results

Base `1404528c6`. The Mac was full all the time (load 13 to 32), so times are rough and only comparable within a table; counts do not depend on that. One run for each case unless it says otherwise. Nothing in `src/` was changed: the switch sits in the measuring scripts ([tools/reuse/navigation](../../tools/reuse/navigation)). Raw answers: `reports/reuse-navigation/raw/`.

**How the candidates were set**, after trying: voxels 0.1 m across and 0.05 m high, climb 0.41 m, slope 50 degrees, edge error 1.1, radius 0.41 m, and a second navmesh of 0.30 m that is asked only where the first has no way ("two widths"). With 0.41 alone narrow doors are shut (mission 10: 372 of 1,000 pairs without a way). With 0.30 alone 5 to 28 of 100 ways touch something. Coarser voxels in height let a 45 cm step pass.

**The judge** is neither map: 1,000 pairs of places, and each way is walked in steps of 10 cm with a round body of 0.29 m and 1.7 m in Rapier. A first judge used `World.blocked`, which takes a man for a square and so blames everybody at corners; it was thrown away.

### 2.1 The map alone
Per 1,000 pairs (mission 4: 600, mission 13: 400). "Ours" is `Land.route`, "navmesh" is recast with two widths (13: only 0.41).

| Mission | Way touches something solid, ours / navmesh | Drop over 0.5 m | No way |
|---|---|---|---|
| 4 | 221 / **0** of 600 | 45 / 64 | 16 / 0 |
| 6 | 402 / **2** | 42 / 17 | 10 / 5 |
| 9 | 552 / **11** | 35 / 76 | 17 / 9 |
| 10 | 498 / **166** | 73 / 53 | 156 / 5 |
| 12 | 697 / **40** | 23 / 1 | 3 / 4 |
| 13 | 266 / **52** of 400 | 19 / 10 | 4 / 11 |
| 14 | 423 / **72** | 65 / 48 | 51 / 8 |

- **N1 fails with ours: between a third and two thirds of its ways brush something.** The reason is in the code: a step between two squares is tried with a body of 0.13 m (`land.ts`, `passes`), and the string is pulled tight over that. It is seldom deep; it is a shoulder in a desk, not a way through a house. The navmesh is far better, but not clean either: 39 of its 40 faults in mission 12 lie in two spots.
- N2 fails with both. Ours finds no way for 156 pairs of mission 10. The navmesh has more drops in 4 and 9: mostly outer edges of ramps and slabs 0.55 to 0.76 m high. A few of those places are flat all round; there probably the judge is wrong.
- N3 holds for both: ours 2 to 34 ways per level more than 15 % longer, navmesh at most 26.
- The repair of railings on the other branch (`a6fe87985`), put in for one run: mission 6 from 396 to 381, mission 10 unchanged.
- navcat gives practically the same map (mission 6: 0 solid, 16 drops, 10 without a way).

Picture: `reports/reuse-navigation/map-12-quiet-floor.png`, one of the worse examples, not the average.

### 2.2 Building, size, memory (N13, N14)
| | Ours | recast, one width | navcat |
|---|---|---|---|
| Building a level | 0.4 to 8 s; **over 2 s in 1, 2, 4, 13** | 2.5 to 16 s, two widths double | 1.5 to 3 times recast |
| Ready-made, gzip, one width | not made | 0.24 MB (6) to 1.5 (14) and 1.9 (13) | 0.28 MB (6) |
| Code, gzip | 0 on top | about 0.26 MB | about 0.13 MB |
| Memory | 10 to 21 MB | 67 MB of WebAssembly with a crowd | not measured |

Mission 4, 2 km of streets: ours 5.4 to 8.1 s, navmesh of two widths 27 s. So a navmesh would have to be sent ready-made, and in 13 and 14 it is too large even then.

### 2.3 The search
| | Ours | recast |
|---|---|---|
| One way | 0.5 to 1.4 ms | 0.1 to 1.0 ms |
| 1,500 men, one goal | **1.0 to 2.1 ms** (once 5.0), after that nothing per man | a way for each 109 to 429 ms; one search over the polygons and the next corner for all 14 to 17 ms (once 43) |

**Ours stays here**, clearly: one field for all is the right method for this game.

### 2.4 Something changes (N8, N9)
A breakable wall between two floors breaks; how long until the map knows it. Only walls that really leave an opening.

| | Opened | Time in all, middle / worst |
|---|---|---|
| Ours, missions 6, 12, 14 | 5 of 5, 17 of 17, 32 of 32 | **1.7 to 3.9 ms** / 10 to 32, spread over 1 to 2 ticks, at worst 10 |
| recast, tiles built anew, mission 6 / 14 | all | 22 / 44 ms, worst 32 / 244 |
| recast, mission 12, tiles of 3.2 / 6.4 / 14.9 m | all | 94 / 58 / 141 ms, worst 192 / 160 / 481 |
| navcat, mission 12, 6.4 m | all | 131 ms, worst 288 |

One run of ours in mission 12 took 178 ms in a single tick; the three other runs with the same walls at most 12. I take it for the full Mac, not proved. **Ours stays here too:** a break costs a navmesh most of a tick or several, and this game breaks walls all the time. It could be spread over ticks or done in a worker, but a worker's answer does not come in the same tick everywhere (N11).

**TileCache**, the part of recast made for moving obstacles:
- A parked car: 0.25 to 0.45 ms, worst 2.3, spread over 4 to 6 updates. Mission 4: all 17 ways that went through a car then lead round it. Mission 14: 4 of 6 do.
- It has traps: an obstacle may touch eight tile layers and no more (with small tiles 11 of 17 ways still went through the car, without a word of warning), and the wrapper's fixed buffer of 32 kB is too small for our streets, I had to replace it.
- All breakable walls as obstacles: 0.5 ms a break in the middle, 14 to 30 ms at worst. In mission 12 only 13 of 26 walls then lead through, but those are the same 13 as with no walls in it at all: not the taking out fails, the coarser map does not know the opening. 23 of 96 walls did not close the way in the first place. For walls it is not dependable as I set it up.

### 2.5 The same to the bit, copying (N11)
Map, ways and 300 ticks of the crowd are the same to the bit in Node 22.18 and Chrome 159, for recast and for navcat (missions 4 and 12). **But recast's crowd cannot be read out and put back:** set up anew from positions and speeds, 91 and 97 of 100 men stood elsewhere after 5 s, up to 21 m. That fails N11 for its avoidance. navcat's data are plain objects, its copy goes on the same to the bit.

### 2.6 Avoidance alone (N4, N6, N7)
The same places, goals and Rapier bodies; only the wanted step comes from the one or the other.

| Case | Ours | recast's crowd | navcat's crowd |
|---|---|---|---|
| 40 men, a bus across the road, 4 places | all past in **7.6 to 8.0 s** | all past in 11.1 to 12.5 s | not run |
| Corridor 1.6 m, mission 6, 8 against 8, 2 places | all in **6.4 and 6.8 s** | all in 17.5 and 9.6 s | not run |
| Corridors of mission 13: 1.35 / 1.9 / 1.6 / 1.6 m | **16, 16, 16**, 0 of 16 | 2, 16, 11, **4** of 16 | 3 of 16 at the first |
| Door 1.05 m, 8 against 8, six doors of mission 14 | 5, 1, 16, 9, 9, 4 of 16 | 2, 0, 3, 9, 2, 1 | 1, 0, 2, 4, 2, 0 |
| The same doors, 16 men, one way | 16 at five, 15 at one | 16 at four, 14 and 12 | 16 at the two that were run |

- **Ours gets more men through, and sooner.** The price: in a jam it presses middles closer than 45 cm for up to 27 s (N7 fails). Detour never does.
- **At a door, 8 against 8, all three jam** (N6 fails for all). Two bodies do not fit side by side there and nobody gives way. No library here solves that.
- Chance plays a part. With ours held to the same top speed it stays ahead in five of six runs; in the sixth it falls from 16 to 5 of 16. Other settings of recast (separation 0.5 and 5) did not help it in the corridor and once helped at a door.
- Steering costs 0.02 to 0.33 ms a tick (ours), 0.04 to 0.19 (recast), 0.34 to 0.85 (navcat), for 16 to 40 men.

Pictures: `corridor-13-bus-loop-0.png`, `door-14-office-hours-1.png`, both after 10 s.

### 2.7 In the real game, only the ways exchanged
| | Ours | Navmesh |
|---|---|---|
| 24 men come after a player, 30 s: missions 6, 10, 12, 14 | 22, 22, 16, 3 reach him | 21, 21, 16, 3 |
| Riders sent home in 4 `Out`, turns 0 to 3: ticks in a wall | 150, 13, 1, 0 | 0, 105, 0, 0 |
| the same: longest stand, s | 2.1, 2.1, 3.0, 17.3 | 3.0, 10.6, 2.0, 3.1 |
| Known bad places, ways of 60 that touch: stands (4), roof (6), low wall (10) | 28, 16, 12 | 0, 0, 4 |

- When they attack, the map is asked in about 8 of 100 steps; otherwise they walk straight at him. A better map cannot show there.
- Riders: better in some turns, worse in others, no cure. About half of their questions went back to our map, because the navmesh of a rider's width had no way.

**Men sent home**, 24 each, 25 s, along `Land.route`:

| | Mission 4 | 6, seed 1 | 6, seed 2 | 10 | 12 | 14 |
|---|---|---|---|---|---|---|
| Longest stand, s, ours / navmesh | 4.8 / 4.8 | 19.3 / 19.3 | 16.6 / 15.4 | 4.9 / 9.8 | 12.5 / 12.5 | 19.5 / 22.8 |
| Share of the time standing | .07 / .08 | .26 / .27 | .25 / .21 | .07 / .11 | .13 / .15 | .46 / .41 |

**The better map does not help them.** So I asked what is before a man while he stands (ours, seed 1; ticks):

| | 6 | 10 | 12 | 14 |
|---|---|---|---|---|
| Beside his way, something solid between him and it | 1,436 | } 368 | } 53 | **6,942** |
| On his way, something solid before him | 194 | | | 6 |
| He has no way at all | **2,376** | 0 | 685 | 0 |
| Another man before him | 265 | 128 | 124 | 1,063 |
| He has arrived and may stand | 133 | 774 | 1,495 | 282 |
| Anything else | 204 | 6 | 9 | 28 |

In 10 and 12 most of them have simply arrived. **In 6 and 14 they fail N4**, and with the navmesh the picture is the same (14: 6,631 ticks beside the way, 6: 2,995). They do not stand because the way is bad, they stand because they are not on it. What the code does, read and not measured one by one:
- `entrance.ts`: whoever leaves within 6 m of another gets that man's way, laid from *his* feet.
- `herd.ts`: each walks up to 1.8 m beside the way, without asking whether there is room, and a corner counts as passed as soon as he is level with it, also behind a wall.
- `entrance.ts`, `leaveTick`: only the first man of a group is watched for standing still. The others stand on.

I first took the untested lane for the whole reason. It is not: "solid towards the lane, free towards the way" is 14 of about 16,600 ticks with our map.

### 2.8 What ours costs today (N12, the budget)
About 1,500 soldiers near one player.

| Mission | Finding the way, ms a tick | The whole tick, middle |
|---|---|---|
| 4 `Out` | **8.8 to 14.1** | 34 to 53 |
| 6 `out` | 7.1 | 35 |
| 12 | 1.0 | 42 |

Two runs of mission 4 gave 14.1 and 8.8 ms (the second with 34 ms a tick). Most of it is one thing: `mapTick`, `Land.settle`, `passes`, `World.blocked`, `Course.overlap`, **5.6 to 9.6 ms a tick, the same with 457 soldiers.** The map is catching up with changes (250 steps a tick), and each step asks every moving piece of the course, one after the other. Whether new changes come in all the time or one long queue is worked off, I did not find out. Avoidance and fields cost 0.05 to 0.3 ms: nothing to be gained there. The whole tick is over 33.3 ms in all three missions; finding the way alone is not the reason in 6 and 12.

### 2.9 The needs, in one look
| | Ours | recast | navcat |
|---|---|---|---|
| N1 fits whoever goes | **no** | much better, not clean | as recast |
| N2 found, no edge | **no** | **no**, fewer missing ways | as recast (mission 6 only) |
| N3 short | yes | yes | yes |
| N4 nobody stands | **no** (6, 14) | **no** | not run in the game |
| N5 no jump | yes | yes | – |
| N6 meeting: bus / corridor / door | yes / one of six not / **no** | yes / three of six not / **no** | – / **no** / **no** |
| N7 apart | **no**, in jams | yes | yes |
| N8 a break | yes | known at once, but over a tick | as recast |
| N9 cars | own way round in `errands.ts`, not measured here | TileCache: yes, with traps | no TileCache |
| N10 floors | yes, a few missing | yes, a few missing | not judged |
| N11 bits, copy | the game's own tests | bits yes, **crowd cannot be copied** | yes |
| N12 1,500 men | budget | search dearer | search dearer |
| N13 loading | **no** in 1, 2, 4, 13 | **no** in 13 and 14, or when built while loading | the same method, sizes near it |
| N14 memory | yes | just over | not measured |

## 3. Proposal

**No library goes into the game now.** Judged apart:

| Part | | Reason |
|---|---|---|
| Map | **use part of it**: the idea that the body's width belongs into the map | The navmesh is clearly the better map (0 to 166 ways of 1,000 touch something, ours 368 to 697). But put into the game it changed nothing that can be seen, costs 22 to 141 ms a broken wall, and 0.24 to 1.9 MB a level for one width. Ours can take the main cause away itself: it tries its steps with 0.13 m instead of 0.29 |
| Search | **keep ours** | One field for 1,500 men in 1 to 2 ms, against 14 to 17 |
| Avoidance | **keep ours** | More men through, sooner, in corridors and past the bus; recast's crowd cannot be saved or copied. Neither solves a door |
| TileCache | **do not use** | Good for cars alone, not dependable for our walls, limits that fail without a word |
| recast as a judge | **worth it** | Offline, in a test only: it finds places where our map goes through things or knows no way, in every mission |
| yuka | **no** | It builds no navmesh |

Should a navmesh be wanted one day, then **navcat, not recast**: the same map, no WebAssembly, half the code, and its state copies to the bit. It builds 1.5 to 3 times slower.

**What would disappear of our code:** nothing now. Even with a navmesh `Field`, `herd.ts`, `horse.ts`, `entrance.ts` and the lanes would stay; only the laying of squares and the string in `land.ts` would go.

**Order**, each step alone with its count before and after, by the owner of finding the way:
1. **Those who follow a way** (`entrance.ts`, `herd.ts`): bring back whoever has something solid between him and his way, or lay him his own; watch every man, not only the first; find out why men in mission 6 have no way at all. This is what a player sees. Count: `games.ts home` in 6 `star` and 14 `forge`.
2. **The map in 4 `Out`:** 6 to 10 ms a tick. First see what fills the queue. Then ask only the pieces near a square.
3. **The width:** try steps and string with 0.29 m, 0.13 only where nothing else leads through (as the two widths here). Risk: narrow doors, so count "no way" too, and the time to build. Count: `maps.ts`.
4. **A door, two sides:** somebody has to give way. No library does it, it needs a rule of our own (one side waits while the other is in the door).
5. **Loading:** the map of 1, 2, 4 and 13 takes 2.7 to 8 s here. Ready-made or spread; ours is smaller than a navmesh, but its size over the net was not measured.

Line for the table in [REUSE](../REUSE.md): *Finding the way · tried in the game: recast-navigation 0.44, navcat 0.5 ([evidence](audit/reuse-navigation.md), 31 December) · proposal: keep ours, take the body's width into the map, recast only as a judge in tests.*

## 4. Not known
- Why a man gets beside his way: the three reasons in 2.7 are read in the code, not separated by a trial. Whether step 1 cures it is therefore open.
- The frightened of mission 10 themselves: they use the map in their own way (`content/missions/10-epiphany/crowd.ts`); only the map there was compared. `9aa6f4608` was not run.
- Dog, shield and siege engine: their widths were never tried. Moving floors and water with a navmesh neither. Our way round parked cars in `errands.ts` was not set against TileCache.
- Missions 1, 2, 3, 5, 7, 8, 11, 15, 16 were not compared; of 1, 2, 7 and 11 only the time to build ours.
- Avoidance: one run a place, one seed. The numbers show a direction, not a rate.
- Safari, Firefox and other processors for the same bits. A copy of recast's whole memory (67 MB) would be exact; not tried.
- Nobody has watched any of this as a film. There are three drawn pictures and counts, no recording, and no whole game was played with the navmesh.

## 5. For whoever goes on
Commands stand at the head of each file in [tools/reuse/navigation](../../tools/reuse/navigation); the packages are expected in `/tmp/reuse-d/pkg` (`npm i --ignore-scripts @recast-navigation/core@0.44.0 @recast-navigation/generators@0.44.0 navcat@0.5.0` in an empty folder). `tsconfig.json` does not cover `tools/`: these files were checked with a configuration of their own. No test of the game was run, because nothing of the game was changed.
