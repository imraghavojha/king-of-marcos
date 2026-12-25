state: working
step: repair, "the player stands still for two minutes": first 14 alone, seed 1, played up to `store` 5:42, to see where he stands and what he waits for

## Take over
Each commit goes in by itself, in this order. Nothing in the engine is touched.
1. 6cf61c40 **13 `rain`: the lamps lead to the bus.** `src/client/stage/missions/13.ts`.
   They got lost because no light could be seen from the start, and none from the desk to the west doors of level 2 and the stair behind them, where all ways through the building meet. Now three oil lamps up the steps from the Mall, then hanging lamps in an order, each brighter (1500 to 3900 cd), to the kerb. Side rooms dimmer.
   Proof: `zz-stray.ts 13-bus-loop rain`, seeds 1 to 3: 0 of 3 before, 3 of 3 now (4 to 6 too). One stranger game of the lab: `rain` alone in 1:34.
2. 2c4fb026 + a0338fe8 **13 `tower`: lamps lead from the bus up the garage; the bus stays where it is.** `13.ts`, `content/missions/13-bus-loop/bridge.ts`, `west.test.ts`.
   - Fault found: whoever tried the bus's door again and again was put out each time, and each time the bus took a step. Tapping the door all the time moved it about 27 m in 80 s; now 0.8 m in 75 s. He is put down on the garage's side, out of reach of the door. New test, fails without the change.
   - Until the bridge comes, the bus is dark, and lamps stand at the garage's corner, in the stair door, on every flight and on the roof.
   - Proof: the stair is found from the bus in seeds 1 to 3 after 41 to 75 s; before, nobody left the bus. **Not solved:** in the lab's own stranger game `tower` and `out` are still "not alone" (last run before a0338fe8). See "Needs from others", 1.
3. fc8aeab0 **14: out of the workshop to the store, and up the open stair.** `places.ts`, `src/client/stage/missions/14.ts`.
   - `store`: six more poles and one low lamp from the workshop through the lobby and its bent stair. `zz-stray.ts 14-office-hours store`, 3 of 3 in 80 to 115 s now (seeds 1 to 3); before, 0 of 1 here and 1 of 3 in the lab's older run. Lab game: `store` alone in 3:58.
   - `site`: a stair lamp goes dark when the last living player is above it. **Still lost** in the lab's game (10:37), see "Needs from others", 1.
4. 0f50ecba **15: nobody misses the ride by walking.** `15-open-gym/{index,blanco}.ts`, NOTES, PLAN, `gym.test.ts`.
   `officers` was the only act one could walk into. It waits now, its rope cannot be cut before it, and walking over the field no longer skips the ride (beat `afoot` is gone). Whoever is out there hears the existing line about the four saddles. The old test that demanded the short cut is replaced by one that forbids it.
5. 3810ea46 **15 `officers`: the ride up to the house meets somebody.** `15-open-gym/{blanco,places}.ts`, `15.ts`, NOTES, `blanco-15.test.ts`.
   The same men, moved: one group to the slope where the ways from the field and from the captain meet, one to the first fire, and that fire about 12 m nearer the way. Fault found on the way: at the start of the act the men of this act were sent home too, if one came from the captain. They stay now, with a test.
   Proof (`zz-acts15.ts officers 1`, seeds 1 to 3): longest stretch on the way up with nobody within 25 m, old and new state with the same tool: from the field 38, 26, 44 s before, 13, 22, 18 s now; from the captain up to 23 s before, 11 to 17 s now. No downs. Still over the bar of 15 s: four of these six runs, by 1 to 7 s, and the rope (about 30 s: the men who gave up kneel round it, and the tool does not count them).
6. 47298cc9 **14 `gun`: out of the store.** `places.ts`, `14.ts`. No spot on the way could see the first pole, and none could be seen from inside the store. Two poles where the way runs, and all poles of this way brighter.
   Proof: `zz-stray.ts 14-office-hours gun`: 1 of 3 in 260 s before, 4 of 4 in 200 s now (seeds 1 to 4).
7. bdfafa97 **13 `out`: down the stair, and the bus waits.** `crowd.ts`, `index.ts`, `bridge.ts`, NOTES, `west.test.ts`, `home-13.test.ts`.
   Cause at (-611, 24, -48): the mark was on the bus, right below the gap the bridge had torn. People walked over the edge after it, caught it, pulled up, and again. Now the mark leads down the stair, landing by landing, never back up; the bus waits and does not burn; whoever hangs is up after 4 s.
   Proof (`zz-off.ts`, from the torn roof): alone seeds 1 to 3 on the road in 36 to 45 s, four players seeds 2 to 4 all down in 35 to 45 s, nobody still for 15 s. **An old check in `home-13` was changed**: it demanded the mark on the bus from the roof, which was the fault.
