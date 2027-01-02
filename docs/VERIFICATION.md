# Verification

Made by `node tools/verify.mjs` from [evidence/results.jsonl](evidence/results.jsonl), for 277832946. Do not edit by hand. Rules: [ACCEPTANCE.md](ACCEPTANCE.md).

**F** failed · d developer tested · **V** independently verified · r needs revalidation (something of it has changed since) · – not applicable · `·` not tested. A mission is as good as its worst act.

| | physics | movement | driving | animation | camera | aiming | selection | interactions | cutscenes | progression |
|---|---|---|---|---|---|---|---|---|---|---|
| 01 Quiet Hours | **F** | r | **F** | **F** | **F** | · | · | r | **F** | **F** |
| 02 Toll Road | **F** | r | **F** | · | r | r | · | **F** | r | r |
| 03 Dine In | **F** | · | · | · | **F** | · | · | **F** | · | **F** |
| 04 New Year | **F** | r | **F** | · | **F** | r | r | **F** | r | r |
| 05 Still Water | **F** | r | **F** | **F** | **F** | r | r | **F** | r | · |
| 06 Home Court | **F** | · | · | · | **V** | r | r | **F** | · | r |
| 07 High Water | **F** | · | **F** | · | **F** | · | · | **F** | · | r |
| 08 Command Performance | **F** | **F** | **F** | **F** | **F** | r | r | **F** | **F** | r |
| 09 Top Down | **F** | r | · | **F** | **F** | r | r | **F** | r | **F** |
| 10 Epiphany | **F** | · | · | · | r | · | · | **F** | · | r |
| 11 Last Mile | **F** | · | **F** | · | **F** | · | · | r | · | r |
| 12 Quiet Floor | **F** | **F** | · | · | r | r | r | **F** | r | r |
| 13 Bus Loop | **F** | · | **F** | **F** | r | · | · | **F** | r | · |
| 14 Office Hours | **F** | · | · | · | r | · | · | **F** | · | · |
| 15 Open Gym | **F** | · | **F** | · | **V** | · | · | · | · | · |
| 16 First Day | **F** | **F** | · | **F** | r | r | **F** | **F** | r | · |

