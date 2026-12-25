state: handoff
step: the garage of 11 stands and is in the mission, the testers' counts are missing; handover: docs/handoff/missions-11-12.md
## Take over
Nothing yet, on purpose: first the two orders below. If they pass, everything of commit 8e1af43f goes in as one step:
`content/missions/11-last-mile/` (garage.ts, jumpers.ts, into.ts new; bed, crew, guest, ahead, wheel, places, index), `content/missions/SIGNALS.md` (section 11), `src/client/audio/signals.ts` (six `garage/…`), `tests/missions/last-mile.test.ts`, `tools/lab/zz-*`.
If it is not proven by Saturday evening: leave it out, tonight's mission works without it.
## Tested
- Garage alone, seven kinds, seeds 1 to 3, landing as it is now: every step passes its bar. First hit, first ramp and leap (the finish) 7/7/7; every other step misses at most one kind in a seed. Answers: `docs/handoff/missions-11-12/garage/verdicts/g9.txt`.
- The way of the truck through the garage: 0 blocked ticks. Rides: no downs.
- Whole mission from the first act to the last, alone, seed 1: it goes through (chase 183 s, garage 58, run 108, wagons 113, bed 23, ride 41, gold 19). One game, no count.
- Chase with the last commit, one try each: alone 297 s (seed 1) and 181 s (seed 3), with four 199 s (seed 1). Tonight's build: alone 77 to 93 s, with four 71 and 363 s. So it is two to three times as long as before, see Open.
- `run` with its new way of 1.4 km: 102 to 277 s where it was played to its end (tonight's build alone 182 to 281 s; wanted 3 to 4 minutes, so the quick ones are too short).
- last-mile 28/28, life-11 21/21, wagons-11 23/23, stage 46/46, c-signals 16/16, `npx tsc --noEmit` clean.
- `tools/audio/listen/signals.test.mjs`: 5 of 20 fail, the same 5 without my change. None of them names the garage.
- Two tests of last-mile were rewritten, because the plan changed: whoever climbs onto the thieves' truck now rides along and does not have its wheel.
## For the testers
Commit 8e1af43f, branch cloud/missions-11-12.
1. Moments: `npm run -s lab -- moments 11 --seed <s>`, seeds 1, 2, 3, act `garage` (steps in, up, first, higher, second, light, leap, falls, look). Bar: 6 of 7 per step in two of three seeds, `first` and `leap` missed by nobody.
2. Whole games of 11-last-mile, limit 1500 s: alone seeds 1 to 6, four players seeds 1 to 4. Bar: all finish; downs in ten minutes 1 to 2.5 alone, 2 to 4.5 with four. Please give per act: seconds, downs, health lost, longest quiet. I want most of all: `chase` under 300 s, `run` 150 to 280 s, `garage` 58 s without a down.
3. Nothing more: the numbers of tonight's build are in `docs/handoff/missions-11-12/results/`.
## Pictures, please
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
- The chase is too long: about 95 s of riding along come on top of catching the truck, and on foot the catching alone takes 100 to 200 s. Ideas in the handover, section 3.
- Danger in the chase: not begun. Known now: a pose blinds the lab's player (`tools/lab/person.ts:92`). The men on the bed no longer have one; the riders beside the car still do (`pack()` in riders.ts). So the old numbers for attacks in the chase are not to be trusted.
- The thief at the wheel cannot be shot (5000 health), or one burst would end the chase before the garage. Whoever shoots at him sees nothing happen.
- Nobody has seen the garage in a picture, nor measured what 52 panels falling at once cost.
- That it is fun is unproven until people have played it.
