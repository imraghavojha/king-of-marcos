# garage-13

Pack: cloud-inputs-1224-1715 (core, meshes), arba cloud-inputs-1224-1145; city index 6c0f61d8. Same for both commits. 4 processors, lab lanes 3, one count at a time.

## Order 1, table (65fd6b6b)

### 65fd6b6b alone

| act | | seed 1 | seed 2 | seed 3 | seed 4 | seed 5 | seed 6 | seed 7 | seed 8 | longest quiet |
|---|---|---|---|---|---|---|---|---|---|---|
| rain | seconds | 45 | 51 | 58 | 43 | 118 | 56 | 57 | 41 | 6 s, seed 1 at 0:06 |
| | downs | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | |
| | quiet s | 6 | 6 | 6 | 6 | 6 | 6 | 6 | 6 | |
| queue | seconds | 227 | 208 | 218 | 191 | 210 | 184 | 197 | 218 | 9 s, seed 5 at 4:27 |
| | downs | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | |
| | quiet s | 1 | 4 | 5 | 2 | 9 | 3 | 2 | 5 | |
| tower | seconds | 117 | 182 | 142 | 169 | 136 | 135 | 155 | 108 | 20 s, seed 7 at 4:51 |
| | downs | 0 | 2 | 0 | 0 | 0 | 1 | 0 | 0 | |
| | quiet s | 16 | 12 | 15 | 19 | 6 | 15 | 20 | 19 | |
| out | seconds | 200 | 105 | 217 | 103 | 120 | 207 | 98 | 242 | 103 s, seed 6 at 7:58 |
| | downs | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | |
| | quiet s | 38 | 18 | 19 | 21 | 10 | 103 | 14 | 18 | |
| put at goal | | out 9:18 | - | out 10:10 | - | - | out 8:41, counted 9:41 | - | out 9:09, counted 10:09 | |

### 65fd6b6b four players

| act | | seed 1 | seed 2 | seed 3 | seed 4 | longest quiet |
|---|---|---|---|---|---|---|
| rain | seconds | 42 | 55 | 45 | 49 | 6 s, seed 1 at 0:00 |
| | downs | 0 | 0 | 0 | 0 | |
| | quiet s | 6 | 6 | 6 | 6 | |
| queue | seconds | 191 | 199 | 227 | 240 | 14 s, seed 4 at 3:25 |
| | downs | 0 | 1 | 1 | 2 | |
| | quiet s | 1 | 0 | 5 | 14 | |
| tower | seconds | 134 | 126 | 152 | 152 | 14 s, seed 2 at 4:51 |
| | downs | 0 | 2 | 2 | 0 | |
| | quiet s | 3 | 14 | 0 | 9 | |
| out | seconds | 219 | 99 | 203 | 94 | 12 s, seed 4 at 7:24 |
| | downs | 1 | 0 | 2 | 0 | |
| | quiet s | 5 | 10 | 6 | 12 | |
| put at goal | | out 8:46, counted 9:46 | - | out 9:24 | - | |

## Order 2, table (b238868b, the hurt man, against 65fd6b6b)

`across` is the step of that name inside the act `tower`. It is measured by replaying the lab games with my own script (own-steps.ts.txt); every replay ends at the same second as the lab game.

| `across`, alone | seed 1 | seed 2 | seed 3 | seed 4 | seed 5 | seed 6 | seed 7 | seed 8 | sum | mean |
|---|---|---|---|---|---|---|---|---|---|---|
| 65fd6b6b seconds | 17 | 82 | 35 | 24 | 19 | 33 | 29 | 19 | 258 | 32.2 |
| 65fd6b6b downs | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0.2 |
| 65fd6b6b `across` begins at | 5:44 | 5:35 | 5:58 | 5:51 | 7:02 | 5:23 | 5:58 | 5:24 | | |
| 65fd6b6b whole `tower`, seconds | 117 | 182 | 142 | 169 | 136 | 135 | 155 | 108 | | 143 |
| 65fd6b6b whole `tower`, downs | 0 | 2 | 0 | 0 | 0 | 1 | 0 | 0 | 3 | |
| b238868b seconds | 12 | 18 | 23 | 29 | 16 | 16 | 32 | 15 | 162 | 20.2 |
| b238868b downs | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0 |
| b238868b `across` begins at | 5:45 | 5:30 | 5:58 | 6:52 | 7:02 | 5:24 | 5:58 | 5:26 | | |
| b238868b whole `tower`, seconds | 113 | 110 | 126 | 229 | 149 | 128 | 158 | 105 | | 140 |
| b238868b whole `tower`, downs | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 1 | |

## Order 3, table (b238868b, the stranger, 3 seeds)

The lab prints only the first place a stranger is lost. All places come from replaying the six games with own-lost.ts.txt; act times agree with the lab to the second. Coordinates are x, height, z; time is the game clock. Mission 13 levels (places.ts): level 1 is 5.12, level 2 9.56, level 3 14.27, the loop 13 to 14. For mission 14 I found no storey numbers, so only the height is given.

| mission, act | bar | alone | seed 1 | seed 2 | seed 3 |
|---|---|---|---|---|---|
| 13 rain | 3 of 3 | 3 of 3 | alone 1:34 | alone 2:48 | alone 1:28 |
| 13 queue | - | 3 of 3 | alone 3:40 | alone 4:11 | alone 3:43 |
| 13 tower | say where lost | 0 of 3 | lost 10:10 at (-506.1, 5.1, -38.9), act took 7:21 | lost 14:35 at (-581.7, 13.7, -64.2), act took 10:12 | lost 9:20 at (-579.2, 13.7, -62.6), act took 6:28 |
| 13 out | - | 0 of 3 | not alone, act took 12:25 | not alone, act took 7:50 | not alone, act took 13:21 |
| 14 site | say where lost | 0 of 3 | lost 9:25 at (-808.9, 3, 278.9), act took 10:37 | lost 10:30 at (-789.1, 3, 259.6), act took 11:32 | lost 5:55 at (-797.8, 3, 299.9), act took 7:15 |
| 14 forge | - | 3 of 3 | alone 0:52 | alone 1:03 | alone 1:50 |
| 14 store | 3 of 3 | 1 of 3 | alone 3:58 | lost 16:50 at (-717.7, 9.1, 163.9), act took 12:24 | lost 13:40 at (-657.8, 6.5, 154), act took 5:04 |
| 14 gun | 3 of 3 | 1 of 3 | lost 19:30 at (-695.6, 7.1, 181.7), act took 5:27 | not reached | alone 2:45 |
| 14 learned | - | 2 of 3 | alone 2:55 | not reached | alone 3:07 |
