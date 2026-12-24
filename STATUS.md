state: done
step: downs on e0ef4115: all 32 games played, all to the end; this machine now runs jobs for others

## Downs on the final walk, e0ef4115 (558fd3ea with the script of the acts), missions 01 to 08
Downs for each player in ten minutes; the bar is 1 to 2.5 alone and 2 to 4.5 with four. ▼ under it, ▲ over it. In bold both games together, behind it seed 1 / seed 2. Helped: how often the lab had to put them at the goal or begin the next act. All lines as they were printed: `acts-558fd3ea.jsonl`.

| mission | alone | with four | 28841ca6 alone / with four | ec0bb15b alone / with four | minutes alone | minutes with four | helped alone | helped with four |
|---|---|---|---|---|---|---|---|---|
| 01-quiet-hours | ▼ **0.0** (0.0 / 0.0) | ▼ **1.8** (3.1 / 0.3) | 0.9 / 1.2 | 0.7 / 1.5 | 10:50 / 12:58 | 10:37 / 9:22 | 2 / 3 | 1 / 0 |
| 02-toll-road | **2.1** (0.8 / 3.1) | ▼ **0.8** (0.9 / 0.8) | 4.0 / 0.9 | 2.0 / 1.3 | 12:09 / 16:09 | 14:14 / 9:50 | 2 / 1 | 0 / 1 |
| 03-dine-in | ▼ **0.0** (0.0 / 0.0) | ▼ **0.0** (0.0 / 0.0) | 0.0 / 0.0 | 0.5 / 0.5 | 10:08 / 10:25 | 9:45 / 10:00 | 0 / 0 | 0 / 0 |
| 04-new-year | ▲ **3.5** (3.4 / 3.6) | ▼ **1.2** (0.5 / 2.0) | 3.8 / 0.9 | 2.3 / 1.7 | 17:44 / 16:49 | 16:23 / 17:37 | 0 / 3 | 2 / 2 |
| 05-still-water | ▼ **0.0** (0.0 / 0.0) | ▼ **1.0** (1.2 / 0.9) | 0.9 / 0.1 | 0.0 / 0.3 | 10:45 / 11:23 | 8:39 / 10:40 | 0 / 0 | 0 / 0 |
| 06-home-court | ▼ **0.0** (0.0 / 0.0) | ▼ **0.0** (0.0 / 0.0) | 0.4 / 0.0 | 0.9 / 0.0 | 11:59 / 11:20 | 9:03 / 9:06 | 0 / 0 | 0 / 0 |
| 07-high-water | ▼ **0.0** (0.0 / 0.0) | ▼ **0.2** (0.2 / 0.2) | 1.2 / 0.2 | 0.4 / 0.8 | 13:48 / 13:04 | 10:55 / 10:10 | 0 / 0 | 0 / 0 |
| 08-command-performance | ▲ **4.3** (6.7 / 1.0) | ▼ **1.5** (1.4 / 1.7) | 1.1 / 2.3 | 0.96 / 1.9 | 13:27 / 9:47 | 9:15 / 8:40 | 3 / 0 | 0 / 0 |
| **all 8** | **1.4** | **0.9** | 1.7 / 0.7 | 1.0 / 1.1 | | | | |

**Outside the bar, and in which act they go down:**

- **01-quiet-hours** alone too few, 0.0: nobody goes down at all; with four too few, 1.8: `drive` 12, `armed` 1, `truck` 1.
- **02-toll-road** with four too few, 0.8: `out` 7, `ines` 1. Inside alone.
- **03-dine-in** alone too few, 0.0: nobody goes down at all; with four too few, 0.0: nobody goes down at all.
- **04-new-year** alone too many, 3.5: `The bowl` 10, `Out` 2; with four too few, 1.2: `The bowl` 17.
- **05-still-water** alone too few, 0.0: nobody goes down at all; with four too few, 1.0: `ride` 7, `sky` 1.
- **06-home-court** alone too few, 0.0: nobody goes down at all; with four too few, 0.0: nobody goes down at all.
- **07-high-water** alone too few, 0.0: nobody goes down at all; with four too few, 0.2: `bed` 1, `water` 1.
- **08-command-performance** alone too many, 4.3: `swords` 6, `herald` 4; with four too few, 1.5: `swords` 5, `herald` 5, `battle` 1.

**Did not reach the end:** none. All 32 games reached it, none was cut off by processor time.


How: clean checkout of e0ef4115, `tools/cloud/setup.sh --no-check`, one call of `zz-acts.ts` for each game, four at a time, nothing changed in it. The lab's player in this commit has two faults that I repaired only afterwards, each as a commit of its own, and that make some games longer and harder than they are for a person:

- **`ba85fcb3`:** where the marker stands on a car he does not get in (01 `drive`, 02 `gate`).
- **`8cbd4d90`:** a restart puts the clock back, and the tick until which he walks beside his way stayed in the future. Until the clock had caught up he walked away from his way. That touches every game with a restart: 02 alone seed 2, 04 alone seeds 1 and 2, 08 alone seed 1 here; 5 of 32 games on 28841ca6, 15 of 64 on ec0bb15b.

**08 alone, seed 1,** is the worst of them: 9 downs, 3 restarts, helped 3 times. After the third restart, in `herald`, he stood from 9:58 to 11:05 at [138.12, -35.29, 272.88] in a corner and pushed into the wall, 150 degrees off the way he wanted, while a blow of 24 came every 15 s. It is not the walk: 11 of 16 directions are free there, and the wall holds him the same on e0ef4115, 28841ca6, ec0bb15b and the old walk. A person walks away.

**Careful with the repairs in 02 with four.** On e0ef4115 with both of them that mission had many more downs in two of three seeds: seed 1 2 instead of 5, seed 2 24 instead of 3, seed 3 23 instead of 7 (in seed 2 nearly all in `out`). I have not found out why. Until somebody has, the repaired player should not be used for the downs of 02 with four. Alone it was better: 08 seed 1 10:42 with 2 downs instead of 13:27 with 9, 02 seed 2 8:06 with 2 instead of 16:09 with 5; but 04 seed 1 was not over at 20 minutes, with 9 downs instead of 6.

**`The bowl` alone, eight seeds each:** 505 s on average on ec0bb15b, 665 on 28841ca6, 631 on e0ef4115; 28841ca6 with the old walk 610, with the old `chase.ts` 602. It has become longer, but eight games do not show which of the two does it. No standstill.

## Why three games alone did not reach the end on 28841ca6
Two causes in the lab's player, one old defect of the game that the old walk has as well, and one fight that has become longer. The wall he leans on is in none of the three.

**1. 01 `drive`, seeds 2 and 3, and 02 `gate`, seed 1: he does not get into the car the marker stands on. The lab's player.**
He pressed the key for a car only when the goal was more than 40 m away. In 01 the goal is the driver's door of the truck (`drive.ts`, `onward`), in 02 the middle of the truck (`gateBeacon` returns `pulls.position`).
- 01 seed 2: from 8:13 to 12:30 he circles round the truck at [3622, -33, -376], never more than 15 m from it. The game offers `drive` for 49 s, the truck is whole, empty and not locked, and he presses the key in no step of it. After 20 s beside it the marker goes to the road, and he walks the 1.2 km on foot: 3603,-403 at 12:36, 3069,-185 at 19:48. Only 5% of the time does he push without moving.
- 01 seed 3: the same truck, but he climbs onto it (see 2), and from 8:48 he walks to [3117, -32, -181].
- 01 seed 4 is the same on both builds: he never drives there, on 28841ca6 and on ec0bb15b, and is put on by the lab.
- 02 seed 1: from 3:36 to 5:46 he stands on the truck at [2411 to 2414, -27.2, -385], two metres above the marker.

**2. On a car he hangs at the edge of the roof. The game, on every walk; the lab's player made it long.**
Whoever steps over the edge of a car's roof stays in the air 1 cm below it, for ever, whatever direction he holds. Only a jump gets him off (0.7 s). Measured with nobody but the player, 4 starts from 2 cars, up to 37 s: 5a86579a (old walk), ec0bb15b and 28841ca6 all hang. Cause: `freePosition` in `movement.ts`. With his feet up to 15 cm outside the edge the nearest free place is back on the roof, so he is put there and his speed is taken, in every step again. So the new walk did not bring it. It creeps along the edge more slowly, though: forward 0 to 0.2 m in 8 s, on the old walk 0.7 to 1.8 m.
In the games: 01 seed 3 hung 56 s in all (18 s at once, [3619.7, -31.0, -376.8]), 02 seed 1 68 s (16 s at once, [2413.5, -27.2, -385.1]); on ec0bb15b up to 13 s in a game, on the old walk 8 s in 01 seed 2. The lab's player never jumped there. A person will, after a moment of wondering.

**3. 04 `The bowl`, seed 2: no standstill.** He fights all the time inside the ring (x 1270 to 1330, z -237 to -170), pushes without moving 2% of the time, and is never longer than 17 s within three metres. The act took 13:23 with 8 downs in it and a restart in the last round. But it is no single unlucky game: it is longer in all four seeds, 621, 803, 891 and 642 s against 513, 605, 518 and 344 s on ec0bb15b. Which change does that is open, see the eight seeds above.

**02 `out`, seed 1 (5:33):** downs, not a standstill: six of them, and a restart. `gate` after 5:46 as well: five downs and two restarts. On ec0bb15b seed 4 did not finish either, with 18 downs.

**The repair: `ba85fcb3`,** one commit straight on 2f6ebf13, the tip of `cloud/new-walk` as I found it: `git fetch origin cloud/north-halls && git cherry-pick ba85fcb3`. Only `tools/lab/players.ts`, `tools/lab/person.ts` and a new test, `tests/lab/players.test.ts`, which fails without it. He gets in when the marker is within 2.5 m of the car beside him, and he jumps after hanging for a second. The merge below it on this branch is only there so that the commit has its place.

| alone, 28841ca6 | before | with the repair |
|---|---|---|
| 01 seed 1 | 11:52 | 8:55 |
| 01 seed 2 | not finished | 10:37 |
| 01 seed 3 | not finished | 10:38 |
| 01 seed 4 | 13:06 | 12:12 |
| 02 seed 1 | not finished | 7:24 |
| 02 seed 2 | 7:14 | 7:19 |
| 02 seed 3 | 8:53 | 10:00 |
| 02 seed 4 | 8:13 | 11:46 |

In all four games of 01 he drives now, for a minute and a half, and hangs for no longer than a second. 

**The same on the tip of `cloud/new-walk` (2f6ebf13) with the repair,** alone, as far as I had come when the downs on e0ef4115 went first:

| | seed 1 | seed 2 | seed 3 |
|---|---|---|---|
| 01 | 8:42 | 9:36 | 17:54 |
| 02 | 10:00 | 8:36 | not played yet |
| 04 | not finished, 7 downs | not finished, 10 downs | 18:06, 4 downs |

04 is the one that is left: `The bowl` takes 831, 872 and 654 s there. In 01 seed 3 he gets out of the truck again and walks; not looked at yet. The swap test of 04 is above.

**Said wrongly before:** I wrote that ec0bb15b and 28841ca6 cannot be compared cleanly because the lab's player changed. That was not all: the missions (01, 02, a barrel in 04) and `src/sim` (`chase.ts`, `army.ts`, `navigation.ts`, `pastime.ts`, `gesture.ts`) changed between them too. The differences are those of the build and not of the walk alone.

**The roof on the final walk:** the same. W held for five seconds from the middle of the roof, 3 cars, walking and sprinting in 8 directions: hanging on after 5 s in 43 of 47 starts on 2f6ebf13, 28841ca6 and ec0bb15b, in 40 of 47 on the old walk, where a sprint got him off a little more often (5 of 24 against 2 of 24). In real games the old walk hung as well: 14 s at once in 02 seed 1, [2408.6, -27.2, -387.4].

**A test that fails without my doing:** `tests/lab/quiet.test.ts`, "no way round: something flies to his other side, and then he goes", 98 instead of 0 steps run, on 28841ca6 and on 2f6ebf13, with the repair and without it. The other 115 of `tests/lab` that I ran pass with it.

**Needs from others:** `src/shared/movement.ts`, `freePosition`: whoever is already falling beside a roof should be let go outwards and not be lifted back onto it.

## Downs on the second new walk, 28841ca6, missions 01 to 08
Downs for each player in ten minutes; the bar is 1 to 2.5 alone and 2 to 4.5 with four. ▼ under it, ▲ over it. In bold both games together, behind it seed 1 / seed 2. Helped: how often the lab had to put them at the goal or begin the next act.

| mission | downs alone | downs with four | ec0bb15b alone | ec0bb15b with four | minutes alone | minutes with four | helped alone | helped with four |
|---|---|---|---|---|---|---|---|---|
| 01-quiet-hours | ▼ **0.9** (0.8 / 1.0) | ▼ **1.2** (1.1 / 1.4) | ▼ **0.7** (0.0 / 1.3) | ▼ **1.5** (1.0 / 2.0) | 11:52 / 20:00 (to the end: yes / no) | 9:14 / 10:59 | 2 / 2 | no / 1 |
| 02-toll-road | ▲ **4.0** (5.5 / 0.0) | ▼ **0.9** (0.6 / 1.0) | **2.0** (0.0 / 3.1) | ▼ **1.3** (0.0 / 2.5) | 20:00 / 7:14 (to the end: no / yes) | 7:51 / 12:28 | 4 / no | 1 / 2 |
| 03-dine-in | ▼ **0.0** (0.0 / 0.0) | ▼ **0.0** (0.0 / 0.0) | ▼ **0.5** (1.0 / 0.0) | ▼ **0.5** (0.5 / 0.4) | 10:07 / 10:45 | 9:34 / 9:46 | no / no | no / no |
| 04-new-year | ▲ **3.8** (3.5 / 4.0) | ▼ **0.9** (0.3 / 1.5) | **2.3** (1.9 / 2.8) | ▼ **1.7** (1.1 / 2.4) | 17:13 / 20:00 (to the end: yes / no) | 14:43 / 13:22 | 2 / 2 | no / 2 |
| 05-still-water | ▼ **0.9** (1.7 / 0.0) | ▼ **0.1** (0.0 / 0.3) | ▼ **0.0** (0.0 / 0.0) | ▼ **0.3** (0.3 / 0.3) | 11:47 / 10:44 | 8:08 / 9:18 | no / no | no / no |
| 06-home-court | ▼ **0.4** (0.0 / 0.8) | ▼ **0.0** (0.0 / 0.0) | ▼ **0.9** (0.8 / 0.9) | ▼ **0.0** (0.0 / 0.0) | 10:47 / 11:52 | 8:37 / 8:57 | no / no | no / no |
| 07-high-water | **1.2** (0.5 / 1.9) | ▼ **0.2** (0.4 / 0.0) | ▼ **0.4** (0.7 / 0.0) | ▼ **0.8** (1.3 / 0.0) | 18:34 / 15:51 | 14:12 / 9:40 | 1 / 1 | no / no |
| 08-command-performance | **1.1** (2.0 / 0.0) | **2.3** (1.2 / 3.6) | ▼ **0.96** (0.0 / 2.1) | ▼ **1.9** (2.5 / 1.1) | 10:09 / 8:26 | 10:49 / 10:32 | no / no | 2 / 2 |
| **all 8** | **1.7** | **0.7** | **1.0** | **1.1** | | | | |