8. 765994db **13 `tower`: one way up for the whole crew.** `crowd.ts`, NOTES, `west.test.ts`.
   Cause: the mark followed the first living player only. When he went back for somebody it fell to the foot of the stair, and those above turned round. Now it goes before whoever is highest.
   Proof (`zz-off.ts 4 <seed> queue`): `tower` over in 108, 116 and 136 s (seeds 1 to 3). Before, seed 1 was still at the stair after 140 s with three of four down, and seed 3 needed 206 s to reach the wall.
9. 4cf39632 **13 film 1, `tips`: no barrel beside the lens.** `bridge.ts`, `west.test.ts`.
   The two rear barrels never slid off: posts and side wall held them beside him, where the lens is. They stand on the bridge now and go with the rest. **The tower behind the lens is not solved by this**, see "Needs from others", 1.
10. 65fd6b6b **13 film 3: two neighbours at the wall.** `bridge.ts`, `index.ts`, NOTES, `west.test.ts`. Left and right of him, behind the sandbags when the bridge comes, forward again to see it go.
11. b238868b **13 film 2: a hurt man to carry out of the way while the towers come.** The same files, `lines.ts`, one row in SIGNALS. Goes on top of 10; leave it out if the count says so.
   He lies where the bridge will come down; the mark leads to him and to a safe place. The bridge waits for it, 15 s at most. New line, not voiced: student, "He’s hurt, and it’ll come down right on him! Get him back from the wall!"
   **Watch the fight after it.** `across`, alone, seeds 1, 2, 3, 5: 44, 19, 21, 38 s and no downs before; 25, 15, 29, 60 s after, and seed 5 went down twice. Too few to tell from chance.
12. 9da802c6 **13 film 1: the tower is in the picture when it tips.** `bridge.ts`, NOTES, `west.test.ts`. Goes onto cloud/next (1c7ebed4) by itself, tried; item 11 is not needed for it.
   - `tips` waited 2.4 s and then for somebody on the bridge. Whoever ran at once came to its end just as it tipped, dropped onto the torn edge and hung there under panel 753 while the tower leaned. Now it leans 1.3 s after the hook bites, as soon as he looks along the bridge.
   - `falls` could begin while he hung there. Whoever hangs or pulls himself up is not home yet, and the tower waits for him.
   - Proof, all against 1c7ebed4, seeds 1 to 3. A person who hears "run", turns, runs and lets the mouse go (`RUN=1`, `zz-lens.ts`), in `tips`: tower's step box covered 42 / 44 / 46 % before, 0 / 0 / 0 % now; something within 1.5 m 60 / 58 / 56 % before, 4 / 4 / 4 % now. The tower itself is in 73 to 75 % of his pictures; it was in all of them before, but half hidden.
   - `lab moments 13 --draw`, seeds 1 to 3, each of the seven habits: nothing missed that counts, all steps under the bar. `falls` for "plays along": 6 / 29 / 0 % blocked before, 0 / 4 / 0 % now. Highest single seeds: "runs back" 13 % of `tips`, "plays along" 5 % of `look back`.
   - "Runs back" (jumps on with a hand on the mouse), tower itself in the picture during `tips`: 46 / 34 / 35 % before, 64 / 54 / 35 % now.
   - Closest to a miss: "plays along", seed 3, has `falls` in sight for 54 % (more than half is needed; 96 % before). He turns his back for two seconds, nothing hides the tower.
   - The price: who never lets go of the forward key (`KEYS=1`, seed 1) falls over the edge again and again, and `tips` then lasts its full 26 s instead of 5.
   - Two new tests, both fail on the old code.

## Tested
Mission 13 on 9da802c6: west 23, turn-13 25, life-13 29, home-13 5, c-signals 16, net/life 11, net/together 18, all pass, types clean. On cloud/next with this commit alone: west 22, home-13 5, c-signals 16. For 14 and 15, unchanged since:
west 15, life-13 29, turn-13 25, home-13 5, gym 27, life-15 39, blanco-15 29, stairs-15 11, ground-15 3, well-15 2, office 10, office-bench 16, screen-14 10, stair-14 2, life-14 37, voice-14 5: all pass on the last code commit of their mission. Types clean. The `acts` suite was not run.
**way-14: 15 pass, 1 fails** ("along before the muzzle", 34 lost with seed 2). It fails the same way on 0db20099, before my first change.

