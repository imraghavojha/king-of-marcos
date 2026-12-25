# Missions 11 (Last Mile) and 12 (Quiet Floor), 25 December, after tester-q's second count

For a cloud session that has only the repository. Branch `cloud/missions-11-12`, last commit of content 8df23302, with cloud/next 848d9849 merged in. Orders for testers and wishes for pictures: STATUS.md.

**1. Who and what.** You own `content/missions/11-last-mile` and `12-quiet-floor`: rules, stage (`src/client/stage/missions/11.ts, 11-life.ts, 11-wagons*.ts, 12.ts`), tests (`tests/missions/last-mile, wagons-11, life-11, fire-12, quiet-floor, life-12`), their sections in `content/missions/SIGNALS.md`. Mission 16 is somebody else's. In files of others we added: `src/client/vehicles/api.ts, car.ts` (`load`: the truck sinks when a man jumps on), one entry `bed/steps` in `src/client/audio/signals.ts`. `src/sim/heave.ts`, `src/sim/big.ts`, `src/shared/course.ts` belong to "Set pieces": ask, do not edit. Also ours: `crew/ducks` in `src/client/audio/signals.ts`. NOTES.md of 11 has the chase and the way home of 25 December; the garage is only described here.

**2. Finished.** Four commits of 25 December, each with files and proof in STATUS.md under "Take over":
- e8baaa47, the chase: catching and riding 150 / 128 / 131 s alone in seeds 1 / 2 / 3 (before 297 / 182 / 181), longest nothing 20 s.
- 9594c966, the thief at the wheel: a hit makes sparks, he ducks, a man on the bed answers. Only in the chase, not in the act `garage`.
- 4a266c03, `run`: 219 / 239 / 170 s alone (before 118 / 102 / 167), downs 2 / 1 / 2 (before 1 / 1 / 1). With four, seeds 1 / 2: 153 / 231 s, downs 2 / 1. Wanted were 180 to 240 s: seed 3 alone and seed 1 with four are still too quick.
- "Mission 11: what the garage did to the way home and to the wagons": answer to tester-l's count of 8e1af43f (`answers/garage-11.md` on cloud/tester-l: the garage passes, the whole game did not). At least 75 health after the garage, two turns of riders alone, no crossbows on Academy Street in the last 150 m, the mark stays on the chain. Alone, seeds 1 to 4: `run` 283 / 236 / 290 / 224 s without a down, `wagons` 1 / 1 / 0 / 2 downs. This replaces the numbers of 4a266c03.
All one try each: do not call them proven. Before that: Mission 12 and the rest of 11 as in tonight's build (last-mile, wagons-11, life-11, fire-12, quiet-floor, life-12 were all green there).
NOT in the build of 24 December: the big moment of 11, in the mission as act `garage` between `chase` and `run`. Passes with three seeds and seven kinds (`missions-11-12/garage/verdicts/g9.txt`). At 4a266c03: last-mile 33/33, life-11 21/21, wagons-11 23/23, stage 46/46, c-signals 16/16, types clean. Alone, seed 1, one whole game reached the end. No counts yet: do not call it proven.
The garage IS in the game now (cloud/next 848d9849). Since then, two commits, waiting to be taken over:
- 67211d2a, `run`: no quiet above 19 s in ten games (was 48), 147 to 189 s alone, one down each. Five causes, in NOTES.md. - 8df23302, `chase`: two casks fall by themselves, longest quiet 16 s alone (was 22).
How it works:
- `into.ts`: thieves drive `IN` (river road, then open ground) to the garage. Whoever climbs on is a passenger: `truck.occupants = [THIEF, ...]`, THIEF = 6 (wheel.ts). `into()` begins the act, `back()` puts a new pickup with the tag `truck` where the ride ended.
- During the act the truck is a piece of the course with the vehicle tag `ride`. `garage.ts` has the ride, the pieces, the steps; `jumpers.ts` the men who jump on.
- Grips are shut except in the air, or everybody hangs on the rail and nobody shoots.
- After it the way is `roads.home` (2.1 km). `homeward(c)` in places.ts says which streets count: after the garage only `home` and `out`. The mark comes nearer in bends (`inSight`, `corner` in guest.ts), or it leads through house corners.
- Men on the bed hurt passengers by 7 and stop at 45 health (`SPARED` in bed.ts), because nobody can shake them off there. In the garage they stop at 35 (`MERCY`).
- Thieves nobody follows but on foot stay stalled until somebody is there (`truck/bored` in crew.ts).

**3. Very next steps**
1. Read tester-q's answer on 8df23302 (`answers/mission-11.md` on cloud/tester-q). Red results first.
2. The whole game alone is now probably about 9 minutes, and 10 to 14 were wanted. Asked in STATUS.md. Do not fill it before the lead has answered.
3. Mission 12: the lead wrote "as ordered before", and no such order is known here. Asked twice. Do not begin before the answer. `wagons`: do not touch it, its downs are all right (lead).
4. Danger in the chase and at the wagon wall, order 2 below: NOT before the decision about pressure a06459f2 (cloud/pressure) is there. First clear the pose in `pack()` (riders.ts) as `board()` does it, play one game, then measure, then change.
5. The short way after the garage cannot be closed: open ground for 60 m beside the street. Only the mark leads the long way. The lead has been told.

