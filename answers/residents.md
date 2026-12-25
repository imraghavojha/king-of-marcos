# residents: 02c17248 of cloud/residents, missions 01 to 16, one player, seeds 1 to 3

Pack as in "tonight" (city index 6c0f61d8). The command of the order, one mission after the other. All 16 ran with exit code 0, none left out.

| mission | people who show nothing | soldiers | all | wall | jumps | soldiers | near | held | people | leaves / hidden | chairFrights | bar |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 01 | 3% of 95 | 2% of 122 | 3% of 217 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | inside |
| 02 | 21% of 56 | 8% of 250 | 10% of 306 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | PEOPLE over 15 % |
| 03 | 2% of 49 | 26% of 211 | 22% of 260 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | inside |
| 04 | 0% of 11 | 14% of 203 | 14% of 214 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | inside |
| 05 | 0% of 4 | 0% of 1 | 0% of 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | inside |
| 06 | 0% of 106 | 9% of 106 | 5% of 212 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | inside |
| 07 | 0% of 7 | 4% of 119 | 4% of 126 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 2 | chair |
| 08 | 8% of 132 | 17% of 181 | 13% of 313 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | inside |
| 09 | 0% of 28 | 9% of 270 | 8% of 298 | 0 | 0 | 0 | 0 | 0 | 0 | 1 / 1 | 0 | inside |
| 10 | 0% of 62 | 4% of 81 | 2% of 143 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | inside |
| 11 | nobody | 3% of 146 | 3% of 146 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | inside |
| 12 | 0% of 21 | 12% of 41 | 8% of 62 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | inside |
| 13 | 1% of 245 | 9% of 140 | 4% of 385 | 0 | 0 | 0 | 0 | 0 | 5 | 6 / 6 | 0 | inside |
| 14 | 7% of 15 | 6% of 231 | 6% of 246 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | inside |
| 15 | nobody | 11% of 57 | 11% of 57 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | inside |
| 16 | 0% of 298 | 8% of 422 | 5% of 720 | 0 | 0 | 0 | 0 | 0 | 0 | 11 / 11 | 0 | inside | 

## Outside a bar
- **02: people 21 % of 56** (bar below 15 %). The other 15 missions are below it. The lab's lines for 02 that name who did nothing (they do not say which of them are `people`):
  - 8:22, seed 1, act stall: 14 of 15 do nothing at an explosion (neighbour walt, pose work, 11 m away, among them)
  - 8:39, seed 3, act stall: 7 of 7 at a death (neighbours pushes0, 1, 2; nearest 9 m, work)
  - 8:59, seed 3, act out: 6 of 15 at a death (3 manAtArms and a sergeant; nearest 3 m)
  - 7:45, seed 1, act gate: 4 of 7 at a death (levy; nearest 8 m, walk)
- **07: chairFrights 2** (send its lines): person:angler on hisChair, fall 7.8 m away, force 0.62, duck, at t 317 and t 340.
- Every other PROBE bar holds: wall, jumps, soldiers, near and held are 0 everywhere; people is 5 in 13 only (known), with one line: ballroom7 walks through ballroom6 at t 301.6; hidden equals leaves everywhere (09: 1, 13: 6, 16: 11).

## What the counts do not cover
- Small samples: 05 has 4 `people` in such a moment, 07 has 7, 04 has 11; 11 and 15 have none ("nobody"), so their 0 says nothing. In 02, 21 % of 56 is about 12 persons.
- The command plays at most 12 minutes a game (its default). In 04, 07 and 10 all three games were stopped there (36 minutes together). 07's last act "after" was never reached. "All acts" is therefore not fully covered there.
- 09's act "out" was not played: it is the other ending, for a broken pact or a player who strays.
- The `back` and `over2` / `worst` (ms) values of PROBE have no bar; they are in the lines below. The machine ran nothing else.

## PROBE lines
Whole output of probe-sum for 3, 6, 8, 9, 10, 13 and 14; for the others the PROBE line and the ! and chair lines.

