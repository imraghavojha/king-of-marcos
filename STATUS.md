state: handoff
step: the lead's five repairs of midnight are done in my files, a commit each. What the lens itself has to do is under "Needs from others". HUNT and the balance with four wait for your word
## Take over
**For the noon trial: 11c63d5c, the campaign frees the stadium again.** Goes in by itself: content/missions/{campaign.ts,SIGNALS.md}, tests/missions/{c-game,road-04}.test.ts. `stadium/encore` stays out: I took it out when the walk home came, because it lets off fireworks and the walk begins in silence. The signal of today is `road/end`: all of them are up at the town, and there is no way to win without it. The road test now also asks the campaign after each of its ways. On top of cloud/next 1f108cd4: c-game, c-signals, b-game 22/22, stage and the ear's signals 67/67, road-04 39/39, types clean.
- Whoever won mission 4 in a build without this has no freed stadium in the save, and gets it by winning it once more.
- src/client/audio/cues.ts:46 still knows `encore`. It does no harm, nothing sends it.

Steps 1 and 2 are in cloud/next (45e9b013, 1f108cd4). Steps 3 to 7 go in in this order; 6 needs 4 and 5, 7 needs 5 and 6. All five together with 11c63d5c apply cleanly on 1f108cd4: gladiator 18/18, life-04 44/44, road-04 39/39, idle-04, c-game and stage 51/51, types clean. None of them has to be in the noon trial, and nobody has seen any of them in a picture of the game yet.
2. **Without the marker one finds the way out of the stadium and home.** Commit c57e62f9 goes in by itself after step 1: content/missions/04-new-year/{index,road}.ts, src/client/stage/missions/{04,04-road,04-life}.ts, src/client/stage/bowl/concourse.ts, tests/missions/{gladiator,road-04}.test.ts. No new line, no new model, nothing in the engine, nothing in the balance.
   - Out: people from the queue stand with torches at the mouth of the tunnel, at the corner and at the gap in the second wall, and point: to the cells while people wait there, then to the door. A fire basket at the end of the tunnel. "Don't leave us!" now comes from the mouth of the tunnel. Before, it came from the middle of the grass and called everybody the wrong way.
   - The road: a fire basket and somebody who points at the edge of the road above the bank, a torch half way, a torch and somebody sitting where one sees the town. Behind them it is dark: candles, torch and breaker lamp in the stadium are out, and "Go on ahead" no longer comes from the empty cell.
   - A real fault: whoever had been at the top and turned round for the others could miss them. They stood up there, all ten, and the mission did not end. Now it does (within 45 m).
   - The jumper in Below: squeezed in beside the lockers (z 9 to 9.5) he counted as outside the cell, and the marker went through the wall.
