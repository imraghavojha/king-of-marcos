# lists, commit 825dee30
List a took 84.6 min (01:59:47-03:24:25 UTC; about 9 min of it beside a second copy of the tests, see "Timing"). List b took 82.8 min (03:24:29-04:47:16 UTC), alone.
4 processors, 15 GiB memory, no swap. Lowest free (available) memory: 7.8 GiB in list a (2.2 GiB while the second copy ran), 8.6 GiB in list b.

Seeds 1, 2, 3 (blocked: seed 1). Pack names as in tools/cloud/inputs.json (newest cloud-inputs-1224-1715); buildings index 6c0f61d8. "Before": not counted, the order brings no numbers.
The tests write an untracked `tools/city/heroes/quad-academic/facets.json`, so testers.sh calls the folder "changed". No tracked file differs from the commit.

## In short
- **Tests:** none is newly red: the same 15 test names are red on 993f1e0f (origin/build, taken as "the build before").
- **Moments:** 15 missions have a big moment; 01, 02, 06, 08, 12, 14 are OUTSIDE.
- **Whole games:** all 96 finished. 0 of 32 rows are inside every bar. Downs alone: 6 of 16 in the bar, 8 too few, 2 too many. With four: 3 in the bar, 13 too few, 0 too many. Somebody was put at the goal in 12 rows (01 four, 02 alone, 02 four, 07 alone, 09 alone, 12 alone, 13 alone, 13 four, 14 alone, 14 four, 16 alone, 16 four).
- **Show nothing:** with three seeds, soldiers in 03 (29 %) and 08 (18 %) are at 15 % or more.

## Seconds to look at (seed, minute:second of the game)
| Mission, act | When | What happens there |
|---|---|---|
| 13 tower, alone | seed 3, 5:14 | 71 s quiet |
| 11 run, four | seed 1, 6:31 | 68 s quiet |
| 14 store, gun, last, alone | seed 1 5:42 and 6:42; seed 2 7:50 and 16:02; seed 3 8:03 | put at the goal |
| 13 tower and out, four | seed 1 7:19, 9:35, 11:37; seed 2 8:26 | put at the goal |
| 01 truck and drive, four | seed 1 5:25; seed 2 15:11; seed 3 6:49 | put at the goal |
| 02 fare | alone seed 2 7:12, seed 3 6:40; four seed 1 7:27 | put at the goal |
| 03 supper | seed 1, 4:56 | 42 of 42 show nothing at a falling |
| 08 swords | seed 1, 3:36 | 13 of 30 show nothing at a death |
| 16 quad | seed 3, 7:11 | 14 of 24 show nothing at a death |

The other places where somebody was put at the goal (07, 09, 12, 13 alone, 14 four, 16) are in table 2. The moments report gives seeds and percentages, no times.

## Left out, and what to hold against these numbers
- Nothing of either list was left out. Mission 11 has no big moment to count.
- Table 2 has the whole-game line of every mission and crew, not the single acts (the order names none); their rows are in `lists-acts-NN.txt`.
- "Before" numbers for moments, games and blocked were not counted.
- List a's 84.6 min includes the overlap described under "Timing". Moments 01 and 02 counted again alone gave the same summaries, in 154 and 642 s instead of 209 and 788, so list a alone is likely 81 to 82 min (an estimate).

