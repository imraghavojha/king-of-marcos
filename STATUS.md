state: working
step: strangers without the marker in Below, Out and on the road; the sitter on the road, the jumper in Below. Balance with four and HUNT wait
## Take over
1. **The whole game alone under 13 minutes, and nobody hangs any more.** Commit 1c23a4a4, goes in by itself: content/missions/04-new-year/{index,evening,riders,champion,road}.ts, NOTES.md, CHAMPION.md, tests/missions/road-04.test.ts. No engine, no new content.
   - Round 2 stood still: a rider only charges from 11 m, and whoever chases them along the fence is always closer to all of them. No horn for 15 to 27 seconds, until the clock ended the round. Now the furthest one draws off across the ring and rides. He also stops 7 m behind the player instead of 9, and stands 2.8 s instead of 2, so that a knife reaches him.
   - "Alone, please": when Anselm comes for somebody alone, the levy goes home. He takes two good hits.
   - The marker in Below and in Out went through walls. Now from corner to corner: cell door, passage, tunnel; and out by the only gap in the second wall. In Out one game lost 75 s there.
   - On the road the marker led a driver into a parked car (30 s in every game). The ten walk 1.45 to 1.8 m/s instead of 1.15 to 1.5 and wait 25 s instead of 45.
   - The Champion: after a minute his horse goes down by itself at the end of a ride (before, up to 115 s in the saddle). On foot 50 s at most instead of 80. Whoever has lost round 3 or 4 once has it a third shorter, as it was in 1 and 2.
   - Round 3: nobody else is let in while the ring is still full. Shorter waits below, between the rounds and at the end of each.
Step 1 is in cloud/next (45e9b013). Nothing else to take over at the moment.
## Tested
- Commit 1c23a4a4:
- Four whole games alone, lab's person, seeds 1 to 4, on exactly this code: 11:32, 12:55, 11:48, 12:01 (on fff68294: 15:14, 18:01, 13:14, 14:15). Downs 1, 2, 0, 2. One game with four, before the last trims: 9:21, one down.
- Tests: gladiator 17/17, road-04 37/37, life-04 44/44, idle-04 3/3, types clean. In road-04 I changed expectations, because they described the old pace: the limits of two walks (120 to 200 s and 120 to 190 s, before 150 to 265 and 150 to 250), the speed of the group (1.1 to 1.7 m/s, before 0.8 to 1.35), the two paces of the one with the limp, one title.
- Not counted: more seeds, the big moment (moment.ts is untouched), strangers without the marker.
## For the testers
**Correction, tester-e: count 1c23a4a4, not 4514e7a3.** My order named the wrong commit. 4514e7a3 also changed the balance with four, is not in cloud/next and is taken back on this branch. cloud/next at 45e9b013 has the same mission 4 as 1c23a4a4 and is just as good.
1. Commit 1c23a4a4, mission 04, whole games act by act (zz-acts). Alone seeds 1 to 8, four players seeds 1 to 4. Bar: every game alone under 13:00; alone 1 to 2.5 downs in ten minutes, no game with more than two downs on the road or in Out; nobody helped on. With four only the number, no bar: the lead decides about it for all missions.
2. Same commit, `moments 04` with three seeds. Bar: seven of seven, every step above 60 %.
## Pictures, please
One, when a film is made anyway: mission 4, act "The road", 20 to 30 s after it begins, from the side of the ten, 6 m away. Does the one with the limp still limp at 1.45 m/s?
## Needs from others
Nothing.
## Open
- Balance with four: nothing from me until the lead has decided. My try is kept as commit 4514e7a3 (reverted): it gave 1.4 and 2.3 downs for each player in two games.
- Round 1 is mostly ended by the clock: the lab's person rarely beats Anselm in 24 s.
- The cart can still get caught: seed 4 stood about 25 s at another parked car, at 116, 8 in the stadium's metres, when the driver had turned back for the ten. Only the first car has a marker around it.
- HUNT stays false until answer 1 is here. The three riders who ask at the fire then go with the new road, as ordered.
- docs/handoff/mission-4/bowl-dbg.ts prints a whole game with rounds, riders, foes and goals; copy it to tests/missions/ to run it (seed, players, act to stop at).
