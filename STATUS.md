state: ready
step: step 1 is there (alone under 13 minutes in my four games). Next: with four it is too easy (0.3 downs, goal 2 to 4.5). HUNT = true only after the testers' count
## Take over
1. **The whole game alone under 13 minutes, and nobody hangs any more.** Commit 1c23a4a4, goes in by itself: content/missions/04-new-year/{index,evening,riders,champion,road}.ts, NOTES.md, CHAMPION.md, tests/missions/road-04.test.ts. No engine, no new content.
   - Round 2 stood still: a rider only charges from 11 m, and whoever chases them along the fence is always closer to all of them. No horn for 15 to 27 seconds, until the clock ended the round. Now the furthest one draws off across the ring and rides. He also stops 7 m behind the player instead of 9, and stands 2.8 s instead of 2, so that a knife reaches him.
   - "Alone, please": when Anselm comes for somebody alone, the levy goes home. He takes two good hits.
   - The marker in Below and in Out went through walls. Now from corner to corner: cell door, passage, tunnel; and out by the only gap in the second wall. In Out one game lost 75 s there.
   - On the road the marker led a driver into a parked car (30 s in every game). The ten walk 1.45 to 1.8 m/s instead of 1.15 to 1.5 and wait 25 s instead of 45.
   - The Champion: after a minute his horse goes down by itself at the end of a ride (before, up to 115 s in the saddle). On foot 50 s at most instead of 80. Whoever has lost round 3 or 4 once has it a third shorter, as it was in 1 and 2.
   - Round 3: nobody else is let in while the ring is still full. Shorter waits below, between the rounds and at the end of each.
## Tested
- Four whole games alone, lab's person, seeds 1 to 4, on exactly this code: 11:32, 12:55, 11:48, 12:01 (on fff68294: 15:14, 18:01, 13:14, 14:15). Downs 1, 2, 0, 2. One game with four, before the last trims: 9:21, one down.
- Tests: gladiator 17/17, road-04 37/37, life-04 44/44, idle-04 3/3, types clean. In road-04 I changed four numbers and one title, because they said how slowly the ten walk.
- Not counted: more seeds, the big moment (moment.ts is untouched), strangers without the marker.
## For the testers
1. Commit 1c23a4a4, mission 04, whole games act by act (zz-acts). Alone seeds 1 to 8, four players seeds 1 to 4. Bar: every game alone under 13:00; alone 1 to 2.5 downs in ten minutes, no game with more than two downs on the road or in Out; nobody helped on. With four I expect too few downs, the number is what I need.
2. Same commit, `moments 04` with three seeds. Bar: seven of seven, every step above 60 %.
## Pictures, please
None yet. The lead's film of tonight's build comes first.
## Needs from others
Nothing.
## Open
- With four it is too easy (0.3 downs counted). Working on it.
- HUNT stays false until answer 1 is here. The three riders who ask at the fire then go with the new road, as ordered.
- docs/handoff/mission-4/bowl-dbg.ts prints a whole game with rounds, riders, foes and goals; copy it to tests/missions/ to run it (seed, players, act to stop at).