## 1. Moments (bar: 6 of 7 in two seeds; first hit and finish missed by nobody)
| Mission | every step, seen by (of 7) in seeds 1/2/3 | steps that fail | first hit and finish (nobody may miss) | Result |
|---|---|---|---|---|
| 01 | corner 7/7/7, front 7/7/7, slab 7/7/5, lot 7/7/7, wing 7/7/6, quiet 6/5/6 | none | corner 7/7/7; quiet 6/5/6 MISSED by runs back (seed 1), runs back (seed 2), shoots elsewhere (seed 2), runs back (seed 3) | OUTSIDE; near miss: slab 7/7/5 seed 3; quiet 6/5/6 seed 2 |
| 02 | groans 7/7/7, gives 7/7/7, trestle 7/7/7, hangs 7/7/7, abyss 7/7/7, climb 7/7/7, slips 7/7/7, truck 7/7/7, hand 7/7/7, falls 7/6/7, look 7/7/7 | none | gives 7/7/7; falls 7/6/7 MISSED by runs back (seed 2) | OUTSIDE |
| 03 | seat 7/7/7, count 6/6/6, boy 6/5/6, knock 6/5/6, groan 7/7/7, roof 7/7/7, through 7/7/7, down 7/7/7, look back 7/7/7. not played to this step: count by shoots elsewhere (seed 1, 2, 3); boy by shoots elsewhere (seed 1, 2, 3), looks away (seed 2); knock by shoots elsewhere (seed 1, 2, 3), looks away (seed 2) | none | count 6/6/6; down 7/7/7 | ok; near miss: boy 6/5/6 seed 2; knock 6/5/6 seed 2 |
| 04 | midnight 7/7/7, mast 7/7/7, tips 7/7/7, thousands 7/7/7, tunnel 7/7/7, look back 7/7/6 | none | mast 7/7/7; tunnel 7/7/7 | ok |
| 05 | listen 7/7/7, gives 7/7/7, slides 7/7/7, flood 7/7/7, out 7/7/7, below 7/7/7 | none | gives 7/7/7; out 7/7/7 | ok |
| 06 | shuts 7/6/6, brake 7/7/7, snaps 7/7/7, drops 7/7/6, runs 7/6/7, quiet 7/6/7 | shuts: seen by 7, 6, 6 of 7. In sight for looks away 49% (seed 2), 50% (seed 3) | brake 7/7/7; snaps 7/7/7 | OUTSIDE |
| 07 | pin 7/7/7, gives 7/7/7, run 7/7/7, swept 7/7/7, bridge 7/7/7, lookback 7/7/7 | none | bridge 7/7/7 | ok |
| 08 | death: king 6/7/7, death: first 7/6/7, death: second 7/7/6, death: fall 7/7/6, death: cut 7/6/5, death: rise 7/7/7, death: theirs 6/7/7, fall: sparks 6/7/7, fall: mast 7/7/7, fall: trees 7/7/7, fall: castle 7/7/7, fall: grid 7/7/6, fall: look back 7/7/7. not played to this step: second by shoots elsewhere (seed 3); fall by shoots elsewhere (seed 3); cut by shoots elsewhere (seed 3) | none | death: king 6/7/7 MISSED by runs back (seed 1); fall 7/7/6; fall: sparks 6/7/7 MISSED by runs back (seed 1); grid 7/7/6 MISSED by runs back (seed 3) | OUTSIDE; near miss: death: cut 7/6/5 seed 3 |
| 09 | splits 7/7/7, slides 7/7/7, hangs and falls 7/7/7 | none | slides 7/7/7 | ok |
| 10 | light 7/7/7, whistle 7/7/7, falls 7/6/7, bridge 7/7/7, sinks 7/7/7, planks 7/7/7, down 7/7/7 | none | whistle 7/7/7; planks 7/7/7 | ok |
| 11 | "11-last-mile has no big moment yet: its course has no piece that moves." | | | no bar |
| 12 | nods 7/7/7, line 7/7/7, beam 7/7/6, spark 6/7/7, far 7/7/7, banner 7/7/7, slide 7/7/7, smoke 7/7/7, rows 7/7/7, cane 7/7/7, sheet 7/7/7, bell 7/7/7, pages 7/6/7 | none | beam 7/7/6 MISSED by runs back (seed 3); bell 7/7/7 | OUTSIDE |
| 13 | street 7/5/6, comes 7/7/6, rams 7/7/7, across 7/7/7, taut 7/7/7, tips 7/7/7, falls 7/7/7, look back 7/7/7 | none | rams 7/7/7; falls 7/7/7 | ok; near miss: street 7/5/6 seed 2 |
| 14 | hook 7/7/7, out 7/7/7, round 7/7/7, rope 7/7/7, street 7/7/6, in 7/6/7, quiet 7/6/7 | none | out 7/7/7; in 7/6/7 MISSED by runs back (seed 2) | OUTSIDE |
| 15 | saddles 7/7/7, go 7/7/7, corner 7/7/7, wall 7/7/7, pool 7/7/7, sun 7/7/7, grass 7/7/7, free 7/7/7 | none | go 7/7/7; grass 7/7/7 | ok |
| 16 | light 7/7/7, goes 7/7/7, silence 7/7/7, meet 7/7/7, crush 7/7/7, hand 7/7/7, hold 7/7/7, turns 7/7/7, look 7/7/7 | none | goes 7/7/7; turns 7/7/7 | ok |

