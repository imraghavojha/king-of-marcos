state: handoff
step: the three things left in mission 11 are done, one try each. Two commits to take over, one order for tester-q. The step `falls` of the garage is not begun. Handover: docs/handoff/missions-11-12.md
## Take over
On top of cloud/next 848d9849; both merge into d7da451e without a conflict.
1. FOR THE NOON TRIAL OF FRIDAY, goes in by itself: 67211d2a "Mission 11: nothing stands still on the way home". Files: `content/missions/11-last-mile/` ahead, alone, crew, guest, index, riders, NOTES.md; `tests/missions/last-mile.test.ts`; `tools/lab/zz-quiet.ts, zz-spot.ts`.
   What was missing at those three seconds, and what mends it: (a) on a climbing street nobody was ever put ahead or behind: the ground 124 m away was looked for at the height of the car. That was a third of the way home. (b) The mark led back to the street through garden walls: seed 1 drove against one for 30 s. (c) The mark sent the driver on to the wall while she ran after his car; now it stays on her. (d) Riders came only after a car that drives. Whoever stands for 8 s with nobody near gets one from behind (two with friends), three times at most. (e) With four the six spare cars ran out and they walked 230 m; with three or four players it is twelve now.
   Riders alone: three turns 50 s apart (were two, 70 s apart). With three or four a turn every 21 s (was 16 s), because on the slopes all of them arrive now.
   Proof, my last try of each seed (with four it is the fourth version: the earlier ones were too hard or left them on foot), `run`, alone, seeds 1 to 6: 159 / 157 / 155 / 147 / 157 / 189 s, one down in each, longest quiet 18 / 15 / 12 / under 12 / 19 / 17 s. With four, seeds 1 to 4: 192 / 225 / 197 / 190 s, downs 6 / 4 / 3 / 3, longest quiet 12 s. So seed 4 alone is 3 s under the 150. last-mile 40/40, types clean. Each of the five new tests fails without its repair.
2. 8df23302 "Mission 11: two casks fall off their truck where the chase was quiet" (after 1). Files: `content/missions/11-last-mile/` crew, index, NOTES.md; `content/missions/SIGNALS.md` (one line); `tests/missions/last-mile.test.ts`.
   One of the four casks goes over the tailgate when the thief tries to get the stalled truck going because somebody walks up to it, one when he jumps the kerb onto the lawns. Flight, burst and sound were there. They hit nobody.
   Proof, one try each, `chase`, longest quiet, alone, seeds 1 to 6: 15 / 16 / 16 / 15 / 15 / 16 s (were 21 to 22). With four, seeds 1 to 4: 20 / under 12 / under 12 / 12 s. The 20 s of seed 1 (at 1:00) is right at the bar: no cask falls there, they are far from the truck. last-mile 41/41, life-11 21/21, wagons-11 24/24, stage 46/46, c-signals 16/16, types clean.