## For the testers
All on the last commit of this branch. For 13, item 12 changes the end of `tower`: count with it.
0. **First: 13, `npm run lab -- acts`**, alone 8 games, with four 4 games. Bars: nobody put at the goal in `out` or `tower`; nobody still for more than 20 s in them; `tower` with four under five minutes in every game; longest quiet 15 s.
   And for item 11: downs and seconds in `across`, alone, 8 seeds on 65fd6b6b and on b238868b. Bar: no more downs than without it.
1. Strangers: `npm run -s lab -- 13 --who stranger --seeds 3 --budget 1500`, the same with 14. Bar: `rain`, `store` and `gun` alone in 3 of 3; `tower` and `site`: tell me where he stands when he is lost.
2. 15, whole games with the disobedient players, alone, 5 seeds. Bar: `ride` and `duel` played in 5 of 5, all finish. Tell me the minutes of whoever goes up the hill first.
   My one try of a whole game (person, alone, seed 1, before item 5): finished in 8.2 min, every step in order, no downs.

## Pictures, please
0. 13 `tower`, film from the first look over the wall to the fall, alone and played like a person who runs forwards: does he see his neighbours, is the hurt man understood, what hides him in `tips`?
1. 13 `rain`, second 5, from (-466, 6, 52) to (-487, 8, 35): can one see the lamps on the steps?
2. 13 `rain`, from (-553, 11.2, 0) to (-568, 11, -1): the lamp in the west doors. Too bright?
3. 13 `tower`, second 10, from (-594, 15, -49) to (-603, 17, -10): the dark bus and queue, the lit garage. Too dark for the queue?
4. 14 `store`, second 5, from (-651, -3.5, 221) to (-636, -3.5, 208): do the poles stand free in the passage?
5. 15 `officers`, second 15, from (-1312, 21.3, 160) to (-1303, 21.7, 191): the first fire and its men. Does the fire stand on the grass?

## Needs from others
0a. **Locomotion, camera in 13 `tips`** (from signal `bridge/tips` until step `falls`, 5 to 20 s). He can only run one way, along the bridge to the garage, so a lens behind him has the tower behind it. Measured with item 12: the tower itself is in 73 to 75 % of the pictures of `tips` for a person who runs and lets the mouse go, 35 to 64 % for one with a hand on the mouse. What is left is the time he runs with it behind him. **Still wanted, no longer urgent.**
   Wanted: the lens stands on the deck at about (-609.5, 27.2, -40.0), left of the bridge's end, and looks at `aboard(0, 14, -3)`: he runs towards it, three quarters from the front, the tower goes over behind him. "Forward" has to stay the direction he was running in, or he turns round and runs back into the tower; that is why I did not simply move the step's box. Nothing within 1.5 m of that place.
   The same for `taut`: he stands between the posts, the lens (3.3 m behind) outside the rear ones. Something within 1.5 m is in the picture 3 to 17 % of `taut` and 0 to 7 % of `tips` (bar 5 %), nearly always the tower's own wood.
0b. **Gladiator**: the chain with the eye (`siege/index.ts`, `gear`) and the two chains of the bridge (`recipe.ts`, line 144) pass within 1.5 m of the lens in `taut` and `tips`. Hide a chain while the lens is that near, or let it end higher.
0c. **Test lab**: done, your check in `lab moments` does it. One thing it cannot tell: whether the tower itself is in the picture or only the box of the step; `zz-lens.ts` counts that.
1. **Test lab, `tools/lab/stranger.ts`**: (a) he counts a lamp as reached when he is within 2.6 m seen from above, on whatever storey. In a stairwell he "reaches" lamps he stands under and turns back. With a check of the height (0.6 m, tried here, not committed) he got 12 m up in 14 `site` in 2 of 3 seeds. (b) His first look comes at tick 15, but he chooses at tick 1 with an empty list, so he always starts with up to 14 s in any direction.
2. **Level engine**: a way for a mission to say that a vehicle cannot be boarded. In 13 `tower` the screen offers "Drive" at the bus, and the driver throws everybody out.

## Open
- 13: the horn of the bus is a sound only; the lab's stranger cannot hear it, a person can.
- 15 `ready`: the stranger tool does not find the horn, 5 m up on the climbing wall (1 of 3 found, by noise). Same limit of the tool as above, so I changed nothing. `stable` 3 of 3.
- 15 `officers`: the test player sometimes walks to the far end of the gallery and stands there 15 to 30 s. Not looked at.
- Lamps in 13 `tower` and the poles in 14 and the moved fire in 15 have not been seen by anybody yet.
