state: handoff
step: the lens in the breach is under the bar in both seeds I ran; one commit waits. The next session begins with docs/handoff/mission-16.md
## Take over
**8d4d8aeb, a way for the lens in `hand` and `meet`** (the lead's rule for big moments). One commit; everything before it is in cloud/next as 7f0539d6. It applies without a conflict on cloud/next d2286da2. Ready for the noon trial and for the breach film.
- Whoever of the town is in the line behind somebody who hangs at the heap goes 5 m back, behind the lens. A step aside put him before the next one.
- The two handrails on the steps in the gate go with the palisade. They stood alone in the gap afterwards.
- A friend with a player right beside him on the crest stays down in `look`.
Files: `content/missions/16-first-day/night.ts`, `src/client/stage/missions/16-first-day.ts`, `tests/missions/breach.test.ts` (one new test, red without the change). 920ef4b7 also adds three lines to NOTES.md, words only.
Proof on cloud/next d2286da2: types clean, first-day 26/26, breach 12/12, life-16 41/41, stage 46 pass, 11 skipped.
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
Lens check on cloud/next d2286da2 with 8d4d8aeb (the lab's player since 7dffbea6), all seven habits, share of a step's pictures:
| | light | goes | silence | meet | crush | hand | hold | turns | look |
|---|---|---|---|---|---|---|---|---|---|
| seed 1 | 1 | 0 | 0 | 2 | 1 | 4 | 1 | 0 | 2 % |
| seed 2 | 1 | 0 | 1 | 1 | 1 | 2 | 1 | 0 | 2 % |
The coordinator's count before (three seeds, the older player): `hand` 12, 12, 14; `meet` 4, 7, 11. Most of that way was gone with 7f0539d6 already. What 8d4d8aeb adds, same lab, player "stops", seeds 1 and 2: `hand` 5 and 5 % without it, 0 and 0 with it; `meet` 7 and 2 both ways.
One habit alone can still be over 5 % where the mean is not: "looks away" `hand` 10 % and "stops" `meet` 7 %, both seed 1.
**Not met, sight, seed 2 only:**
- `turns` by "runs back": 38 % of 9.1 s, as in the testers' count. He does not refuse there: he stands on the front steps of the heap and goes on shooting at those who run. One try, holding him on the upper edge while the tower falls, gave 44 %: taken out again. More would change the fight or the length.
- `light` by "shoots elsewhere": 4 % of 11.9 s. He looks away on purpose for 12 s, and the step is over before he stops. Only a longer step would help; not touched, as ordered.
"goes down", `light`, seed 2 is now just enough (50 %).
## For the testers
`wall` is counted (answers/wall-16.md), all bars met. Thank you.
1. cloud/next with 8d4d8aeb, mission 16, act `breach`: `npm run -s lab -- moments 16 --draw --seed 3`, all seven habits, alone (the lab adds the second player itself). Seeds 1 and 2 are counted above. Bar: lens under 5 % in every step.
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
  a) `look`, he goes down the east side of the heap (x -309, y -7): the heap (piece `heap`) comes between lens and player for 2 to 4 % of the step. In `hand` probably the same for whoever looks away from it (10 %, seed 1). The lens should go up over the edge there and not stay behind it.
  b) `look`, he runs to x -301, z 36: a steel column of Derrick (house 82, panel 2307) between lens and player.
  c) In `turns` somebody who stands at the north end of the heap (z 45 to 46) has a brick wall 1.4 m behind him, so the lens is that near. If he may be led two metres south in that step, tell me, then I do it.
- The look, note 3: `far/torch0` (1500 cd) stays as it is until the film of the repaired breach is seen. If it is still too warm: line `f.light('far/torch0', … 1500 * …)` in the stage file, that one number to 1000 or less.
- Film moments, part 3 (`src/client/stage/film/scenes/first-day.ts`, the last picture): the lead calls `lesson` a placeholder and wants the real one made together with you. What stands on my side now: with two to four players the first to sit down starts it, the others sit on `CLASS.crew` (order 1, 2, 0; places.ts). Your last shot looks at `CLASS.own` from the blackboard: please check that it holds all four. If you need somebody to turn, stand up or leave a chair free, tell me the second.
- Level engine: somebody who is helped up in burning ground goes down again within two seconds (`wall` alone, seed 3, 161 to 165 s). Whoever has just been helped up should not burn for about three seconds.
- Voices, when there are any again: cook, calling from upstairs, out of breath: "They're in the house! Somebody!"; raghav: "There's a beam across it. Cover me." and "There's a beam across it."; the six short ones in `lines.rope`, low, out of breath.
## Open
- `SHOOTS` in 4fc72800 (one man in every wave of `wall` shoots, counted apart from the two who strike) is in cloud/next and was part of the count that met the bars. If the Soldiers' change for all missions comes, it should count him too.
- About 50 of the 120 men of the crowd in the field (`mass`) begin inside Evans or a hand deep in the paving, far away in the dark. Not touched, because the film is about to be made.
- Note 6 on the breach film (clean grey blocks, all alike) is not begun, it was not in the order. They are probably my own `heap` pieces in breach.ts.
