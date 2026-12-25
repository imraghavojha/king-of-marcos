state: handoff
step: the marker at the wagons (mission 11) is repaired, one commit to take over for the noon trial. Nothing else was begun. Handover: docs/handoff/missions-11-12.md
## Take over
FOR THE NOON TRIAL, on top of cloud/next 6130ad3ea, goes in by itself: 63d1d55d "Mission 11: whoever stops at the mark beside the gardens is sent on to the chain". Files: `content/missions/11-last-mile/wagons.ts` (one number), `tests/missions/wagons-11.test.ts`.
- Cause: it is the mission, and a trap for a person as well. On foot the marker first shows the end of the ditch, `YARD`, one metre before the wall. It went on to the pin only when somebody was past that same line. Whoever stops a step short of the marker, as one does, or stands at the wagons right in front of the pin, keeps the old marker: nothing happens and nobody comes. Seed 5: 7:03 (423 s) to 7:36 (456 s) he walks between the marker and the wagons and three times stops 1 to 2 m before it.
- The second half of seed 5, 7:37 to 8:14, is the lab's player: the marker is right by then, but he stands and hops at the wagon at (-1116, 7), then at (-1121, 16), and then walks round the far end. That is what `learnt` does after two missed jumps; I conclude it from his way, I did not trace it inside. A person gets over: walking on and jumping took 2 to 3 s at 19 of 21 places along the wall. Only 10 to 12 m to the right of the pin's street line nobody gets over.
- Which commit: neither. The rule is older than both, and on d7da451ea he already stood in front of the wall with the old marker, 21 s in seed 5. What differs is when, where and with whom he arrives, so whether he crosses the line by chance. Seconds at the wall (last 4 m) with the old marker / length of `wagons`, alone, my probe, one game each:
| | d7da451ea | 7914edec3 alone | 6130ad3ea | 63d1d55d |
|---|---|---|---|---|
| seed 5 | 21 s / 1:10 | 7 s / 1:30 | 37 s / 2:10 | 0 s / 1:18 |
| seed 7 | 3 s / 1:13 | 4 s / 1:04 | about 40 s in three goes / 4:29 | 0 s / 2:30 |
- Repair: the line now lies 3 m before the marker (-1 -> -4). The test is red without it.
- Proof, `npm run -s lab -- acts 11 --seeds 5,7 --crews 1`, one try: both finish (9:01 and 10:20), nobody put at the goal, longest quiet in `wagons` 16 s (was 62), in the whole game 19 s (`run`, seed 5), 2.1 downs in ten minutes. wagons-11 25/25, last-mile 41/41, life-11 21/21, stage 46 pass and 0 fail, c-signals 16/16, types clean.
- Not shown: the one time he was put at the goal (seed 7, 9:28) did not happen in the repaired game; I did not see the moment itself in the old one, so I cannot say it had the same cause.
- Downs in `run`: not touched. With the shorter `wagons` these two games are inside the bar; two games prove little.
## For the testers
For tester-q, in place of all older orders for 11, and only if the lead wants it counted: commit 63d1d55d, `npm run -s lab -- acts 11`, alone seeds 1 to 8, four players seeds 1 2 3 4 7. Bar: all finish, nobody put at the goal, no quiet above 20 s, downs in ten minutes alone 1 to 2.5, with four 2 to 4.5. Of interest: `wagons` alone, above all seeds 2, 3 and 7.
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
- Whoever has the lab's player (`learnt` in tools/lab/players.ts): after two missed jumps he avoids everything within 9 m of that step for half a minute and walks a long way round, though a person would simply jump again. 11, `wagons`, alone, seed 5 on 6130ad3ea, 7:37 to 8:14; also seed 2 once (110 m back into town). It can look like a fault of the mission.
- Audio: does `garage/lands` (car.crash, everything else lower for a moment) sound right? The six new signals use sounds that exist.
- Coordinator: the short way after the garage cannot be closed, the ground beside the street is open for more than 60 m. Only the mark leads the long way. Say so if that is not enough.
## Open
- With four, seed 1, `chase` still takes 267 s: they walk, and the truck starts again as soon as one of them has a car. Not touched, no count yet.
- Alone and on foot at the first bend the street keeps sending new people; in one try (thieves stalling after 8 s, not in the game) he never got away from there. That is danger, so it waits for the decision about a06459f2.
- Danger in the chase: not begun. Known now: a pose blinds the lab's player (`tools/lab/person.ts:92`). The men on the bed no longer have one; the riders beside the car still do (`pack()` in riders.ts). So the old numbers for attacks in the chase are not to be trusted.
- The thief at the wheel shows in the chase that he cannot be shot. In the act `garage` itself (into.ts) he does not yet: left alone while the garage is being counted.
- Nobody has seen the garage in a picture, nor measured what 52 panels falling at once cost.
- That it is fun is unproven until people have played it.