**4. Orders of the lead that still hold**
1. "The big moment of 11 (garage.ts): the soldiers be carried, then the leap from the top deck, then one ramp that falls in behind the truck, then the rest. Every step is judged by the seven kinds of player with three seeds: at least 6 of 7 see it, the first hit and the finish never missed. Keep the truck's ride smooth for the lens."
2. "The chase in 11 is tame (0 to 2 % attacks, up to 34 s of nothing alone) and nearly all downs lie at the wagon wall. When the garage stands, move danger from the wall into the ride: same downs in all, spread out."
3. "With four, `wagons` had 14 downs in two games: find out what hits them there."
4. 11: downs in ten minutes 1 to 2.5 alone, 2 to 4.5 with four, no less health for anybody; at most two attack at once when alone; the man on the bed at least 0.7 s of warning. Every act: enemy near 60 %, attacks 8 to 20 %, longest quiet 15 s; no new line at the top of the screen.
5. New in docs/HANDOFF.md: nothing of any size beyond what is planned (the garage stays, it is the mission's one big moment). Counting is done by Sonnet testers in the cloud. Do not touch tonight's build before the coordinator says it is built, unless they report a red result: that comes first.
6. Silence: every browser with `--mute-audio`. Nothing private and nothing from `refs/` in tracked files. Every report says that fun is unproven until people have played.

**5. Learnt**
- `zz-quiet.ts <crew> <seed>`: the long quiet stretches of `load` to `run` and who is near. `zz-spot.ts <crew> <seed> <from> <to> [every]`: second by second, `PACK=1` adds the riders. Alone 1 to 2 minutes, with four 3 to 6.
- Whoever asks for the ground far away must follow the street there (`climb` in riders.ts), or on a slope he gets nothing.
- Tools, all `node --experimental-strip-types --no-warnings`: `tools/lab/zz-garage.ts 1` (seven kinds, one seed, 2 to 3 min; start three seeds side by side), `zz-trace.ts "<habit>" <seed> [steps]` (why a step is not seen), `zz-ride.ts <crew> <seeds>`, `zz-way.ts` (blocked ticks), `zz-into.ts <crew> <seed> load <seconds>` (the real mission, act by act; `JUMP=1100` puts truck and players just before the garage; it does not restart after a death, so somebody dead stays dead).
- Whole games: `sh tools/lab/zz-act.sh 11-last-mile 1200 1 1 2 3 > out.txt`, copy it and zz-wall.ts from `missions-11-12/garage/`; read with `missions-11-12/tools/games.py` and `act.py <act> <files>`. `garage.ts` and `jumpers.ts` in that folder are old copies: the true ones are in content.
- A pose makes the lab's player ignore a soldier (`person.ts:92`). A soldier who cannot die and has no pose is shot at for ever: the thief keeps his.
- `missionTiles` loads only tiles near `areas` (radius and 120 m), not those of `roads`. A new way needs both, or you drive through houses that are not there. `zz-home.ts [road]` says where a street has no room, `zz-in.ts` the same for the truck's way, `zz-cut.ts` looks for a way over open ground.
- A car stops at a kerb higher than 0.39 m. Counters of riders belong to one street: when the car changes its street they must be carried over (riders.ts).
- `CHASE=1` or `RUN=1` with `zz-into.ts` plays only that act, `EVENTS=1` prints what happens. `zz-pain.ts <crew> <seed>`: who hurts whom in each act, and from how far. Begin there when downs are too many. The long pauses in the garage are the lab player's route planner, not the game.
- One index of a `track` is 2 m, so `LEAD = 20` is 40 m. A tree stops a truck dead: before laying a road, print how far it is to the nearest thing.
- What matters must lie above the floor's edge and not beyond the crest. Start a step only when people have had time to turn (1.2 s after the landing).
- The box of a step on a piece with real panels needs `on` that piece, or the house hides it.
- Everything in garage.ts is `uv(u, v, y)`: metres up along the ramps, to their right, height.
- Only the event `restore` in `host(c).events` tells of a restart. `since()` is -1 if it never was.
- `tools/audio/listen/signals.test.mjs` has 5 failures that were there before.

**6. Running or waiting.** Nothing runs. Waiting: tester-q's count of 8df23302, the answers of the lead (length, mission 12), the decision about a06459f2, the pictures. All in STATUS.md.

**7. Not proven, and known faults**
- Never seen in a picture either: the hold at the door of 12, the truck that sinks, the candles at the stairs of 12, the lens under the 158 awnings.
- 11: Mrs. Ybarra put straight into a wreck in 64 positions stayed there in 19 before the repair; not repeated. The new lines of 11 (`reaches`, `crossing`, `shields`, `mare`) were not checked for recordings.
- 12: two strangers without a marker got lost in `quiet`, `dark` and `door`; `quiet` took 10 to 12 minutes, one of four did not get through in 25. The critic's open points: `steps` round should begin at the top, `lines.still` at 9 m instead of `lines.blind`, `names/read` should end instead of starting a 14 s reading (`git show origin/cloud/streets:critique/12.md`), the camera at the stairs goes into the ceiling.
- Nobody has seen the garage in a picture: the ramps that fall, the leap (a hop of 0.28 m on landing), the men who jump, a thief at the wheel. Nor measured what 52 panels falling at once cost.
- With four in the chase, catching took 160 s in the one try. Alone and on foot at the first bend the street can pin a player: that is danger, so it waits.
- Whether any of it is fun is unproven until people have played it.
