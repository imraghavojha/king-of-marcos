# Small things: where they stand

Counted from `f.put` and `f.lamp` in src/client/stage/missions, common.ts and the supplies of content/missions, at 87bef5a39. "Missions" is the number of missions that use the name at all; how many of these places come within 4 m of a player was not measured.

| Thing | Missions | Where |
|---|---|---|
| **ammo** | 16 | every supply of cartridges (116 places in the missions), 09, 14 |
| **aid** | 16 | every supply that heals (113 places), 01, 04, 09, 11 |
| **lamp** | 16 | all |
| flame | 15 | the light in the lamps and on the candles: no model but a picture that turns to the lens (`flame` in src/client/stage/sprites.ts, on Low in src/client/lean/things.ts) |
| **bag** | 11 | 01 03 04 06 09 10 11 12 13 14 16 |
| **bucket** | 10 | 01 03 04 06 07 08 09 11 14 15 |
| **chair** | 10 | 01 03 04 05 07 09 10 13 14 16 |
| **post** | 10 | stakes, signs, candles (size 0.12 to 1.84) |
| **rope** | 10 | hung end to end as long lines in 03, 06, 09, 12: a whipping and a tuft every 1.95 m. The drawing had coils over a ring there, and that read as a noose |
| **crate** | 9 | 01 03 04 06 09 10 12 14 16 |
| **ledger** | 9 | 02 03 05 06 09 10 12 14 16 |
| door | 8 | 01 04 05 07 09 10 12 14 |
| **tools** | 6 and the 2 repair kits | 01 02 03 09 10 11 13 14 |
| **paper** | 7 | 03 06 08 10 12 13 14 |
| **parcel**, **quill** | 6 | |
| chain, cooler, led | 6 | |
| pin | 5 | |
| **cover** (the ledger, shut) | 4 | on one shelf with the ledger in 12 |
| rail, cart, breaker | 4 | |
| **rock**, **rockBroken** | 3 | 01 04 09; the broken one only 04, where the crowd throws them |
| **candle**, **cup**, **bread** | 8, 5, 4 | 01 04 09 11 12 14 15 16; 01 04 08 09 14; 01 03 04 13 16 |
| **rockets** | 2 supplies, 3 scenes | 04 09 16, right before the lens in 16's first quiet minutes |
| bell, band, case | 3 | |
| control, meal, lever, can, bottle, lid | 2 | |
| wheel, fuse, bronze, plunger | 1 | |

**Bold** are those that have a model now. Left out although often used: door (large plain surfaces, the next one to do).

## Who uses them

All are put down by the stage and nothing else holds on to a part of them. Kept is therefore the origin, the size, the front and:

- `ammo`, `aid`, `tools`, `rockets`: supplies in common.ts, on the ground, picked up whole.
- `lamp`: `Frame.lamp` puts `flame` 0.18 above its foot and a light there; the wick ends at 0.155.
- `ledger`: turns about its left edge, x = 0. `wheelchair` and `case` are separate drawings and unchanged.
- `crate`: a seat and a table, flat on top at 0.48.
- `rockets`: thrown to the players in 04 as a whole. The firework that is fired is a weapon and not this.

## Pictures, please

Missions, act and what to look at (the camera stands wherever the player stands, 1.5 to 3 m away; places in the files named):

| # | Mission, act | Camera (x y z) | Looks at (x y z) | What |
|---|---|---|---|---|
| 1 | 16, act `wall`, second 10 | -340.6 -2.4 48.4 | -342.4 -3.3 47.0 | rockets, the picture that started this |
| 2 | 16, after `rack` is used, supplies lie there | -320.4 -5.2 44.6 | -322.2 -6.3 43.1 | ammo and aid beside each other |
| 3 | 16, act `wall` | -338.0 -2.8 42.2 | -339.4 -3.5 41.0 | lamp, burning, at night |
| 4 | 16, the walk at the end (life/chess) | -243.8 -8.3 90.0 | -246.0 -9.3 88.0 | crate as table and as stools |
| 5 | 16, the walk at the end (life/lesson) | -145.6 -7.6 -31.0 | -147.6 -8.8 -29.0 | nine school bags, chairs |
| 6 | 16, the walk at the end (life/receipts) | -20.4 1.5 -9.4 | -20.4 0.8 -7.4 | ledger |
| 7 | 01, before the alarm, upstairs | 3536.2 -30.6 -268.0 | 3535.0 -31.6 -269.0 | bag |
| 8 | 01, before the alarm, upstairs | 3538.8 -24.0 -272.2 | 3537.4 -25.0 -273.4 | chair |
| 9 | 01, the burnt woman (life) | 3449.4 -30.3 -342.2 | 3447.7 -31.2 -343.4 | bucket |
| 10 | 02, act `line`, from the first second | 2376.4 -26.6 -364.0 | 2374.6 -27.9 -365.6 | aid in the rain: wet cloth |

For tools: any `repair` supply in 02, 11 or 13. The same ten once more on Low (`&tier=low`), and number 1 without the folder assets/built/things: today's drawing, no error.

The positions are worked out from the missions' coordinates and not looked through; walls and slopes may be in the way by half a metre.
