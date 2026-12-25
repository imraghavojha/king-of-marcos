state: ready
step: the lead's note 5 on the breach film: the friends on the heap crouch and have something to do
## Take over
Two steps, apart from each other. Each applies to cloud/next 56a70991 by itself (tried with cherry-pick), in any order.
(a) **The repairs of the breach: 74d90fc3.** Waits for the film of the Mac, as you said. Files: `content/missions/16-first-day/{breach,friends,night}.ts`, `src/client/stage/missions/16-first-day.ts`.
    Proof on that commit alone: types clean, breach 5/5 (with your new test), first-day 21/21, life-16 41/41, stage 46 pass, 11 skipped. The 21 of 21 games of `moments` were counted on the Mac on the same breach.ts.
(b) **`wall`: d31da97f, then 4fc72800 on top of it.** Not before the count below. Files: `content/missions/16-first-day/{fray,friends,index,ladders,night}.ts`, the three lamps of the towers in the stage file, `tests/missions/first-day.test.ts`, `tools/lab/zz-wall.ts`.
    Proof: types clean, first-day 23/23 (two new), breach 5/5, life-16 41/41, stage 46 pass, 11 skipped.
(471e1e1b and 48688243 only sort the branch: leave them out.)
What a player goes through in (b) now: soup and faces without a marker, until the mechanic speaks of the basket. Men eleven seconds after the lamps. A friend calls him to a ladder as soon as one stands. In every wave one man with a crossbow, who shoots from behind the others: standing in the open behind the wall costs something. When a tower burns and one sees the host, one sentence, and quiet around it.
## Tested
`wall`, one or two seeds, before (d31da97f) and after (4fc72800):
| | near | attacked | health a minute | downs in 10 min |
|---|---|---|---|---|
| alone, seeds 1, 2, before | 63, 68 % | 2, 3 % | 35, 0 | 3.5, 0 |
| alone, seeds 1, 2, 3, after | 68, 55, 58 % | 17, 17, 10 % | 33, 66, 61 | 3.3, 0, 4.5 |
| four, seed 1, before | 70 % | 1 % | 3 | 0 |
| four, seeds 1, 2, after | 70, 70 % | 6, 11 % | 36, 30 | 1.7, 1.4 |
Seed 3 alone had 15 s of quiet: he ran 35 m back into the camp. In all others 9 s.
Not proven: that it is fun, that a real player finds cover from the crossbow, and how it is with two and three.
## For the testers
1. Commit 4fc72800, mission 16, act `wall`. `ONLY=wall sh tools/lab/zz-wall.sh 1 1 2 3 4 5 6`, the same with crew 4. Half a minute for each game; three at a time on four cores.
   Bar, mean of six: near 60 % or more; health a minute 40 to 80 (alone); downs in ten minutes 1 to 3 alone, 2 to 4 with four; longest quiet 10 s in at least five of six. The lines of JSON are enough, or the numbers with `docs/handoff/mission-16/scripts/wallsum.py`.
2. Commit 4fc72800, `npm run -s lab -- moments 16`, all seven habits, three seeds. Bar: six of seven see every step, nobody misses the first hit and the finish. (Last count 21 of 21.)
## Pictures, please
Only the film of the breach that already waits on the Mac, with 74d90fc3.
## Needs from others
- Whoever owns the tests: `tests/run.mjs` loads `tests/order.mjs` for long files, and that file is missing on cloud/next, build and here. As soon as life-16 stands in TABLE.md with its 100 s, it will fail as a whole.
- Level engine: somebody who is helped up in burning ground goes down again within two seconds (`wall` alone, seed 3, at 161 to 165 s: 0, up to 57, then nine every fifth of a second, 0). Whoever has just been helped up should not burn for about three seconds.
- Voices, when there are any again: cook, calling from upstairs, out of breath: "They're in the house! Somebody!" (today `callHouse` stands in for it).
## Open
Then note 7 (fire in the sky), the gate in `quad`, the rope, the last picture.
