state: working
step: the lead's five repairs of midnight, a commit each: first the rope lashings on the tower (0:11), then fireworks, warm-up, who stands in the lens, letters. HUNT and the balance with four stay as they are until the word comes
## Take over
1. **The whole game alone under 13 minutes, and nobody hangs any more.** Commit 1c23a4a4, goes in by itself: content/missions/04-new-year/{index,evening,riders,champion,road}.ts, NOTES.md, CHAMPION.md, tests/missions/road-04.test.ts. No engine, no new content.
   - Round 2 stood still: a rider only charges from 11 m, and whoever chases them along the fence is always closer to all of them. No horn for 15 to 27 seconds, until the clock ended the round. Now the furthest one draws off across the ring and rides. He also stops 7 m behind the player instead of 9, and stands 2.8 s instead of 2, so that a knife reaches him.
   - "Alone, please": when Anselm comes for somebody alone, the levy goes home. He takes two good hits.
   - The marker in Below and in Out went through walls. Now from corner to corner: cell door, passage, tunnel; and out by the only gap in the second wall. In Out one game lost 75 s there.
   - On the road the marker led a driver into a parked car (30 s in every game). The ten walk 1.45 to 1.8 m/s instead of 1.15 to 1.5 and wait 25 s instead of 45.
   - The Champion: after a minute his horse goes down by itself at the end of a ride (before, up to 115 s in the saddle). On foot 50 s at most instead of 80. Whoever has lost round 3 or 4 once has it a third shorter, as it was in 1 and 2.
   - Round 3: nobody else is let in while the ring is still full. Shorter waits below, between the rounds and at the end of each.
Step 1 is in cloud/next (45e9b013).
2. **Without the marker one finds the way out of the stadium and home.** Commit c57e62f9 goes in by itself after step 1: content/missions/04-new-year/{index,road}.ts, src/client/stage/missions/{04,04-road,04-life}.ts, src/client/stage/bowl/concourse.ts, tests/missions/{gladiator,road-04}.test.ts. No new line, no new model, nothing in the engine, nothing in the balance.
   - Out: people from the queue stand with torches at the mouth of the tunnel, at the corner and at the gap in the second wall, and point: to the cells while people wait there, then to the door. A fire basket at the end of the tunnel. "Don't leave us!" now comes from the mouth of the tunnel. Before, it came from the middle of the grass and called everybody the wrong way.
   - The road: a fire basket and somebody who points at the edge of the road above the bank, a torch half way, a torch and somebody sitting where one sees the town. Behind them it is dark: candles, torch and breaker lamp in the stadium are out, and "Go on ahead" no longer comes from the empty cell.
   - A real fault: whoever had been at the top and turned round for the others could miss them. They stood up there, all ten, and the mission did not end. Now it does (within 45 m).
   - The jumper in Below: squeezed in beside the lockers (z 9 to 9.5) he counted as outside the cell, and the marker went through the wall.
## Tested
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
## Pictures, please
Act "Out", from the grass at 25, 46, looking at the tunnel: does one see the torch, the one who points and the basket behind them? And act "The road", from the fire at 195, -65, looking up at 206, -99: is the basket at the edge of the road the brightest thing, and do its feet stand on the ground? The same for the torches at 180, -105 and 147, -98. (Stadium metres.)
One, when a film is made anyway: mission 4, act "The road", 20 to 30 s after it begins, from the side of the ten, 6 m away. Does the one with the limp still limp at 1.45 m/s?
## Needs from others
Nothing.
## Open
- Balance with four: nothing from me until the lead has decided. My try is kept as commit 4514e7a3 (reverted): it gave 1.4 and 2.3 downs for each player in two games.
- Round 1 is mostly ended by the clock: the lab's person rarely beats Anselm in 24 s.
- The cart can still get caught: seed 4 stood about 25 s at another parked car, at 116, 8 in the stadium's metres, when the driver had turned back for the ten. Only the first car has a marker around it.
- **For the lead: HUNT.** The count: alone 11:11 to 12:21, downs 1, 1, 0, 2, 1, 1, 0, 4 (1.06 in ten minutes). Your condition was whole games under two downs: six of eight are. HUNT stays false until you say that this is enough, or that the bowl has to be safer first. The three riders at the fire go with it.
- From the same count: `moments 04` is not met: "thousands" is under 60 % in all three seeds, "look back" in seed 3. moment.ts is untouched since its last yes. Not begun, as nothing about it was ordered.
- docs/handoff/mission-4/bowl-dbg.ts prints a whole game with rounds, riders, foes and goals; copy it to tests/missions/ to run it (seed, players, act to stop at).