3. **Lettering (repair 4).** Commit c29d6c6a: src/client/stage/bowl/drapes.ts. No file of the city is the cause: its letters are not mirrored, and none is seen from behind from eight places on the tower and the grass (stadium mesh drawn in software). The cause was my own cloths. They were painted the wrong way round, and three of them cut the inscription on the parapet into scraps ("198", "ATIONAL", "AMPION"). Now they are the right way round and hang below it.
4. **Rope (repair 1).** Commit f2da2632: src/client/stage/bowl/{ropes,watchtower}.ts. Three round strands laid round each other, 24 to 30 mm, snug to the post, ends tucked under the next turn. All ropes of the tower. The near tower has 118,000 triangles instead of 18,600, only within 15 m and not on Low. If that costs too much: `near: false` in ropes.ts makes one plain round line of it.
5. **Fireworks, my half (repair 3).** Commit 8c690151: moment.ts, gladiator.test.ts. Each shell also lit a petrol fire of 4.9 m in the sky for seven seconds. Those twelve are gone. The yellow ball in the shell itself is in effects.ts, see "Needs from others".
6. **Who stands in the lens (repair 2).** Commit 71b6a1dd: moment.ts, stage/stand.ts, bowl/watchtower.ts, gladiator.test.ts, docs/handoff/mission-4/lens-dbg.ts. The hoist hangs below the deck, ladder and corner post are shorter, the marshals aboard make room, the players land beside the wreck and not in it, the crowd parts 2 m round the lens, the evening's dead are taken off the landing place and out of the tunnel. Share of time with something within 1.5 m of the lens and in the picture:

   | step | before, seed 2 | now, seeds 2, 5, 7 |
   |---|---|---|
   | midnight | 84 % | 0, 0, 0 |
   | mast | 59 % | 2, 0, 0 |
   | tips | 32 % | **7, 8**, 0 |
   | thousands | 93 % | **9, 11, 8** |
   | tunnel | 14 % | 3, 3, 2 |
   | look back | 9 % | 0, 0, 0 |

   The bar of 5 % is not met in "tips" and "thousands". What is left is one second, 14.0 to 15.7 after midnight, when the lens falls through the tipping deck. That is the lens, not who stands there. Measured with my own script (real camera, lab's person, real crowd), not with your check, which I do not have yet.
7. **Warm-up (repair 5).** Commit 3ad9e331: moment.ts, bowl/tower.ts, stage/missions/04.ts, gladiator.test.ts. While they climb (in the test more than 2 s before midnight), one shell goes off 1.5 km under the ground, so sparks, flash, light and sound have been used once. Falling mast, stump, beam, colours, the salvo's rockets and the light in the sky are drawn at no size. **Frame times are not measured**: that needs the film. Not warmed: the shadow of the mast's lamps, 3 s after midnight, because it cannot be drawn without being seen.
## Tested
- Steps 3 to 7, on 3ad9e331: gladiator 18/18, life-04 44/44, road-04 39/39, idle-04 3/3, stage 46/46, types clean. `moments 04`, one seed: seven of seven in every step.
- Step 2, on exactly this code: gladiator 18/18, road-04 39/39, life-04 44/44, idle-04 3/3 (three tests are new; the one that counts the seven fires now leaves the new basket out). Types clean.
- Strangers, whole games, seeds 1 to 4. Below, the bowl and the tower: 4 of 4 alone. Out: 3 of 4 alone, in 53 to 78 s. The road: 3 of 4 alone, in 137 to 157 s. Before, on seed 1, both Out and the road needed the marker.
  - Seed 1, Out: he crouches in a corner of the tunnel at 43, 48 for four minutes and presses nothing, with 6 to 20 m free around him. That is the lab's stranger, not the place.
  - Seed 4, the road: lost at the top, 33 m from the end. Not looked into.
- Jumper: 2 of 2, no rule broken (before: "out of reach" on seed 1). Sitter: 2 of 2 now and 4 of 4 before my change; I could not make him get stuck, so nothing was changed for him.
- Commit 1c23a4a4:
- Four whole games alone, lab's person, seeds 1 to 4, on exactly this code: 11:32, 12:55, 11:48, 12:01 (on fff68294: 15:14, 18:01, 13:14, 14:15). Downs 1, 2, 0, 2. One game with four, before the last trims: 9:21, one down.
- Tests: gladiator 17/17, road-04 37/37, life-04 44/44, idle-04 3/3, types clean. In road-04 I changed expectations, because they described the old pace: the limits of two walks (120 to 200 s and 120 to 190 s, before 150 to 265 and 150 to 250), the speed of the group (1.1 to 1.7 m/s, before 0.8 to 1.35), the two paces of the one with the limp, one title.
## For the testers
The count of 1c23a4a4 is in (answers/gladiator.md, tester-e): thank you.
1. Commit c57e62f9, mission 04, `lab 04 --who stranger --seeds 6`. Bar: nobody lost in Below, Out or on the road in five of six.
2. Commit 3ad9e331, mission 04, act "The tower", all players of the lab: `moments 04`, seeds 1 to 3. Bar: seven of seven, every step above 60 % ("thousands" was below it in all three on 1c23a4a4; the landing place and the view have moved by a metre since), and under 5 % near the lens once that check is in.
## Pictures, please
Midnight again, on 3ad9e331, the film as last time with `--alone` for frame times. Seconds after midnight:
- 0:00 to 0:03: how many pictures over 50 ms, and how long the one at the first shell is (192 ms before).
- 0:11, 0:14, 0:26, one sharp still each: which words can be read on the stand? If one is still backwards, I need that still.
- 0:11: the lashings. 0:11 to 0:17: is there still yellow in the middle of a shell?
- 0:14 to 0:16: the lens goes through the deck. 0:21 to 0:25 and 0:33 to 0:38: is it free now, and does the crowd parting look natural or like a gap that walks along?
Act "Out", from the grass at 25, 46, looking at the tunnel: does one see the torch, the one who points and the basket behind them? And act "The road", from the fire at 195, -65, looking up at 206, -99: is the basket at the edge of the road the brightest thing, and do its feet stand on the ground? The same for the torches at 180, -105 and 147, -98. (Stadium metres.)
One, when a film is made anyway: mission 4, act "The road", 20 to 30 s after it begins, from the side of the ten, 6 m away. Does the one with the limp still limp at 1.45 m/s?
## Needs from others
**Locomotion, the lens (camera.ts, ChaseCamera).** Metres of the stadium (x, height, z), seconds after midnight.
1. 12 to 16 s, while deck and players slide: pitch goes to -30 to -54 degrees and the lens sinks through deck and rail. At 14 s it is at -35, 15.5, 38 with the player at -37, 12.2, 39; at 15 s at -44, 6, 37 to 42, with the boards 0.1 to 0.5 m away. It should leave the deck before it tips: from 12.5 s on at least 2.5 m clear of any board of the piece `tower`, on the side of +z or above, never below the player, pitch no steeper than -25, and the stand the tower falls on (-52, 7, 49) in the picture until 16 s.
2. 16 to 22 s, on the grass: player at -40, 0.1, 46, lens at -37, 0.7, 44.8. That place is free now (2 m to the wreck). Please keep it: straight behind, not lower than 0.6 m, not further towards z 43.
3. 23 to 35 s, carried along: 3 to 4 m behind, 0.9 to 1.3 m high. On the grass 2 m to either side are free. From x 37 on the tunnel is narrow: there it should stay on the middle line, z 45.3 to 46.9.
4. For every big moment: whoever stands within 1.2 m of the lens fades, soldiers too. Today army/index.ts `atLens` does it only for a player who is down.

**Combat, effects.ts:429 to 447, the firework.** Every third spark is 0xffce73 at speed 10 instead of 19 and lives as long as the others: that is the yellow ball in the middle. Same speed as the rest, or leave them out. The six puffs of smoke (alpha .29, growth 14) thinner, and lit by the next flash.

**Level engine, src/sim/combat.ts:534.** `ignite` for a firework only where it hits something or is near the ground. Then my clean-up in moment.ts (`shell`) can go.

**Whoever owns stage/things/beams.ts:19 to 32 and stage/siege/recipe.ts:35.** `towerLashing` and `cutLashing` (24 mm, five sides, not twisted) are seen from under a metre while one cuts them; `lash` is four loose rings with four sides and open ends. bowl/ropes.ts has `lashing`, `line` and `knot` for both.

**City, tools/city/heroes/stadium/model.mjs:234.** Not urgent: the name on the roof of the press box is half hidden by the edge when seen from below.
## Open
- Balance with four: nothing from me until the lead has decided. My try is kept as commit 4514e7a3 (reverted): it gave 1.4 and 2.3 downs for each player in two games.
- Round 1 is mostly ended by the clock: the lab's person rarely beats Anselm in 24 s.
- The cart can still get caught: seed 4 stood about 25 s at another parked car, at 116, 8 in the stadium's metres, when the driver had turned back for the ten. Only the first car has a marker around it.
- HUNT stays false and the balance with four untouched, until the common change is in, counted, and you give the word. The three riders at the fire go with HUNT.
- docs/handoff/mission-4/bowl-dbg.ts prints a whole game with rounds, riders, foes and goals; copy it to tests/missions/ to run it (seed, players, act to stop at).
