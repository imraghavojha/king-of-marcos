state: handoff
step: 13 `tower`, four, seed 8: done. A trap for a person, repaired in one commit, d19f296f. Four, seed 2 went worse in the one game I have of it: read "Not proven"

## Answer: 13 `tower`, two players, seed 6, 7:44
**A standstill of the lab's player, not a fight; the mark is what misleads it. No trap for a person, so nothing is changed.** One game, on 6130ad3ea; the help comes at 7:44 as counted.
- **5:44 to 6:04:** the first is down at the foot of the garage (-604.5, 14, -13.5) from 5:46; the second comes back down the stair to him.
- **6:04 to 7:18, the reason:** both walk about on the ground, height 14.0, round (-613, -4) and (-606, -8), 0.5 to 17 m from the mark on the flat. The mark is the landing over their heads, (-609.3, 17.7, -7.6), all that time. Nobody is down. There are 0 to 13 men within 25 m, mostly 1 to 5; at 6:34 and from 7:04 to 7:12 none or one, and the second has 66 health and a loaded gun and still stands under the landing.
- **7:18 to 7:44:** he goes up, the mark moves on at 7:25, he turns round at 7:29 for the first, who is down again. This last part is a fight, but the 120 s were used up below the landing.
- **Why the mark stays up there:** `upstairs` in `crowd.ts` goes back only when the highest one is 2.5 m below the last step passed. That step is the half landing at 16.17, so the limit is 13.67 and the ground is 14.0. It is the case "Left open, on purpose" below, now seen in a count.
- **For a person:** a nuisance. The foot of the stair is 2 to 5 m away and in sight, and he has walked up it a minute before.
- **If you want it mended all the same:** the limit 1.8 in place of 2.5, one number, and the mark goes to the foot of the stair. Neither written nor tried. It changes every game with a climb, so it needs its own count.
- The garage was whole in this game: d19f296f has nothing to do with it.

## Answer: 13 `tower`, four players, seed 8, 8:20 to 9:47
**A trap for a person too: the front of the garage's roof is gone, and with it the only place where the big moment begins.** Replayed on 6130ad3ea.
- **Why it is gone:** the crew shot the garage down themselves. A column holds 707, a round of theirs takes up to 108. Rounds that went past the men on the lowest storey broke four columns: 2:26, 2:27, 2:43 (behind the wall; all three decks above fell at 2:44) and 5:00 (the piece beside it, down at 5:01, as `tower` began). All four by the crew's guns, none by a blast or by men.
- **The place:** `street` begins when somebody stands at the wall, within 2.8 m of it (`wallside`). There is no floor there any more, nor for five metres and more behind it, from 24 m left of the bridge to 21 m right of it (map of the roof at 8:00). The mark hangs in the air at (-601, 24.9, -40.7).
- **The four:** nobody down, nobody under a flight, no man within 25 m. They come up the stair (7:36 to 8:00), run to the broken edge at about (-602, 24.9, -30), 10.5 to 11 m from the mark, and stay there from 8:05 on. One after the other falls or jumps down (8:11, 8:19, 8:40), walks round, climbs up again and stands at the same edge. At 9:47 the clock of 120 s runs out.
- **Repair:** columns, decks and stairs of the garage hold (`holds` in `bridge.ts`): 131, 398 and 16 pieces of that one building. Walls, windows, parapets and every other house break as before, and what the mission itself tears down still falls.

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
**New: d19f296f "13: the garage under the big moment cannot be shot down".** One commit on cloud/next a3c796cf, goes in by itself. Files: `content/missions/13-bus-loop/{bridge.ts,NOTES.md}`, `tests/missions/west.test.ts`. Nothing in `src/`.
Already in cloud/next (6130ad3ea): three commits, each goes in by itself in this order. On cloud/next 33ee3015, nothing in `src/` is touched. Files: `content/missions/13-bus-loop/{crowd,index}.ts`, `NOTES.md`, `tests/missions/west.test.ts`.
1. 520d9658 **13 `tower`: a crew that is on its way up the garage has its stair to itself after 25 s.** `crowd.ts` (`climb`), `index.ts`, NOTES, a test.
   **A trap for a person too.** Four, seed 4: they come to the stair at 4:44, one falls at its foot at 4:54. Nothing takes the men off that stair until somebody is on the roof, so the men of every street of the acts before come up behind them: 25 to 30 on and around the flights from 5:24 on. Whoever is helped up falls again, by 6:10 two of the four have four rounds left, and it never ends. The clock "nobody got nearer" runs out at 7:51.
   Now the men on the stair run after 25 s (a climb without trouble takes 25 to 30 s), as they do in `out` since 06ad220c. It ends when the bridge has come down.
