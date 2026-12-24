# The lab on cloud/next, whole missions

Commit 4d65fd8e. `npm run lab -- <mission> --seeds 2`, then `npm run lab -- moments <mission> --draw` (no graphics chip here), then `npm run lab -- curve <mission> --crews 1,4 --seeds 2` for the downs. 4 of 16 missions.

## New red

Checked against 2e34ca2f. Where the cause was open I also crossed the two: the new game with the old lab, and the old game with the new lab. "Stranger lost" (somebody who knows nothing and never looks at the marker) is listed in the table, but not compared with the old build.

- `tools/lab` whole missions, **02, "cannot finish" in `line`** (wanderer 2 of 2): "nothing new for 4 minutes". **The TEST is wrong, the marker in the game sets it off.** He walks to and fro at (2655, -26, -516) for minutes. The marker of `lanes` (content/missions/02-toll-road/index.ts:133) jumps between 23 m and 64 m when he crosses the line at 122 m, 383 times in a minute. From 60 m the lab's player wants to go back to the car (tools/lab/players.ts:469), closer he walks. Nothing blocks the way. `lanes` has not changed since 2e34ca2f, there he happened to finish. A marker that holds for a few metres, as `inBay` does now, would end it.
- `tools/lab` curve, **02, helped on in `fare`** (all 3 games; none on 2e34ca2f, which has no `fare`): **the TEST is wrong.** The new act takes 115 to 134 s for everybody, and the curve helps whoever has not come nearer for 120 s. The time and downs of mission 2 count all the same.
- `tools/lab` moments, **03, "roof" missed** by plays along (49 % of 2.3 s) and stays behind (32 %): **the TEST is wrong.** The old game with the new lab misses it as well (49 %, 46 %), the new game with the old lab does not. Traced for plays along: the game brings him to the free spot and turns him exactly to the roof (yaw -0.04, needed -0.04). Within half a second the lab's player turns away by himself (to -1.5, later -2.0). Somebody who leaves the mouse alone sees it. It is close, though: the step lasts 2.3 s.
- `tools/lab` whole missions, **06, "soldiers stacked" in `board`** (all 22 games that count): "two men in one place for 3 s". **The GAME is wrong, a small thing.** 2 or 3 pairs run into each other as they flee, and are stopped like that when the big moment begins, 10 to 19 m from the player. They stand inside each other for 3 to 5 s, until the men scatter and `apart` (src/sim/scatter.ts) moves them. Not on 2e34ca2f (2 games). Not a matter of the pack.

## Pack

Nothing so far that is red only because a built file is missing.

| Mission | Finished of all | Standstills, act | Crashes and falls out of the world, act | Big moment seen | Downs per ten minutes alone | With four |
|---|---|---|---|---|---|---|
| 02-toll-road | 23 of 25, 1 still getting on | stranger lost `gate` 2x<br>stranger lost `ines` 1x<br>cannot finish `line` 1x | none | **7 of 7** | 0.00 * | 0.00 * |
| 03-dine-in | 25 of 25 | stranger lost `among` 2x | none | **5 of 7** | 0.00 | 0.00 |
| 06-home-court | 23 of 25, 2 still getting on | stranger lost `pens` 2x<br>stranger lost `out` 2x<br>stranger lost `missing` 2x<br>stranger lost `ready` 2x | none | **7 of 7** | 0.00 | 0.26 |
| 09-top-down | 25 of 25 | none | none | **6 of 7** | 0.00 | 0.00 |

Finished: to the end, or two acts further after the misbehaviour. Downs are per player; * somebody was helped on, or it did not end. The place is x, y, z in metres.

## Where and what

### 02-toll-road
- **stranger lost**, act `gate`, at (2620, -26, -498), 2x, first 20:30 stranger 1: 81 s without getting nearer, still 114 m to go. Followed light "oncrookBcandle" 12x, light "gateFireA" 11x, light "ondeskcandle" 11x. At the goal there is light "fire" and light "gateFireB", but it did not draw him
- **stranger lost**, act `ines`, at (2432, -30, -413), 1x, first 5:40 stranger 2: 81 s without getting nearer, still 136 m to go. Followed gaze "held" 8x, light "dining" 7x, light "washLight" 7x. At the goal there is light "queueLamp3candle", but it did not draw him
- **cannot finish**, act `line`, at (2659, -26, -514), 1x, first 17:28 wanderer 2: left at "line", nothing new for 4 minutes in "line"
- Goes down, alone (2 games), 10.9 min: nobody goes down (helped on at 6:24, 6:45)
- Goes down, with four (1 game), 11.7 min: nobody goes down (helped on at 7:43)

### 03-dine-in
- **stranger lost**, act `among`, at (2689, -32, -373), 2x, first 2:15 stranger 1: 81 s without getting nearer, still 55 m to go. Followed light "camp" 5x, light "cartLampfire", light "stove". At the goal there is light "neonPole", but it did not draw him
- **big moment MISSED** by whoever plays along: plays along: "roof" in sight for 49% of the 2.3 s, more than half is needed
- **big moment MISSED** by whoever stays behind: stays behind: "roof" in sight for 32% of the 2.3 s, more than half is needed
- Goes down, alone (2 games), 11.1 min: nobody goes down
- Goes down, with four (1 game), 10.2 min: nobody goes down

### 06-home-court
- **stranger lost**, act `pens`, at (543, -38, 97), 2x, first 4:50 stranger 1: 81 s without getting nearer, still 66 m to go. Followed light "fire" 24x, light "fireLight" 16x, light "shaft" 11x. At the goal there is light "shaft" and light "cell/SW-lamp", but it did not draw him
- **stranger lost**, act `out`, at (602, -36, 134), 2x, first 8:45 stranger 1: 81 s without getting nearer, still 19 m to go. Followed light "shaft" 9x, light "tunnelLight" 7x, light "candles" 4x. At the goal there is no light, nobody looks there and no voice comes from there
- **stranger lost**, act `missing`, at (597, -36, 77), 2x, first 11:10 stranger 1: 81 s without getting nearer, still 71 m to go. Followed light "shaft" 6x, light "tunnelLight" 5x, light "lockerLight" 5x. At the goal there is light "lockerLight", but it did not draw him
- **stranger lost**, act `ready`, at (719, -37, 69), 2x, first 16:30 stranger 1: 81 s without getting nearer, still 132 m to go. Followed light "shaft" 35x, light "courtTable" 9x, light "boardGlow" 7x. At the goal there is light "shaft", but it did not draw him
- Goes down, alone (2 games), 10.3 min: nobody goes down
- Goes down, with four (1 game), 9.7 min: `star` 1
- Other rules: soldiers stacked in `board` 22x

### 09-top-down
- **big moment may miss** by whoever runs back: runs back: "slides" in sight for 42% of the 5.9 s, more than half is needed
- Goes down, alone (2 games), 10.6 min: nobody goes down
- Goes down, with four (1 game), 9.4 min: nobody goes down
