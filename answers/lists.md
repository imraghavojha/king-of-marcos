# lists, commit 825dee30
List a: 84.6 min (01:59:47 to 03:24:25 UTC), of which about 9 min shared the machine with a second copy of the tests (see "Timing"). List b: running.
4 processors, 15 GiB memory, no swap. Lowest free memory seen in list a: 7.8 GiB available (2.2 GiB while the second copy ran).

Seeds 1, 2, 3 (blocked: seed 1 only). Pack: cloud-inputs-1224-1715 and older, as named in tools/cloud/inputs.json; buildings index 6c0f61d8. "Before": not counted (the order brings none).
Note: the tests write an untracked `tools/city/heroes/quad-academic/facets.json`. testers.sh then calls the folder "changed". No tracked file differs from the commit.

## 1. Moments, missions 01-09 (bar: 6 of 7 in two seeds; first hit and finish missed by nobody)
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

## 3. People and soldiers who show nothing, and blocked pictures (all 16, one seed)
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

03, 08 and 16 are over 15 % with one seed; they are counted again with three seeds after list b.

## 4. Tests: 322 files, 3174 pass, 16 fail, 17 skip
No list of the build before came with the order. `tests/missions/toll-road.test.ts` is "not finished after 240 s", which is not red; it runs again by itself after list b. The other 15 are red.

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
At 02:36 UTC testers.sh saw the new facets.json, chose another results folder and started list a from the top beside the running one. I stopped it at 02:45. It ran beside moments 01 (end) and 02 (most of it; 788 s). Both are counted again after list b.
