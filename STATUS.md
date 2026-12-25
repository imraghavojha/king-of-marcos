state: working
step: tester-l's count of the garage is read; now why `wagons` is harder after the garage (10 downs in 6 games alone): what the player brings along, from where he comes, who follows him
## Take over
Goes in together with the garage (8e1af43f), after tester-l has said yes to it. On cloud/next alone it changes nothing for the worse, but it needs the garage to end the ride.
1. "Mission 11: the chase is short enough" (the commit of this STATUS). Files: `content/missions/11-last-mile/` crew, guest, index, into, places, riders, NOTES.md; `tests/missions/last-mile.test.ts`; `tools/lab/zz-into.ts, zz-in.ts, zz-cut.ts`.
   Proof, one try each, alone: catching and riding together 150 / 128 / 131 s in seeds 1 / 2 / 3 (before: 297 / 182 / 181). Riding along 81 to 82 s (before 101 to 108), longest time without anything happening 15 / 20 / 13 s. last-mile 30/30, life-11 21/21, wagons-11 23/23, stage 46/46, types clean.
2. "Mission 11: shooting at the thief at the wheel shows that it is no use" (after 1). Files: `content/missions/11-last-mile/` bed, crew; `content/missions/SIGNALS.md`; `src/client/audio/signals.ts` (one entry, `crew/ducks`, a sound that exists); `tests/missions/last-mile.test.ts`.
   A hit on him becomes sparks on the cab instead of blood, he shouts and keeps his head down for 1.5 s, and one of those on the bed takes his next shot at once, never oftener than before. Proof: last-mile 31/31, c-signals 16/16, signals.test.mjs 21/21, life-11 21/21, wagons-11 23/23, types clean; the chase takes the same time as before it (150 / 128 / 131 s).
3. "Mission 11: the way home takes three to four minutes" (after 2). Files: `content/missions/11-last-mile/` guest, index, places, riders, NOTES.md; `tests/missions/last-mile.test.ts`; `tools/lab/zz-into.ts, zz-home.ts`.
   Proof, one try each, alone, seeds 1 / 2 / 3: `run` 219 / 239 / 170 s (before 118 / 102 / 167). So seed 3 is still 10 s under the wanted 180. She is taken exactly once in every game. last-mile 33/33, life-11 21/21, wagons-11 23/23, stage 46/46, c-signals 16/16, types clean.
   What it costs: downs 2 / 1 / 2 (before 1 / 1 / 1), because the riders now really arrive. With four players, one try each, seeds 1 / 2: 153 / 231 s, downs 2 / 1, she is taken twice in both. So seed 1 is 27 s too short with four as well.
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
NEW, the way home: the commit "Mission 11: the way home takes three to four minutes" on cloud/missions-11-12, mission 11-last-mile, act `run` only.
- Alone, seeds 1 to 8, and four players, seeds 1 to 4: seconds, downs, health lost, times she is taken (`guest/taken`), longest time standing still in the car. (`RUN=1 EVENTS=1 node --experimental-strip-types --no-warnings tools/lab/zz-into.ts <crew> <seed> load 600` stops when `wagons` begins, about two minutes a game, seeds side by side.)
- Bar: 180 to 240 s in 6 of 8 alone and 3 of 4 with four; she is taken once alone, at most twice with four; nobody stands still for more than 10 s without a soldier near; downs at most 2 alone.
- If downs are the only thing over the bar: `homeHunt` in index.ts, 45 s and 4 turns alone gave 203 / 241 / 168 s with 2 / 1 / 1 downs.
NEW, the chase: the commit "Mission 11: the chase is short enough" on cloud/missions-11-12, mission 11-last-mile, whole games are not needed, stop when act `garage` begins.
- Alone, seeds 1 to 8, and four players, seeds 1 to 4: seconds of `chase`, seconds from getting onto the truck to the garage, longest time on it without a signal `bed/ riders/ wagon/ crew/ cars/` or a hit, downs, health lost. (`CHASE=1 node --experimental-strip-types --no-warnings tools/lab/zz-into.ts <crew> <seed> load 420` prints all of it, 5 s to 60 s a game.)
- Bar: alone at most 150 s in seeds 1 to 3 and in 6 of 8; on the truck at most 90 s; never more than 20 s without anything; nobody hangs (more than 3 s under 1 m/s on the truck); no down on the bed.
OLD, running with tester-l: commit 8e1af43f.
1. Moments: `npm run -s lab -- moments 11 --seed <s>`, seeds 1, 2, 3, act `garage` (steps in, up, first, higher, second, light, leap, falls, look). Bar: 6 of 7 per step in two of three seeds, `first` and `leap` missed by nobody.
2. Whole games of 11-last-mile, limit 1500 s: alone seeds 1 to 6, four players seeds 1 to 4. Bar: all finish; downs in ten minutes 1 to 2.5 alone, 2 to 4.5 with four. Please give per act: seconds, downs, health lost, longest quiet. I want most of all: `chase` under 300 s, `run` as it was then 150 to 280 s, `garage` 58 s without a down.
3. Nothing more: the numbers of tonight's build are in `docs/handoff/missions-11-12/results/`.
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
- Audio: does `garage/lands` (car.crash, everything else lower for a moment) sound right? The six new signals use sounds that exist.
- Coordinator: the short way after the garage cannot be closed, the ground beside the street is open for more than 60 m. Only the mark leads the long way. Say so if that is not enough.
## Open
- `run`: seed 3 is quick (170 s). Not tuned further on single games, the count decides.
- With four, catching took 160 s in the one try: they walk, and the truck starts again as soon as one of them has a car. Not touched, no count yet.
- Alone and on foot at the first bend the street keeps sending new people; in one try (thieves stalling after 8 s, not in the game) he never got away from there. That is danger, so it waits for the decision about a06459f2.
- Danger in the chase: not begun. Known now: a pose blinds the lab's player (`tools/lab/person.ts:92`). The men on the bed no longer have one; the riders beside the car still do (`pack()` in riders.ts). So the old numbers for attacks in the chase are not to be trusted.
- The thief at the wheel shows in the chase that he cannot be shot. In the act `garage` itself (into.ts) he does not yet: left alone while the garage is being counted.
- Nobody has seen the garage in a picture, nor measured what 52 panels falling at once cost.
- That it is fun is unproven until people have played it.