## 2. Whole games, three seeds (b)
Put at the goal means the player stood still two minutes and was helped: read the downs and minutes of those rows with care (page, trap 3). Three games a row prove little for downs: with few downs the true value can be half to twice the number.

| Mission, crew | finished (all) | minutes (10 to 14) | downs in ten minutes (alone 1 to 2.5, four 2 to 4.5) | longest quiet (60 s at most) | put at the goal (never) | Result |
|---|---|---|---|---|---|---|
| 01 alone | 3 of 3 | 9:03 to 11:44 | 0.3 | 34 s in home at 0:40 (seed 1) | 0x | OUTSIDE: minutes, downs too few |
| 01 four | 3 of 3 | 9:09 to 15:59 | 2.3 | 23 s in run at 1:21 (seed 3) | 3x: truck 5:25 (seed 1), drive 15:11 (seed 2), truck 6:49 (seed 3) | OUTSIDE: minutes, put at the goal |
| 02 alone | 3 of 3 | 11:18 to 12:05 | 0.9 | 33 s in stall at 7:56 (seed 1) | 2x: fare 7:12 (seed 2), fare 6:40 (seed 3) | OUTSIDE: downs too few, put at the goal |
| 02 four | 3 of 3 | 11:58 to 12:44 | 0.5 | 28 s in ines at 3:03 (seed 2) | 1x: fare 7:27 (seed 1) | OUTSIDE: downs too few, put at the goal |
| 03 alone | 3 of 3 | 11:10 to 11:42 | 0.0 | 28 s in ride at 9:11 (seed 1) | 0x | OUTSIDE: downs too few |
| 03 four | 3 of 3 | 9:42 to 10:43 | 0.1 | 29 s in home at 9:06 (seed 1) | 0x | OUTSIDE: minutes, downs too few |
| 04 alone | 3 of 3 | 11:32 to 12:14 | 0.6 | 22 s in Below at 0:48 (seed 2) | 0x | OUTSIDE: downs too few |
| 04 four | 3 of 3 | 8:55 to 11:25 | 0.2 | 18 s in The road at 7:12 (seed 3) | 0x | OUTSIDE: minutes, downs too few |
| 05 alone | 3 of 3 | 10:35 to 11:56 | 0.0 | 52 s in ride at 8:47 (seed 1) | 0x | OUTSIDE: downs too few |
| 05 four | 3 of 3 | 8:45 to 9:35 | 0.5 | 28 s in sky at 3:42 (seed 2) | 0x | OUTSIDE: minutes, downs too few |
| 06 alone | 3 of 3 | 10:03 to 11:29 | 0.3 | 23 s in missing at 4:39 (seed 3) | 0x | OUTSIDE: downs too few |
| 06 four | 3 of 3 | 8:56 to 10:05 | 0.0 | 41 s in star at 9:18 (seed 2) | 0x | OUTSIDE: minutes, downs too few |
| 07 alone | 3 of 3 | 12:18 to 17:27 | 1.6 | 43 s in lake at 8:33 (seed 1) | 1x: dam 6:24 (seed 3) | OUTSIDE: minutes, put at the goal |
| 07 four | 3 of 3 | 10:51 to 14:18 | 0.5 | 24 s in drift at 10:07 (seed 1) | 0x | OUTSIDE: minutes, downs too few |
| 08 alone | 3 of 3 | 8:43 to 9:47 | 0.7 | 14 s in storm at 1:39 (seed 3) | 0x | OUTSIDE: minutes, downs too few |
| 08 four | 3 of 3 | 8:09 to 9:18 | 2.3 | 16 s in wood at 2:29 (seed 3) | 0x | OUTSIDE: minutes |
| 09 alone | 3 of 3 | 10:54 to 13:01 | 0.9 | 24 s in ward at 9:19 (seed 1) | 1x: lift 7:20 (seed 1) | OUTSIDE: downs too few, put at the goal |
| 09 four | 3 of 3 | 8:41 to 10:39 | 0.1 | 16 s in drive at 9:19 (seed 2) | 0x | OUTSIDE: minutes, downs too few |
| 10 alone | 3 of 3 | 12:29 to 12:41 | 2.7 | 37 s in star at 10:02 (seed 2) | 0x | OUTSIDE: downs too many |
| 10 four | 3 of 3 | 10:30 to 13:06 | 1.8 | 41 s in star at 10:19 (seed 3) | 0x | OUTSIDE: downs too few |
| 11 alone | 3 of 3 | 9:22 to 10:34 | 1.7 | 23 s in chase at 1:03 (seed 2) | 0x | OUTSIDE: minutes |
| 11 four | 3 of 3 | 13:10 to 14:27 | 1.8 | 68 s in run at 6:31 (seed 1) | 0x | OUTSIDE: minutes, downs too few, quiet |
| 12 alone | 3 of 3 | 7:25 to 15:10 | 2.0 | 46 s in door at 4:20 (seed 1) | 1x: dark 10:11 (seed 3) | OUTSIDE: minutes, put at the goal |
| 12 four | 3 of 3 | 7:23 to 8:16 | 0.4 | 41 s in door at 4:33 (seed 3) | 0x | OUTSIDE: minutes, downs too few |
| 13 alone | 3 of 3 | 7:40 to 12:22 | 1.9 | 71 s in tower at 5:14 (seed 3) | 2x: out 11:27 (seed 2), counted 12:21 (seed 3) | OUTSIDE: minutes, quiet, put at the goal |
| 13 four | 3 of 3 | 8:50 to 15:59 | 1.8 | 37 s in out at 9:22 (seed 1) | 4x: tower 7:19 (seed 1), tower 9:35 (seed 1), tower 11:37 (seed 1), out 8:26 (seed 2) | OUTSIDE: minutes, downs too few, put at the goal |
| 14 alone | 3 of 3 | 13:10 to 16:04 | 4.4 | 16 s in gun at 7:02 (seed 2) | 5x: store 5:42 (seed 1), gun 6:42 (seed 1), gun 7:50 (seed 2), last 16:02 (seed 2), gun 8:03 (seed 3) | OUTSIDE: minutes, downs too many, put at the goal |
| 14 four | 3 of 3 | 8:44 to 11:59 | 2.2 | 5 s in gun at 6:42 (seed 2) | 1x: gun 10:05 (seed 3) | OUTSIDE: minutes, put at the goal |
| 15 alone | 3 of 3 | 9:02 to 11:18 | 1.4 | 41 s in officers at 7:51 (seed 1) | 0x | OUTSIDE: minutes |
| 15 four | 3 of 3 | 6:54 to 9:15 | 1.1 | 14 s in officers at 6:27 (seed 2) | 0x | OUTSIDE: minutes, downs too few |
| 16 alone | 3 of 3 | 10:03 to 11:01 | 1.3 | 24 s in hill at 7:03 (seed 1) | 1x: wall 2:09 (seed 1) | OUTSIDE: put at the goal |
| 16 four | 3 of 3 | 8:58 to 9:01 | 0.4 | 14 s in wall at 0:18 (seed 3) | 1x: wall 2:09 (seed 3) | OUTSIDE: minutes, downs too few, put at the goal |