**Outside the bar, and in which act they go down** (both games together):

- **01-quiet-hours** alone too few, 0.9: `drive` 3; with four too few, 1.2: `drive` 5, `armed` 5.
- **02-toll-road** alone too many, 4.0: `gate` 5, `out` 5, `batteries` 1; with four too few, 0.9: `out` 6, `ines` 1.
- **03-dine-in** alone too few, 0.0: nobody goes down at all; with four too few, 0.0: nobody goes down at all.
- **04-new-year** alone too many, 3.8: `The bowl` 14; with four too few, 0.9: `The bowl` 10.
- **05-still-water** alone too few, 0.9: `lake` 1, `sky` 1; with four too few, 0.1: `ride` 1.
- **06-home-court** alone too few, 0.4: `keys` 1; with four too few, 0.0: nobody goes down at all.
- **07-high-water** with four too few, 0.2: `bed` 1, `dam` 1. Inside alone.
- **08-command-performance** inside, alone and with four.

**Not to the end in 20 minutes** (on ec0bb15b every game reached it): 01-quiet-hours alone, seed 2: stopped in `drive`; longest in `drive` 11:47 and `home` 3:00; 2 downs, helped 2 times. 02-toll-road alone, seed 1: stopped in `motel`; longest in `gate` 10:32 and `out` 5:33; 11 downs, helped 4 times. 04-new-year alone, seed 2: stopped in `The road`; longest in `The bowl` 13:23 and `The road` 4:13; 8 downs, helped 2 times.

**Two acts to look at:**

- **08 `herald` with four:** 3:52 and 3:30 long, 2:06 and 1:32 on ec0bb15b; the lab had to help twice in each game before they got past it. Alone it takes about a minute. The mission is inside the bar with four partly because of this act.
- **01 `drive` alone, seed 2:** 11:47 and not over when the game was stopped at 20 minutes. I have not found out whether the mission or only the lab's player is stuck there.

How: the same as for ec0bb15b, both seeds with four players too (`npm run lab -- curve` plays four only once) and no cut at 420 s of processor time. `curve.ts` and `person.ts` are the same in both builds, `players.ts` and `route.ts` of the lab are not, so a part of the difference can come from the lab's players. Two games a cell: a single number moves easily by one.

## Downs on the new walk, ec0bb15b
Finished, 64 games; replaced by 28841ca6 above.
The bar: 1 to 2.5 downs for each player in ten minutes alone, 2 to 4.5 with four. ▼ under it, ▲ over it. Each cell has both games together in bold and the two games (seed 1 / seed 2) behind it. Helped: how often the lab had to put them at the goal or begin the next act.

| mission | **alone, new walk:** downs | minutes | to the end | helped | **four, new walk:** downs | minutes | to the end | helped |
|---|---|---|---|---|---|---|---|---|
| 01-quiet-hours | ▼ **0.7** (0.0 / 1.3) | 11:42 / 15:35 | yes / yes | no / 1 | ▼ **1.5** (1.0 / 2.0) | 12:06 / 12:29 | yes / yes | no / 1 |
| 02-toll-road | **2.0** (0.0 / 3.1) | 9:09 / 16:01 | yes / yes | no / 1 | ▼ **1.3** (0.0 / 2.5) | 8:53 / 9:05 | yes / yes | no / no |
| 03-dine-in | ▼ **0.5** (1.0 / 0.0) | 9:52 / 11:32 | yes / yes | no / no | ▼ **0.5** (0.5 / 0.4) | 10:34 / 11:38 | yes / yes | no / 1 |
| 04-new-year | **2.3** (1.9 / 2.8) | 15:38 / 14:28 | yes / yes | 2 / 3 | ▼ **1.7** (1.1 / 2.4) | 18:39 / 17:51 | yes / yes | 1 / 2 |
| 05-still-water | ▼ **0.0** (0.0 / 0.0) | 11:36 / 11:29 | yes / yes | no / no | ▼ **0.3** (0.3 / 0.3) | 9:57 / 9:59 | yes / yes | no / no |
| 06-home-court | ▼ **0.9** (0.8 / 0.9) | 12:32 / 10:46 | yes / yes | 1 / no | ▼ **0.0** (0.0 / 0.0) | 9:15 / 8:42 | yes / yes | no / no |
| 07-high-water | ▼ **0.4** (0.7 / 0.0) | 13:30 / 13:50 | yes / yes | no / 1 | ▼ **0.8** (1.3 / 0.0) | 14:57 / 9:38 | yes / yes | no / no |
| 08-command-performance | ▼ **0.96** (0.0 / 2.1) | 11:25 / 9:25 | yes / yes | 2 / no | ▼ **1.9** (2.5 / 1.1) | 11:03 / 8:45 | yes / yes | 1 / no |
| 09-top-down | ▼ **0.8** (0.0 / 1.6) | 11:25 / 12:20 | yes / yes | no / no | ▼ **0.7** (1.3 / 0.3) | 7:51 / 9:39 | yes / yes | 1 / no |
| 10-epiphany | ▼ **0.8** (0.0 / 1.7) | 13:42 / 11:30 | yes / yes | 1 / no | ▼ **1.7** (3.4 / 0.5) | 10:17 / 15:03 | yes / yes | no / 4 |
| 11-last-mile | ▲ **3.8** (3.7 / 3.9) | 13:21 / 12:48 | yes / yes | 2 / no | ▼ **1.4** (1.1 / 1.7) | 13:29 / 14:51 | yes / yes | no / no |
| 12-quiet-floor | ▼ **0.0** (0.0 / 0.0) | 5:46 / 6:52 | yes / yes | no / no | ▼ **0.6** (1.1 / 0.0) | 7:08 / 5:08 | yes / yes | no / no |
| 13-bus-loop | ▼ **0.0** (0.0 / 0.0) | 9:06 / 9:50 | yes / yes | no / no | **2.6** (2.9 / 2.1) | 11:56 / 9:26 | yes / yes | 1 / no |
| 14-office-hours | ▲ **2.6** (2.2 / 2.8) | 9:02 / 10:34 | yes / yes | no / 2 | **3.9** (4.7 / 2.7) | 17:11 / 10:20 | yes / yes | 1 / no |
| 15-open-gym | ▼ **0.6** (0.0 / 1.0) | 7:20 / 9:47 | yes / yes | no / no | ▼ **0.2** (0.0 / 0.3) | 6:59 / 7:52 | yes / yes | no / no |
| 16-first-day | ▼ **0.0** (0.0 / 0.0) | 9:26 / 10:57 | yes / yes | 1 / no | ▼ **0.6** (0.8 / 0.3) | 9:40 / 7:13 | yes / yes | 1 / no |
| **all 16** | **1.1** | 11:19 on average | 32 of 32 | 11 of 32 games | **1.4** | 10:51 on average | 32 of 32 | 10 of 32 games |

**Outside the bar on the new walk, and where they go down** (act and downs of both games together):

- **01-quiet-hours** alone too few, 0.7: `armed` 1, `drive` 1; with four too few, 1.5: `drive` 8, `armed` 7.
- **02-toll-road** with four too few, 1.3: `out` 8, `batteries` 1.
- **03-dine-in** alone too few, 0.5: `house` 1; with four too few, 0.5: `house` 3, `home` 1.
- **04-new-year** with four too few, 1.7: `The bowl` 21, `Out` 4.
- **05-still-water** alone too few, 0.0: nobody goes down at all; with four too few, 0.3: `lake` 1, `sky` 1.
- **06-home-court** alone too few, 0.9: `keys` 1, `pens` 1; with four too few, 0.0: nobody goes down at all.
- **07-high-water** alone too few, 0.4: `horse` 1; with four too few, 0.8: `dam` 3, `water` 2, `bed` 1, `drum` 1, `lake` 1.
- **08-command-performance** alone too few, 0.96: `swords` 1, `bridge` 1; with four too few, 1.9: `swords` 11, `herald` 3, `battle` 1.
- **09-top-down** alone too few, 0.8: `lean` 2; with four too few, 0.7: `cloth` 4, `ward` 1.
- **10-epiphany** alone too few, 0.8: `houses` 1, `court` 1; with four too few, 1.7: `court` 15, `houses` 2.
- **11-last-mile** alone too many, 3.8: `run` 9, `bed` 1; with four too few, 1.4: `wagons` 9, `run` 7.
- **12-quiet-floor** alone too few, 0.0: nobody goes down at all; with four too few, 0.6: `dark` 3.
- **13-bus-loop** alone too few, 0.0: nobody goes down at all.
- **14-office-hours** alone too many, 2.6: `store` 2, `learned` 2, `gun` 1.
- **15-open-gym** alone too few, 0.6: `duel` 1; with four too few, 0.2: `officers` 1.
- **16-first-day** alone too few, 0.0: nobody goes down at all; with four too few, 0.6: `wall` 3, `quad` 1.

Inside it alone and with four: none.

How: `play()` of `tools/lab/curve.ts`, unchanged, on ec0bb15b after a new `setup.sh`; the lab checked in every game that the new walk is on. Two things differ from `npm run lab -- curve all --crews 1,4 --seeds 2`: that plays four players only once whatever `--seeds` says, here it is both seeds; and its limit of 420 s of processor time for a game is higher here, so that no game is cut off (over 420 s: 05-still-water with 4, seed 1). With two games a cell, a single number can easily be off by one; the sum over all missions is firmer.

The old walk (5a86579a, same script and seeds) was begun beside it and stopped for 28841ca6 after its first mission. 01-quiet-hours on the old walk, alone: **1.3** (2.7 / 0.0); 11:17 / 11:02; to the end yes / yes; helped 1 / 2. With four: **2.1** (2.2 / 2.0); 6:49 / 8:34; to the end yes / yes; helped 2 / no.

## The baked light of the northern houses
**`north-probes.tar`**, 696,320 bytes, 38 files with their path `assets/built/probes/north-<house>-<room>-on.bin` and `-off.bin`: unpack it in the root of the project. In git there is none of it.

sha256 `89d16c396a17b6bbf78236b69a8a234b9ba1e7ce275bd5a59185aa394cf34267`

- **How:** `tools/city/heroes/quad-kit/bake.ts north-<house> --day 13 --hour 10`, spacing 1.8 and 96 rays as given there, on build b6c51938 after a new `setup.sh`. On the processor, 1:27 for all seven. The models were built again from the scripts in build and are the same bytes as before.
- **Why 13 and 10:** no mission has a place or a goal in these houses or right beside them. 11 only drives past, 17 m from Trinity at the nearest.
- **Nothing is missing:** `asked.mjs` named 38 probe files before and none after. It still ends with 1 because of 90 other files: sounds, weapons, players, plants and the like, which are not in the cloud's packs.

| What I looked at | Result |
|---|---|
| Points in all 38 files | none zero, not finite or clipped |
| On against off, point by point | on is never darker |
| Brightest point | 36,684 lux in the open court of Music, 30,747 under glass in Agriculture; the twelve older files reach 26,949 |
| Where one can stand, at eye height, power on | the middle of a room is 59 lux (hall of Music) to 9,465 (its court) |
| Darkest place to stand, power on | 12 lux or more in 18 of 19 rooms |

- **The one dark place is the archive in Colorado** (`stacks`): 4 of 361 places on its floor get under 5 lux, the darkest 1.9, between shelves that stand close. The middle of the room is 116. A grid twice as fine makes it darker and not brighter, so it is dark there and not a fault of the grid. The lamps' direct light comes on top.
- Nobody has seen it in a picture: I render nothing here. A look on the Mac is still needed.

## All sixteen missions on 894f210a, in five lines
1. **Meet the whole measure: 5, 6 and 10.** On b065ab1d it was only 9. The curve of 5 is flat (0.02 and 0.03), which section 7 does not forbid.
2. **Miss it by little: 9** (one second: 9:59 in seed 2), **3** (13 s too much talking and pretending in a row, `kitchen` + `supper`), **8** (24 s short in seed 2, one second too much pretending, 39 s after the big moment where I ask for 45).
3. **Miss it by one long act: 7** (`dam` 3:39, and 15:43 in all, both only in seed 2) and **13** (`queue` five minutes in both seeds). Everything else in them is right.
4. **By much, because the machine gets stuck or goes back and forth: 1** `drive`, **2** `out`, **4** `The road`, **11** `wagons`, **12** `quiet` and `dark`, **15** `officers`. No game of 1, 2 and 4 gets through in 15 minutes without help, and one of two in 11, 12 and 15.
5. **By much, because something is missing or too short: 16** (two kinds of play, no big moment, 9:05 in seed 1), **11** (two kinds, no big moment), **14** (7:58 in seed 2, 10:41 in seed 1 only because `learned` takes 6:47; its big moment begins after 31 s), **12** (6:01 when nothing goes wrong).

Only two seeds: with 9:59 or 3:01 the next seed may say the other thing.

### The table
Length is without help, seed 1 / seed 2; "not through" is after 15 minutes, with the act. The other columns are of 894f210a.

