# Verification

Made by `node tools/verify.mjs` from [evidence/results.jsonl](evidence/results.jsonl), for ba54c8c7d. Do not edit by hand. Rules: [ACCEPTANCE.md](ACCEPTANCE.md).

**F** failed · d developer tested · **V** independently verified · r needs revalidation (something of it has changed since) · – not applicable · `·` not tested. A mission is as good as its worst act.

| | physics | movement | driving | animation | camera | aiming | selection | interactions | cutscenes | progression |
|---|---|---|---|---|---|---|---|---|---|---|
| 01 Quiet Hours | **F** | r | **F** | **F** | **F** | · | · | r | **F** | **F** |
| 02 Toll Road | **F** | r | **F** | · | · | r | · | **F** | r | r |
| 03 Dine In | **F** | · | · | · | · | · | · | **F** | · | r |
| 04 New Year | **F** | r | **F** | · | **F** | r | r | **F** | r | r |
| 05 Still Water | **F** | r | r | **F** | **F** | r | r | **F** | r | · |
| 06 Home Court | **F** | · | · | · | r | r | r | **F** | · | r |
| 07 High Water | **F** | · | **F** | · | · | · | · | **F** | · | r |
| 08 Command Performance | **F** | **F** | **F** | **F** | **F** | r | r | **F** | r | r |
| 09 Top Down | **F** | r | · | **F** | **F** | r | r | **F** | r | **F** |
| 10 Epiphany | **F** | · | · | · | · | · | · | **F** | · | r |
| 11 Last Mile | **F** | · | **F** | · | **F** | · | · | r | · | r |
| 12 Quiet Floor | **F** | **F** | · | · | r | r | r | **F** | r | r |
| 13 Bus Loop | **F** | · | **F** | **F** | r | · | · | **F** | r | · |
| 14 Office Hours | **F** | · | · | · | · | · | · | **F** | · | · |
| 15 Open Gym | **F** | · | r | · | **F** | · | · | · | · | · |
| 16 First Day | **F** | **F** | · | **F** | r | r | **F** | **F** | r | · |

Of 160: 0 verified, 56 failed, 0 developer tested, 44 to be repeated, 0 not applicable, 60 not tested.