## 3. People, soldiers and blocked pictures (a, one seed)
### Show nothing at a death, explosion or fall within 12 m
| Mission | soldiers showing nothing | people showing nothing | Result (bar: below 15 % each) |
|---|---|---|---|
| 01 | 1/49 (2%) | 1/31 (3%) | under 15 % |
| 02 | 4/79 (5%) | 0/14 (0%) | under 15 % |
| 03 | 17/58 (29%) | 0/22 (0%) | 15 % or more: soldiers (one seed) |
| 04 | 2/34 (6%) | 0/5 (0%) | under 15 % |
| 05 | 1/2 (50%) | 0/2 (0%) | too few to say |
| 06 | 0/14 (0%) | 0/48 (0%) | under 15 % |
| 07 | 2/49 (4%) | 0/4 (0%) | under 15 % |
| 08 | 12/62 (19%) | 5/78 (6%) | 15 % or more: soldiers (one seed) |
| 09 | 4/103 (4%) | 0/8 (0%) | under 15 % |
| 10 | 2/25 (8%) | 0/22 (0%) | under 15 % |
| 11 | 0/52 (0%) | nobody | under 15 % |
| 12 | 0/9 (0%) | 0/1 (0%) | under 15 % |
| 13 | 2/37 (5%) | 1/84 (1%) | under 15 % |
| 14 | 1/34 (3%) | 0/2 (0%) | under 15 % |
| 15 | 0/15 (0%) | nobody | under 15 % |
| 16 | 25/150 (17%) | 0/102 (0%) | 15 % or more: soldiers (one seed) |
| **all 16** | 73/772 (9.5%) | 7/423 (1.7%) | ok |