| mission | old length, b065ab1d | **new length, 894f210a** | with help (of it waiting) | acts | kinds of play | longest of one kind of play (of it waiting) | longest of one fight | longest at one thing | longest silence | big moment |
|---|---|---|---|---|---|---|---|---|---|---|
| 01-quiet-hours | not through (drive) / not through (drive) | ✗ not through (drive) / not through (drive) | 20:00 (2:00) / 16:31 (4:00) | 6 | ✗ 3: escaping, holding, driving | ✗ 13:52 (2:00) driving, drive / 10:20 (4:00) driving, drive | 4:47, drive / 2:38, drive | shooting 1:28, drive | 0:05, drive / 0:04, run | 3:02–3:45 run / 2:41–3:26 run |
| 02-toll-road | 5:28 / 4:32 | ✗ not through (out) / not through (out) | 14:48 (2:00) / 12:21 (2:00) | 7 | 8: driving, sneaking, pretending, rescue, escaping, holding, sabotage, climbing | ✗ 8:34 (2:00) climbing, out / 3:50 driving, gate | 3:46, out / 2:48, batteries | moving 1:40, out | 0:02, gate / 0:14, gate | 13:20–14:00 out / 10:48–11:28 out |
| 03-dine-in | 5:26 / 6:21 | 10:10 / 10:45 | 10:11 / 10:45 | 11 | 6: sneaking, pretending, duel, rescue, escaping, driving | ✗ 3:13 pretending, kitchen + supper / 2:19 pretending, kitchen + supper | 0:41, lane / 1:09, lane | moving 1:34, kitchen | 0:00 / 0:00 | 3:00–4:30 supper / 2:16–3:52 supper |
| 04-new-year | not through (The bowl) / not through (The bowl) | ✗ not through (The road) / not through (The road) | 20:00 (3:00) / 20:00 | 5 | 5: duel, sabotage, climbing, rescue, sneaking | ✗ 10:00 sneaking, The road / 10:59 sneaking, The road | 2:16, The bowl / 2:21, Below | moving 10:57, The road | 0:00 / 0:00 | 8:49–9:27 The tower / 7:53–8:31 The tower |
| 05-still-water | 9:23 / 10:01 | 12:41 / 11:28 | 12:41 / 11:28 | 11 | 7: pretending, sneaking, escaping, sabotage, driving, rescue, climbing | 2:39 rescue, house / 2:18 climbing, ride | 0:27, coats / 0:29, lake | driving 1:15, lamp | 0:20, ride / 0:23, ride | 2:01–2:47 hall / 1:39–2:22 hall |
| 06-home-court | 10:31 / 9:49 | 10:11 / 11:08 | 10:11 / 11:49 (2:00) | 12 | 7: sneaking, rescue, holding, climbing, sabotage, pretending, duel | 1:20 holding, dark / 1:25 climbing, board | 1:27, dark / 3:11, doors | shooting 0:49, box | 0:19, star / 0:10, star | 5:14–6:07 board / 7:31–8:24 board |
| 07-high-water | 2:29 / 8:10 | ✗ 11:23 / 15:43 | 11:24 / 15:44 | 10 | 7: sneaking, sabotage, pretending, driving, holding, escaping, rescue | ✗ 2:34 rescue, lake + horse / 3:39 sabotage, dam | 0:51, dam / 3:14, rain | shooting 1:16, bed | 0:00 / 0:03, drum | 4:14–5:03 water / 7:33–8:21 water |
| 08-command-performance | 11:13 / 8:31 | ✗ 12:44 / 9:36 | 12:36 (2:00) / 9:37 | 13 | 6: sneaking, pretending, rescue, sabotage, duel, escaping | ✗ 2:52 pretending, storm + wood + battle / 3:01 pretending, storm + wood + battle | 2:25, death / 1:09, herald | moving 2:46, battle | 0:00 / 0:00 | ✗ 5:09–6:06 death, 7:25–8:13 fall / 5:36–6:25 death, 8:10–8:58 fall |
| 09-top-down | 10:20 / 10:45 | ✗ 10:25 / 9:59 | 10:26 / 9:59 | 13 | 8: holding, sneaking, rescue, escaping, climbing, sabotage, driving, pretending | 1:30 sabotage, cloth / 1:21 sabotage, cloth | 1:04, cloth / 0:57, cloth | moving 1:17, down | 0:07, last / 0:00 | 3:46–4:20 lean / 3:33–4:07 lean |
| 10-epiphany | 7:36 / 4:32 | 11:33 / 10:21 | 11:34 / 10:22 | 14 | 8: pretending, climbing, sneaking, rescue, escaping, sabotage, holding, duel | 2:37 holding, wire + drag / 2:24 holding, wire + drag | 1:21, houses / 1:45, one | shooting 1:13, houses | 0:00 / 0:00 | 9:04–9:51 star / 8:15–9:03 star |
| 11-last-mile | not through (wagons) / not through (wagons) | ✗ not through (wagons) / 16:11 | 20:00 (6:00) / 16:12 | 6 | ✗ 2: driving, rescue | ✗ 19:47 (6:00) driving, chase + run + wagons / 15:56 driving, chase + run + wagons + gold | 5:32, wagons / 5:32, gold | driving 5:09, wagons | 0:14, run / 0:06, gold | ✗ none / none |
| 12-quiet-floor | 10:45 / not through (door) | ✗ not through (dark) / 6:01 | 12:51 (6:00) / 6:01 | 6 | 5: sneaking, escaping, climbing, holding, rescue | ✗ 10:41 (6:00) sneaking, candles + quiet + dark / 3:52 sneaking, candles + quiet + dark | 9:31, quiet / 2:39, quiet | moving 1:18, dark | 0:24, door / 0:23, door | 10:41–11:52 fire / 3:54–5:01 fire |
| 13-bus-loop | 9:50 / not through (out) | 12:26 / 12:46 | 12:23 (2:00) / 12:47 | 5 | 4: rescue, holding, sabotage, driving | ✗ 4:59 (2:00) rescue, queue / 5:04 rescue, queue | 4:31, queue / 3:30, tower | moving 1:16, out | 0:12, out / 0:10, tower | 8:33–9:53 tower / 7:40–9:13 tower |
| 14-office-hours | 8:21 / 8:05 | ✗ 10:41 / 7:58 | 10:42 / 7:58 | 6 | 6: climbing, rescue, pretending, sabotage, holding, escaping | ✗ 6:47 escaping, learned / 2:41 escaping, learned | 3:10, store / 1:33, learned | shooting 1:50, learned | 0:01, learned / 0:00 | ✗ 0:31–1:07 site, 1:18–1:27 forge / 0:34–1:10 site, 1:15–1:25 forge |
| 15-open-gym | not through (ready) / not through (officers) | ✗ not through (officers) / 14:52 | 17:21 (4:00) / 16:54 (6:00) | 9 | 4: sneaking, sabotage, driving, duel | ✗ 6:28 (2:00) fight, officers / 2:42 duel, duel | 3:28, officers / 3:01, duel | moving 1:00, ridge | 0:05, stable / 0:02, ready | 4:05–4:47 ride / 4:24–5:06 ride |
| 16-first-day | 10:22 / 8:11 | ✗ 9:05 / 11:32 | 8:51 (2:00) / 10:41 (2:00) | 5 | ✗ 2: holding, rescue | ✗ 2:33 holding, wall / 3:24 fight, quad | 0:46, quad / 2:31, wall | shooting 1:24, quad | 0:11, wall / 0:13, wall | ✗ none / none |

- **01-quiet-hours** ✗ minutes: not through (drive), wanted 10:00 to 14:00; 3 kinds of play of 4; 11:52 of driving in drive, waiting not counted. Note: with help not to the end either: seed 1 (20:00)
- **02-toll-road** ✗ minutes: not through (out), wanted 10:00 to 14:00; 6:34 of climbing in out, waiting not counted
- **03-dine-in** ✗ 3:13 of pretending in kitchen + supper
- **04-new-year** ✗ minutes: not through (The road), wanted 10:00 to 14:00; 10:59 of sneaking in The road. Note: with help not to the end either: seed 1 (20:00), 2 (20:00)
- **05-still-water** meets the measure. Note: flat: 0.02 / 0.03 between its calm and its wild parts
- **06-home-court** meets the measure
- **07-high-water** ✗ minutes: 15:43, wanted 10:00 to 14:00; 3:39 of sabotage in dam
- **08-command-performance** ✗ minutes: 9:36, wanted 10:00 to 14:00; 3:01 of pretending in storm + wood + battle; big moment without room: 0:39 after it
- **09-top-down** ✗ minutes: 9:59, wanted 10:00 to 14:00
- **10-epiphany** meets the measure
- **11-last-mile** ✗ minutes: not through (wagons) and 16:11, wanted 10:00 to 14:00; 2 kinds of play of 4; 15:56 of driving in chase + run + wagons + gold; no big moment. Note: with help not to the end either: seed 1 (20:00)
- **12-quiet-floor** ✗ minutes: not through (dark) and 6:01, wanted 10:00 to 14:00; 4:41 of sneaking in candles + quiet + dark, waiting not counted
- **13-bus-loop** ✗ 5:04 of rescue in queue
- **14-office-hours** ✗ minutes: 7:58, wanted 10:00 to 14:00; 6:47 of escaping in learned; big moment without room: 0:31 before it
- **15-open-gym** ✗ minutes: not through (officers) and 14:52, wanted 10:00 to 14:00; 4:28 of fight in officers, waiting not counted
- **16-first-day** ✗ minutes: 9:05, wanted 10:00 to 14:00; 2 kinds of play of 4; 3:24 of fight in quad; no big moment

Most alike: 04-new-year and 12-quiet-floor, 0.67; then 04-new-year and 16-first-day, 0.57. The alarm is at 0.75.

### Why the long ones are long
I played ten of the long games again without help and wrote down every five seconds where the machine is and where the arrow points (`curves/894f210a/why/`). That is what a machine does; a person may get out of it sooner.

- **04 `The road`:** nobody fights, not one shot in seed 2. The arrow points ahead to the bank, and as soon as the machine is too far in front of its people, back to them (`roadGoal`, `rd/far`). In seed 2 it points back 72% of the time. In nearly six minutes the machine gets from 127 m to 91 m from the bank.
- **01 `drive`:** the machine goes on foot. In seed 1 it never sits in the truck, in seed 2 only in some car for the last half minute. So it fights its way along the road, and about 175 men fall in each game. While it lies on the ground the arrow points to a place 9 km away.
- **02 `out`:** on foot as well. In seed 2 it stays below the new bridge for about four minutes with the arrow up on the stair, and does not get up. In seed 1 the arrow changes 32 times.
- **12 `quiet`, `dark`:** in seed 1 it goes up the open stair and is down on floor 1 again, over and over, for seven minutes, in a fight. Seed 2 goes up in 3:07.
- **11 `wagons`:** in seed 1 it gets no further than 50 m from (-204, 217) between 8:00 and the end, 89% of that time in the car.
- **15 `officers`:** in seed 1 six minutes within 26 m of the banner, and about 120 men fall. **14 `learned`:** seed 1 is pushed across the lawn by a fight, seed 2 needs 2:41.

### How it was measured
- `tools/lab/shape.ts`, seeds 1 and 2, one player, after a new `setup.sh`: both packs current. All 32 games ran, 13:14 on four processors.
- `KINDS` was changed while the games ran. It only decides how a game is read, so I made the rows again from the same games with the new list, with the tool's own `row()`. No act is unknown and none is left over.
- **Old and new are not quite the same yardstick:** between the two builds `person.ts` learned to swim and to leave alone who cowers, and `curve.ts` helps later. The length without help comes from `numbers.ts`, which is unchanged.

### What I changed
- **`KINDS`** for 2, 3, 4, 7, 10, 12 and 14, from index.ts and NOTES.md. Where the author has a table of kinds (2, 3, 7, 10) I followed it. My own reading: 4 `The road` is sneaking, 12 `fire` escaping, 3 `call` none of the nine, and 14 `forge` now also has pretending, for its talk.
- The exception for mission 10 is gone from the tool, because its big moment is an `Act.big` now.
- **`tests/lab/shape.test.ts`**, new: one test for each mission, two seconds in all, so it also runs in `--quick`. It says which act is missing and where to add it. With the old list it fails for 2, 3, 4, 7, 10 and 12. **14 has no new act,** it was rebuilt inside its old ones: a test cannot see that, so whoever changes what an act is about has to look at `KINDS` themselves. A misspelt kind fails as well.

## New: tools/lab/shape.ts
`node --experimental-strip-types --no-warnings tools/lab/shape.ts` prints the row of the table for all sixteen missions, a cross at whatever misses the measure, a line of what misses for each mission, and the three pairs with the most similar curves. `shape.ts 05 06 09` does it for some. `--seeds`, `--lanes`, `--out`. It writes `reports/shape/shape.md` and `shape.json`. No picture, no browser.

- **It takes eight to ten minutes for all sixteen on four processors, not five:** 7:50 in the first full run, 10:11 in the second, with the same 32 games to the last number. Before it was about an hour. Three missions took 1:49. All games together needed 1,770 and 2,290 seconds of processor time, so four cannot do it in five minutes; `--seeds 1` should take about half. It will grow as the missions grow.
- **Why it is faster:** `numbers` used to play again what `curve` had played, and three games with several players that the table does not use. A game in which nobody was helped is the same in both tools, so it is played once and both look on. Only where the machine was helped is a second one played, without help.
- **It is right:** for missions 5, 6 and 9 all 258 fields of the six games are the same as from `curve` and `numbers` themselves.
- **Each act names its kinds of play once,** in `KINDS` at the top of the file, for all sixteen missions; the main one first. An act that is not in the list, or no longer in the mission, is named under the table and not counted; a misspelt kind stops the call.
- **Different from my table by hand:** talking and pretending are one kind, as in section 7. Time in which the machine only waited for help is shown in brackets and does not count as a stretch of one kind of play. "Longest at one thing" is of two games, not three. "Without help" ends after 15 minutes, not 12.
- **My own reading, not in section 7:** "room before and after" the big moment is 45 s (`ROOM`). 08-command-performance misses that by two seconds.
- It needs `curve.ts`, `numbers.ts` and `pool.ts` of build b065ab1d. My branch has older tools, so it does not run from here; I wrote and ran it in a checkout of that commit. On a Mac it uses the three places of `tools/heavy.sh`.

### All sixteen on b065ab1d, as the tool prints it
Also in `curves/shape/`, with all curves in `shape.json`. The missions behave differently from f295c93c even where their own folder is unchanged.

