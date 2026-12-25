state: handoff
step: note 3 and the rule for big moments are done on my side; waiting for the counts and for a look at pictures. The next session begins with docs/handoff/mission-16.md
## Take over
Climb, king, sound and `wall` are in cloud/next. Five commits are new, in this order; they apply without a conflict on cloud/next 5e3642f0. **3 to 5 change what the breach film shows: please take them before it is made.**
1. **1af845ec, the hill.** 220 of the 1250 kneeling men were inside two buildings or in the paving. Files: `content/missions/16-first-day/{night,places}.ts`, `tests/missions/breach.test.ts`.
2. **34545551, the three red ground tests.** After 1. The records were out of date, the ground is right: only the changed points are new. The Quad's walk lies 12 cm above the bare earth there; walked both ways, free. Files: `tools/city/heroes/quad-academic/keep.json`, `quad-flowers/before.json`, `quad-centennial/before.json`.
3. **d49a48b8, note 3: cold light from the west.** One of the two work lamps stood inside Derrick's wall. Both now hang high on the houses beside the yard and aim at the heap; the one by the door stays for the yard. Cold light on a back on the crest: 4 to 5 lux before, 11 to 19 now (orange from the south 3 to 9). Files: the stage file, `breach.test.ts`.
4. **d5a51d11, the rule for big moments.** The wreck of the second tower lay along the heap, so the lens hung 0.6 to 2 m behind him while the first tower fell: now 5 m. In the last four seconds of `crush` the game itself turned the view round to the west: now it stays on the gap. Friends, men and townspeople are out of the way. Files: `content/missions/16-first-day/{breach,friends}.ts`, the stage file, `breach.test.ts`.
5. **0307ad30**, the rest of 4: the lane follows his view, the friends in the south are on the steps. Files: `friends.ts`, the stage file.
Proof, all five on cloud/next 5e3642f0: types clean, first-day 26/26, breach 11/11, life-16 41/41, stage 46 pass, 11 skipped; `places` of academic 7/7, evans 9/9, nueces 7/7, brazos 7/7 (on the branch).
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
Lens check of the lab (21cc633c), share of a step in which something within 1.5 m hides him or what matters, two or three seeds, after:
- plays along, stops: every step under 5 %, except `look` 17 % with seed 2 of "plays along" (he stands among the friends in the north).
- looks away: `hand` 19 and 10 % (5 and 5 before), mostly the heap itself. runs back: `look` 6 and 8 %, `crush` 12 and 0 %.
- Not counted by me: shoots elsewhere, stays behind.
Does everybody still see every step? All seven habits, three seeds: yes, but for "goes down", seed 2, `light` 49 % (the same before), and "stays behind", seed 3, second player, `hand` 20 % of the picture's height (22 before, 25 needed). "shoots elsewhere" only with an earlier state of 4.
## For the testers
1. Commit 0307ad30, mission 16, act `wall`: `ONLY=wall sh tools/lab/zz-wall.sh 1 1 2 3 4 5 6`, the same with crew 4. About half a minute a game, three at a time on four cores.
   Bar, mean of six: near 60 % or more; health a minute 40 to 80 (alone); downs in ten minutes 1 to 3 alone, 2 to 4 with four; longest quiet 10 s in at least five of six. One line for each game: `docs/handoff/mission-16/scripts/wallsum.py`.
2. cloud/next with commits 1 to 5, act `breach`: `npm run -s lab -- moments 16`, all seven habits, seeds 1 to 3, alone (the lab adds the second player itself). Bar: six of seven see every step, nobody misses the first hit and the finish; lens check under 5 % in every step.
Do not count how long `king` lasts: the lab's player stands at the rope and never holds it, so he always waits the full minute (133 to 145 s).
## Pictures, please
1. `breach`, step `hold`, 4 s in, player's own camera: is the back of the player cold and the side towards the tower orange? Do the friends crouch, does the town behind them hold and carry?
2. `breach`, step `turns`, from its start to the landing (8 s of film), player's own camera: is the falling tower in the picture and the lens free? Where does the wreck of the second tower lie (it should be out in the field, its loose planks stay by the gate)?
3. `breach`, step `crush`, the last 5 s (film), player's own camera: does the view stay on the gap?
4. `breach`, step `silence`, 2 s in, from the yard to the gap: the logs under the signal fire (note 7), and one work lamp on each house: do they look as if they hung there?
5. `hill`, 5 s in, from the walk near (-62, -3) looking east: does everybody kneel on the paving?
6. `king`, 20 s after the first hand on the rope, player's own camera, with friends set free. Then the roof from the ladder's top, looking west: do the new boards look like staging?
7. `class` with four players, the last camera: four in the first row, nobody inside anybody.
## Needs from others
- Locomotion, the lens in the breach. My side is free now; three cases are left that only the lens can solve:
  a) He hangs at the foot of the heap (`hand`, x -314.8, z 42.6) and looks away from it: the heap (piece `heap`) comes between lens and player for about 10 % of the step. In `look` the same when he goes down its east side (x -309, y -7). The lens should go up over the edge there and not stay behind it.
  b) `look`, he runs to x -301, z 36: a steel column of Derrick (house 82, panel 2307) between lens and player.
  c) In `turns` somebody who stands at the north end of the heap (z 45 to 46) has a brick wall 1.4 m behind him, so the lens is that near. If he may be led two metres south in that step, tell me, then I do it.
- The look: nothing for note 3 yet. If picture 1 is still all orange, the fire is stronger in the renderer than I reckon (90 cd for a square metre of flame, about 1 lux from the falling tower on the crest while it stands): then please tell me what `Hearths` really gives there.
- Film moments, part 3 (`src/client/stage/film/scenes/first-day.ts`, the last picture): the lead calls `lesson` a placeholder and wants the real one made together with you. What stands on my side now: with two to four players the first to sit down starts it, the others sit on `CLASS.crew` (order 1, 2, 0; places.ts). Your last shot looks at `CLASS.own` from the blackboard: please check that it holds all four. If you need somebody to turn, stand up or leave a chair free, tell me the second.
- Level engine: somebody who is helped up in burning ground goes down again within two seconds (`wall` alone, seed 3, 161 to 165 s). Whoever has just been helped up should not burn for about three seconds.
- Voices, when there are any again: cook, calling from upstairs, out of breath: "They're in the house! Somebody!"; raghav: "There's a beam across it. Cover me." and "There's a beam across it."; the six short ones in `lines.rope`, low, out of breath.
## Open
- **Balance, for you to decide.** `SHOOTS` in 4fc72800 (one man in every wave shoots, counted apart from the two who strike) and the larger waves were made before your decision that only the Soldiers change how many attack at once. It is in cloud/next. I leave it alone unless you want it out.
- About 50 of the 120 men of the crowd in the field (`mass`) begin inside Evans or a hand deep in the paving, far away in the dark. Not touched, because the film is about to be made.
- Note 6 on the breach film (clean grey blocks, all alike) is not begun, it was not in the order. They are probably my own `heap` pieces in breach.ts.