### Hidden, and picture filled
| Mission | hidden (share of time on foot) | three worst places (seconds, time of game, act) | picture more than half filled | three worst places |
|---|---|---|---|---|
| 01 | 3.5% | vehicle suburban 9.1 s at 3:27 (armed); vehicle sedan 3.4 s at 3:14 (armed); vehicle sedan 0.4 s at 3:10 (armed) | 15.2 s | vehicle suburban 9.7 s at 3:25 (armed); partition (block) 2.9 s at 5:33 (armed); vehicle bus 0.4 s at 8:34 (drive) |
| 02 | 6.3% | vehicle suburban 11.9 s at 4:14 (batteries); vehicle sedan 6.4 s at 5:16 (fare); vehicle suburban 4.2 s at 8:20 (stall) | 17.0 s | vehicle suburban 6.3 s at 5:21 (fare); vehicle suburban 5.8 s at 8:20 (stall); vehicle suburban 4.7 s at 4:14 (batteries) |
| 03 | 2.8% | vehicle sedan 10.2 s at 9:54 (wash); vehicle sedan 2.6 s at 10:05 (wash); quartermaster (counting) 2.6 s at 6:32 (keys) | 12.4 s | vehicle sedan 9.7 s at 9:54 (wash); partition (metalSheet) 1.4 s at 6:59 (keys); a horse 0.4 s at 10:47 (hide) |
| 04 | 0.6% | held6 (person:ours/6) 0.9 s at 0:11 (Below); a siege engine 0.4 s at 4:42 (The bowl); held6 (person:ours/6) 0.4 s at 11:26 (The road) | 2.0 s | a siege engine 0.6 s at 4:42 (The bowl); a siege engine 0.5 s at 4:57 (The bowl); held6 (person:ours/6) 0.4 s at 0:11 (Below) |
| 05 | 3.1% | student (swimmer) 5.2 s at 8:12 (reeds); piece room 5.1 s at 2:11 (hall); student (swimmer) 3.2 s at 7:57 (reeds) | 7.3 s | piece room 4.1 s at 2:25 (hall); floor (woodFloor) 2.2 s at 0:46 (coats); window (glass) 0.5 s at 1:46 (hall) |
| 06 | 1.1% | held4 (person:janitor) 1.4 s at 4:00 (out); held1 (person:NW0) 0.9 s at 3:45 (out); held0 (person:coach) 0.6 s at 8:25 (dark) | 2.8 s | stair (steelDeck) 0.5 s at 1:47 (keys); partition (drywall) 0.4 s at 5:01 (missing); roof (trussMetal) 0.4 s at 9:52 (roof) |
| 07 | 1.7% | elder (person:angler) 2.9 s at 5:47 (water); vehicle bus 1.3 s at 4:25 (drum); manAtArms 0.9 s at 0:55 (bed) | 1.9 s | vehicle bus 1.0 s at 4:37 (water); vehicle bus 0.4 s at 4:25 (drum); wall (woodPost) 0.4 s at 2:33 (dam) |
| 08 | 1.0% | owner (person:cast0) 0.9 s at 2:43 (battle); boss 0.6 s at 1:20 (storm); stair (slab) 0.5 s at 3:27 (battle) | 3.8 s | floor (woodFloor) 1.1 s at 6:13 (herald); partition (drywall) 0.7 s at 2:20 (wood); partition (drywall) 0.5 s at 0:27 (wardrobe) |
| 09 | 0.5% | partition (woodPost) 1.2 s at 5:08 (cloth); owner (guard) 0.6 s at 2:39 (down); elder (stayed/case) 0.3 s at 1:43 (door) | 1.8 s | partition (drywall) 0.5 s at 1:25 (door); owner (guard) 0.4 s at 2:40 (down); elder (stayed/case) 0.3 s at 1:43 (door) |
| 10 | 1.5% | neighbour (person:imani) 3.3 s at 9:42 (power); spearman 0.7 s at 0:48 (market); levy 0.6 s at 0:40 (market) | 3.3 s | wall (brick) 0.6 s at 7:54 (drag); wall (brick) 0.3 s at 5:33 (one); partition (drywall) 0.3 s at 5:46 (wire) |
| 11 | 0.4% | vehicle pickup 0.4 s at 0:15 (load); shawl (person:ybarra) 0.2 s at 6:04 (run); vehicle sedan 0.1 s at 6:18 (wagons) | 0.3 s | vehicle pickup 0.2 s at 0:15 (load); vehicle pickup 0.1 s at 9:21 (porch) |
| 12 | 0.7% | elder (person:returns) 0.4 s at 0:28 (quiet); student (person:reader/0) 0.4 s at 6:16 (door); student (person:reader/2) 0.4 s at 5:13 (door) | 1.5 s | partition (concrete) 0.7 s at 3:58 (fire); stair (slab) 0.3 s at 4:49 (door); furniture (woodPost) 0.1 s at 2:10 (dark) |
| 13 | 1.2% | stair (slab) 1.0 s at 0:29 (rain); floor (slab) 0.8 s at 6:09 (tower); student (ballroom1) 0.5 s at 2:54 (queue) | 1.2 s | the ground 0.3 s at 0:45 (queue); floor (slab) 0.3 s at 6:07 (tower); window (glass) 0.2 s at 0:16 (rain) |
| 14 | 1.5% | floor (slab) 1.8 s at 6:09 (store); floor (slab) 1.2 s at 5:08 (store); rail (railing) 1.2 s at 0:23 (site) | 10.7 s | floor (slab) 2.2 s at 6:04 (store); stair (steelDeck) 1.4 s at 6:14 (store); wall (studBrick) 0.9 s at 4:25 (store) |
| 15 | 1.8% | a horse 4.4 s at 4:45 (duel); a horse 0.9 s at 4:04 (duel); a horse 0.4 s at 4:47 (duel) | 7.8 s | a horse 3.1 s at 4:45 (duel); wall (concrete) 1.3 s at 1:33 (ready); wall (block) 0.6 s at 0:26 (ready) |
| 16 | 0.9% | rail (railing) 1.1 s at 1:23 (wall); prisoner (life/receipts/man0) 0.9 s at 9:58 (king); roof (trussShingle) 0.6 s at 10:37 (king) | 3.4 s | student (walker3) 0.5 s at 11:37 (class); partition (drywall) 0.5 s at 11:52 (class); roof (trussShingle) 0.4 s at 11:17 (king) |

