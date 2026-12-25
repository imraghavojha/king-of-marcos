state: handoff
step: the stair after a restore is passable and looks as it is (below); nothing changed in the game, the testers' orders below stand

## Answer: 13 `tower`, two players, seed 5, 7:02 and 8:02 (thirteen-two.md)
**The stair is whole after the restore, and the picture shows the same as the simulation. A person would get up there. Nothing changed for it.**
Replayed on 51d5f44c2 with tester-q's own script; every second up to 8:10 is the same as in the trace.
- **The stair:** floor and headroom on all its flights, every half metre, are the same in every second of the game, before and after 6:16. No step, no rail and no landing is broken; the glass and walls beside it that were damaged come back as they were saved.
- **The picture:** the list a screen gets at the restore and the events after it, compared once a second with the simulation for all 1562 parts of the garage: 492 seconds, no difference. This is the way of the game alone in the browser; the start message of the server was not played.
- **Nothing stands on it:** no cask, no shield; bodies do not block. 0 to 4 men within 15 m.
- **What held them:** a fight at its foot, with two people. 7:02 the first is down, helped up by 7:09; both are on the flight at 7:12; 7:18 he is down again, and the second comes back down from 16.2 m to him and tries to help until he is dead at 7:39.
- **7:39 to 8:02:** the second stands at height 14.0 UNDER the upper flight, at (-607, 14, -5), not on it. The mark is the landing right above his head (17.7), because his friend has come back on that storey, 20 to 39 m away. The lab's player runs about below it. Out of that corner one can walk in six or seven of eight directions (tried from three spots, on today's commit).
- **Not the same as four, seed 4:** there was no restore in that game, and about 25 men stood on and around the flights.
- With the commits below the same seed goes another way and nobody is put at the goal (10:09, one restart). Up that stair after a restore: two, seed 4, restored at 6:36, on the roof by 7:21, already on the code before.
**Left open, on purpose:** for somebody on the ground the mark can still be the landing over his head while a friend is one storey up. He stands two metres from the lowest step, so it is a nuisance. Leading the lowest one instead would turn round those further up, which once cost nine minutes. If the testers find another case, that is the place: `upstairs` in `crowd.ts`.

## Take over
Three commits, each goes in by itself in this order. On cloud/next 33ee3015, nothing in `src/` is touched. Files: `content/missions/13-bus-loop/{crowd,index}.ts`, `NOTES.md`, `tests/missions/west.test.ts`.
1. 520d9658 **13 `tower`: a crew that is on its way up the garage has its stair to itself after 25 s.** `crowd.ts` (`climb`), `index.ts`, NOTES, a test.
   **A trap for a person too.** Four, seed 4: they come to the stair at 4:44, one falls at its foot at 4:54. Nothing takes the men off that stair until somebody is on the roof, so the men of every street of the acts before come up behind them: 25 to 30 on and around the flights from 5:24 on. Whoever is helped up falls again, by 6:10 two of the four have four rounds left, and it never ends. The clock "nobody got nearer" runs out at 7:51.
   Now the men on the stair run after 25 s (a climb without trouble takes 25 to 30 s), as they do in `out` since 06ad220c. It ends when the bridge has come down.
2. b738785d **13 `out`: the mark goes back for whoever is left behind on the garage.** `crowd.ts` (`downstairs`), NOTES, a test. Found on the way, two players, seed 4.
   The mark goes before the first one down and stayed at the foot of the stair. The last one stood a flight and a half above it, saw it through the floor and pushed against the railing and was not down after two minutes: put at the goal at 11:04. For a person a nuisance more than a trap: he sees the stair. Now, after 12 s without a step, it leads the last one down.
3. 19423a06 **13: the first men after the tower come two seconds earlier** (`breath` of `out` 14 to 12). One number in `index.ts`.
4. 83cde9eb Comments and NOTES of step 1 only, two figures put right. Take it with 1.

## Tested
One game each with zz-still.ts, "helped" = put at the goal:
| players, seed | before (33ee3015) | now (19423a06) |
|---|---|---|
| four, 4 | tester-r: 9:58, 13 downs, helped 7:51 and 8:51; `tower` 299 s | 8:16, 2 downs, nobody helped; `tower` 166 s |
| two, 1 | 8:22, 1 down, nobody helped | 7:50, 2 downs, nobody helped |
| two, 4 | no end by 10:20 (I stopped it), 8 downs, 1 restart. With step 1 alone: 12:43, helped in `out` 11:04 | with steps 1 and 2: 11:37, 7 downs, 1 restart, nobody helped. With 3 as well, just before a last small change to 2: 12:19, 9 downs, nobody helped |
| two, 5 | tester-q: helped 7:02 and 8:02 | 10:09, 4 downs, 1 restart, nobody helped |
`out` alone, longest quiet, `npm run lab -- acts`, seeds 3 and 6, with step 1 before and after step 3: seed 6 from 17.4 to 11.8 s. Seed 3 was already at 9.8 s after step 1, where the game goes another way, and stayed there: only seed 6 proves step 3.
Tests of 13: west 28, home, life and turn 60, all pass. The two new tests fail on the code before. Types clean. Not run: the acts suite, the net tests.
**Not proven:** single games. A changed game goes another way from there on, so seed for seed they show that the trap is gone, not how often there is another. Alone I played only seeds 3 and 6.

## For the testers
All on 19423a06, mission 13, whole games, `npm run -s lab -- acts 13`.
1. Four players, seeds 1 to 8 (`--crews 4 --seeds 1,2,3,4,5,6,7,8`). Bar: all finish, nobody put at the goal in any act. Report: downs in `tower`, its length.
2. Two players, seeds 1 to 6 (`--crews 2 --seeds 1,2,3,4,5,6`). Same bar. Report: restarts, and where both were down.
3. Alone, seeds 1 to 8. Bar: longest quiet in `out` 15 s, all finish, nobody put at the goal.

## Needs from others
Nothing blocks. To the lead: with two players seeds 4 and 5 lose everybody once in `tower` (6:36, 7:29) and begin again from the last save. Seed 4 falls on the loop, before the stair. That is the strength of the fight and not a standstill, so I left it.

## Pictures, please
None needed for this.
