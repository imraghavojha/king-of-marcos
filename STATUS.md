state: handoff
step: five orders are done: way-14 (98c9e26d), command (336b2d0b), one count for all close blows (bb90b913), the gateway of mission 4 (e00eef4b), the workmen's stair of mission 2 (7729b0d0). Counts for the testers below. Handover: docs/handoff/one-count.md

## The balance counts and the men who fall
**A man who runs away can be thrown off any edge, not only this one. But that is older than the balance step, and is the same with and without it, so the counts need not be done again because of it.**
- The line: `runFrom()` in `src/sim/army.ts` (called by `select()` for every man in the pose "flee", every fourth tick). It puts him 0.59 m further away from the nearest player and on whatever ground is below, however deep. `front.ts` and `drive.ts` have nothing to do with it: they only made it another game, in which somebody was still up there.
- One whole game of mission 8 with four, seed 1, men in that pose more than 1.2 m lower within one tick: 124 on cloud/next, 87 on this branch. Up to 5.9 m. Most of them in `battle`. Other missions were not looked at.
- Such a man is out of the fight already, and a player loses nothing by it. What I have not checked: whether some of them come back into the fight further down than they were.

## Take over
1. **Mission 14, the muzzle** (the commit "Mission 14: after the shot"). Files: `content/missions/14-office-hours/life.ts`, `way.ts`, `NOTES.md`, `tests/missions/way-14.test.ts`, `tools/lab/zz-muzzle.ts`.
   - **It was both, and the act more.** The 34 of seed 2 (cloud/next, build): levy #141 from the street, a thing thrown, tick 1042 and 1096, 3.4 and 5.2 s **after** the shot. The test's man did not step aside, he ran on for 25 m into the men coming up. With the 10 m rule it is 17 (tick 1040, a sword), so the test was green again by chance.
   - But whoever does what the act asks, six metres aside and stand there, lost 16 to 67 in 23 of 24 seeds, first 2.1 s after the shot (levy #7, seed 1, tick 1011, a stone). The act says "they run". The three recruits and the sergeant of the flag, and the queue for the stamp, stood up to fight instead: their own scene was over and took them out of the panic, the flag crew in the very tick of the shot.
   - Repaired: after the shot they run like everybody else. Before the shot every tick is as it was. Now 0 lost in 19 of 24 seeds; in the other five one bolt or two (34, 68) from a crossbowman 27 to 31 m off who never was in the scene, 3.2 s after the shot or later: an ordinary shot.
   - The test measures now: nothing before the shot with any of six seeds, nobody of the gun's own men fights 2.5 s after it, and six seeds together cost at most one bolt. Red before the repair ("#5 beside the gun fights 2.5 s after the shot").
2. **Mission 8, the gantry: 336b2d0b.** Files: `content/missions/08-command-performance/fight.ts`, `show.ts`, `tests/missions/command.test.ts`. Nothing in src/sim.
   - #132 did not stand there quietly, he was running away: the mission took him along the gantry at 4.8 m/s, and `runFrom()` pushed him back every fourth tick, so he hardly moved for three seconds. At tick 3300 the push went over the rail.
   - Now the mission alone moves whoever leaves a gantry, and he is gone behind the booth after three seconds, as it was meant.
   - A new test puts a man up there with the player in five places. It is red before (he is still there after five seconds).
3. **One count for all blows from close by: bb90b913.** Files: `src/sim/front.ts`, `src/sim/bosses/basis.ts`, `ride.ts`, `rider.ts`, `content/missions/04-new-year/champion.ts`, `riders.ts`, `content/missions/10-epiphany/captain.ts`, `tools/lab/zz-blows.ts`, `tests/sim/blows.test.ts`.
   - The soldiers were counted already. The heads of the army and the scripted riders were in no count. Now they ask for their turn (`turn()` in front.ts); whoever has to wait stays in his stance and gets the next free place; a blow that has begun is never stopped.
   - The new test is small (ten men and one head on a flat place). Before: three at once in 12 of 12 seeds, 13 to 173 ticks a minute. With it: never. The heads strike as often as before, the men a little less (44 to 56 a minute, before 44 to 63).
   - **The same to the last number**, every tick of the whole game: 04 alone seed 2, 04 with two seed 1, 10 alone seed 1, 15 alone seed 1. None of them had three at once before.
   - The tool was wrong as well: in mission 14 a looter with a gun counted as close by, though the simulation lets him shoot from 38 m. The cases of `learned` were two blows and a shot. zz-blows counts him as a shot now.
4. **Mission 4, the gateway: e00eef4b.** Files: `src/client/core/leaves.ts`, `content/missions/04-new-year/places.ts`, `NOTES.md`, `tests/missions/gate-04.test.ts`.
   - Two causes. 1337,-34.3,-184.2 is 0.35 m outside the tunnel's north wall: the stadium model draws both walls and has a shape only for the floor. 1331.5,-33,-181.8 is 1.2 m in front of the boards at the mouth, which are drawn 3.05 m high and were solid only to 2.9 m: the lens could go out over them. That the boards filled the picture there is worked out from the drawing, not seen.
   - **The walls are for the lens only, not for bodies.** I built them solid first and took that back: the players of the lab then reached the field 10 to 100 s later, and in single games not within three minutes. So they are in the list of things that are drawn and in nobody's way, but that the lens knows (as the open doors are). All four tunnels, for all have the same walls. The boards are solid as high as the tunnel.
   - Lens in or behind a wall: 248 of 400 views in the tunnel before. The test asks both places and 192 views: none any more.
   - Way to the field, second in which each is out: with four, seeds 1 to 6, and alone, seeds 1 to 5, within 4 s of before.
   - What stays: **a player can still walk through these walls.** The games are not the same to the last number, for the players of the lab look through this lens.
5. **Mission 2, the workmen's stair: 7729b0d0.** Files: `content/missions/02-toll-road/index.ts`, `tests/missions/toll-road.test.ts`. Nothing in src/sim. It goes in by itself, also without 3 and 4.
   - Nobody holds them there: no man within 3 m, 100 health all the way. **The marker called them back.** With the balance step the game runs a little differently, and one of the four falls off the stair (tick 585). Then Rosa's car stops for him (738), and the one marker they share went to its door because that was within 45 m on the map, thirteen metres below the other three. They turned round just below the top. 2654.75, -416.72 is only where the minute was over.
   - A person would have been sent down as well: it is the marker everybody sees. On cloud/next nobody falls in this game, so no car came.
   - Now it shows the car only to whoever is down on the road (below -26, as the cars themselves have it) and not on the stair. The red test is as it was. A new one asks the marker in five places on the stair and at its top; it is red before.

## Tested
way-14 16 of 16, life-14 and office-bench 54 of 54, office, screen, stair, voice 28 of 28, types clean.
command: 45 of 45, types clean.
One count: 13 files in tests/sim that touch it 170 of 170; gladiator, epiphany, life-04, road-04, idle-04 186 of 186. zz-blows with four, one try each: 04 seed 3 and 14 seed 2, no "!!".
Gateway: gate-04, gladiator, life-04, road-04, idle-04, blows, under and the tests of the lens 157 of 157, types clean. The two that ask for the lens are red before.

Stair of mission 2: toll-road 121 of 121, types clean. The commit alone, on 336b2d0b and on cloud/next: the red test and the new one green.

## For the testers
1. bb90b913, `zz-blows` (the new one) in 04, 13, 14 and 16, four players, seeds 1 to 8. Bar: no line with "!!".
2. bb90b913 against 336b2d0b: downs of 04 and 14, alone and four, seeds 1 to 8. Bar: not more than before.
3. e00eef4b against bb90b913: whole games of 04, alone and four, seeds 1 to 8: finished, length, downs. Bar: all finished, not more downs. One try each, seed 1: four 6 downs in 643 s (before 4 in 634), alone 2 downs in 829 s (before 0 in 692). One game says little, but it has to be counted.

## Pictures, please
Mission 4, act `Below`, from the walk under the stand (local 59.4, 40) round into the tunnel and out: 1. at the boards while they are shut, the view turned back to the walk (nothing of the boards may be in front of the lens); 2. in the middle of the tunnel, close along the north wall, looking to the field; 3. the two seconds after the boards go up.

## Needs from others
**The Level engine, one line in `runFrom()`, `src/sim/army.ts`**, before the line that asks `g.world.blocked(X, y, Z, 0.25, 1.6)`:
`if (y < v.y[i] - 1) continue;` (not over an edge; if there is one on every side he stays). Tried in a copy of cloud/pressure without my repair: "then they are given real swords" is green with this line alone. Not tried: anything else, and it changes every game in which somebody runs away near an edge.

## Questions for the lead
- On hard RULES allow three blows from close by. The one count keeps to that: is it meant?
- The tunnel walls of mission 4 solid for bodies as well? Then the marker has to lead round their end, the players of the lab have to find it, and the keeper with his dogs and the trainer need another way. Not a thing for Saturday.