Of 160: 2 verified, 61 failed, 0 developer tested, 42 to be repeated, 0 not applicable, 55 not tested.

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
- 15 `field`, driving: Horse at 42 km/h breaks a house wall and sticks in it, camera 0.84 m from the face, horse and rider die there. new-nh2/0002-0004. (37c4b1f2c, driving reviewer 1; [evidence](evidence/review-driving-1.md))
- 05 `lake`, driving: Boat: camera under the awning, an enemy boat's cabin passes through it. Boarding from deck and water works. new-nb2/0003, new-nb3. (37c4b1f2c, driving reviewer 1; [evidence](evidence/review-driving-1.md))
- 13 `out`, driving: Bus: walks round to the door, seated in 3 s. Its roof hides the road just ahead, no hard crash tried. new-nbu. (37c4b1f2c, driving reviewer 1; [evidence](evidence/review-driving-1.md))
- 04 `The bowl`, driving: Golf cart goes through the levy at 33 km/h. Its roof is in the view on getting out among soldiers. new-ngc. (37c4b1f2c, driving reviewer 1; [evidence](evidence/review-driving-1.md))
- 01 `drive`, driving: Pickup: boards well, fells a rider. Reversing swings the view round, a crash at 51 km/h leaves the driver untouched. new-nc2. (37c4b1f2c, driving reviewer 1; [evidence](evidence/review-driving-1.md))
- 01 `drive`, driving: The pickup pushes the father of the family ahead of it at 31 km/h, on his feet. A crash at 60 km/h costs the driver 23 now. father/0003, home/0004-0006. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
- 02 `line`, driving: Getting out at 78 km/h and the camera in reverse are repaired. One crash at 73 km/h paid three times, 100 to 50. np/0002, road/0003-0004. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
- 04 `The bowl`, driving: The golf cart stands at the wall with W held and its driver keeps losing health at 0 to 3 km/h. cart2/0005. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
- 05 `lake`, driving: Camera beside the own hull now; the enemy boat's cabin still passes through it. Climbing in from the water works. boat/0003-0005. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
- 11 `chase`, driving: One crash into a parked pickup paid again and again, 92 to 41 at 9 km/h. The dirt bike stands by itself after throwing its rider. Two players in one car work. pays/0003, mile/0002, pair1/003-005. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
- 13 `out`, driving: Bus into a building: 2.7 s of rooms on the screen, neither bus nor driver. Its roof still hides the road. coach/0004-0007. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
- 15 `field`, driving: The horse at the house wall is repaired: brakes, turns, rides off, hz/0001-0003. Failed for the shared fault only: one crash is paid again and again, seen with the same golf cart in 04, not filmed here. (463728cca, driving reviewer 2; [evidence](evidence/review-driving-2.md))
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
- 05 `lake`, driving: W two seconds after E: he walks over the side instead of to the wheel. bo/0002. Two at the key and jumping on deck hold, pd. Finding 2. (be6e5eab6, driving reviewer 3; [evidence](evidence/review-driving-3.md))
- 07 `lake`, driving: The same walk overboard; from the stern E does nothing. gl/0003. Finding 2. (be6e5eab6, driving reviewer 3; [evidence](evidence/review-driving-3.md))
- 11 `chase`, driving: Suburban wedged after a crash, reverse does not free it; he is outside before the door opens; nothing says how to right a car. sub/0003-0004, se/0005, sd. Findings 4, 5, 6. (be6e5eab6, driving reviewer 3; [evidence](evidence/review-driving-3.md))
- 13 `out`, driving: A bare young tree stops the bus from 58 to 3 km/h; the camera goes through rooms. bu/0004, bu/0006. Finding 3. (be6e5eab6, driving reviewer 3; [evidence](evidence/review-driving-3.md))
- 15 `field`, driving: On film the horse is good: brakes at walls, turns where it stands, comes through trees, clean dismount. But at 47 km/h into a rider it stops dead and nobody falls (measured). ho, m15b. Finding 8. (be6e5eab6, driving reviewer 3; [evidence](evidence/review-driving-3.md))
- 11 `chase`, camera: Thrown off the dirt bike he lies 0.7 s behind a hedge without a body (fault 13). r11b/0003, tick 249-269. (eca319e38, camera reviewer 1; [evidence](evidence/review-camera-3.md))
- 09 `ward`, camera: Doorway at 146.77,-7.39,70.4, the floor where lean begins, he stands still: a potted plant without a body hides him 2.0 s completely. m09b/0005, tick 603-662 (fault 16). Put there by the lab. (eca319e38, camera reviewer 1; [evidence](evidence/review-camera-3.md))
- 01 `card before the film`, progression: Start is lit and dead for Enter, Space and E, from a fresh save, app and browser page; numpad Enter, mouse and pad start it (fault 1). (5590786c6, menus reviewer 1; [evidence](evidence/review-menus-1.md))
- 03 `card before the film`, progression: The same: eight Enters in 5.5 s, nothing (fault 1). (5590786c6, menus reviewer 1; [evidence](evidence/review-menus-1.md))
- 03 `another date chosen`, progression: Start mission on another date replaces the checkpoint of this one without a question (fault 3). (5590786c6, menus reviewer 1; [evidence](evidence/review-menus-1.md))
- 08 `wardrobe, signs`, interactions: Goal on a pale wall 1.5:1, mark on his own head (faults 2, 9). (5590786c6, menus reviewer 1; [evidence](evidence/review-menus-1.md))
- 10 `list, signs`, interactions: Goal 1.5:1 and caption 2.0:1 on bright ground, mark on his own head (faults 2, 9). (5590786c6, menus reviewer 1; [evidence](evidence/review-menus-1.md))
- 07 `drift, signs`, interactions: Pull him in on a blank wall, and the key changes between it and Get in six times in 2 s while he turns (fault 4). (5590786c6, menus reviewer 1; [evidence](evidence/review-menus-1.md))
- 12 `quiet, signs`, interactions: The mark of the way on his own head at -405.9,3.2,33.6 (fault 9). (5590786c6, menus reviewer 1; [evidence](evidence/review-menus-1.md))
- 07 `bed`, camera: Among 64 men not to be found for up to 9 s behind layers of glassy men, struck six times in it (fault 17). s07/0004-0005, tick 543-830. (41575a553, camera reviewer 1; [evidence](evidence/review-camera-3.md))
- 07 `bed`, camera: Among 64 men found at once most of the time, before over 9 s gone. Still gone 0.6, 1.2 and 1.0 s, struck in two of them. c07/0003-0004. (034e64ecb, camera reviewer 1; [evidence](evidence/review-camera-4.md))
- 03 `house`, camera: On foot round the parked Suburban the lens goes through its inside, 0.5 s without him, no blow (fault 23). The drive is not filmed. c03/0003 tick 415-435, 487-527. (034e64ecb, camera reviewer 1; [evidence](evidence/review-camera-4.md))
- 09 `ward`, camera: The potted plant in the doorway still hides him standing still, 1.9 s to the end of the film (fault 16). c09/0003 tick 276-332. (4e764e1a0, camera reviewer 1; [evidence](evidence/review-camera-4.md))
- 08 `page`, cutscenes: A wall of boards goes through the driving bus and the lens, 0.4 s, whole picture at tick 117 (fault 24). Hedge gone. c08/0003. (4e764e1a0, camera reviewer 1; [evidence](evidence/review-camera-4.md))
- 01 `run`, camera: In the flat good. In the crowd at the pool he is hidden for 0.2 s and two of 12 blows land in it (487, 489); small. c01/0003-0004. (4e764e1a0, camera reviewer 1; [evidence](evidence/review-camera-4.md))
- 11 `chase`, camera: Shot down behind the hedge only a shoe of him for 2.7 s (fault 13). Standing there and thrown off the bike: good. c11/0003, c11h/0003, c11d/0004. (4e764e1a0, camera reviewer 1; [evidence](evidence/review-camera-4.md))