| mission | without help | with help (of it waiting) | acts | kinds of play | longest of one kind of play (of it waiting) | longest of one fight | longest at one thing | longest silence | big moment |
|---|---|---|---|---|---|---|---|---|---|
| 01-quiet-hours | ✗ not through (drive) / not through (drive) | 9:37 (3:00) / 10:45 (3:00) | 6 | ✗ 3: escaping, holding, driving | 1:24 fight, armed / 2:07 fight, armed | 3:16, armed / 2:00, truck | shooting 1:34, drive | 0:00 / 0:00 | 2:50–3:41 run / 2:51–3:33 run |
| 02-toll-road | ✗ 5:28 / 4:32 | 5:28 / 4:32 | 5 | 5: driving, sabotage, rescue, escaping, climbing | 2:02 sabotage, gate / 1:41 escaping, out | 2:53, strip / 0:50, gate | shooting 0:44, gate | 0:00 / 0:00 | 4:01–4:37 out / 3:00–3:39 out |
| 03-dine-in | ✗ 5:26 / 6:21 | 5:26 / 6:22 | 5 | 5: sneaking, pretending, duel, rescue, escaping | 1:29 sneaking, among / 2:09 duel, house | 0:29, lane / 1:00, supper | shooting 2:27, home | 0:00 / 0:00 | 1:32–2:43 supper / 1:34–2:33 supper |
| 04-new-year | ✗ not through (The bowl) / not through (The bowl) | 5:48 (3:00) / 6:10 (3:00) | ✗ 4 | 4: duel, sabotage, climbing, rescue | 0:59 climbing, The tower / 1:00 climbing, The tower | 2:17, Below / 2:18, Below | moving 1:12, The bowl | 0:04, The bowl / 0:03, The bowl | ✗ 4:38–5:16 The tower / 5:00–5:39 The tower |
| 05-still-water | ✗ 9:23 / 10:01 | 9:23 / 10:02 | 11 | 7: pretending, sneaking, escaping, sabotage, driving, rescue, climbing | 2:25 rescue, house / 1:59 climbing, ride | 0:53, house / 0:52, house | waiting 0:47, ride | 0:14, house / 0:16, ride | 1:05–1:48 hall / 2:02–2:45 hall |
| 06-home-court | ✗ 10:31 / 9:49 | 10:32 / 9:50 | 12 | 7: sneaking, rescue, holding, climbing, sabotage, pretending, duel | 1:45 sneaking, doors + keys / 1:20 holding, dark | 1:13, keys / 1:14, out | shooting 0:46, keys | 0:06, star / 0:28, star | 6:33–7:26 board / 5:12–6:05 board |
| 07-high-water | ✗ 2:29 / 8:10 | 2:30 / 7:01 (3:00) | 5 | ✗ 3: sneaking, sabotage, escaping | 1:00 sabotage, dam / 4:24 (3:00) sabotage, dam | 0:42, bed / 1:57, dam | shooting 1:33, dam | 0:00 / 0:00 | ✗ 1:30–2:19 water / 5:58–6:50 water |
| 08-command-performance | ✗ 11:13 / 8:31 | 11:14 / 8:31 | 13 | 6: sneaking, pretending, rescue, sabotage, duel, escaping | ✗ 3:03 pretending, storm + wood + battle / 2:51 pretending, storm + wood + battle | 1:29, bridge / 1:38, death | moving 2:53, battle | 0:00 / 0:00 | ✗ 5:33–6:29 death, 8:18–9:06 fall / 4:33–5:25 death, 6:47–7:48 fall |
| 09-top-down | 10:20 / 10:45 | 10:21 / 10:45 | 13 | 8: holding, sneaking, rescue, escaping, climbing, sabotage, driving, pretending | 1:39 rescue, ward / 1:35 holding, roof | 1:53, lean / 1:16, cloth | driving 1:18, look | 0:00 / 0:00 | 2:59–3:32 lean / 3:54–4:27 lean |
| 10-epiphany | ✗ 7:36 / 4:32 | 7:33 (4:00) / 5:26 (2:00) | 6 | 5: sneaking, rescue, escaping, climbing, duel | 4:25 (2:00) escaping, star / 1:52 escaping, star | 3:35, roofs / 1:59, houses | shooting 2:16, houses | 0:00 / 0:00 | 2:16–6:41 star / 2:19–4:11 star (the whole act) |
| 11-last-mile | ✗ not through (wagons) / not through (wagons) | 14:59 (9:00) / 14:30 (10:00) | 6 | ✗ 2: driving, rescue | ✗ 14:43 (9:00) driving, chase + run + wagons + gold / 14:14 (10:00) driving, chase + run + wagons + gold | 7:18, wagons / 3:08, run | moving 2:45, wagons | 0:12, wagons / 0:11, gold | ✗ none / none |
| 12-quiet-floor | ✗ 10:45 / not through (door) | 9:43 (8:00) / 8:51 (7:00) | 5 | ✗ 3: sneaking, holding, escaping | 5:56 (5:00) sneaking, candles + quiet + dark / 3:57 (3:00) sneaking, candles + quiet + dark | 4:34, quiet / 4:34, dark | waiting 1:50, dark | 0:33, names / 0:00 | ✗ none / none |
| 13-bus-loop | ✗ 9:50 / not through (out) | 9:33 (2:00) / 10:07 (4:00) | 5 | 4: rescue, holding, sabotage, driving | 4:55 (2:00) rescue, queue / 1:53 holding, tower | 1:59, queue / 3:11, queue | moving 1:14, queue | 0:06, out / 0:18, out | 6:14–7:05 tower / 7:37–8:45 tower |
| 14-office-hours | ✗ 8:21 / 8:05 | 8:22 / 8:05 | 6 | 5: climbing, rescue, sabotage, holding, escaping | ✗ 3:46 sabotage, store / 3:01 escaping, learned | 1:13, forge / 3:27, gun | moving 0:52, site | 0:00 / 0:00 | ✗ 0:32–1:08 site, 1:15–1:25 forge / 0:35–1:11 site, 1:15–1:24 forge |
| 15-open-gym | ✗ not through (ready) / not through (officers) | 20:00 (4:00) / 18:06 (2:00) | 9 | 4: sneaking, sabotage, driving, duel | ✗ 10:02 fight, officers / 9:53 (2:00) fight, officers | 7:37, duel / 8:37, field | shooting 1:37, duel | 0:06, stable / 0:04, ridge | 6:28–7:09 ride / 0:53–1:35 ride |
| 16-first-day | ✗ 10:22 / 8:11 | 10:36 (4:00) / 9:15 (5:00) | 5 | ✗ 2: holding, rescue | 4:16 (2:00) rescue, king / 2:29 fight, quad | 2:48, wall / 1:33, wall | moving 1:02, king | 0:22, wall / 0:22, wall | ✗ none / none |

- **01-quiet-hours** ✗ minutes: not through (drive), wanted 10:00 to 14:00; 3 kinds of play of 4
- **02-toll-road** ✗ minutes: 5:28 and 4:32, wanted 10:00 to 14:00
- **03-dine-in** ✗ minutes: 5:26 and 6:21, wanted 10:00 to 14:00
- **04-new-year** ✗ minutes: not through (The bowl), wanted 10:00 to 14:00; 4 acts of 5; big moment without room: 0:31 after it
- **05-still-water** ✗ minutes: 9:23, wanted 10:00 to 14:00. Note: flat: 0.10 / 0.14 between its calm and its wild parts
- **06-home-court** ✗ minutes: 9:49, wanted 10:00 to 14:00
- **07-high-water** ✗ minutes: 2:29 and 8:10, wanted 10:00 to 14:00; 3 kinds of play of 4; big moment without room: 0:11 after it
- **08-command-performance** ✗ minutes: 8:31, wanted 10:00 to 14:00; 3:03 of pretending in storm + wood + battle; big moment without room: 0:43 after it
- **09-top-down** meets the measure
- **10-epiphany** ✗ minutes: 7:36 and 4:32, wanted 10:00 to 14:00
- **11-last-mile** ✗ minutes: not through (wagons), wanted 10:00 to 14:00; 2 kinds of play of 4; 5:43 of driving in chase + run + wagons + gold, waiting not counted; no big moment
- **12-quiet-floor** ✗ minutes: not through (door), wanted 10:00 to 14:00; 3 kinds of play of 4; no big moment
- **13-bus-loop** ✗ minutes: 9:50 and not through (out), wanted 10:00 to 14:00
- **14-office-hours** ✗ minutes: 8:21 and 8:05, wanted 10:00 to 14:00; 3:46 of sabotage in store; big moment without room: 0:32 before it
- **15-open-gym** ✗ minutes: not through (ready) and not through (officers), wanted 10:00 to 14:00; 10:02 of fight in officers. Note: with help not to the end either: seed 1 (20:00)
- **16-first-day** ✗ minutes: 8:11, wanted 10:00 to 14:00; 2 kinds of play of 4; no big moment

Most alike: 02-toll-road and 07-high-water, 0.62
Then: 02-toll-road and 03-dine-in, 0.57
Then: 03-dine-in and 07-high-water, 0.57

Seeds 1 to 2, one player, build 3d7ebe83, 10:11 on 4 lanes. "not through": after 15 minutes without help, and in which act. "waiting": the machine got no nearer to its goal until curve.ts helped it. ✗: misses section 7 of docs/GAMEPLAY.md. Room for the big moment is read as 45 s, which is not written there. The kinds of play are a list by hand in tools/lab/shape.ts.

## Measured: missions 5, 6 and 9 again, on b065ab1d
The same tools and seeds as for the table of all sixteen below: `curve --seeds 2` and `numbers`. Raw outputs, data and pictures in `curves/new/`. All six calls ran to their end; `numbers` for 5 and 9 ended with code 1, because of a row that is BAD ("wounds without a tell").

Columns as below, seed 1 / seed 2.

| mission | curve | unaided | acts | kinds of play | longest of one kind of play | longest of one fight | longest at one thing | longest silence | big moment |
|---|---|---|---|---|---|---|---|---|---|
| 05-still-water, f295c93c | 3:45 / 3:28 | 3:45 / 3:27 | 5 | 4: sneaking, escaping, sabotage, driving | 1:18 sneaking, `hall` / 1:07 sneaking, `hall` | 0:20, `hall` / 0:20, `hall` | driving 2:11, `far` | 5 s, `far` / 6 s, `far` | 0:43–1:26 / 0:29–1:16 (`hall`) |
| **05-still-water, new** | 9:23 / 10:02 | 9:23 / 10:01 | 11 | 7: pretending, sneaking, escaping, sabotage, driving, rescue, climbing | 2:25 rescue, `house` / 1:59 climbing, `ride` | 0:53, `house` / 0:52, `house` | waiting 0:47, `ride` | 14 s, `house` / 16 s, `ride` | 1:05–1:48 / 2:02–2:45 (`hall`) |
| 06-home-court, f295c93c | 4:52 / 4:14 | 4:51 / 4:14 | 5 | 5: sneaking, rescue, climbing, sabotage, holding | 1:54 climbing, `board` / 1:24 climbing, `board` | 0:33, `pens` / 1:00, `doors` | shooting 1:10, `board` | 3 s, `star` / 3 s, `dark` | 2:14–3:06 / 1:36–2:29 (`board`) |
| **06-home-court, new** | 10:32 / 9:50 | 10:31 / 9:49 | 12 | 7: sneaking, rescue, holding, climbing, sabotage, pretending, duel | 1:45 sneaking, `doors`+`keys` / 1:20 holding, `dark` | 1:13, `keys` / 1:14, `out` | shooting 0:46, `keys` | 6 s, `star` / 28 s, `star` | 6:33–7:26 / 5:12–6:05 (`board`) |
| 09-top-down, f295c93c | 3:36 / 4:49 | 3:36 / 4:49 | 7 | 3: rescue, escaping, sabotage | 1:34 escaping, `out` / 2:44 fight, `down` | 1:27, `knocking` / 1:00, `down` | moving 0:47, `out` | 0 s / 0 s | 0:59–1:32 / 3:29–4:03 (`lean`) |
| **09-top-down, new** | 10:21 / 10:45 | 10:20 / 10:45 | 13 | 8: holding, sneaking, rescue, escaping, climbing, sabotage, driving, pretending | 1:39 rescue, `ward` / 1:35 holding, `roof` | 1:53, `lean` / 1:16, `cloth` | driving 1:20, `drive` | 0 s / 0 s | 2:59–3:32 / 3:54–4:27 (`lean`) |

- **All three are now whole evenings, and nobody had to be helped:** two to three times as long as before, eleven to thirteen acts, no kind of play longer than 2:25, no silence longer than 28 s.
- **09-top-down meets the whole measure.** Of its thirteen acts one game goes through twelve; `out` is only for those who fired.
- **05-still-water misses it by little:** 9:23 in seed 1 (seed 2: 10:02; `numbers` seed 3: 9:00). Its curve stays flat, 0.10 and 0.14, where under 0.2 counts as flat. The tool counts men near the player, and here danger is mostly a thing, as its NOTES.md says.
- **06-home-court misses it by ten seconds:** 9:50 in seed 2 (seed 1: 10:32; `numbers` seed 3: 9:40).
- What was missing in my sentences is there: room before the ballroom (now after 1:05 and 2:02, before 0:43 and 0:29), the pens as one of twelve acts, a red floor of more than a minute.
- With several players `numbers` did not see the end of 05-still-water in two games of three: it stopped them after 6:00 and 5:18, both in `ride`. That is not the mission: `numbers.ts` ends a game after 240 seconds of processor time, long before its 12 minutes here. So a game of this mission with two or four players takes far more processor time than others.
- The kinds of play of the new acts are again read from index.ts and NOTES.md. The list is now in `tools/lab/shape.ts`.

Two seeds: single numbers may be chance. Nothing was repaired.

## Measured: the shape of all sixteen missions on f295c93c
`npm run lab -- curve <mission> --seeds 2` (seeds 1 and 2, one player) and `npm run lab -- numbers <mission>` (as it stands: three games alone, three together, 12 minutes at most), clean checkout, `tools/cloud/setup.sh --no-check`. All 32 calls ran to their end, nothing on the error output. Where `numbers` ended with code 1, that is its way of saying that a row is BAD.

In `curves/`, for each mission: `.curve.txt` and `.numbers.txt` (raw outputs), `.curve.json` and `.numbers.json` (their data), `.svg` (the picture). The tool would also make a `.png` of the same picture in a browser. I left that step out from outside the repository, because nothing is rendered on cloud machines; the picture is the same.

**No mission meets the whole measure.** None takes 10 to 14 minutes in both seeds without help. Nearest: 08-command-performance, then 14-office-hours.

How to read the table (seed 1 / seed 2):
- **Curve:** minutes from `curve`. That tool helps whoever gets no nearer to the goal for two minutes (puts him at the goal, a minute later ends the act). In brackets: how much of the time was such waiting. In acts where one holds a place it need not be lost time.
- **Unaided:** the same seeds in `numbers`, where nobody helps. "stuck" is where the machine still was after 12 minutes. That can be the machine's fault as well as the mission's.
- **Kinds of play:** neither tool counts them. This is my reading of index.ts, NOTES.md and PLAN.md of each mission, act by act (list below), so the authors may correct it. The time beside it is how long acts with the same main kind lasted one after the other; an ordinary fight is none of the nine kinds, but is timed too. "pretending" stands for "talking or pretending".
- **One fight:** the longest stretch of one kind of fight, by the rule in `curve.ts`. **One thing:** `numbers`, the longest of its three games alone.

