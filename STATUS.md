state: handoff
step: what the count of 8e1af43f found is repaired (4 under "Take over"); the new count is ordered below. The garage stays out of the game until it is back
## Take over
Goes in together with the garage (8e1af43f), all four, after tester-l has counted the whole game again: the garage itself passed, the game round it did not. On cloud/next alone it changes nothing for the worse, but it needs the garage to end the ride.
1. "Mission 11: the chase is short enough" (the commit of this STATUS). Files: `content/missions/11-last-mile/` crew, guest, index, into, places, riders, NOTES.md; `tests/missions/last-mile.test.ts`; `tools/lab/zz-into.ts, zz-in.ts, zz-cut.ts`.
   Proof, one try each, alone: catching and riding together 150 / 128 / 131 s in seeds 1 / 2 / 3 (before: 297 / 182 / 181). Riding along 81 to 82 s (before 101 to 108), longest time without anything happening 15 / 20 / 13 s. last-mile 30/30, life-11 21/21, wagons-11 23/23, stage 46/46, types clean.
2. "Mission 11: shooting at the thief at the wheel shows that it is no use" (after 1). Files: `content/missions/11-last-mile/` bed, crew; `content/missions/SIGNALS.md`; `src/client/audio/signals.ts` (one entry, `crew/ducks`, a sound that exists); `tests/missions/last-mile.test.ts`.
   A hit on him becomes sparks on the cab instead of blood, he shouts and keeps his head down for 1.5 s, and one of those on the bed takes his next shot at once, never oftener than before. Proof: last-mile 31/31, c-signals 16/16, signals.test.mjs 21/21, life-11 21/21, wagons-11 23/23, types clean; the chase takes the same time as before it (150 / 128 / 131 s).
3. "Mission 11: the way home takes three to four minutes" (after 2). Files: `content/missions/11-last-mile/` guest, index, places, riders, NOTES.md; `tests/missions/last-mile.test.ts`; `tools/lab/zz-into.ts, zz-home.ts`.
   Proof, one try each, alone, seeds 1 / 2 / 3: `run` 219 / 239 / 170 s (before 118 / 102 / 167). So seed 3 is still 10 s under the wanted 180. She is taken exactly once in every game. last-mile 33/33, life-11 21/21, wagons-11 23/23, stage 46/46, c-signals 16/16, types clean.
   What it costs: downs 2 / 1 / 2 (before 1 / 1 / 1), because the riders now really arrive. With four players, one try each, seeds 1 / 2: 153 / 231 s, downs 2 / 1, she is taken twice in both. So seed 1 is 27 s too short with four as well.
4. "Mission 11: what the garage did to the way home and to the wagons" (after 3). Files: `content/missions/11-last-mile/` ahead, index, wagons, NOTES.md; `tests/missions/last-mile.test.ts, wagons-11.test.ts`; `tools/lab/zz-pain.ts`.
   Why `run` had more downs: he began it with 27 to 41 health (57 to 81 without the garage), because the ride with the thief costs about 49 and the garage up to 12. Now everybody has at least 75 there, with the same few lines that already do it before `gold`. And since 4a266c03 every turn of riders arrives, where before about two of five did: alone there are now two turns, 70 s apart.
   Why `run` was short: the way was 1.4 km. 2.1 since 4a266c03.
   Why `wagons` was harder: one comes from Academy Street now, and there `ahead.ts` had put crossbows and big shields beside the street, 120 m ahead of the car. One drove past them, and they shot whoever worked at the chain in the back from 45 to 55 m. They are not put there any more in the last 150 m.
   Why somebody had to be put at the goal (part of it): beside the gardens the mark went to and fro between the end of the ditch and the chain, for 40 s in seed 4. Now it stays on the chain. That fault is older than the garage.
   Proof, one try each, alone, seeds 1 / 2 / 3 / 4: `run` 283 / 236 / 290 / 224 s without a down, `wagons` 77 / 67 / 94 / 122 s with 1 / 1 / 0 / 2 downs, all by the men of the wall and the camp; `chase` 150 / 128 / 131 / 122 s. Two of the four `run` are 3 and 10 s over the 280. Each of the three new tests fails with the old rule. last-mile 35/35, wagons-11 24/24, life-11 21/21, stage 46/46, c-signals 16/16, types clean.
   With four, seed 1, one try, before the big shields were taken out: `chase` 267 s, `run` 257 s with 4 downs, `wagons` 117 s with 3 downs. The low number of downs with four (1.3) is not worked on.