`wagons` was not touched, and not played again. Not measured: downs in ten minutes over a whole game.
## For the testers
For tester-q, in place of all older orders for 11: commit 8df23302 on cloud/missions-11-12.
Whole games of 11-last-mile, limit 1500 s, as in answers/mission-11.md: alone seeds 1 to 6, four players seeds 1 to 4 and 7 (seed 7 had 33 s of nothing in `run` at 6:56 on 848d9849). Per act: seconds, downs, longest quiet and when; who was put at the goal where; minutes of the whole game.
Bar: all finish, nobody is put at the goal; no quiet above 20 s; `run` 150 to 280 s in 5 of 6 alone and 3 of 4 with four; downs in ten minutes alone 1 to 2.5, with four 2 to 4.5 (report only); `wagons` report only. The whole game will probably be under 10 minutes alone: report it, the lead decides.
If a quiet stretch fails: `node --experimental-strip-types --no-warnings tools/lab/zz-quiet.ts <crew> <seed>` prints what was round them there.
## Pictures, please
NEW, act `chase`, on foot 20 m behind the stalled truck, film of 4 s from the moment it jumps: does the cask leave the bed, fly and burst like one that fell, or like one that was thrown? Nobody throws it.
NEW, act `run`, 16:24, clear, driver's camera: turning from Comanche into Hopkins at (-476, 724), and on Mary Street at (-722, 556). Is it plain where the mark wants you to go, and do the streets look finished? Nobody has seen them in this mission.
NEW, act `chase`, 15:24, clear: camera (-408, -2, -262), target (-436, 2, -243), when the truck comes up there: does the way over the grass look like somebody driving over a lawn, or does the truck sink into the slope?
NEW, act `chase`, 14:36 to 15:24: from 12 m behind the truck, while somebody shoots at the cab: are the sparks at the back of the cab, and is his head gone from the window?
Mission 11, act `garage`, 15:24, clear. Seconds count from the start of the act. A film of the whole act (60 s) from the eyes of a player on the bed would replace all of them.
1. Second 13, player on the bed: does the ramp behind it fall in as one sees it, target (-634, 18.9, -36).
2. Second 40, player on the bed: the leap. Is the rail in the way, does the lens stay calm on landing (second 41 to 42)?
3. Second 50, camera at the truck (-687, 13, -111), target (-661, 23, -58): the corner that comes down.
4. Second 5, camera beside the truck: is a thief at the wheel, and do the men who jump look like jumping?
5. Act `run`, camera (-745, 18, -45), target (-750, 14, 8): the new way between the houses, does it look like a way at all?
## Needs from others
- Lead, length of the whole game: `run` alone is now 147 to 189 s, because he no longer stands against walls or looks for his way. By the tester's own table the whole game alone then takes about 8:45 to 9:20, under the 10 to 14 minutes (two of six were already under it). I have not filled it: that would be new content. Is 9 minutes all right, or which act should be longer?
- Level engine: riders of the normal kind (cavalry, no pose, no order) sometimes stand still at 40 to 60 m from people on foot and do not come. Four players, seed 1, on the climb of Lindsey Street round (-800, -15, 493) and (-823, -5, 421), for more than 40 s. To see it, in 67211d2a set `LIFTS` in crew.ts to 6 for four and run `PACK=1 node --experimental-strip-types --no-warnings tools/lab/zz-spot.ts 4 1 508 572 4`.
- Lead: "Mission 12 as ordered before": no order for 12 is in my brief or in the handover, only three open points of the critic (critique/12.md on cloud/streets: `lines.still` at 9 m instead of `lines.blind`, `names/read` starts the reading and does not end it, the round of `steps` begins at the top). Which order is meant? Nothing was changed in 12.
- Whoever has the lab's player (`learnt` in tools/lab/players.ts): after he was stuck once he walks round that spot for good. In 11, `wagons`, seed 2, in one try he went 110 m back into town and ran out of bullets, though the straight way was free (49 m of way for 47 m). That can look like "put at the goal" without a fault of the mission.
- Audio: does `garage/lands` (car.crash, everything else lower for a moment) sound right? The six new signals use sounds that exist.
- Coordinator: the short way after the garage cannot be closed, the ground beside the street is open for more than 60 m. Only the mark leads the long way. Say so if that is not enough.
## Open
- With four, seed 1, `chase` still takes 267 s: they walk, and the truck starts again as soon as one of them has a car. Not touched, no count yet.
- Alone and on foot at the first bend the street keeps sending new people; in one try (thieves stalling after 8 s, not in the game) he never got away from there. That is danger, so it waits for the decision about a06459f2.
- Danger in the chase: not begun. Known now: a pose blinds the lab's player (`tools/lab/person.ts:92`). The men on the bed no longer have one; the riders beside the car still do (`pack()` in riders.ts). So the old numbers for attacks in the chase are not to be trusted.
- The thief at the wheel shows in the chase that he cannot be shot. In the act `garage` itself (into.ts) he does not yet: left alone while the garage is being counted.
- Nobody has seen the garage in a picture, nor measured what 52 panels falling at once cost.
- That it is fun is unproven until people have played it.