| mission | old | curve | unaided | acts | kinds of play | longest of one kind of play | longest of one fight | longest at one thing | longest silence | big moment |
|---|---|---|---|---|---|---|---|---|---|---|
| 01-quiet-hours |  | 11:46 (5:00) / 9:03 (3:00) | stuck, `drive` / stuck, `drive` | 6 | 3: escaping, holding, driving | 3:33 driving, `drive` / 3:00 driving, `drive` | 4:37, `armed` / 2:59, `truck` | moving 1:28, `run` | 8 s, `run` / 0 s | 2:51–3:36 / 2:32–3:17 (`run`) |
| 02-toll-road |  | 3:38 / 11:31 | 3:37 / 11:31 | 5 | 5: driving, sabotage, rescue, escaping, climbing | 1:26 escaping, `out` / 5:57 sabotage, `gate` | 1:35, `gate` / 3:25, `gate` | shooting 2:28, `gate` | 1 s, `motel` / 0 s | 2:12–2:51 / 9:59–10:39 (`out`) |
| 03-dine-in | 7:42 | 4:47 / 6:11 | 4:47 / 6:10 | 5 | 5: sneaking, talking, duel, rescue, escaping | 1:29 sneaking, `among` / 2:09 duel, `house` | 0:53, `lane` / 1:37, `house` | shooting 2:46, `lane` | 0 s / 0 s | 1:32–2:43 / 1:34–2:33 (`supper`) |
| 04-new-year | 5:32 | 6:43 (3:00) / 6:45 (3:00) | stuck, `The bowl` / stuck, `The bowl` | 4 | 4: duel, sabotage, climbing, rescue | 3:20 duel, `The bowl` / 3:12 duel, `The bowl` | 2:49, `The bowl` / 2:40, `Below` | moving 2:05, `The bowl` | 6 s, `The bowl` / 0 s | 5:25–6:03 / 4:56–5:33 (`The tower`) |
| 05-still-water | 6:57 | 3:45 / 3:28 | 3:45 / 3:27 | 5 | 4: sneaking, escaping, sabotage, driving | 1:18 sneaking, `hall` / 1:07 sneaking, `hall` | 0:20, `hall` / 0:20, `hall` | driving 2:11, `far` | 5 s, `far` / 6 s, `far` | 0:43–1:26 / 0:29–1:16 (`hall`) |
| 06-home-court | 14:43 | 4:52 / 4:14 | 4:51 / 4:14 | 5 | 5: sneaking, rescue, climbing, sabotage, holding | 1:54 climbing, `board` / 1:24 climbing, `board` | 0:33, `pens` / 1:00, `doors` | shooting 1:10, `board` | 3 s, `star` / 3 s, `dark` | 2:14–3:06 / 1:36–2:29 (`board`) |
| 07-high-water | 4:26 | 4:01 (2:00) / 5:11 (3:00) | 3:44 / 8:10 | 5 | 3: sneaking, sabotage, escaping | 2:26 sabotage, `dam` / 3:05 sabotage, `dam` | 0:52, `dam` / 1:00, `dam` | shooting 1:53, `water` | 0 s / 0 s | 3:03–3:50 / 4:15–5:01 (`water`) |
| 08-command-performance | 6:46 | 10:04 / 8:45 | 10:03 / 8:44 | 13 | 6: sneaking, pretending, rescue, sabotage, duel, escaping | 2:59 pretending, `storm`+`wood`+`battle` / 3:08 pretending, `storm`+`wood`+`battle` | 2:08, `death` / 1:17, `battle` | moving 2:37, `battle` | 0 s / 0 s | 6:28–7:26, 8:22–9:10 / 5:30–6:27, 7:09–7:57 (`death`, `fall`) |
| 09-top-down | 4:14 | 3:36 / 4:49 | 3:36 / 4:49 | 7 | 3: rescue, escaping, sabotage | 1:34 escaping, `out` / 2:44 fight, `down` | 1:27, `knocking` / 1:00, `down` | moving 0:47, `out` | 0 s / 0 s | 0:59–1:32 / 3:29–4:03 (`lean`) |
| 10-epiphany | 5:04 | 4:32 (2:00) / 3:57 (2:00) | stuck, `houses` / stuck, `star` | 6 | 5: sneaking, rescue, escaping, climbing, duel | 2:06 fight, `houses` / 2:08 fight, `houses` | 2:25, `roofs` / 2:04, `houses` | shooting 1:43, `houses` | 0 s / 0 s | not seen by the tool; act `star` 2:16–3:39 / 2:19–2:58 |
| 11-last-mile |  | 14:54 (14:00) / 13:32 (8:00) | stuck, `wagons` / stuck, `wagons` | 6 | 2: driving, rescue | 14:38 driving, `chase`+`run`+`wagons`+`gold` / 13:16 driving, `chase`+`run`+`wagons`+`gold` | 3:40, `wagons` / 2:58, `wagons` | driving 3:35, `wagons` | 17 s, `run` / 40 s, `wagons` | none / none |
| 12-quiet-floor |  | 9:55 (8:00) / 8:20 (2:00) | stuck, `dark` / stuck, `door` | 5 | 3: sneaking, holding, escaping | 6:43 sneaking, `candles`+`quiet`+`dark` / 5:26 sneaking, `candles`+`quiet`+`dark` | 3:42, `quiet` / 4:38, `dark` | moving 1:08, `dark` | 7 s, `names` / 8 s, `names` | none / none |
| 13-bus-loop |  | 9:39 (4:00) / 10:25 (5:00) | 8:50 / stuck, `out` | 5 | 4: rescue, holding, sabotage, driving | 4:52 rescue, `queue` / 3:25 rescue, `queue` | 2:57, `queue` / 5:02, `rain` | moving 1:38, `rain` | 5 s, `out` / 6 s, `out` | 6:12–7:01 / 6:49–7:56 (`tower`) |
| 14-office-hours |  | 10:42 / 7:51 | 10:41 / 7:51 | 6 | 5: climbing, rescue, sabotage, holding, escaping | 3:25 holding, `gun` / 2:20 holding, `gun` | 2:01, `gun` / 1:51, `gun` | shooting 1:41, `learned` | 4 s, `learned` / 0 s | 0:32–1:08, 1:15–1:25 / 0:35–1:11, 1:15–1:24 (`site`, `forge`) |
| 15-open-gym | 3:03 | 18:33 (5:00) / 9:49 (4:00) | stuck, `ready` / stuck, `officers` | 9 | 4: sneaking, sabotage, driving, duel | 7:05 sabotage, `ready`+`stampede` / 2:50 fight, `officers` | 4:44, `duel` / 5:59, `field` | moving 4:23, `officers` | 6 s, `stable` / 3 s, `ridge` | 7:28–8:11 / 0:45–1:27 (`ride`) |
| 16-first-day |  | 16:44 (7:00) / 9:54 (5:00) | 11:27 / 7:45 | 5 | 2: holding, rescue | 8:01 fight, `quad` / 3:42 rescue, `king` | 2:49, `wall` / 3:49, `wall` | shooting 1:41, `wall` | 31 s, `class` / 22 s, `wall` | none / none |

Old: "straight through now" in docs/GAMEPLAY.md, section 7, which has it for nine missions.

**Nowhere is there a minute of nothing at all.** The longest silence is 40 s, in 11-last-mile, act `wagons`, while the machine was stuck there.

### What is missing, mission by mission
- **01-quiet-hours:** a fourth kind of play, and `armed` is the act for it: there an ordinary fight begins that once went on for 4:37, through `truck` into `drive`; besides, the machine alone got through `drive` in none of its games.
- **02-toll-road:** a break in `gate`, which took 5:57 in one game with 3:25 of the same fight and 0:51 in the other; `line` and `strip` are over in 35 s together.
- **03-dine-in:** five minutes, above all after the supper: `house` can be over in 25 s and `lane` takes 1:14.
- **04-new-year:** a fifth act, and room after the tower, where `Out` lasts 0:40 to 1:12; in `The bowl` the machine never gets on alone.
- **05-still-water:** six minutes and any danger at all (the curve is flat, 0.04 where under 0.2 counts as flat); `shore` is over in 8 s, so the ballroom comes after half a minute without room before it.
- **06-home-court:** six minutes; the four pens in `pens`, each with an idea of its own, are all open within 36 to 38 s.
- **07-high-water:** a fourth kind of play and everything after the wave: `after` lasts 10 s, the way back through the flooded park is not there; in `dam` the machine was helped on in both games of `curve`.
- **08-command-performance:** a minute or so in the shorter game (8:45), for which `queue`, `call` and `play` have room at 8 to 10 s each; `storm`, `wood` and `battle` together are 3:08 of the same pretending in one game, just over the limit.
- **09-top-down:** six minutes and a fourth kind of play: `roof` is over in 5 s and `cloth`, the red floor, in 10 to 15 s.
- **10-epiphany:** six minutes, above all in `shot`, where the trial is over in the second in which it begins, and in `court` (10 to 13 s); `houses` is two minutes of plain fight until the machine is helped; the big moment is built without `Act.big`, so the tool cannot see it.
- **11-last-mile:** a third and fourth kind of play between `chase` and `gold`, which are all driving, and a big moment; the minutes say little, because the tool had to end four acts in one game and two in the other.
- **12-quiet-floor:** a fourth kind of play and the big moment that PLAN.md puts between `dark` and `door`; until then it is all sneaking, 5:26 to 6:43 without a change.
- **13-bus-loop:** a change in `queue`, 3:25 to 4:52 of fetching people, where the machine was helped on both times; without help one game took 8:50 and the other did not end.
- **14-office-hours:** room before the crane, which begins after half a minute in `site`; and `gun` and `learned` are 3:25 each of one kind in the longer game, while the shorter one ends at 7:51.
- **15-open-gym:** something other than fighting in `officers`, where the machine without help was still in two games of three after 12 minutes, and an even length for `ready` (2 s in one game, 6:08 in the other), on which it depends whether the ride comes at 0:45 or 7:28; the same fight lasts 5:59 from `field` on.
- **16-first-day:** two more kinds of play and a big moment (PLAN.md calls it the next step); `quad`, an act of ordinary fights, took eight minutes in one game and two in the other.

### The most similar curves
**01-quiet-hours and 04-new-year**, 0.66 on average over the four combinations of their seeds (0.62 to 0.69), measured with `alike()` of `curve.ts` for all 120 pairs. Next: 01 and 03 (0.64), 10 and 16 (0.61).

With seed 1 only, which is how the tool does it, three pairs are over its alarm: 02-toll-road and 07-high-water (0.79), 07 and 09-top-down (0.79), 10 and 16 (0.76). Over both seeds they fall to 0.40, 0.38 and 0.61, so I do not trust the first two. That alarm is at 0.75; on average no pair reaches it. Be careful with all of this: two games of the same mission are often less alike than that (11: -0.50, 13: -0.44, 14: 0.06, 15: 0.15), and helping changes the curve of 01 and 04.

### Kinds of play, act by act, as I read them
First the main one. "fight": an ordinary fight, "-": none of the nine.
- **01-quiet-hours:** `home` -, `run` escaping, `armed` fight, `truck` holding, `drive` driving, `overpass` -
- **02-toll-road:** `line` driving, `strip` fight, `gate` sabotage + rescue, `out` escaping + driving + climbing, `motel` -
- **03-dine-in:** `among` sneaking, `supper` talking, `house` duel + rescue, `lane` escaping, `home` -
- **04-new-year:** `Below` -, `The bowl` duel + sabotage, `The tower` climbing, `Out` rescue
- **05-still-water:** `shore` -, `hall` sneaking + escaping, `lake` sabotage + driving, `sky` sneaking, `far` driving
- **06-home-court:** `doors` sneaking, `pens` rescue, `board` climbing + sabotage, `dark` holding, `star` -
- **07-high-water:** `rain` sneaking, `bed` fight, `dam` sabotage, `water` escaping, `after` -
- **08-command-performance:** `queue` sneaking, `wardrobe` pretending, `call` pretending, `play` rescue, `storm` pretending, `wood` pretending, `battle` pretending, `swords` sabotage, `death` pretending, `herald` duel, `fall` escaping, `bridge` rescue, `page` -
- **09-top-down:** `roof` -, `knocking` rescue, `down` fight, `lean` escaping, `cloth` sabotage, `out` escaping, `look` -
- **10-epiphany:** `roofs` sneaking, `shot` rescue, `houses` fight, `star` escaping + climbing, `court` duel + rescue, `names` -
- **11-last-mile:** `load` -, `chase` driving, `run` driving + rescue, `wagons` driving, `gold` driving, `porch` -
- **12-quiet-floor:** `candles` sneaking, `quiet` sneaking, `dark` sneaking, `door` holding + escaping, `names` -
- **13-bus-loop:** `rain` fight, `queue` rescue, `tower` holding + sabotage, `out` driving, `counted` -
- **14-office-hours:** `site` climbing, `forge` rescue + sabotage, `store` sabotage, `gun` holding, `learned` escaping, `last` -
- **15-open-gym:** `stable` sneaking, `ready` sabotage, `stampede` sabotage, `ride` driving, `field` driving, `duel` duel, `officers` fight, `ridge` -, `last` -
- **16-first-day:** `wall` holding, `quad` fight, `hill` -, `king` rescue, `class` -

Two seeds: single numbers may be chance. Bots played these games. Nothing was repaired.

## Measured: answers to strong habits on 77ac5f7d
`balance4/all.txt` (all 32 raw ANSWERS lines, unshortened, with `became`) and `balance4/sum.txt` (the table), from `tools/lab/answers.ts` in a clean checkout after `tools/cloud/setup.sh --no-check`, which fetched the new packs (release cloud-inputs-1224-0802). Seeds 1 and 2, habits still,blast / far,officer / roof,indoors / run,wheels, one player, 12 minutes at most, four at a time.

```
mission                   games  seen in  groups sent  two at once
07-high-water                 8      38%          0.6          0 s
08-command-performance        8       0%          0.4          0 s
09-top-down                   8      25%          0.9          0 s
10-epiphany                   8      75%          3.0          0 s
all                          32      34%          1.2          0 s
```

Did not run: none. All 32 games ended with exit code 0 and nothing on the error output; the longest took 56 s.

### In how many games an answer was seen
**11 of 32 (34 %).** The tool's own aim is one in every second mission. Never two at once.

| | games | answer seen | taken on, but not seen | something to answer, nobody took it on | never anything to answer |
|---|---|---|---|---|---|
| 07-high-water | 8 | 3 | 0 | 0 | 5 |
| 08-command-performance | 8 | 0 | 3 | 3 | 2 |
| 09-top-down | 8 | 2 | 1 | 0 | 5 |
| 10-epiphany | 8 | 6 | 1 | 0 | 1 |
| still,blast | 8 | 5 | 1 | 0 | 2 |
| far,officer | 8 | 2 | 1 | 2 | 3 |
| roof,indoors | 8 | 2 | 3 | 0 | 3 |
| run,wheels | 8 | 2 | 0 | 1 | 5 |
| all | 32 | 11 | 5 | 3 | 13 |

