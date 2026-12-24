state: ready
step: mission 4, life: four of ten are done and tested. The other six come next.

## Take over
- `content/missions/04-new-year/life.ts`, `src/client/stage/missions/04-life.ts`, `tests/missions/life-04.test.ts`, the part "Life" in the mission's NOTES.md and in section 04 of SIGNALS.md.
- The hook lines in `content/missions/04-new-year/index.ts`. They are on this branch, tested. There are seven:
  - `import { life, lifeProps, lifeSetup } from './life.ts';`
  - in each of the four acts `always(life, evening, …)`: `life` comes first, because `evening` listens for one of its signals in the same tick.
  - `...lifeSetup,` as the last line of `setup`
  - `...lifeProps,` as the last line of `props`
- The situations are 1 the line, 2 the fall, 3 Walter's corner, 4 the Guild's dogs. All four make one round easier for somebody who has looked around first. The table in NOTES.md says how.

## Tested
- `tests/missions/life-04.test.ts`: 23 of 23. Without a player, every way of meeting each of the four, save and restore, a late joiner, the end of the show, reachable places, and what is drawn.
- `lab -- moments 04`: identical to the output before I began, character for character.
- `lab -- 04 --seeds 3 --budget 300`: before 41 games, each of the 34 ordinary ones finished. See below for after.
- `tests/sim`: 11 of 644 fail on `build` before any change of mine, and the same 11 after it. Their numbers in the run: 5, 164, 185, 214, 250, 450, 451, 464, 470, 578, 608. Number 250 is "a pedestrian cannot walk through an empty sedan".
- Not tested: how anything looks. Nothing has been drawn yet except in the test, which counts and measures it.

## Pictures, please
At the hour of the mission, act `Below`, with nobody shooting. World metres.
1. The line, 40 s after the start: camera (1333.9, −34.5, −229.2), target (1339.4, −35.4, −214.9). Do his hands meet the handle, and is the paint too bright for a cellar?
2. Walter's wall: camera (1357.4, −34.4, −208.2), target (1359.6, −34.7, −209.1). Can one read the ring, the cross and the eleven strokes by one candle?
3. The fall, 27 s after the start: camera (1345.9, −34.5, −226.5), target (1352.1, −35.3, −225.4).
4. The dogs, 38 s after the start: camera (1335.6, −34.6, −242.0), target (1330.8, −35.7, −246.6).

The film of 60 s in which nobody shoots comes with the ten.

## Needs from others
- `src/client/stage/missions/04.ts`: `import { life } from './04-life.ts';` and `life(f);` as the last statement of the score. Without it the line, the chalk, the dogs' bucket and the candles are not drawn, and everything still works.
- Residents: a groundsman, an old hand in work clothes with white on his trousers. Until then he is `janitor`.
- Sound: a bark of three dogs for `dogs/bark`, a rattle of a small wheel for the line machine, plaster for `wall/gone`.

## Open
- `index.ts` waits for its owner's answer, as agreed.
