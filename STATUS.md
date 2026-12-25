state: working
step: the page is there (docs/handoff/too-easy/page.md). Mission 4 is done, now 06, then 02, 07, 03, 05

## Take over
- Mission 4, three and four players: no wound is given back in the middle of a round. Commit c9d77db8, files `content/missions/04-new-year/evening.ts`, `tests/missions/gladiator.test.ts`. Goes in by itself. Proof: alone, seed 1, the same game to the last number (zz-easy print c19df59f before and after); the test 'it is a show…' checks one to four; one game with four: 0 downs before, 3 after. Not counted yet, see below.

## For the testers
1. c9d77db8, mission 04, all acts (`npm run -s lab -- acts`), four seeds 1 to 4, after; before = 33a54867. Alone seeds 1 to 8 once, to see that nothing changed. Bar: four 1.5 to 3 downs of one player in ten minutes, alone as before, no fewer finished games, never more than two blows from close by at one player at once.

## Needs from others
Nothing yet.