- Seen 13 times in those 11 games: still 9, officer 2, roof 1, indoors 1. Never seen: blast, far, run, wheels.
- What is seen need not be the habit the player came with: both games of run,wheels with an answer, and one of roof,indoors, show the answer to `still` (10-epiphany).
- **13 games never had anything to answer** (`wanted` 0, `became` empty). From reading `review()` in `src/sim/answers.ts`: no habit was strong enough at a review, or the act allows no answer to it. `became` starts to count only after that, so it says nothing about these games, although `groups` is above zero in all of them (it counts the director's encounters, pauses too).

### What became of the groups, from `became`
51 entries in all: 38 took an answer on (32 "at home", men who live in the act; 6 "answer", sent by the director), 13 did not:

| reason | groups | games | what it means in the code |
|---|---|---|---|
| two in a row | 6 | 5 | the two before it carried one, so this one may not |
| not asked: bell | 2 | 1 | came another way, the question was never put to it |
| not asked: drum | 1 | 1 | the same |
| not asked: fuse | 1 | 1 | the same |
| somebody else was sent | 1 | 1 | asked, but a group that carries none was put on the ground |
| no place | 1 | 1 | no place found for a group with an answer for 14 s, so an ordinary one came |
| not in this act | 1 | 1 | the act does not want what the answer needs |

- So the most frequent reason is "two in a row" (6 of 13), then "not asked" (4 of 13, three kinds of groups).
- 13 is a small number, and 10 of them come from 10-epiphany. Among groups the director sent while there was something to answer, 6 of 19 took it on.
- 08-command-performance: three groups at home took an answer on, and none was seen. In three more games there was something to answer and nobody took it on, with nothing in `became`: no group came in that time.
- `sent` adds up to 39, the groups that took one on in `became` to 38; the one more is in `10-epiphany`, seed 2, roof,indoors. I did not look for why.
- Two seeds: single cells may be chance. Nothing was repaired.

## Measured: the network on 86eaa4c4 against 0d072bad
Full outputs in `net3/`, named as in `net/`. Same commands, seed 1, four at a time, fresh checkout, `tools/cloud/setup.sh --no-check`. The run on 8529f1c2 (`net2/`) held no change of the simulation and is of no use.

**The measuring changed too.** On 86eaa4c4 `evening.ts` no longer counts "put somewhere", "getting in or out" and "dead" in `>5cm/min`, and `friends.ts` leaves out whoever is in other hands (dragged, held, lifted, carried, on the hook) and drives the server clock in another way. So the two columns "same rules" are the ones to compare: I counted both sides again from the PULL lines without all of these and without "downed" (who is dragged was counted there before). Jumps are as printed.

Each cell: old 0d072bad / new 86eaa4c4. `*`: stopped on an error, the row covers only the part before it.

| job | mission | ping | minutes | >5cm/min printed | >5cm/min same rules | >30cm/min printed | >30cm/min same rules | jumps | KB/s | top 5 s | not heard | late |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| tour | 05-still-water | 20 | 2.6 / 2.6 | 48.1 / 13.2 | 9.6 / 13.2 | 1.98 / 0.94 | 1.99 / 0.94 | 4 / 1 | 7.0 / 7.0 | 9.5 / 8.8 | 3 / 3 | 0 / 0 |
| tour | 05-still-water | 80 | 2.6 / 2.6 | 47.0 / 14.0 | 9.9 / 14.0 | 1.90 / 1.74 | 1.90 / 1.74 | 2 / 3 | 7.8 / 7.4 | 10.2 / 9.7 | 0 / 0 | 0 / 0 |
| tour | 05-still-water | 150 | 2.6 / 2.6 | 21.6 / 13.1 | 8.6 / 13.0 | 1.83 / 2.62 | 1.83 / 2.62 | 2 / 6 | 8.3 / 8.1 | 12.2 / 11.1 | 0 / 0 | 0 / 0 |
| tour | 06-home-court | 20 | 2.6 / 2.6 | 4.2 / 2.9 | 2.4 / 2.9 | 0.00 / 0.31 | 0.00 / 0.31 | 0 / 0 | 11.0 / 11.3 | 21.7 / 24.1 | 4 / 4 | 1 / 1 |
| tour | 06-home-court | 80 | 2.6 / 2.6 | 4.3 / 21.9 | 2.4 / 21.8 | 0.00 / 3.26 | 0.00 / 3.25 | 0 / 0 | 12.8 / 13.3 | 22.0 / 30.9 | 0 / 0 | 0 / 0 |
| tour | 06-home-court | 150 | 2.6 / 2.6 | 9.2 / 23.3 | 6.8 / 23.3 | 2.09 / 3.42 | 1.84 / 3.43 | 1 / 0 | 13.2 / 13.8 | 31.6 / 27.4 | 0 / 0 | 0 / 0 |
| tour | 07-high-water | 20 | 2.6 / 2* | 13.3 / 5.1 | 11.2 / 5.0 | 0.22 / 0.00 | 0.22 / 0.00 | 1 / 0 | 23.0 / 26.1 | 39.9 / 39.5 | 3 / 3 | 0 / 0 |
| tour | 07-high-water | 80 | 2.6 / 2.6 | 14.9 / 7.2 | 12.8 / 7.1 | 0.12 / 0.00 | 0.12 / 0.00 | 0 / 0 | 21.7 / 20.9 | 40.2 / 39.5 | 0 / 0 | 0 / 0 |
| tour | 07-high-water | 150 | 2.6 / 2.6 | 8.7 / 10.0 | 5.4 / 9.9 | 0.00 / 2.05 | 0.00 / 1.93 | 0 / 0 | 23.9 / 24.5 | 39.8 / 40.5 | 0 / 0 | 0 / 0 |
| tour | 08-command-performance | 20 | 2.6 / 2.6 | 31.0 / 1.2 | 18.3 / 1.1 | 0.94 / 0.10 | 0.94 / 0.10 | 0 / 0 | 12.1 / 11.2 | 22.8 / 20.0 | 14 / 14 | 0 / 0 |
| tour | 08-command-performance | 80 | 2.6 / 2.6 | 25.4 / 20.7 | 5.0 / 20.6 | 0.36 / 7.93 | 0.36 / 7.91 | 0 / 0 | 12.0 / 12.0 | 32.2 / 22.7 | 0 / 0 | 0 / 0 |
| tour | 08-command-performance | 150 | 2.6 / 2.6 | 64.0 / 5.2 | 47.7 / 5.2 | 11.88 / 0.46 | 11.75 / 0.45 | 0 / 0 | 13.6 / 13.3 | 26.3 / 33.7 | 0 / 0 | 0 / 0 |
| 12 min | 05-still-water | 20 | 3.5 / 5.4 | 23.5 / 37.6 | 20.2 / 37.6 | 1.60 / 1.72 | 1.59 / 1.72 | 1 / 2 | 7.2 / 6.9 | 11.2 / 9.9 | 3 / 3 | 0 / 0 |
| 12 min | 05-still-water | 80 | 5.4 / 4.3 | 93.7 / 6.7 | 51.3 / 6.7 | 9.56 / 1.44 | 2.56 / 1.45 | 7 / 4 | 7.2 / 7.9 | 11.4 / 11.5 | 0 / 0 | 0 / 0 |
| 12 min | 05-still-water | 150 | 5.9 / 5.6 | 5.6 / 59.3 | 4.2 / 59.3 | 0.86 / 3.51 | 0.86 / 3.52 | 2 / 2 | 7.3 / 7.9 | 12.5 / 11.1 | 0 / 0 | 0 / 0 |
| 12 min | 06-home-court | 20 | 3.4 / 4.5 | 2.8 / 4.4 | 2.4 / 4.4 | 0.25 / 0.18 | 0.25 / 0.18 | 1 / 0 | 10.1 / 9.7 | 21.7 / 26.7 | 4 / 4 | 1 / 1 |
| 12 min | 06-home-court | 80 | 3.9 / 4 | 7.8 / 7.2 | 7.6 / 7.2 | 0.55 / 0.63 | 0.55 / 0.63 | 0 / 0 | 9.3 / 10.0 | 22.0 / 30.9 | 0 / 0 | 0 / 0 |
| 12 min | 06-home-court | 150 | 4.8 / 4.3 | 16.9 / 6.5 | 16.8 / 6.5 | 2.92 / 1.52 | 2.91 / 1.51 | 3 / 0 | 10.5 / 10.9 | 31.6 / 32.1 | 0 / 0 | 0 / 0 |
| 12 min | 07-high-water | 20 | 2 / 2.6 | 42.2 / 7.6 | 32.0 / 7.6 | 0.14 / 0.00 | 0.14 / 0.00 | 0 / 0 | 22.3 / 26.7 | 39.6 / 39.5 | 3 / 3 | 0 / 0 |
| 12 min | 07-high-water | 80 | 2.2 / 4.2 | 10.4 / 8.0 | 9.3 / 8.0 | 1.64 / 0.33 | 1.09 / 0.34 | 0 / 0 | 22.7 / 20.5 | 39.5 / 38.9 | 0 / 0 | 0 / 0 |
| 12 min | 07-high-water | 150 | 2.2 / 2.4 | 11.4 / 7.2 | 10.9 / 7.2 | 0.78 / 0.49 | 0.47 / 0.50 | 0 / 0 | 20.3 / 24.4 | 39.5 / 40.5 | 0 / 0 | 0 / 0 |
| 12 min | 08-command-performance | 20 | 2* / 4.7 | 2.0 / 3.6 | 2.0 / 3.5 | 0.00 / 0.40 | 0.00 / 0.40 | 0 / 0 | 10.1 / 10.6 | 15.3 / 28.3 | 14 / 14 | 0 / 0 |
| 12 min | 08-command-performance | 80 | 1.7* / 3.3 | 2.6 / 5.1 | 2.6 / 5.0 | 0.73 / 1.17 | 0.74 / 1.09 | 1 / 0 | 10.6 / 12.7 | 15.0 / 26.3 | 0 / 0 | 0 / 0 |
| 12 min | 08-command-performance | 150 | 3.6 / 3.7 | 4.6 / 3.6 | 3.8 / 3.6 | 1.21 / 0.40 | 1.10 / 0.39 | 0 / 0 | 12.5 / 14.1 | 30.5 / 32.3 | 0 / 0 | 0 / 0 |

Added up, same rules, by minutes played:

| | >5cm/min | >30cm/min | jumps |
|---|---|---|---|
| all 24 runs | 13.7 / 13.8 | 1.40 / 1.40 | 25 / 18 |
| 05-still-water | 20.1 / 28.8 | 1.76 / 2.09 | 18 / 18 |
| 06-home-court | 7.1 / 9.6 | 1.02 / 1.33 | 5 / 0 |
| 07-high-water | 13.3 / 7.6 | 0.33 / 0.45 | 1 / 0 |
| 08-command-performance | 13.0 / 5.9 | 2.39 / 1.46 | 1 / 0 |
| ping 20 | 11.9 / 11.7 | 0.70 / 0.57 | 7 / 3 |
| ping 80 | 17.4 / 10.4 | 1.10 / 1.80 | 10 / 7 |
| ping 150 | 11.8 / 19.8 | 2.35 / 1.92 | 8 / 8 |

### Better
- The error `No such piece: castle/3` did not come; all six runs of 08-command-performance finish the mission. It is probably not mended: `content/missions/08-command-performance/` is unchanged and `Course.piece` still throws. The evenings run differently now and did not get there.
- `life.ts`, `08-command-performance down`: good now (was 9 of 10 things told).
- The server waits less for inputs: at ping 20 for 3.8 to 3.9 % of the ticks (was 5.5 to 5.8), at 80 for 3.9 to 4.1 % (was 8.6 to 9.0), at 150 hardly changed (12.6 to 13.1, was 13.1 to 13.3). Part of it may be the other clock in `friends.ts`.
- 18 jumps in 24 runs, before 25, in more minutes of play. 07-high-water and 08-command-performance have fewer corrections over 5 cm.
### Worse
- New stop in 07-high-water, see below.
- At ping 20 the server throws away 16 inputs in each of the eight runs (`dropped`), before none in any run.
- 05-still-water has more corrections; most of them are "on a vehicle": 22.8 a minute over 5 cm, before 14.5.
### The same
- Corrections as a whole, same rules: see the first row of the second table.
- "not heard": again only at ping 20, again the first tick, the same numbers.
- `life.ts`, `05-still-water late`: again all four friends miss one thing told, now 18 of 19.

One seed a cell. Single cells go up and down by a factor of ten in both directions, so no single cell proves anything; the differences between missions may be chance too. Other seeds would tell.

### Jobs that went wrong
- Stopped on an error, exit code 0: **`07-high-water.ping20.tour30`**, after 2.0 minutes, in act `after`: `TypeError: Cannot read properties of undefined (reading '0')`, `content/missions/07-high-water/places.ts:109` (`down`), called from `place`, `bed.ts:279`. A second run stops in the same way. From reading: `down(s)` can only fail there when `s` is not a number. That mission is unchanged since 0d072bad, so what is new comes from outside it. I did not look for where.
- Did not run: none. More than twenty minutes: none; the longest took 96 s.
- `life.ts`: 31 of 32 cases good (`loading` is new and good in all four). Not good, word for word, `05-still-water late`:
```
  three seconds after the fourth came: friend 0 knows 18 of 19 things that were told
  three seconds after the fourth came: friend 1 knows 18 of 19 things that were told
  three seconds after the fourth came: friend 2 knows 18 of 19 things that were told
  three seconds after the fourth came: friend 3 knows 18 of 19 things that were told (7 s)
```

### The three test files
Run once each, one after the other, nothing else running. Nothing fails, nothing is skipped. Outputs: `net3/test.life.txt`, `net3/test.moments.txt`, `net3/test.together.txt`.
- `tests/net/life.test.ts`: 8 of 8 pass, 75 s
- `tests/net/moments.test.ts`: 19 of 19 pass, 5 s
- `tests/net/together.test.ts`: 12 of 12 pass, 20 s

Nothing was repaired.

## Measured again: the network on 8529f1c2, beside 0d072bad
Full outputs in `net2/`, named as in `net/`. Same commands, seed 1, four at a time, fresh checkout, `tools/cloud/setup.sh --no-check`. `tests/net/evening.ts` is the same in both commits. Each cell: old / new.

### Jobs of 1: `--tour 30 --pulls`
| mission | ping | minutes | >5cm/min | >30cm/min | jumps | KB/s | top 5 s | not heard | late |
|---|---|---|---|---|---|---|---|---|---|
| 05-still-water | 20 | 2.6 / 2.6 | 48.1 / 48.1 | 1.98 / 1.98 | 4 / 4 | 7.0 / 7.0 | 9.5 / 9.5 | 3 / 3 | 0 / 0 |
| 05-still-water | 80 | 2.6 / 2.6 | 47.0 / 47.0 | 1.90 / 1.90 | 2 / 2 | 7.8 / 7.8 | 10.2 / 10.2 | 0 / 0 | 0 / 0 |
| 05-still-water | 150 | 2.6 / 2.6 | 21.6 / 21.6 | 1.83 / 1.83 | 2 / 2 | 8.3 / 8.3 | 12.2 / 12.2 | 0 / 0 | 0 / 0 |
| 06-home-court | 20 | 2.6 / 2.6 | 4.2 / 4.2 | 0.00 / 0.00 | 0 / 0 | 11.0 / 11.0 | 21.7 / 21.7 | 4 / 4 | 1 / 1 |
| 06-home-court | 80 | 2.6 / 2.6 | 4.3 / 4.3 | 0.00 / 0.00 | 0 / 0 | 12.8 / 12.8 | 22.0 / 22.0 | 0 / 0 | 0 / 0 |
| 06-home-court | 150 | 2.6 / 2.6 | 9.2 / 9.2 | 2.09 / 2.09 | 1 / 1 | 13.2 / 13.2 | 31.6 / 31.6 | 0 / 0 | 0 / 0 |
| 07-high-water | 20 | 2.6 / 2.6 | 13.3 / 13.3 | 0.22 / 0.22 | 1 / 1 | 23.0 / 23.0 | 39.9 / 39.9 | 3 / 3 | 0 / 0 |
| 07-high-water | 80 | 2.6 / 2.6 | 14.9 / 14.9 | 0.12 / 0.12 | 0 / 0 | 21.7 / 21.7 | 40.2 / 40.2 | 0 / 0 | 0 / 0 |
| 07-high-water | 150 | 2.6 / 2.6 | 8.7 / 8.7 | 0.00 / 0.00 | 0 / 0 | 23.9 / 23.9 | 39.8 / 39.8 | 0 / 0 | 0 / 0 |
| 08-command-performance | 20 | 2.6 / 2.6 | 31.0 / 31.0 | 0.94 / 0.94 | 0 / 0 | 12.1 / 12.1 | 22.8 / 22.8 | 14 / 14 | 0 / 0 |
| 08-command-performance | 80 | 2.6 / 2.6 | 25.4 / 25.4 | 0.36 / 0.36 | 0 / 0 | 12.0 / 12.0 | 32.2 / 32.2 | 0 / 0 | 0 / 0 |
| 08-command-performance | 150 | 2.6 / 2.6 | 64.0 / 64.0 | 11.88 / 11.88 | 0 / 0 | 13.6 / 13.6 | 26.3 / 26.3 | 0 / 0 | 0 / 0 |

### Jobs of 2: `--minutes 12 --pulls`
| mission | ping | minutes | >5cm/min | >30cm/min | jumps | KB/s | top 5 s | not heard | late |
|---|---|---|---|---|---|---|---|---|---|
| 05-still-water | 20 | 3.5 / 3.5 | 23.5 / 23.5 | 1.60 / 1.60 | 1 / 1 | 7.2 / 7.2 | 11.2 / 11.2 | 3 / 3 | 0 / 0 |
| 05-still-water | 80 | 5.4 / 5.4 | 93.7 / 93.7 | 9.56 / 9.56 | 7 / 7 | 7.2 / 7.2 | 11.4 / 11.4 | 0 / 0 | 0 / 0 |
| 05-still-water | 150 | 5.9 / 5.9 | 5.6 / 5.6 | 0.86 / 0.86 | 2 / 2 | 7.3 / 7.3 | 12.5 / 12.5 | 0 / 0 | 0 / 0 |
| 06-home-court | 20 | 3.4 / 3.4 | 2.8 / 2.8 | 0.25 / 0.25 | 1 / 1 | 10.1 / 10.1 | 21.7 / 21.7 | 4 / 4 | 1 / 1 |
| 06-home-court | 80 | 3.9 / 3.9 | 7.8 / 7.8 | 0.55 / 0.55 | 0 / 0 | 9.3 / 9.3 | 22.0 / 22.0 | 0 / 0 | 0 / 0 |
| 06-home-court | 150 | 4.8 / 4.8 | 16.9 / 16.9 | 2.92 / 2.92 | 3 / 3 | 10.5 / 10.5 | 31.6 / 31.6 | 0 / 0 | 0 / 0 |
| 07-high-water | 20 | 2.0 / 2.0 | 42.2 / 42.2 | 0.14 / 0.14 | 0 / 0 | 22.3 / 22.3 | 39.6 / 39.6 | 3 / 3 | 0 / 0 |
| 07-high-water | 80 | 2.2 / 2.2 | 10.4 / 10.4 | 1.64 / 1.64 | 0 / 0 | 22.7 / 22.7 | 39.5 / 39.5 | 0 / 0 | 0 / 0 |
| 07-high-water | 150 | 2.2 / 2.2 | 11.4 / 11.4 | 0.78 / 0.78 | 0 / 0 | 20.3 / 20.3 | 39.5 / 39.5 | 0 / 0 | 0 / 0 |
| 08-command-performance | 20 | 2.0 / 2.0 | 2.0 / 2.0 | 0.00 / 0.00 | 0 / 0 | 10.1 / 10.1 | 15.3 / 15.3 | 14 / 14 | 0 / 0 |
| 08-command-performance | 80 | 1.7 / 1.7 | 2.6 / 2.6 | 0.73 / 0.73 | 1 / 1 | 10.6 / 10.6 | 15.0 / 15.0 | 0 / 0 | 0 / 0 |
| 08-command-performance | 150 | 3.6 / 3.6 | 4.6 / 4.6 | 1.21 / 1.21 | 0 / 0 | 12.5 / 12.5 | 30.5 / 30.5 | 0 / 0 | 0 / 0 |

### Better, worse
- **Better: nothing in the tables. Worse: nothing.** All 24 outputs of `evening.ts` are the same line for line, apart from the seconds they took.
- `life.ts` has a new case, `lost` (the host's line breaks and stays away, the next friend goes on). It is good in all four missions. The other 24 cases end as before: 22 good, and the same two not:
  - `05-still-water late`: after the fourth came, all four friends know 17 of 18 things that were told.
  - `08-command-performance down`: after the checkpoint, all four friends know 9 of 10 things that were told.

### Jobs that stopped on an error
- `08-command-performance.ping20.minutes12` and `08-command-performance.ping80.minutes12`, as last time, exit code 0: `Error: No such piece: castle/3`, `src/shared/course.ts:288`, from `src/sim/heave.ts:22`. Their rows cover only the 2.0 and 1.7 minutes before it.
- From reading the code, not tried: `content/missions/08-command-performance/fight.ts:95` sends the piece `'castle/' + n` back up. `n` is 3 after the third wound, and the course in `sets.ts:29` has only `castle/1` and `castle/2`. Line 89, which lets it down, asks for `n < WOUNDS` first; line 95 does not. So it would need the third wound while he still hides behind the second castle.
- Did not run: none. More than twenty minutes: none; the longest took 122 s.

### Why nothing moved
- From 0d072bad to 8529f1c2 (one commit) `src/sim` changes only in its README, `src/shared` in one colour, missions 05 to 08 not at all. What touches the network: who may choose the next mission when the host is gone (that is the case `lost`), and which addresses the server prints. If more was mended, it is not in this commit; 8529f1c2 is also the newest one on `origin/build` as I write.
- The same seed gives the same evening to the last line. So a mended fault will show clearly here, but the outliers (05-still-water at 80, 08-command-performance at 150) can only be told from chance with other seeds: `--seed 2`, `--seed 3`.
- Nothing was repaired.

## Measured: the network, missions 05 to 08
Full outputs in `net/`, one file per job: `<mission>.ping<P>.tour30.txt`, `<mission>.ping<P>.minutes12.txt`, `<mission>.life.txt`. Set up with `tools/cloud/setup.sh --no-check`, four jobs at a time. The clock in these runs is simulated, so the load of the machine does not enter. One seed (1) each.

### Jobs of 1: `--tour 30 --pulls`
```
mission                 ping  runs  minutes  >5cm/min  >30cm/min  jumps  KB/s  top 5 s  not heard  late
05-still-water            20     1      2.6      48.1       1.98      4   7.0      9.5          3     0
05-still-water            80     1      2.6      47.0       1.90      2   7.8     10.2          0     0
05-still-water           150     1      2.6      21.6       1.83      2   8.3     12.2          0     0
06-home-court             20     1      2.6       4.2       0.00      0  11.0     21.7          4     1
06-home-court             80     1      2.6       4.3       0.00      0  12.8     22.0          0     0
06-home-court            150     1      2.6       9.2       2.09      1  13.2     31.6          0     0
07-high-water             20     1      2.6      13.3       0.22      1  23.0     39.9          3     0
07-high-water             80     1      2.6      14.9       0.12      0  21.7     40.2          0     0
07-high-water            150     1      2.6       8.7       0.00      0  23.9     39.8          0     0
08-command-performance    20     1      2.6      31.0       0.94      0  12.1     22.8         14     0
08-command-performance    80     1      2.6      25.4       0.36      0  12.0     32.2          0     0
08-command-performance   150     1      2.6      64.0      11.88      0  13.6     26.3          0     0
```

### Jobs of 2: `--minutes 12 --pulls`
```
mission                 ping  runs  minutes  >5cm/min  >30cm/min  jumps  KB/s  top 5 s  not heard  late
05-still-water            20     1      3.5      23.5       1.60      1   7.2     11.2          3     0
05-still-water            80     1      5.4      93.7       9.56      7   7.2     11.4          0     0
05-still-water           150     1      5.9       5.6       0.86      2   7.3     12.5          0     0
06-home-court             20     1      3.4       2.8       0.25      1  10.1     21.7          4     1
06-home-court             80     1      3.9       7.8       0.55      0   9.3     22.0          0     0
06-home-court            150     1      4.8      16.9       2.92      3  10.5     31.6          0     0
07-high-water             20     1      2.0      42.2       0.14      0  22.3     39.6          3     0
07-high-water             80     1      2.2      10.4       1.64      0  22.7     39.5          0     0
07-high-water            150     1      2.2      11.4       0.78      0  20.3     39.5          0     0
08-command-performance    20     1      2.0       2.0       0.00      0  10.1     15.3         14     0
08-command-performance    80     1      1.7       2.6       0.73      1  10.6     15.0          0     0
08-command-performance   150     1      3.6       4.6       1.21      0  12.5     30.5          0     0
STOPPED 08-command-performance 20: Error: No such piece: castle/3     at Course.piece (file:///home/user/king-of-marcos-net/src/shared/course.ts:288:32)     at startPiece (file:///home/user/king-of-marcos-net/src/sim/heave.ts:22:36)
STOPPED 08-command-performance 80: Error: No such piece: castle/3     at Course.piece (file:///home/user/king-of-marcos-net/src/shared/course.ts:288:32)     at startPiece (file:///home/user/king-of-marcos-net/src/sim/heave.ts:22:36)
```

### Jobs that went wrong
- Did not run: none. Took more than twenty minutes: none; the longest took 95 s.
- **Ended with an error, both with exit code 0:** `08-command-performance.ping20.minutes12` (after 2.0 minutes of play) and `08-command-performance.ping80.minutes12` (after 1.7), in act `bridge`: `Error: No such piece: castle/3`, `src/shared/course.ts:288`, called from `startPiece` in `src/sim/heave.ts:22`. Nobody finished the mission there, so their two rows cover only the part before the error. The same mission at ping 150 and all three tours passed that act.
- `life.ts` ended normally four times; 22 of 24 cases are good. Not good:
  - `05-still-water late`: three seconds after the fourth came, all four friends know 17 of 18 things that were told.
  - `08-command-performance down`: after the checkpoint, all four friends know 9 of 10 things that were told.

### For reading the tables
- **The runs of 2 are not twelve minutes long.** They end when all four have finished the mission, after 2.0 to 5.9 minutes.
- "not heard" is above zero in all eight runs at ping 20 and in none at 80 or 150. Every missed event is from tick 1 (the first act, film, first panels), and one friend misses each. The lines NOT HEARD name them.
- 05-still-water at ping 80 (93.7 and 9.56) stands out in the second table, not in the first: 1,070 corrections on a vehicle, 550 getting in or out, all over 30 cm, and 219 while downed.
- 08-command-performance at ping 150 (64.0 and 11.88) stands out in the first table: 312 corrections in a crowd, 73 over 30 cm.
- With one seed a cell, corrections do not simply grow with the ping. Single outliers may be chance.
- `--pulls` prints the first 25 corrections over 30 cm, not the worst 25. In seven files the list is full, so later ones are missing: 05-still-water in all but `ping150.tour30`, `06-home-court.ping150.minutes12`, `08-command-performance.ping150.tour30`.
- Nothing was repaired.

## Measured: missions 09 to 12
`balance/all-09-12.txt` (all games) and `balance/sum-09-12.txt` (the table), from `tools/lab/downs.ts` with 1 to 4 players, easy, regular and hard, seeds 1, 2, 3, five minutes each, four at a time.

```
                          games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen
09-top-down                  36                  1.4               13.2          3%         3%        31     24%
10-epiphany                  36                  1.2                6.5          0%         0%        28     31%
11-last-mile                 36                  0.0                0.0          0%         0%         0      0%
12-quiet-floor               36                  1.6                8.8          0%         0%        22     11%
all                         144                  1.0                6.9          1%         1%        20     22%
easy, 1 player               12                  2.4                7.4          0%         0%        38     19%
easy, 2 players              12                  1.0                5.4          0%         0%        19     19%
easy, 3 players              12                  1.4                6.4          3%         3%        20     25%
easy, 4 players              12                  0.4                8.4          2%         2%        15     24%
hard, 1 player               12                  2.4                7.4          0%         0%        38     19%
hard, 2 players              12                  1.0                5.4          0%         0%        19     19%
hard, 3 players              12                  1.4                6.4          3%         3%        20     25%
hard, 4 players              12                  0.4                8.4          2%         2%        15     24%
regular, 1 player            12                  2.4                7.4          0%         0%        38     19%
regular, 2 players           12                  1.0                5.4          0%         0%        19     19%
regular, 3 players           12                  1.4                6.4          3%         3%        20     25%
regular, 4 players           12                  0.4                8.4          2%         2%        15     24%
```

- In the table: 144 of 144. Did not run: none. Ended with an error: none (exit code 0 each time, nothing on the error output, no `stopped`). Hung for more than four minutes: none; the longest took 53 s, the mean 21 s.
- **The three levels are the same games.** `--level` has no effect: `Session` in `src/lab/session.ts` builds its `Game` from mission, campaign, seed and players only and drops `difficulty`; `Recipe` has no such field, and a cast in `downs.ts` hides it. Asked for easy, regular and hard, the game itself says `regular` each time, and all 48 easy and all 48 hard games are the same as their regular ones, line for line. The table says nothing about easy and hard, and each of its rows holds a third as many different games as it counts.
- **11-last-mile measures nothing about fighting:** no blow, no encounter and no down in any game. I followed two of them (1 player seed 1, 4 players seed 2): the blue sedan stops after about 95 m of the way to the kitchens, the bots get out and walk about 700 m, and when the five minutes end they are still walking west. It pulls down every row that adds missions up. Whether a person's car stops there too I did not test.
- The 36 different games without 11-last-mile:

```
                          games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen
09-top-down                  12                  1.4               13.2          3%         3%        31     24%
10-epiphany                  12                  1.2                6.5          0%         0%        28     31%
12-quiet-floor               12                  1.6                8.8          0%         0%        22     11%
all                          36                  1.4                9.4          1%         1%        27     22%
regular, 1 player             9                  3.3               10.2          0%         0%        53     19%
regular, 2 players            9                  1.4                7.3          0%         0%        26     19%
regular, 3 players            9                  1.8                8.7          3%         3%        27     25%
regular, 4 players            9                  0.5               11.6          2%         2%        20     24%
```

- Three seeds a cell is little; single games lie between 0 and 5 downs.
- `tools/cloud/setup.sh` ended with NOT READY on that clean checkout, before the games. Types: `tests/missions/c-pilot.ts(5,10)` wants `soundSources` from `12-quiet-floor/places.ts`, which has no such export. `tests/sim`: 578 of 581 pass; failing are `fourth.test.ts:132` (distant ranks round a barricade), `parking.test.ts:136` (a rank round the bumper) and `specialists.test.ts:338` (contingents change movement). Lab 01 ran.
- Nothing was repaired.

## Take over
- Not `tools/cloud/look.mjs`: withdrawn by the owner's decision, please leave it out of `build`. Its section in the README is gone again.
- `tools/city/heroes/north-music` (Music, c39312), needs `tools/city/heroes/north-kit`
- `tools/city/heroes/north-agriculture` (Agriculture with yard shed and pavilion, c37363 c32794 c32205), needs `north-kit` too
- `tools/city/heroes/north-pecos` (Pecos, c34424), needs `north-kit`
- `tools/city/heroes/north-pedernales` (Pedernales, c29462), needs `north-kit`
- `tools/city/heroes/north-trinity` (Trinity, c27783), needs `north-kit`
- `tools/city/heroes/north-sabinal` (Sabinal, c33133), needs `north-kit`
- **Still missing in `build` 2f74582:** `tools/city/heroes/north-colorado` (Colorado, c23851) with the new inside, commits 852c400 and a2e0b45. `build` has no `post.py` there. The other six and `north-kit` are the same as here.

## Tested
- north-pecos, the stop at 0.68, -12.75, 0.08: the rail in front is panel 317 of building 534, the *generated* Pedernales next door. It only stands there when `north-pedernales` is not staged. Reproduced by staging Pecos alone; with `north-pedernales` staged the rail is gone and all 6 routes pass. `origin/build` (ed2a0a7) holds only north-music, north-agriculture and north-pecos: Pedernales, Trinity, Sabinal and Colorado are missing there, so that Colorado is the generated house too. Taking over the folders named above solves both.
- `tools/cloud/setup.sh`: Ready after 99 s (types, tests/sim, lab 01 with 9 games), before any of my changes.
- With all seven staged together, on top of `origin/build` ed2a0a7: `npx tsc --noEmit` clean, `quad-kit/walk.ts` passes all 60 routes.
- `tests/sim`: 306 of 309 pass. The three in `slabs.test.ts` fail; they fail the same way on a clean copy of `origin/build` without this branch.
- north-music: `stage.ts` builds 2,194 panels, 59,787 triangles near plus 670 glass, 133,054 inside, 112 far. The inside is over the 120,000 of HERO.md. One note left: `lobby.stair` still stands when the ground storey is gone.
- north-music: `quad-kit/walk.ts`, all 16 routes pass. `science-kit/walk.sh` reaches every place in PLACES.md with doors open and with doors shut. Repair shop, percussion and studio have one door only.
- north-agriculture: `stage.ts` builds 1,726 panels, 57,622 triangles near plus 1,057 glass, 108,563 inside, 156 far. One note left: the two loft stairs still stand when the ground storey is gone.
- north-agriculture: `quad-kit/walk.ts`, all 15 routes pass. `science-kit/walk.sh` reaches every place in PLACES.md with doors open and with doors shut. The seed bank and the cold store have one way in only.
- north-pecos: `stage.ts` builds 503 panels, 31,786 triangles near plus 442 glass, 47,478 inside, 26 far. No note.
- north-pecos: `quad-kit/walk.ts`, all 6 routes pass (walked again with north-pedernales in place). `science-kit/walk.sh` reaches every place with doors open and with doors shut.
- north-pedernales: `stage.ts` builds 420 panels, 29,177 triangles near plus 336 glass, 54,089 inside, 74 far. No note.
- north-pedernales: `quad-kit/walk.ts`, all 7 routes pass. `science-kit/walk.sh` reaches every place with doors open and with doors shut.
- north-trinity: `stage.ts` builds 433 panels, 36,798 triangles near plus 168 glass, 44,849 inside, 154 far. No note.
- north-trinity: `quad-kit/walk.ts`, all 5 routes pass. `science-kit/walk.sh` reaches every place with doors open and with doors shut.
- north-sabinal: `stage.ts` builds 573 panels, 39,273 triangles near plus 166 glass, 42,308 inside, 120 far. No note.
- north-sabinal: `quad-kit/walk.ts`, all 6 routes pass. `science-kit/walk.sh` reaches every place with doors open and with doors shut.
- north-colorado: `stage.ts` builds 386 panels, 33,784 triangles near plus 112 glass, 81,438 inside, 84 far. No note.
- north-colorado: looked at in the real game with `look.mjs`, 26 pictures by day and at night, with and without `occupied`: hall, exchange, stations, shelves, maps, reading room, receiving, porch.
- north-colorado: `quad-kit/walk.ts`, all 5 routes pass. `science-kit/walk.sh` reaches every place with doors open and with doors shut.
- Not tested: the frame time in the game, and the look of the other six buildings in it beyond a few pictures taken to try `look.mjs`.
## Pictures, please
north-music, hour 16, clear sky, camera and target in world metres. Does it read as one building at speed, and is anything flickering or floating?
1. Court from the road: camera -155.4, -13.8, -119.0 · target -171.5, -14.8, -162.6
2. West wing and west door: camera -219.1, -12.8, -137.4 · target -191.2, -15.8, -159.1
3. Loading yard, east: camera -126.7, -16.8, -191.2 · target -147.4, -18.8, -196.7
4. Annex and north side: camera -228.5, -11.8, -215.3 · target -192.0, -15.8, -198.9
5. Recital hall from the back row, set `occupied` on: camera -173.5, -16.2, -171.8 · target -178.1, -17.3, -191.8
6. Choir room: camera -158.5, -16.5, -173.3 · target -151.0, -16.8, -185.6

north-agriculture, hour 16, clear sky, set `occupied` on; picture 5 once more at hour 21. Do the glass roofs sort well, and is the pink light too strong?
1. Street side and entrance: camera -52.5, -19.7, -178.6 · target -20.2, -24.7, -164.1
2. Glasshouses from below: camera 35.5, -24.7, -205.7 · target 27.8, -26.7, -165.3
3. Yard with chute, tractor and siege cart: camera -24.0, -22.3, -140.7 · target 3.5, -24.2, -143.5
4. Sale pavilion, open side: camera 79.1, -26.7, -163.3 · target 68.9, -28.7, -143.1
5. Seedling house under its lamps: camera 16.7, -24.0, -158.8 · target 10.0, -25.7, -173.0
6. Machine hall from a roll door: camera 15.3, -22.7, -142.7 · target 25.6, -24.5, -146.6

north-pecos, hour 16, clear sky; picture 5 with set `occupied` on. Does the blue bay read at speed, and do the open steps sort well against the tiles?
1. Court and blue bay: camera -125.4, -16.8, -160.5 · target -119.8, -18.8, -176.2
2. Covered way and east steps: camera -97.4, -15.8, -168.1 · target -116.4, -18.8, -179.0
3. North side with the flood staff: camera -104.4, -15.8, -206.5 · target -121.1, -18.8, -190.3
4. Boat yard: camera -124.5, -18.4, -167.9 · target -132.3, -20.8, -172.2
5. River stair: camera -116.3, -20.0, -181.3 · target -123.4, -18.8, -187.1
6. Gauges: camera -128.2, -16.0, -185.7 · target -135.9, -17.0, -189.7

north-pedernales, hour 16, clear sky; picture 5 once more at hour 21. Do the 218 clocks flicker, and do the lit dials on the roof glow too much?
1. Terrace with sundial: camera -99.4, -19.1, -144.1 · target -107.1, -20.1, -152.6
2. East steps and the clock on the ridge: camera -92.9, -16.7, -177.5 · target -109.6, -19.2, -161.2
3. Rolling door and bell cart: camera -122.4, -17.7, -132.6 · target -117.8, -19.9, -148.0
4. Porch, with the covered way of Pecos in front: camera -111.1, -19.3, -180.4 · target -112.2, -19.7, -169.9
5. Hall of clocks: camera -107.8, -19.7, -158.6 · target -116.7, -19.9, -162.7
6. South room with the town dial: camera -114.2, -19.8, -148.0 · target -110.2, -20.1, -155.0

north-trinity, hour 14, clear sky, set `occupied` off for 5 and 6. Do the skylights throw stripes on the floor and on the serpent, or does the roof stay dark? Picture 5 is the one that matters.
1. Lane to the east with the float door: camera -77.9, -20.2, -208.3 · target -77.1, -21.0, -198.1
2. Covered yard in the notch: camera -113.0, -17.8, -214.2 · target -96.2, -20.8, -206.7
3. Dock with the trailer: camera -81.1, -19.4, -156.3 · target -76.3, -21.3, -174.1
4. West side: camera -100.5, -18.8, -169.3 · target -92.2, -21.2, -184.3
5. Parade hall from the north: camera -86.4, -20.8, -203.4 · target -83.3, -20.8, -181.9
6. Row of giants: camera -78.2, -20.9, -181.0 · target -87.8, -20.9, -177.5

north-sabinal, hour 10, clear sky, set `occupied` off for 5 and 6. Is the printed page on the web of paper legible as a page, and does the red roof sit right beside Trinity's dark one?
1. Terrace and corner from the south-east: camera -24.9, -22.1, -192.5 · target -44.2, -24.3, -193.0
2. Post office from the north-east: camera -52.1, -22.7, -237.9 · target -58.9, -24.0, -224.9
3. Loading drive: camera -32.3, -22.7, -213.2 · target -41.4, -24.2, -208.8
4. Under the pergola: camera -45.2, -22.7, -180.9 · target -42.6, -24.3, -191.4
5. Press hall with the web overhead: camera -47.3, -23.8, -194.2 · target -55.7, -23.3, -198.4
6. Brass boxes: camera -52.2, -23.8, -220.4 · target -61.3, -24.3, -213.9

north-colorado: only one wanted, for the brass and the wall textures. Hour 22, `occupied` off.
1. Exchange of the tube post: camera -19.4, -25.6, -208.0 · target -22.2, -25.7, -202.4 · fov 80
## Needs from others
- **`src/client/stage/venues.ts`, line 249: the northern houses get this light only in mission 16.** `campus()` is called there only `if (this.day === 16)`, and it loads the lamps of the rooms as well as the baked light. In every other mission, 11 on the road past them included, their rooms still have neither. Whoever wants it there has to call it for those missions too.
- **The hour of mission 16:** it begins at 5.85, before sunrise, and the files hold the sun of ten o'clock. `probes.power` is there to scale them, but I found nobody who sets it. That goes for `old-main` and the four `quad-*` too, if they were baked as in the example. Please look at a room of Old Main at the beginning of 16.
- `tools/lab/curve.ts`, new on 894f210a: a goal that moves on by three metres counts as progress, so whoever is sent to and fro is never helped. In 4 `The road` nobody was helped in ten minutes. If that is not wanted, count only a goal that is new and further on.
- `tools/lab/run.ts`: `'shape'` is still not in `TOOLS` on 894f210a, so `npm run lab -- shape` does not work, only the call by file. For `tools/lab/README.md`: "Which missions miss the measure? | `npm run lab -- shape`, or `shape 05 06`: one row for each mission against docs/GAMEPLAY.md, section 7. Ten to fifteen minutes for all on four processors, no picture. Whoever adds an act adds it to `KINDS` in `shape.ts`."
- `tests/needs/speed/ways.ts`, line 5: `tsc -p tsconfig.json` fails on 894f210a, because `src/sim/navigation.ts` has no export `Ways`.
- `tools/lab/curve.ts`, only to save time: a parameter of `play()` that switches the helping off. Then a game that gets through without help would be played once instead of twice. By my estimate that saves about a minute.
- `tests/sim/slabs.test.ts` fails on `build` on a cloud machine (nobody is hit, nobody holds on). Whoever wrote it should look; I changed nothing there.
- `src/client/stage/campus.ts` loads `lights.json` and the probes of `hero.json` for `quad-*` and `old-main` only. Please add `north-*`, else these buildings are dark inside.
- A piano that sounds when it is hit: `Touch.impact(surface, position, energy)` in `src/client/audio/touch.ts` knows no single objects. `north-music/sounds.json` lists the panels that answer (`instrument`, world `center`, `half` size, `yaw`). Wanted: when `position` lies inside one of these boxes grown by 0.1 m, play that instrument too, louder with `energy`. The CC0 library in `tools/audio/music/sampler.py` has a piano and drums.
- `docs/CAMPUS.md`: the row of Music can go from **box** to `north-music`; inside and facade detail are guessed.
- `docs/CAMPUS.md`: the rows of Agriculture, its yard shed and its pavilion can go from **box** to `north-agriculture` (one folder for the three).
- `docs/CAMPUS.md`: the row of Pecos can go from **box** to `north-pecos`.
- `docs/CAMPUS.md`: the row of Pedernales can go from **box** to `north-pedernales`.
- `docs/CAMPUS.md`: the row of Trinity can go from **box** to `north-trinity`.
- `docs/CAMPUS.md`: the row of Sabinal can go from **box** to `north-sabinal`.
- `docs/CAMPUS.md`: the row of Colorado can go from **box** to `north-colorado`.
- `hero.json` has `clear` plots for the court, the doors and the yard of Music. If hand-placed plants stand in the court, they should go: the building brings its own oak.
## Open
- Guessed in north-music: all rooms, windows, the staff on the wall. See its NOTES.md.
- Guessed in north-agriculture: all rooms, the levels of the glasshouses, the pavilion as a sale ring. See its NOTES.md.
- Guessed in north-pecos: all rooms and windows, the use as a river office, the river of tile. See its NOTES.md.
- Guessed in north-pedernales: all rooms and windows, the use as a clock house, the clock on the ridge. See its NOTES.md.
- Guessed in north-trinity: the hipped shape of the roof, twelve skylights in two rows of six, all rooms, the use as a parade workshop. See its NOTES.md.
- Guessed in north-sabinal: hips and valleys of the roof, eaves of 1.3 m, all rooms, windows and doors. See its NOTES.md.
- Guessed in north-colorado: hips and valleys of the roof, eaves of 1.1 m, the grey part as a porch, all rooms, windows and doors. See its NOTES.md.
