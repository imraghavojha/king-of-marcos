**Every bar holds in all six missions (1, 2, 7, 13, 14, 16); for chairs in 07 that is because the gauge changed, not because the angler stopped reacting.**

# residents-2: 9a49b30c of cloud/residents, one player, seeds 1 to 3

The same command as in "residents", one mission after the other, all exit code 0, none left out. Pack as before (city index 6c0f61d8).
In brackets: last time, on 02c17248.

| mission | people who show nothing (<15 %) | soldiers (no bar) | wall | jumps | soldiers | near | held | people | chairFrights | leaves / hidden | mean ms (<0.1) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 01 | 4% of 134 (3% of 95) | 3% of 152 (2% of 122) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 / 0 (0 / 0) | 0.041 (0.067) |
| 02 | 0% of 56 (21% of 56) | 8% of 250 (8% of 250) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 / 0 (0 / 0) | 0.035 (0.051) |
| 07 | 0% of 6 (0% of 7) | 5% of 124 (4% of 119) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (2) | 0 / 0 (0 / 0) | 0.023 (0.038) |
| 13 | 1% of 251 (1% of 245) | 9% of 166 (9% of 140) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (5) | 0 (0) | 4 / 4 (6 / 6) | 0.075 (0.092) |
| 14 | 8% of 12 (7% of 15) | 4% of 203 (6% of 231) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 / 0 (0 / 0) | 0.025 (0.033) |
| 16 | 0% of 269 (0% of 298) | 14% of 463 (8% of 422) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 3 / 3 (11 / 11) | 0.080 (0.117) |

## To know when reading it
- **07 chairFrights 2 -> 0:** probe.mjs of this commit no longer counts a fright of somebody whose nerve is "eyes". The angler still has them: three lines below (two "duck" from the fall, one "hold" from a death 12.4 m away). All three are "nerve eyes".
- Small samples: 07 has 6 `people` in such a moment, 14 has 12 (8 % is about one person).
- As last time the command stops a game at 12 minutes, so "all acts" is not fully covered; in 07 all three games were stopped there last time.
- The games are not the same as last time (other pictures and counts in 01, 13, 14, 16), so differences of a few points are not only the change.

## The lines
### 01
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 3% of 286 (soldiers 3% of 152, people 4% of 134; 4 of them faced it already). Holding on purpose: 0 of 75. Head and eyes only, on purpose: 40 more
PROBE 3 processes {"frames":17641,"worst":12.5,"over2":23,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":21,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":3,"chairNews":0,"chairFrights":0,"mean":0.0407}
```
### 02
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 7% of 306 (soldiers 8% of 250, people 0% of 56; 3 of them faced it already). Holding on purpose: 0 of 2
PROBE 3 processes {"frames":20119,"worst":8.3,"over2":40,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":19,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0345}
```
### 07
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 5% of 130 (soldiers 5% of 124, people 0% of 6; 6 of them faced it already). Holding on purpose: 1732 of 3868. Head and eyes only, on purpose: 2 more
PROBE 3 processes {"frames":21228,"worst":6.6,"over2":13,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":2,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":3,"chairNews":7,"chairFrights":0,"mean":0.023}
  chair person:angler on hisChair: fall 7.8 m, force 0.62, duck, nerve eyes, t 340
  chair person:angler on hisChair: fall 7.8 m, force 0.62, duck, nerve eyes, t 317
  chair person:angler on hisChair: death 12.4 m, force 0.16, hold, nerve eyes, t 500
```
### 13
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 4% of 417 (soldiers 9% of 166, people 1% of 251; 11 of them faced it already). Holding on purpose: 10 of 20
PROBE 3 processes {"frames":16141,"worst":13,"over2":75,"pulls":1,"leaves":4,"hidden":4,"back":4,"called":0,"asked":111,"steps":3645,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0754}
```
### 14
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 4% of 215 (soldiers 4% of 203, people 8% of 12; 5 of them faced it already). Holding on purpose: 10 of 19
PROBE 3 processes {"frames":21124,"worst":9.2,"over2":36,"pulls":0,"leaves":0,"hidden":0,"back":0,"called":0,"asked":19,"steps":0,"wall":0,"people":0,"soldiers":0,"near":0,"stops":0,"longest":0,"held":0,"jumps":0,"onChairs":6,"chairNews":0,"chairFrights":0,"mean":0.0249}
```
### 16
```
within 12 m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in 2 s: 9% of 732 (soldiers 14% of 463, people 0% of 269; 26 of them faced it already). Holding on purpose: 235 of 486. Head and eyes only, on purpose: 34 more
PROBE 3 processes {"frames":20260,"worst":12,"over2":98,"pulls":0,"leaves":3,"hidden":3,"back":3,"called":0,"asked":191,"steps":1173,"wall":0,"people":0,"soldiers":0,"near":0,"stops":1,"longest":0.7,"held":0,"jumps":0,"onChairs":0,"chairNews":0,"chairFrights":0,"mean":0.0802}
```