## Tested
- What was wrong in the chase, one after the other: the mark led round the first bend through the corner of a house (seed 1 drove against it for 100 s); the thieves stalled only after 30 s; the ride was 2.1 km long; at speed the thief hit his own wagons and hung on trees, which could have happened to a player for good. All with tests, or with `tools/lab/zz-in.ts`.
- With four, seed 1, one try: chase 232 s (160 s of it catching), one down. Not better than before (199 s). See Open.
- Garage alone, seven kinds, seeds 1 to 3, landing as it is now: every step passes its bar. First hit, first ramp and leap (the finish) 7/7/7; every other step misses at most one kind in a seed. Answers: `docs/handoff/missions-11-12/garage/verdicts/g9.txt`.
- The way of the truck through the garage: 0 blocked ticks. Rides: no downs.
- Whole mission from the first act to the last, alone, seed 1: it goes through (chase 183 s, garage 58, run 108, wagons 113, bed 23, ride 41, gold 19). One game, no count.
- last-mile 28/28, life-11 21/21, wagons-11 23/23, stage 46/46, c-signals 16/16, `npx tsc --noEmit` clean.
- `tools/audio/listen/signals.test.mjs`: 5 of 20 fail, the same 5 without my change. None of them names the garage.
- Two tests of last-mile were rewritten, because the plan changed: whoever climbs onto the thieves' truck now rides along and does not have its wheel.
## For the testers
For tester-l, in place of all older orders for 11: the commit "Mission 11: what the garage did to the way home and to the wagons" on cloud/missions-11-12.
1. Whole games of 11-last-mile, limit 1500 s, as in answers/garage-11.md: alone seeds 1 to 6, four players seeds 1 to 4. Per act: seconds, downs, health lost, longest quiet, and who was put at the goal where.
   Bar: all finish, nobody is put at the goal; downs in ten minutes 1 to 2.5 alone, 2 to 4.5 with four; `chase` at most 150 s alone in 5 of 6; `run` 150 to 280 s in 5 of 6 alone and 3 of 4 with four, at most 1 down in six games alone; `wagons` not above 4.7 downs in ten minutes alone; no quiet above 20 s; whole game 10 to 14 minutes.
2. Moments of the garage: not again, `garage.ts` and `jumpers.ts` are unchanged.
3. If `run` or `wagons` fails: `node --experimental-strip-types --no-warnings tools/lab/zz-pain.ts <crew> <seed>` says who hurt whom from how far, and the health at the beginning of each act (about a minute alone, seeds side by side).
## Pictures, please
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
- Lead: "Mission 12 as ordered before": no order for 12 is in my brief or in the handover, only three open points of the critic (critique/12.md on cloud/streets: `lines.still` at 9 m instead of `lines.blind`, `names/read` starts the reading and does not end it, the round of `steps` begins at the top). Which order is meant? Nothing was changed in 12.
- Whoever has the lab's player (`learnt` in tools/lab/players.ts): after he was stuck once he walks round that spot for good. In 11, `wagons`, seed 2, in one try he went 110 m back into town and ran out of bullets, though the straight way was free (49 m of way for 47 m). That can look like "put at the goal" without a fault of the mission.
- Audio: does `garage/lands` (car.crash, everything else lower for a moment) sound right? The six new signals use sounds that exist.
- Coordinator: the short way after the garage cannot be closed, the ground beside the street is open for more than 60 m. Only the mark leads the long way. Say so if that is not enough.
## Open
- With four, catching took 160 s in the one try: they walk, and the truck starts again as soon as one of them has a car. Not touched, no count yet.
- Alone and on foot at the first bend the street keeps sending new people; in one try (thieves stalling after 8 s, not in the game) he never got away from there. That is danger, so it waits for the decision about a06459f2.
- Danger in the chase: not begun. Known now: a pose blinds the lab's player (`tools/lab/person.ts:92`). The men on the bed no longer have one; the riders beside the car still do (`pack()` in riders.ts). So the old numbers for attacks in the chase are not to be trusted.
- The thief at the wheel shows in the chase that he cannot be shot. In the act `garage` itself (into.ts) he does not yet: left alone while the garage is being counted.
- Nobody has seen the garage in a picture, nor measured what 52 panels falling at once cost.
- That it is fun is unproven until people have played it.