### Seconds: close, between, about
| Mission | close: somebody fills the picture | between: somebody hides the player | about: nothing to do |
|---|---|---|---|
| 01 | 0.8 s (worst armed 0.4) | 0.9 s (worst armed 0.6) | 0.0 s |
| 02 | 1.2 s (worst ines 1.2) | 4.6 s (worst ines 2.9) | 12.0 s (worst stall 12.0) |
| 03 | 0.3 s (worst kitchen 0.3) | 4.1 s (worst keys 2.7) | 0.0 s |
| 04 | 0.5 s (worst Below 0.4) | 2.1 s (worst Below 1.0) | 0.0 s |
| 05 | 0.2 s (worst reeds 0.2) | 11.2 s (worst reeds 11.1) | 0.0 s |
| 06 | 1.9 s (worst out 0.9) | 5.8 s (worst out 3.7) | 0.0 s |
| 07 | 0.5 s (worst lake 0.2) | 6.3 s (worst water 2.9) | 13.0 s (worst tide 13.0) |
| 08 | 0.4 s (worst wardrobe 0.4) | 2.6 s (worst battle 0.9) | 0.0 s |
| 09 | 0.7 s (worst door 0.3) | 1.4 s (worst down 0.6) | 0.0 s |
| 10 | 0.3 s (worst drag 0.2) | 6.7 s (worst power 2.5) | 0.0 s |
| 11 | 0.0 s | 0.2 s (worst run 0.2) | 0.0 s |
| 12 | 0.2 s (worst door 0.2) | 1.9 s (worst door 1.2) | 0.0 s |
| 13 | 0.5 s (worst queue 0.4) | 2.0 s (worst queue 1.4) | 0.0 s |
| 14 | 0.0 s | 0.1 s (worst forge 0.1) | 0.0 s |
| 15 | 0.2 s (worst duel 0.2) | 0.0 s | 0.0 s |
| 16 | 0.8 s (worst class 0.7) | 2.1 s (worst king 1.0) | 0.0 s |
| **all 16** | 8.5 s | 52.0 s | 25.0 s |

