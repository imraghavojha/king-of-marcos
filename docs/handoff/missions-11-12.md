# Missions 11 (Last Mile) and 12 (Quiet Floor), 24 December, 18:10

For a cloud session that has only the repository. This file and its folder `missions-11-12/` must be copied to `docs/handoff/` on your branch by the coordinator.

**1. Who and what.** You own `content/missions/11-last-mile` and `12-quiet-floor`: rules, stage (`src/client/stage/missions/11.ts, 11-life.ts, 11-wagons*.ts, 12.ts`), tests (`tests/missions/last-mile, wagons-11, life-11, fire-12, quiet-floor, life-12`), their sections in `content/missions/SIGNALS.md`. Mission 16 is somebody else's. In files of others we added: `src/client/vehicles/api.ts, car.ts` (`load`: the truck sinks when a man jumps on), one entry `bed/steps` in `src/client/audio/signals.ts`. `src/sim/heave.ts`, `src/sim/big.ts`, `src/shared/course.ts` belong to "Set pieces": ask, do not edit. Each mission's NOTES.md and PLAN.md say where things are; the changes of 24 December are not in the NOTES.md.

**2. Finished, and in tonight's build** (branch cloud/next, 9c1e90d0 and f0c08ee4). On the Mac these files still lie uncommitted; if your branch comes from cloud/next you have them:
11: `alone.ts` (new), `bed, crew, guest, index, lines, riders, wagons, wall`. 12: `hold.ts` (new), `door, ears, fire, index`. Stage 11.ts, 12.ts, vehicles/api.ts, car.ts, signals.ts, SIGNALS.md, tests fire-12, last-mile, quiet-floor, wagons-11.
- 12: fire-12 11/11, quiet-floor 17/17, life-12 27/27; `fire` seen by 6 or 7 of 7 in seeds 1 to 4; `door` near 77 / 76 %, attacks 9 / 10 %, downs in ten minutes 1.1 alone, 2.9 with four.
- 11: last-mile 27/27, wagons-11 23/23, life-11 21/21; 12 of 12 games finish; downs in ten minutes 1.7 alone, 2.4 with four; `run` alone 2:47 to 4:41.

**3. Half done: the big moment of 11.** Not in tonight's build, nothing imports it. Uncommitted and new: `content/missions/11-last-mile/garage.ts`, `jumpers.ts`, `tools/lab/zz-garage.ts, zz-garage.sh, zz-ride.ts, zz-way.ts, zz-bed.ts`. Copies in `missions-11-12/garage/`, raw answers in `garage/verdicts/`.
What it is: the thieves drive your truck into the garage beside the student centre, you are on its bed. Three ramps up; behind it each ramp and then the lane beside it fall in, slab by slab; from the top deck a leap of 15 m; it slides to a stop, and the corner of the house comes down. 43 s of driving, 57 to 59 s in all. Nine steps: in, up, first, higher, second, light, leap, falls, look.
Proven in the cloud:
- The truck fits everywhere (0 blocked ticks). Five of five rides on the first way, two players each: nobody comes off, standing or walking.
- All games with the leap reach the end: 21 of 21 of each of the three versions, 3 alone and 2 with four.
- Soldiers are carried only if the piece they stand on was started ITSELF: `bed` has to be started as well as `truck`. Left to themselves some still climb over the tail, so `jumpers.ts` sets their place each tick.
Seen by, of seven kinds of player, seeds 1/2/3 (bar: 6 of 7, first hit and finish by all):
- PASS (third version, `g4-*.txt`): in 6/6/6, up 7/7/7, first 7/7/7 (the first ramp and lane fall), second 7/7/7, leap 7/7/7.
- FAIL: higher 2/2/2, light 1/2/0, falls 3/2/3, look 0/0/0. "In" is the first hit and one of seven misses it (the one who runs back, 50 %): that still has to become 7.
What I would change, not tried:
- higher, light: they begin while the truck is still in the corner, where pillars hide the crest. In the first version `higher` began half a second before the foot of the ramp and was seen 92 %. So `NEXT` in garage.ts from 1.9 to about 0.5; the storey before it is seen by all and can have the time.
- falls: the box sits on the piece `corner` and sinks out of sight with it after about 5 s. With 7.5 s it had 58 to 69 % (6, 5, 5 of 7), with 9.5 s it has 33 to 49 %. So `after` of `look` back to 7.5 or shorter.
- look: the same box is out of sight once the corner lies there: 0 %. In the first version a box in the world, `place(54, -5, 18, [11, 6, 11])`, was in sight 100 %, but only 16 % of the picture's height (25 are needed) from 60 m. The truck now stands about 10 m nearer: make it higher, from the ground at 10 to 26 m.
Danger (`ride-*.txt`): alone 60 to 74 health lost in 12 blows, with four 102 and 144 together, no downs, but SHOTS FIRED: 0. Cause: the lab's player ignores a soldier with a pose, and mine kept `guard`. Repaired in jumpers.ts (`v.pose[i] = 0`), NOT run yet. Everything about danger has to be measured again.
**Very next step:** `sh tools/lab/zz-garage.sh g5` (three seeds at once) and `zz-ride.ts 1 1 2 3`, `zz-ride.ts 4 1 2`, with that repair. Then the four steps that fail.
Then, in this order:
1. `brought 0` at 5.5 s in every game alone, and one or two at 50 to 55 s: `moment()` in garage.ts puts somebody back on the bed who should have been on it. First where the line `seats` ends, second when the truck stands. Find the reason; the test's player sits in the truck at the start.
2. Into the mission, in index.ts: an act `garage` between `chase` and `run`. Plan, nothing built: thieves always take `roads.river`; they leave it near point 1175 to 1201 for (-600, 13.4, -64), where RIDE begins (open ground, 170 m, not checked for a car). Whoever gets into the truck before that is on it as a passenger, with an id nobody has at the wheel (as `WHEEL` in wagons.ts), so nobody can win it back too early. At 22 m/s they are there after about 110 s. `big` brings the others onto the bed (`late`). A course must not have `pit` in this mission: the town lies at -40 m, all would be dead at once.
3. Afterwards the truck is a piece of the course that cannot be driven: a new pickup with tag `truck` where it stands, about (-703, 10.7, -112), and `her/car` on it.
4. Only 400 m of road are left from there. `run` needs 3 to 4 minutes: over the hill road backwards and `roads.south` it is about 1.2 km; the short way has to be closed.
5. Stage and sound: signals `garage/in, shouts, leap, lip, lands, over` are sent and nobody draws or plays them; no thief sits at the wheel yet; the men who jump need a picture.