### 01
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 3% of 217 (soldiers 2% of 122, people 3% of 95; 1 of them faced it already). Holding on purpose: 1 of 74. Head and eyes only, on purpose: 23 more
PROBE 3 processes {"frames":14388,"worst":8.2,"over2":46,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":12,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":3,"chairNews":0,"chairFrights":0,"mean":0.0671}
```
### 02
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 10% of 306 (soldiers 8% of 250, people 21% of 56; 7 of them faced it already). Holding on purpose: 0 of 2
PROBE 3 processes {"frames":20119,"worst":8.9,"over2":59,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":19,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0507}
```
### 03
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 22% of 260 (soldiers 26% of 211, people 2% of 49; 19 of them faced it already). Holding on purpose: 211 of 289
PROBE 3 processes {"frames":19293,"worst":13.4,"over2":46,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":21,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0467}
```
### 04
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 14% of 214 (soldiers 14% of 203, people 0% of 11; 15 of them faced it already). Holding on purpose: 3 of 8
PROBE 3 processes {"frames":21042,"worst":16.2,"over2":68,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":9,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0654}
```
### 05
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 0% of 5 (soldiers 0% of 1, people 0% of 4; 0 of them faced it already). Holding on purpose: 82 of 100
PROBE 3 processes {"frames":19261,"worst":9.8,"over2":6,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":0,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0206}
```
### 06
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 5% of 212 (soldiers 9% of 106, people 0% of 106; 10 of them faced it already). Holding on purpose: 6 of 20
PROBE 3 processes {"frames":18655,"worst":8.6,"over2":33,"pulls":1,"leaves":0,"hidden":0,"back":0,"called":0,"asked":25,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0415}
```
### 07
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 4% of 126 (soldiers 4% of 119, people 0% of 7; 5 of them faced it already). Holding on purpose: 1732 of 3867
PROBE 3 processes {"frames":21228,"worst":14.3,"over2":48,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":2,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":3,"chairNews":6,"chairFrights":2,"mean":0.0377}
  chair person:angler on hisChair: fall 7.8 m, force 0.62, duck, nerve -, t 317
  chair person:angler on hisChair: fall 7.8 m, force 0.62, duck, nerve -, t 340
```
### 08
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 13% of 313 (soldiers 17% of 181, people 8% of 132; 15 of them faced it already). Holding on purpose: 1071 of 1234. Head and eyes only, on purpose: 2 more
PROBE 3 processes {"frames":15187,"worst":8.3,"over2":25,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":45,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0481}
```
### 09
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 8% of 298 (soldiers 9% of 270, people 0% of 28; 17 of them faced it already). Holding on purpose: 17 of 37. Head and eyes only, on purpose: 1 more
PROBE 3 processes {"frames":18945,"worst":9.8,"over2":42,"pulls":0,"leaves":1,"hidden":1,"back":1,"called":0,"asked":20,"steps":219,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.045}
  way guard 3.1 m, 146.6 -3.7 62.4 -> 147.2 -3.7 65.4, t 176
```
### 10
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 2% of 143 (soldiers 4% of 81, people 0% of 62; 1 of them faced it already). Holding on purpose: 98 of 412
PROBE 3 processes {"frames":21264,"worst":11.2,"over2":52,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":57,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0609}
```
### 11
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 3% of 146 (soldiers 3% of 146, people nobody; 2 of them faced it already). Holding on purpose: 4 of 24
PROBE 3 processes {"frames":17533,"worst":5.5,"over2":8,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":0,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0153}
```
### 12
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 8% of 62 (soldiers 12% of 41, people 0% of 21; 4 of them faced it already). Holding on purpose: 48 of 104
PROBE 3 processes {"frames":15786,"worst":13.9,"over2":25,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":13,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0357}
```
### 13
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 4% of 385 (soldiers 9% of 140, people 1% of 245; 7 of them faced it already). Holding on purpose: 13 of 24
PROBE 3 processes {"frames":16434,"worst":9.1,"over2":77,"pulls":2,"leaves":6,"hidden":6,"back":6,"called":0,"asked":129,"steps":5480,"wall":0,"people":5,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0918}
  way deck1 5.9 m, -569.6 13.9 -33.9 -> -572 13.9 -39.3, t 239
  way deck3 6.3 m, -568.2 13.9 -32.7 -> -567 13.8 -38.7, t 258
  way deck1 10.1 m, -569.7 13.9 -34 -> -560.7 13.5 -38.2, t 218
  ! through ballroom6 by ballroom7 t 301.6 home true
  way ballroom7 18.5 m, -580.2 13.7 -38.3 -> -595.2 14 -29.9, t 203
  way ballroom8 3.0 m, -578.7 13.8 -37.4 -> -576.9 13.9 -39.8, t 204
  way deck3 3.5 m, -567.8 13.9 -32.2 -> -564.8 13.8 -30.4, t 295
```
### 14
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 6% of 246 (soldiers 6% of 231, people 7% of 15; 10 of them faced it already). Holding on purpose: 10 of 23
PROBE 3 processes {"frames":18333,"worst":8.5,"over2":31,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":20,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":6,"chairNews":0,"chairFrights":0,"mean":0.0334}
```
### 15
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 11% of 57 (soldiers 11% of 57, people nobody; 2 of them faced it already). Holding on purpose: 1 of 19
PROBE 3 processes {"frames":14716,"worst":8.5,"over2":16,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":0,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0252}
```
### 16
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 5% of 720 (soldiers 8% of 422, people 0% of 298; 12 of them faced it already). Holding on purpose: 381 of 703
PROBE 3 processes {"frames":17783,"worst":12.5,"over2":120,"pulls":4,"leaves":11,"hidden":11,"back":5,"called":0,"asked":308,"steps":2797,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.1173}
```
