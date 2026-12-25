state: working
step: the page is there (docs/handoff/too-easy/page.md). Missions 4, 6 and 2 are done, now 07, then 03, 05

## Take over
- Mission 2, alone and with four. Commit 71be7f36, files `content/missions/02-toll-road/{index,tug}.ts`, `tests/missions/toll-road.test.ts`. Goes in by itself. Proof: tug, trap and strip 33 of 33, toll-road all but one that was red before (see Needs), types clean. One game each: four 1.0 downs before, 2.5 after (one restart); alone 0 before and after, but act `batteries` from its beginning put him down in two of four short tries, before in none of two.
- Mission 6, alone and with four. Commit a76f2c2a, files `content/missions/06-home-court/{army,index,people,places,roof}.ts`, `tests/missions/home-court.test.ts`. Goes in by itself. Proof: all 83 tests of the mission, the 10 of every.ts, types clean. One game each: alone 0 downs before, 0 and 1.0 after; four 0 before, 0.5 after; act `dark` alone 0 to 38 health lost a minute before, 103 to 110 after. Not counted yet.
- Mission 4, three and four players: no wound is given back in the middle of a round. Commit c9d77db8, files `content/missions/04-new-year/evening.ts`, `tests/missions/gladiator.test.ts`. Goes in by itself. Proof: alone, seed 1, the same game to the last number (zz-easy print c19df59f before and after); the test 'it is a show…' checks one to four; one game with four: 0 downs before, 3 after. Not counted yet, see below.

## For the testers
1. c9d77db8, mission 04, all acts (`npm run -s lab -- acts`), four seeds 1 to 4, after; before = 33a54867. Alone seeds 1 to 8 once, to see that nothing changed. Bar: four 1.5 to 3 downs of one player in ten minutes, alone as before, no fewer finished games, never more than two blows from close by at one player at once.
2. a76f2c2a, mission 06, all acts, alone seeds 1 to 8 and four seeds 1 to 4, before (c9d77db8) and after. Bar: alone 0.8 to 1.5, four 1.5 to 3, no fewer finished games, never more than two blows from close by at one player at once.
3. 71be7f36, mission 02, all acts, alone seeds 1 to 8 and four seeds 1 to 4, before (a76f2c2a) and after. Bar as in 2. Please look at act `fare` alone as well: my player was once put at the goal there (2.1 minutes), before 1.7 minutes.

## Needs from others
- `pressure` or the Level engine: `tests/missions/toll-road.test.ts`, "whoever ends up on foot under the new bridge walks up the workmen's stair" is red since a06459f2 and 743baaa7 are in (red on 33a54867, green on origin/cloud/next alone). Four players stop at 2654.8, -31.4, -416.7.