**4. Orders of the lead that still hold**
1. "The big moment of 11 (garage.ts): the soldiers be carried, then the leap from the top deck, then one ramp that falls in behind the truck, then the rest. Every step is judged by the seven kinds of player with three seeds: at least 6 of 7 see it, the first hit and the finish never missed. Keep the truck's ride smooth for the lens."
2. "The chase in 11 is tame (0 to 2 % attacks, up to 34 s of nothing alone) and nearly all downs lie at the wagon wall. When the garage stands, move danger from the wall into the ride: same downs in all, spread out."
3. "With four, `wagons` had 14 downs in two games: find out what hits them there."
4. 11: downs in ten minutes 1 to 2.5 alone, 2 to 4.5 with four, no less health for anybody; at most two attack at once when alone; the man on the bed at least 0.7 s of warning. Every act: enemy near 60 %, attacks 8 to 20 %, longest quiet 15 s; no new line at the top of the screen.
5. New in docs/HANDOFF.md: nothing of any size beyond what is planned (the garage stays, it is the mission's one big moment). Counting is done by Sonnet testers in the cloud. Do not touch tonight's build before the coordinator says it is built, unless they report a red result: that comes first.
6. Silence: every browser with `--mute-audio`. Nothing private and nothing from `refs/` in tracked files. Every report says that fun is unproven until people have played.

**5. Learnt**
- HINT for the chase, not proven: riders are sent with pose `guard` (`pack` in riders.ts), and `board()` in bed.ts never clears it. If so the lab's player shoots at none of them, and the numbers of the chase are wrong. Look at that before changing any danger.
- What matters must lie above the floor's edge: a ramp that drops below it was seen for 1 to 17 %. And not beyond the crest: at u 41 the ceiling hides it (15 to 25 %), at u 34 it was 92 %.
- On each storey the truck turns round, so whoever looked up the ramp looks back over the tail without turning. Only the last look back needs a turn, 2 to 4 s.
- The box of a step on a piece that carries real panels needs `on` that piece, or the house itself hides it.
- `zz-way.ts` prints the seconds of the ride; the steps are worked out from them. In garage.ts everything is `uv(u, v, y)`: metres up along the ramps, to their right, height. Pillars every 8 m at v = ±4.3.
- Only the event `restore` in `host(c).events` tells of a restart. `since()` is -1 if it never was. Only the lab's player counts, no stand-in.
- `send.sh` is for the Mac. In the cloud run the commands directly: `node --experimental-strip-types --no-warnings tools/lab/zz-garage.ts 1` (one seed, seven players); `tools/lab/zz-ride.ts <crew> <seeds>`; `npm run -s lab -- moments 12 --seed 1`; whole games `sh tools/lab/zz-act.sh 11-last-mile 1200 1 1 2 3 > out.txt` (needs zz-wall.ts, copy beside this file), read with `missions-11-12/tools/games.py` and `act.py wagons`. zz-garage.sh calls send.sh: there start the seeds side by side instead.

**6. Running or waiting.** Nothing runs and nothing waits. The coordinator was asked at 18:04 to commit the files of section 3 to your branch after the freeze.

**7. Not proven, and known faults**
- Nobody has seen any of the garage in a picture, nor measured how smooth it is for the lens (a hop of 0.28 m on landing, 24.5 m/s at the impact), nor what 52 panels falling at once cost.
- Never seen in a picture either: the hold at the door of 12, the truck that sinks, the candles at the stairs of 12, the lens under the 158 awnings.
- 11: Mrs. Ybarra put straight into a wreck in 64 positions stayed there in 19 before the repair; not repeated. The new lines of 11 (`reaches`, `crossing`, `shields`, `mare`) were not checked for recordings.
- 12: two strangers without a marker got lost in `quiet`, `dark` and `door`; `quiet` took 10 to 12 minutes, one of four did not get through in 25. The critic's open points: `steps` round should begin at the top, `lines.still` at 9 m instead of `lines.blind`, `names/read` should end instead of starting a 14 s reading (`git show origin/cloud/streets:critique/12.md`), the camera at the stairs goes into the ceiling.