2. b738785d **13 `out`: the mark goes back for whoever is left behind on the garage.** `crowd.ts` (`downstairs`), NOTES, a test. Found on the way, two players, seed 4.
   The mark goes before the first one down and stayed at the foot of the stair. The last one stood a flight and a half above it, saw it through the floor and pushed against the railing and was not down after two minutes: put at the goal at 11:04. For a person a nuisance more than a trap: he sees the stair. Now, after 12 s without a step, it leads the last one down.
3. 19423a06 **13: the first men after the tower come two seconds earlier** (`breath` of `out` 14 to 12). One number in `index.ts`.
4. 83cde9eb Comments and NOTES of step 1 only, two figures put right. Take it with 1.

## Tested
**d19f296f.** The new test fails without the repair and passes with it. On a3c796cf with it: west 29, home, life and turn 60 pass, types clean. Not run: the acts suite, the net tests. Games, one each, on 6130ad3ea with and without the repair:
| players, seed | without | with |
|---|---|---|
| four, 8 | 12:19, helped 9:47 and 10:47; `tower` 5:46 | 8:52, 2 downs, nobody helped |
| four, 4 | 8:16, 2 downs (19423a06) | 8:30, 3 downs, nobody helped |
| two, 5 | 10:09, 4 downs, 1 restart (19423a06) | 11:06, 1 down, nobody helped, but 20 s quiet in `out` at 8:49 |
| **four, 2** | **8:28, 3 downs, nobody helped** | **12:50, 13 downs, helped in `tower` 9:04** |
**I played more than ordered.** `--seeds 8` means seeds 1 to 8, not seed 8, so I ran four 1 to 4 and two 1 to 5 before I saw it, and stopped four 1 to 8. The others: four 1 and 3, two 1 to 4 finish between 7:50 and 9:41, nobody helped, longest quiet 13 s.
**Not proven: that four, seed 2 is chance.** Both games are the same until 2:42; then one deck slab falls without the repair and not with it, and the fight goes another way. With it the four have no ammunition from about 5:00 on and fight in the street in front of the garage, with 13 downs; at 9:04 they are on the stair, five men near. That is not this trap, but a crew without ammunition in `tower` is a thing of its own. I left it: not in the order. One game cannot say whether the repair makes it more frequent; the count can.

Before that, the three commits already in:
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
On d19f296f, mission 13, whole games, `npm run -s lab -- acts 13` (`--seeds 8` plays 1 to 8). Bar: all finish, nobody put at the goal, longest quiet 15 s.
1. Four players, seeds 1 to 8. Report downs in `tower` and its length. Seed 2 failed here (above): is it alone?
2. Two players, seeds 1 to 6. Seed 5 had 20 s quiet in `out` here.
3. Alone, seeds 1 to 8. Not played by me with this commit.

## Needs from others
To the lead: whether this goes in before the count of four players, because of seed 2 above. Also, from before: with two players seeds 4 and 5 lose everybody once in `tower` (6:36, 7:29) and begin again from the last save. Seed 4 falls on the loop, before the stair. That is the strength of the fight and not a standstill, so I left it.

## Pictures, please
None needed for this.