## Known failures
- 01, physics: 2 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 02, physics: 14 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 03, physics: 3 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 05, physics: 6 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 06, physics: 1 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 07, physics: 7 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 08, physics: 6 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 09, physics: 7 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 10, physics: 2 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 11, physics: 1 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 12, physics: 2 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 13, physics: 2 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 14, physics: 2 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 15, physics: 2 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 16, physics: 10 severe cases of bodies in one whole game, seed 1, alone (cc66c5ca5, lead; [evidence](evidence/contact-2026-12-30.md))
- 04, physics: falling wreck through players and soldiers (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 04, driving: 3.06 m jump into the golf cart (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 04, camera: a cellmate blocks the second shot (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 04, interactions: jump on entering the cart (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 08, movement: a hookman hung after a climb (repaired in c90f76f22, to be seen in play) (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 08, driving: 8 m jump into the bus (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 08, animation: the Herald stood in the player (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 08, camera: the door hides the cross (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 08, interactions: jump on entering the bus (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 12, movement: a stop on the lip of the burning floor killed the player (repaired, to be seen in play) (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 16, movement: a spearman of mass3 jumps 1.5 m (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 16, animation: speaker in the player, two rescuers jump (repaired, to be seen in play) (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 16, selection: no weapon change while falling at a direct start (repaired, to be seen in play) (9dcddd0ee, team 4/8/12/16; [evidence](audit/missions-4-8-12-16.md))
- 01, camera: a wall fills the right side after waking (1b4678c07, team 1/5/9/13; [evidence](audit/missions-1-5-9-13.md))
- 05, animation: walking over missing boards (repaired, to be seen in play) (1b4678c07, team 1/5/9/13; [evidence](audit/missions-1-5-9-13.md))
- 05, camera: reeds fill the picture (1b4678c07, team 1/5/9/13; [evidence](audit/missions-1-5-9-13.md))
- 09, animation: climber walks in the air over the coping (repaired, to be seen in play) (1b4678c07, team 1/5/9/13; [evidence](audit/missions-1-5-9-13.md))
- 09, progression: direct start of the lift stood three floors too high (repaired, to be seen in play) (1b4678c07, team 1/5/9/13; [evidence](audit/missions-1-5-9-13.md))
- 13, driving: 8 m jump into the bus (1b4678c07, team 1/5/9/13; [evidence](audit/missions-1-5-9-13.md))
- 13, animation: a soldier in the air at the falling tower (1b4678c07, team 1/5/9/13; [evidence](audit/missions-1-5-9-13.md))
- 13, interactions: jump on entering the bus from its end (1b4678c07, team 1/5/9/13; [evidence](audit/missions-1-5-9-13.md))
- 01, animation: shoulders swollen to balls when the arms hang (11e744285, lead; [evidence](archive/2026-12-30-fundamentals.md))
- 01, progression: nothing says what to do or which key does what in the first half minute (11e744285, lead; [evidence](archive/2026-12-30-fundamentals.md))
- 01 `home`, cutscenes: Local guest joined 0.6 s late. At tick 94 the host was in bed on one screen and standing at the desk on the other. Space skipped for the host and jumped for the guest. Paired home/004 films. (31c74cf70, playing together; [evidence](audit/together.md))
- 02 `line`, driving: Pickup. Out at 77 km/h: standing after 0.6 s, health 100. Reversing swings the view 138 degrees in 0.7 s. new-np2/0002, 0003. (37c4b1f2c, driving reviewer 1; [evidence](evidence/review-driving-1.md))
- 11 `chase`, driving: Dirt bike burns in a hedge, rider sits in the fire unhurt. Sedan 51 to 2 km/h, driver untouched. View cuts the suburban open on getting out. new-nbi, new-ns2, new-nsu. (37c4b1f2c, driving reviewer 1; [evidence](evidence/review-driving-1.md))
- 13 `out`, driving: Bus: walks round to the door, seated in 3 s. Its roof hides the road just ahead, no hard crash tried. new-nbu. (37c4b1f2c, driving reviewer 1; [evidence](evidence/review-driving-1.md))
- 04 `The bowl`, driving: Golf cart goes through the levy at 33 km/h. Its roof is in the view on getting out among soldiers. new-ngc. (37c4b1f2c, driving reviewer 1; [evidence](evidence/review-driving-1.md))
- 01 `drive`, driving: Pickup: boards well, fells a rider. Reversing swings the view round, a crash at 51 km/h leaves the driver untouched. new-nc2. (37c4b1f2c, driving reviewer 1; [evidence](evidence/review-driving-1.md))
- 01 `drive`, driving: The pickup pushes the father of the family ahead of it at 31 km/h, on his feet. A crash at 60 km/h costs the driver 23 now. father/0003, home/0004-0006. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
- 02 `line`, driving: Getting out at 78 km/h and the camera in reverse are repaired. One crash at 73 km/h paid three times, 100 to 50. np/0002, road/0003-0004. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
- 04 `The bowl`, driving: The golf cart stands at the wall with W held and its driver keeps losing health at 0 to 3 km/h. cart2/0005. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
- 11 `chase`, driving: One crash into a parked pickup paid again and again, 92 to 41 at 9 km/h. The dirt bike stands by itself after throwing its rider. Two players in one car work. pays/0003, mile/0002, pair1/003-005. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
- 13 `out`, driving: Bus into a building: 2.7 s of rooms on the screen, neither bus nor driver. Its roof still hides the road. coach/0004-0007. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
- 02 `strip`, interactions: The bar in the door stops nobody, he walks through the rail. 02-through2, 1.3 s. Finding 1. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 03 `kitchen`, interactions: Six held things, his hands never move; Not hurt instead of the counter. o-24-25-26, 03-bowls. Findings 2, 7, 9. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 05 `shore`, interactions: Take crossbow is drawn across the ammo count. 05-boat, 1.1 s. Finding 4. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 06 `yard`, interactions: The horn is there when one sees it and is taken at once, but never goes to his mouth, and a right tap is answered Hold. 06-horn. Findings 2, 9. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 07 `water`, interactions: The task Pull the last pin appears after the pin is out. 07-pin. In act dam the beam is on his shoulder without a hand. 07-plank2. Findings 2, 8. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 08 `wardrobe`, interactions: Change costume lies on the subtitle; Kill lights leaves the stage lit; Applaud without clapping. q-11-12-13, q-3-4-10. Findings 2, 3, 4. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 09 `ward`, interactions: Light lamp: it burns before. Canvas bags on the table never healed. h-22. Finding 3. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 10 `place`, interactions: The horse is good. Open bag and Take phone work at once, but without a hand. m-4, 10-horse. Finding 2. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 12 `quiet`, interactions: Push door and Take names answer at once with light and voice; the cut bell rope is gone in one step and his hands stay still. Finding 2. s-0-4-5, s-11-14-19. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 13 `queue`, interactions: Drink: he does not drink, a first aid bag comes out of nothing. r-11-12-13, 2.5 s. Finding 3. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 14 `forge`, interactions: One press, one deed holds; the gun goes and comes back without a hand. 14-take, 14-lay. Finding 2. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 16 `wall`, interactions: Getting up alone and helping hold, also at 150 ms; the bar of the one who lies there falls when help begins. two-003-1. Finding 5. (83a71dd5b, interactions reviewer 1; [evidence](evidence/review-interactions-1.md))
- 01 `drive`, driving: A thin arrow sign stops the pickup from 34 to 3 km/h; father and daughter now fall and get up. fa/0002, fb/0002. Finding 3. (be6e5eab6, driving reviewer 3; [evidence](evidence/review-driving-3.md))
- 02 `line`, driving: The pickup stays in a shallow grass ditch at full throttle, every restart puts it back there; a row of parked cars is rock. ditch/0006-0009, m02b. Findings 1, 3. (be6e5eab6, driving reviewer 3; [evidence](evidence/review-driving-3.md))
- 04 `The bowl`, driving: The broken golf cart burns him to death sitting still, no Get out on the screen. g2/0004-0005. Finding 7. (be6e5eab6, driving reviewer 3; [evidence](evidence/review-driving-3.md))
- 07 `lake`, driving: The same walk overboard; from the stern E does nothing. gl/0003. Finding 2. (be6e5eab6, driving reviewer 3; [evidence](evidence/review-driving-3.md))
- 11 `chase`, driving: Suburban wedged after a crash, reverse does not free it; he is outside before the door opens; nothing says how to right a car. sub/0003-0004, se/0005, sd. Findings 4, 5, 6. (be6e5eab6, driving reviewer 3; [evidence](evidence/review-driving-3.md))
- 13 `out`, driving: A bare young tree stops the bus from 58 to 3 km/h; the camera goes through rooms. bu/0004, bu/0006. Finding 3. (be6e5eab6, driving reviewer 3; [evidence](evidence/review-driving-3.md))
- 11 `chase`, camera: Thrown off the dirt bike he lies 0.7 s behind a hedge without a body (fault 13). r11b/0003, tick 249-269. (eca319e38, camera reviewer 1; [evidence](evidence/review-camera-3.md))
- 09 `ward`, camera: Doorway at 146.77,-7.39,70.4, the floor where lean begins, he stands still: a potted plant without a body hides him 2.0 s completely. m09b/0005, tick 603-662 (fault 16). Put there by the lab. (eca319e38, camera reviewer 1; [evidence](evidence/review-camera-3.md))
- 13 `out`, driving: Into the bus from left or nose the lens goes through her inside (fault 4), out at 50 km/h he is below the picture for 1.7 s and more (5). coach/0005, 0009, f13/0014. (760e8c3b3, driving reviewer 5; [evidence](evidence/review-driving-5.md))
- 04 `The bowl`, driving: Golf cart behind mast, fire basket and soldiers for 5 s (fault 12). f04/0008. (760e8c3b3, driving reviewer 5; [evidence](evidence/review-driving-5.md))
- 11 `chase`, driving: Sedan through a solid block (fault 1), Suburban turns 38 degrees and breaks down in one tick (3). cars/0005, 0015. A friend aboard holds, two2. (760e8c3b3, driving reviewer 5; [evidence](evidence/review-driving-5.md))
- 02 `line`, driving: A soldier goes through the bed of the pickup (fault 10). f02/0030. Else good. (760e8c3b3, driving reviewer 5; [evidence](evidence/review-driving-5.md))
- 13 `out`, driving: Bus in, out, drive, crash good. On a steep slope the passengers stand out through roof and side for 2 s (fault 15). c13a/0004, tick 830-896. (034e64ecb, driving reviewer 5; [evidence](evidence/review-driving-5.md))
- 02 `line`, driving: Pickup in, out standing and at 73 km/h, wall, drop of 7 m without the spin. But a soldier still goes through cab and bed (fault 10), c02c/0003, tick 145-157. c02, c02b. (034e64ecb, driving reviewer 5; [evidence](evidence/review-driving-5.md))
- 11 `chase`, driving: Sedan, Suburban, bike in, out, crash; faults 1 and 3 gone. But into a car on its side still through the closed roof (13), c11c/0004. Not tried again: hedge (7). Lens behind the burning bike 1.4 s (11). c11a, c11b, c11h. (034e64ecb, driving reviewer 5; [evidence](evidence/review-driving-5.md))
- 04 `The bowl`, camera: Golf cart past masts good now. Between mast, fire basket and soldiers at 1297,-169 hidden 4.5 s, lens leaps 4.3 m on getting out. c04/0008, 0005. (034e64ecb, driving reviewer 5; [evidence](evidence/review-driving-5.md))
- 15 `field`, camera: On the horse beside the yellow house four pictures from inside it (fault 6). c15/0002, 7.73 s. (034e64ecb, driving reviewer 5; [evidence](evidence/review-driving-5.md))
