state: handoff
step: everything ordered is done; waiting for the counts and for a look at pictures. The next session begins with docs/handoff/mission-16.md
## Take over
cloud/next already has the repairs of the breach, the friends on the heap and the gate. Four steps are left, each tried with cherry-pick on cloud/next b6448d47.
(a) **The climb: 79c8f363.** By itself. Whoever strayed half a metre from the way to the king's rope fell twelve metres into the attic. Files: `content/missions/16-first-day/places.ts`, `tests/missions/breach.test.ts` (a new test, fails without the change).
(b) **The king: 8f1b8cc0.** By itself. Files: `content/missions/16-first-day/{king,index,lines}.ts`, NOTES.md there, `content/missions/SIGNALS.md`, `src/client/audio/told.ts`, `src/client/stage/missions/16-first-day.ts`, `tests/missions/first-day.test.ts`.
    Proof of (a) and (b) together on cloud/next b6448d47: types clean, first-day 24/24, breach 8/8, life-16 41/41, stage 46 pass, 11 skipped.
(c) **Sound: aad7ce60.** By itself. One file, `src/client/audio/told.ts`: seven signals of mission 16 that SIGNALS.md describes were silent (ladders, the tower that stops, what the king lays down). Only sounds that exist. Nobody has heard it.
    Proof: in `tools/audio/listen/signals.test.mjs` no name of mission 16 is missing any more. Five of its 20 tests fail with and without this change, because of other missions.
(d) **`wall`: d31da97f, then 4fc72800.** Not before count 1 below. The second one stops at `tools/lab/zz-wall.ts`, which cloud/next does not have: `git rm --cached tools/lab/zz-wall.ts`, go on. Files: `content/missions/16-first-day/{fray,friends,index,ladders,night}.ts`, the stage file, `tests/missions/first-day.test.ts`.
    Proof of (b), (c), (d) together on cloud/next 0a474031: types clean, first-day 26/26, breach 7/7, life-16 41/41, stage 46 pass, 11 skipped. All four on this branch: the same, breach 8/8.
What a player goes through now:
- **Wall:** soup and faces without a marker until the mechanic speaks. Men eleven seconds after the lamps. A friend calls him to a ladder as soon as one stands. One man in every wave shoots a crossbow from behind the others. When a tower burns and one sees the host: one sentence, and quiet around it.
- **King:** the screen says "Hold the rope" from the moment he asks. After six seconds without a hand the surgeon says how. Nothing goes on by itself for a minute. Two pairs of hands are twice as fast. While he holds it, the people he set free take hold behind him, and one from each place says a few words. In class each of four has a chair.
## Tested
`wall`, before (d31da97f) and after (4fc72800):
| | near | attacked | health a minute | downs in 10 min |
|---|---|---|---|---|
| alone, seeds 1, 2, before | 63, 68 % | 2, 3 % | 35, 0 | 3.5, 0 |
| alone, seeds 1, 2, 3, after | 68, 55, 58 % | 17, 17, 10 % | 33, 66, 61 | 3.3, 0, 4.5 |
| four, seed 1, before | 70 % | 1 % | 3 | 0 |
| four, seeds 1, 2, after | 70, 70 % | 6, 11 % | 36, 30 | 1.7, 1.4 |
Rope: 26 s of holding alone, 13 s for two. Climb, one game each, seed 1: before, 2 of 4 players and the one alone fell through the hole on their way; after, nobody.
Not proven: that any of it is fun; `wall` with two and three; how the boards on the roof, the friends at the rope and four in the first row look; every sound.
## For the testers
1. Commit 79c8f363, mission 16, act `wall`: `ONLY=wall sh tools/lab/zz-wall.sh 1 1 2 3 4 5 6`, the same with crew 4. About half a minute a game, three at a time on four cores.
   Bar, mean of six: near 60 % or more; health a minute 40 to 80 (alone); downs in ten minutes 1 to 3 alone, 2 to 4 with four; longest quiet 10 s in at least five of six. One line for each game: `docs/handoff/mission-16/scripts/wallsum.py`.
2. Commit 79c8f363, act `breach`: `npm run -s lab -- moments 16`, all seven habits, three seeds. Bar: six of seven see every step, nobody misses the first hit and the finish. (Last count 21 of 21, before the friends on the heap.)
Do not count how long `king` lasts: the lab's player stands at the rope and never holds it, so he always waits the full minute (133 to 145 s).
## Pictures, please
1. `breach`, step `hold`, 4 s in, from behind the player: do the friends crouch, does the town behind them hold and carry?
2. `breach`, step `silence`, 2 s in, from the yard to the gap: does one see the logs under the signal fire? (note 7)
3. `king`, 20 s after the first hand on the rope, player's own camera, with friends set free. Then the roof from the ladder's top, looking west: do the new boards look like staging?
4. `class` with four players, the last camera: four in the first row, nobody inside anybody.
## Needs from others
- Film moments, part 3 (`src/client/stage/film/scenes/first-day.ts`, the last picture): the lead calls `lesson` a placeholder and wants the real one made together with you. What stands on my side now: with two to four players the first to sit down starts it, the others sit on `CLASS.crew` (order 1, 2, 0; places.ts). Your last shot looks at `CLASS.own` from the blackboard: please check that it holds all four. If you need somebody to turn, stand up or leave a chair free, tell me the second.
- Level engine: somebody who is helped up in burning ground goes down again within two seconds (`wall` alone, seed 3, 161 to 165 s). Whoever has just been helped up should not burn for about three seconds.
- Voices, when there are any again: cook, calling from upstairs, out of breath: "They're in the house! Somebody!"; raghav: "There's a beam across it. Cover me." and "There's a beam across it."; the six short ones in `lines.rope`, low, out of breath.
## Open
Note 6 on the breach film (clean grey blocks, all alike) is not begun, it was not in the order. They are probably my own `heap` pieces in breach.ts.