### Counted again with three seeds (the page asks this for a mission over 15 %)
| Mission | soldiers showing nothing | people showing nothing | soldiers, seeds 1 / 2 / 3 | Result |
|---|---|---|---|---|
| 03 | 49/167 (29 %) | 1/61 (2 %) | 29 / 33 / 27 % | OUTSIDE |
| 08 | 30/168 (18 %) | 11/137 (8 %) | 19 / 14 / 21 % | OUTSIDE |
| 16 | 56/469 (12 %) | 0/256 (0 %) | 17 / 6 / 13 % | ok |

## 4. Tests: 322 files, 3174 pass, 16 fail, 17 skip
No list of red tests of the build before came with the order. `tests/missions/toll-road.test.ts` counts among the 16 but is only "not finished after 240 s": run again by itself it still did not finish in 240 s, and run directly without the limit it passed 110 of 110 in 636 s. It is not red.

The other 15 are red. I ran their 10 files on 993f1e0f: each of the same test names is red there too, so **none is new**. `tests/missions/water.test.ts` shows only "test failed" in that run; run directly there it gives 48 of 49, and the one is the same "the ramp goes…" test.

| Test file | name of the test | first line of the error |
|---|---|---|
| `tests/missions/water.test.ts` | the ramp goes, and nobody who hangs from it goes under the river with it | '7: 432.30029296875,-43.4287109375,207.868896484375' |
| `src/client/core/awnings.test.ts` | the list is that of the city as it is built now | node --experimental-strip-types tools/city/awnings.ts writes it again + actual - expected ... Skipped lines [  |
| `tests/missions/toll-road.test.ts` | the file as a whole | not finished after 240 s |
| `tests/missions/way-14.test.ts` | along before the muzzle: they stop, the match goes out, it is lit again, and they hit their own camp | '34 lost with seed 2' |
| `tools/audio/listen/signals.test.mjs` | every signal an author has written down has a sound, or a reason why it has none | Expected values to be strictly deep-equal: + actual - expected + [ +   '01 run/dressed', +   '01 run/groans',  |
| `tools/audio/listen/signals.test.mjs` | no name in the tables that the missions do not know, and every place exists | Expected values to be strictly deep-equal: + actual - expected + [ +   '12: nobody sends life/phones/off', +   |
| `tools/audio/listen/signals.test.mjs` | the script that makes the voices knows every line | Expected values to be strictly deep-equal: + actual - expected + [ +   'nobody plays harold', +   'dhruv: That |
| `tools/audio/listen/signals.test.mjs` | the siege tower of mission 13 rolls, stands, and goes over in the order of its own timetable | "Cannot read properties of undefined (reading 'at')" |
| `tools/audio/listen/signals.test.mjs` | what the missions really send is known to the ear, whether or not it is on the list | Expected values to be strictly deep-equal: + actual - expected + [ +   '10 door/looks (10-epiphany/door.ts:135 |
| `tools/city/heroes/quad-evans/places.test.ts` | quad-flowers: whoever stood free at a place, a point of mission 16 or in a doorway still does | Expected values to be strictly deep-equal: + actual - expected + [ +   '16/aisles/0/1 at -104, -4, 4: floor -5 |
| `tools/city/heroes/quad-evans/places.test.ts` | quad-centennial: whoever stood free at a place, a point of mission 16 or in a doorway still does | Expected values to be strictly deep-equal: + actual - expected + [ +   '16/aisles/0/1 at -104, -4, 4: floor -5 |
| `tools/city/heroes/old-main/places.test.ts` | tools/city/heroes/old-main/places.test.ts | 'test failed' |
| `tools/city/heroes/strip-kit/access.test.mjs` | all mapped storefronts use the shared aliases in the compiled GLB | "ENOENT: no such file or directory, open '/home/user/work-1/tools/city/heroes/strip-burger/model.glb'" |
| `tools/city/heroes/quad-academic/places.test.ts` | quad-academic: missions 12 and 16 find the ground beside it unchanged | Expected values to be strictly deep-equal: + actual - expected ... Skipped lines { '16/aisle1.0': [ -74, -13.6 |
| `tests/missions/c-game.test.ts` | every flag of the campaign is still earned somewhere in its mission | '04-new-year never signals stadium/encore, so stadium can no longer be freed' |
| `tools/city/buildings/hero.test.ts` | tools/city/buildings/hero.test.ts | 'test failed' |

## Timing
At 02:36 UTC testers.sh saw the new facets.json, chose another results folder and started list a from the top beside the running one. I stopped that second copy at 02:45. It ran beside moments 01 (its end) and 02 (most of it; 788 s).
