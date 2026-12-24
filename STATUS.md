state: working
step: measuring eade428d of cloud/set-pieces for the author of the big moments: 1 of 4 is here (tests), then moments, network, lab. Mission 13 below is not to be taken in by itself, it is for its author

# Measured for the big moments: eade428d (cloud/set-pieces)

Clean checkout, `tools/cloud/setup.sh --no-check`. The files are the raw output, unchanged; only a line that begins with `########` stands before each run. Nothing was repaired.

1. **`sp-tests.txt`:** nine files, seven pass whole, two have one failure each, and **a0f92bb3 fails both the same.** `home-court` 28, "every camera of the film stands in free air and sees what it looks at": `Cannot read properties of null (reading 'add')`; the test gives `dress` a `null`, and `counts` (`film/scenes/home-court.ts:28`, the same on both commits) adds its clock to it. `top-down-way` 19, "the drive: he looks in, they make room, and they are home; whoever gets out is driven after": `drive/lena` is heard although he stays in the car, `true !== false`. `top-down-3.test.ts` does not exist on eade428d, and `scatter.test.ts` not on a0f92bb3. On a0f92bb3 I ran only the two files that fail.
2. **`sp-moments.txt`:** not there yet
3. **`sp-lab.txt`:** not there yet
4. **`sp-net.txt`:** not there yet

---

# For the author of mission 13: what lies on this branch

**All five changes are here,** on top of what build already had of them (the drive home, the street from above, the fire). Take what is useful. `content/missions/13-bus-loop/NOTES.md`, "After the critic", says how each one works.

| | Change | Where |
|---|---|---|
| 1 | The marker is on the front door of the bus until somebody sits there. The empty bus never drives away from anybody. With several, it waits up to 20 s for whoever is on foot nearby | `crowd.ts`: `door`, `ride`, `crewed`; `index.ts`: act `out` |
| 2 | The tower ends a line nobody has touched for 20 s, shoots at the queue, and after 6 s the group on the deck comes by itself | `turn.ts`: `BORED`; `crowd.ts`: `leaves`, `volley` |
| 3 | He counts aloud (build's sentences), "zero" only to somebody who has found nobody | `crowd.ts`: `people`; `index.ts`: `zero`, `where` |
| 4 | Nobody hunts somebody whom nobody has seen; no crossbows into the halls | `index.ts`: act `rain` |
| 5 | One sentence at a time, and none after its moment. Four flights of arrows, none in `tower`. The cart of candles is there | `voice.ts`, new; `things/busloop.ts`: `candleCart` |

**Faults I found on the way,** worth having even if nothing else is taken:
- **Lee vanishes with somebody's hand in his.** `board` clears all people away 1.2 s after `out` begins. Here he stays until the crew is off the roof.
- **Two at the broken edge and one Lee:** the engine passes his hand to and fro and both hang there for minutes (`src/sim/heave.ts`, `handTick`). Here the edge stops catching people 7 s into `out`; the cause is still in the engine.
- **From the roof the marker of `out` leads over the broken edge,** because the bus lies straight ahead below it. Here it goes down the stair (`downstairs`), and up by the stair as well (`upstairs`, the 75 s at the broken stair).
- **The marker for the driver** pointed through the corner at (-538, 224), behind a parked car. One game pushed against it for three minutes. `ahead` now goes only as far as one can drive straight.
- **A car stands across the drive at x -742.** The bus once stuck there for 150 s. `busWay` goes round it.
- **`west` and `home-13` fail on a world without a city** because of `heroSets` ("Hero sets require SimOptions.cityIndex"). Here both leave the set out, as `gym.test.ts` does.

**What was checked,** on b8fd429b: `west` 23, `home-13` 4, `life-13` 29, `turn-13` 26, all pass. Nine whole games: alone 8:31 to 13:11, nobody needed help; with four 8:21, 11:31 and 12:34, the last with help once. Sentences of the mission on top of each other: 30 in six games before (989d4ee7), 0 in the first four of these. After that only the reminder to drive was limited to two times (8db32378), and I did not run the tests again.

**What was not done:** the curve over many games at either speed, `lab -- 13 --seeds 3`, `moments`, `tests/sim` and `tests/stage` on this code. I stopped them for another job. So the new length is not known, and whether the games that stayed in `tower` at (-619, 15, -35) at the new speeds get out is not shown. With four, `out` is still slow in two of three games (229 s and 410 s): the lab's players get into the bus, get out again and fight beside it. Nobody has looked at any of it.

New sentences without a voice: "You drive. I'll count.", "Not yet. You're not all in.", "Get him off that winch!".

---

# The job before: the turn in `queue` (taken, bee0bcee)

# The turn in `queue`: the other line

**What happens.** Two groups are fetched, and a few of the king's men see people standing in a line. They have learned that there is something at the end of a queue, so they stand in one: behind the stop sign, in front of the bus door. As long as they stand there nobody on the loop shoots, and nobody gets into the bus. One can take the sign and lead them off, explain to them that this is the line for taxes, fight, or do nothing. Then the war goes on, and the last group, which did not dare to come past them, waits a minute to be fetched and then comes by itself. So: fetch, then not a shot, then fetch and cover. No new wave (the men come in place of reinforcements, which are off as long as they stand), no longer walk. The rest is in NOTES.md, "The other line".

**The act still ends as before,** with all 18 at the bus. The top deck a = 1 to 26, o = 0 to -14 is untouched, and so is `src/client/stage/siege`.

## Lines in the files of the author of 13
- `index.ts`, four places: `import { aside, turnProps, turnSetup } from './turn.ts';` / `...turnSetup,` after `...lifeSetup,` / `...turnProps,` after `...lifeProps,` / in act `queue` `beacon: (c) => aside(c) ?? next(c),` in place of `beacon: next,`
- `crowd.ts`: the import of `other`; `held()`; `other(c)` at the start of `people()`; a mark `met/<id>` when a player fetches a group; an uncalled group waits while `held` and comes by itself `PATIENCE` = 60 s afterwards (`lines.alone`, which was there already); signal `queue/<id>` when a group is at the kerb, `in/<id>` for the last one only when the door is free; `volley` is quiet while `held`.
- `crowd.ts`, not part of the turn: `place()` shows the lit stair at the corner for the group on the top deck, until somebody of the crew is up there. The marker used to hang over the people themselves, and in one game (seed 2) the player ran about right below it, two storeys down, for 170 s.
- `src/client/stage/missions/13.ts`: nothing.

## Before and after
Before is 768ebfa (origin/build merged, nothing of the turn). One player, the same seeds. The bracket is shortest to longest, or the 95 % range of the difference.

**`curve 13`, on 33dbdfd**

| 24 and 24 games | Before | After | Difference (95 %) |
|---|---|---|---|
| whole mission | 11:37 (9:25 to 15:03) | 10:53 (7:38 to 15:29) | -44 s (-102 to 14) |
| rain | 2:24 (0:43 to 5:32) | 2:24 (0:43 to 5:32) | 0 s (-41 to 41) |
| queue | 4:34 (2:38 to 5:03) | 3:32 (2:22 to 5:03) | -62 s (-87 to -38) |
| tower | 2:12 (1:31 to 4:38) | 2:22 (1:17 to 4:14) | 10 s (-20 to 40) |
| out | 2:24 (1:20 to 4:13) | 2:33 (1:18 to 4:50) | 9 s (-20 to 38) |
| helped in queue | 6 games | 3 games | |
| under 10 min / over 14 | 1 / 3 | 9 / 1 | |
| to the end | 24 | 24 | |

**The same with `?gait=2`** (walk 1.6, jog 3.5, sprint 6 m/s)

| 12 and 12 games | Before | After | Difference (95 %) |
|---|---|---|---|
| whole mission | 12:56 (10:11 to 19:23) | 11:49 (9:09 to 14:05) | -67 s (-182 to 48) |
| rain | 1:58 (0:41 to 4:26) | 1:58 (0:41 to 4:26) | 0 s (-64 to 64) |
| queue | 4:44 (3:49 to 6:01) | 4:02 (3:00 to 5:43) | -43 s (-76 to -9) |
| tower | 2:57 (1:53 to 5:45) | 2:56 (1:49 to 5:52) | 0 s (-55 to 55) |
| out | 3:15 (2:47 to 4:23) | 2:51 (2:25 to 3:24) | -24 s (-45 to -3) |
| helped in queue | 6 games | 4 games | |
| under 10 min / over 14 | 0 / 3 | 4 / 1 | |
| to the end | 12 | 12 | |

- **Three minutes:** in 9 games of the person of `numbers` that I followed on the final code, the second line stands after 81 to 180 s, is dealt with 3 to 19 s later, and from then on the last people need 47 to 104 s. Before, `queue` was one kind of play for up to 5:03.
- **The price:** `queue` is about a minute shorter, and with it the mission. The mean stays within 10 to 14 minutes, but 9 of 24 games end below ten (1 of 24 before). If the author wants the minute back: `PATIENCE` in `crowd.ts`, now 60 s, is how long the last group waits before it comes by itself.

**`numbers 13 --seeds 6`, on c7f191f** (before the 150 s rule, see "Tested")

| | Before | After |
|---|---|---|
| to the end within 12 minutes, alone | 2 of 6 | 6 of 6 |
| to the end, together (2, 2, 4 players) | 2 of 3 | 2 of 3 |
| `queue`, alone | 225 to 301 s | 161 to 215 s |
| `queue`, together | 302, 299, 269 s | 185, 207, 301 s |

The game of four that does not end is the same one both times (seed 3): the crew goes down some twenty times and is still in `out` after 12 minutes. In one game of two somebody climbed for 124 s in `out`; I did not look into it.
**Six more games of four,** up to the end of `tower`, on c7f191f: 29 knockdowns and one reset before, 11 and none after. Too few to prove that it is easier now, enough to say that it is not harder.


## Why one game never got out of `out`
1. **It was cut off, it did not hang.** `numbers` ends every game after 12 minutes. On f295c93c, alone, seed 2 was 58 s into `out` when that happened. The same game with 20 minutes finishes at 13:34.
2. **Why it takes that long:** after 40 s the marker of `out` goes from the bus to `drive` as soon as nobody is aboard. On foot the way there leads back through the Student Center, away from the bus. The bus loses its crew, waits 40 s and drives home alone.
3. **Found on the way, a real trap:** on the merged build the player gets wedged in the steps of the bowl in the Student Center at (-538.6, 8.1, 25.6). He cannot walk or jump out in any direction. From (-538.4, 7.6, 25.4) towards +z it can be repeated: 0.00 m in 5 s. It is one of 72 starts I tried, and `numbers` seed 2 stood there for more than 100 s until it was cut. That is the building or the movement, not the script.

I changed nothing in `out`. Keeping the marker on the bus until it is home sounds right, but I tried it on one game and `out` still took 209 s, so I do not claim that it helps.

## Tested for the turn
**On the merged code (d6fca6c, with origin/build 5a86579).** What fails, fails on a clean 5a86579 as well; I ran each of these there.
- `tests/missions/turn-13.test.ts`, new, 25 of 25: the sign, the talk, the fight and doing nothing, each alone and with four; every pair of groups; whoever runs loses them; whoever is slow has them before three minutes are over; pressed twice; knocked out or shooting with the sign; somebody leaves with it; walking on to the tower; a late joiner; save and restore.
- `west` 11 of 11, `life-13` 29 of 29. `all`, `references`, `explore`, `caught`, `speakers`, `save`, `net/life`, `net/together`: all pass.
- `tests/sim`: 766 tests, 1 fails ("from any speed to any other he gets there", gait). `tests/stage/stage`: 1 fails ("line cancellation, disposal and rewinds"). `c-signals`: 1, 2, 3, 4, 12 and 16 fail, 13 passes.
- `npm run lab -- 13 --seeds 3`: 43 games. Findings: "stays behind" misses the moment "across", with 50 % where more than half is needed; and the two strangers get lost in `rain`, `tower` and `out`. On a clean 5a86579 the same moment is missed with the same 50 %, and three strangers get lost in the same three acts. In `queue` they find their way alone, with the turn and without it.
- `moments 13`: six of seven saw it, on the clean build too.
- `curve 13`, 24 games: whole mission 10:35 (7:30 to 17:30), `queue` 3:34 (2:25 to 5:41), helped in `queue` in 6 games, 10 games under ten minutes, all 24 to the end. I have no curve of the clean 5a86579 to compare with; the tables above are from before the merge.
- `npx tsc --noEmit`: four errors, `tests/lab/film.browser.ts(36)` and `tools/lab/arrow.ts(94, 104, 224)`, all from origin/build.

**Two commits of origin/build (up to b6c5193) came in after that.** On that merge I ran only `turn-13` (25 of 25), `life-13` (29 of 29), `west` (11 of 11), `c-signals` (the same six) and `tsc` (three of the four errors are left), not the lab, `moments`, `curve` or `tests/sim`.

**Before the merge.** The lab on 33dbdfd: 41 games, one finding ("stays behind" missed "comes" with 49 %, on 768ebfa too). One game on c7f191f also had a soldier who walked on the spot at (-571, 14, -65) in `tower`: he belongs to `queue/street`, and none of my men was within 7 m. `numbers` and the six games of four ran on c7f191f, one step before the 150 s rule, and were not repeated.

**A slip:** `moments` opens a browser for a picture as soon as somebody misses something, even with `--no-film`. That happened twice here before I saw it, and I stopped both. `--draw` prevents it.

## Pictures, please, for the turn
**One film of 45 s, act `queue`, High:** fetch the ballroom and Jackson, then stand at (-576, 13.8, -50) and look at the stop sign (-585, 13.8, -46). To be seen: the men come one after the other and stand behind the sign with their arms lowered; take the sign (use), walk to (-576, 13.8, -66), put it down (use); they follow in a line and stay. Questions: does one see at once that they have joined the queue? Does the sign look carried, or does it float? One still of the sign on the ground from 4 m.

## Needs from others, for the turn
- **Voices** for the new lines in `turn.ts` (comes, sign, hush, up, waits, led, asks, fees, taxes, fight, bored). Until then they are subtitles only.
- **Sound:** `other/stands` (the war goes quiet), `other/up`, `other/down` (a metal foot on asphalt), `other/taxes` (many boots, quickly).
- **A model:** a bus stop's sign on a foot. A pole, a shield and a playbill stand in for it.
- **The merge:** five files of mission 13 were in conflict. `13-life.ts` is the one of origin/build with the real models, and only the stop sign added. In the others only lines of the turn were added.
- **`tools/lab/shape.ts`** (not mine): the row of 13 says `queue rescue`. It is now two kinds, a rescue and a pretence.
- **The wedge** in the bowl at (-538.6, 8.1, 25.6): whoever has the Student Center or the movement.

## Open, for the turn
- I have seen none of it. Whether it is funny, whether one understands without words that they queue, and whether the quiet feels like a relief or like a hole can only be judged by people.
- In fast games the quiet is short: the machine takes the sign at once and is done in ten seconds. People will look first, and I cannot say how long.
- The machine takes the sign in most games. The talk and the fight are tested, but hardly played.

---

# The job before this one: ten small situations (taken)

## Take over
- **Missing in build of my last jobs** (raw measurements only, everything else is there): `balance2/all-13-16.txt`, `balance2/sum-13-16.txt`, `balance3/answers-14 15 16.txt`, `balance3/sum-14 15 16.txt`. They are in this branch's history at 67d22aa.

## Tested
Base: build 77ac5f7, before any change of mine.
- `tests/sim`: 644 tests, 633 pass, **11 fail before I began**:
  - one player who leaves takes the mission along and leaves the others in peace
  - whoever runs across the floor is found
  - a beaten man hides out of sight and comes back
  - a piece takes panels out of a building at its start, silently, and a checkpoint puts them back
  - a pedestrian cannot walk through an empty sedan, and lands on the roof from above
  - when half are down one runs for his pay, one prays, one steps back in line, one does not care
  - the Guild gives up when its sergeant falls, the household and the Brothers do not
  - a driver turns a boat under walking passengers and a guard on deck
  - a column with its back to the gun starts within 0.3 s and has turned after one second
  - contingents change movement and the Guild breaks through occupied buildings
  - a shot brings the nearest, up to the limit, and the others as those fall
- Before me: `npm run lab -- 13 --seeds 3 --budget 300`: 28 games, 27 finished ("moment, stays behind" missed "comes"), 4 findings: moment missed, soldiers stacked, twice soldier frozen. `moments 13`: six of seven saw it, "stays behind" missed "comes" with 42 %.
- With the first four: 28 games, 27 finished ("moment, runs back" missed "tips" with 48 %, more than half is needed), 2 findings: that one, and one soldier frozen on the Mall at (-590, 11, 44), which is none of mine. `moments 13 --no-film`: seven of seven saw it, but that run took its copy later, with an unfinished state of the other six in it. It says nothing about the first four alone. The run on all ten is below.
- With all ten (commit b059cdd): 28 games, 28 finished, no findings. `moments 13 --no-film`: seven of seven saw it.
- With all ten and the last correction (commit 90eaa9e, the simulation is unchanged since): 31 games, 31 finished, no findings. `moments 13 --no-film`: seven of seven saw it. The percentages are not the same as before (more men, so other chances): "plays along" has "across" at 53 % instead of 74 %, "stays behind" has "comes" at 53 % instead of 42 %.
- **Length** (`curve 13`, one player, old build against mine, same seeds):

  | | Games each | Before | Now | More |
  |---|---|---|---|---|
  | everything | 96 | 10:52 | 11:18 | 25 s (95 %: -1 to 52) |
  | of these a player who touches nothing of mine | 72 | 11:00 | 11:09 | 9 s (-22 to 40) |

  Both are below a minute. The first 24 seeds alone said 75 s, before and after I corrected something, and I took that for a fault for a long time. On the next 72 it was not there. The player of the lab was made to pass my props by in a copy outside the project; the lab itself is unchanged.
- Found on the way and corrected: a shot on another storey, or outside on the Mall, ended the drill after 16 s in most games. Now a shot counts on its own storey only, and a test says so. The porter still runs in 19 of 24 games and the man at the lamps in 15 of 24, because this player shoots his way through the garage. Whoever goes quietly sees them.
- `tests/sim`: 644, 633 pass, the same 11 fail as before. The tests that go through all missions (`all`, `c-signals`, `stage`, `save`, `net/life`, `net/together`): 8 fail, the same 8 as on 77ac5f7: "staging cues have a description" for 01, 02, 04 and 14, "12-quiet-floor starts from any act without stale props", "blackout, toppling, active shot points...", and two that miss `assets/built/characters/people/people.json` here.
- `tests/missions/life-13.test.ts`: 29 of 29. `tests/missions/west.test.ts`: 11 of 11. `npx tsc --noEmit`: clean.
- `npm run lab -- 10 --budget 150`: 13 games, 12 finished; "stays behind" misses the moment "names" with 30 %. On 77ac5f7 it is the same, I changed nothing in mission 10.

## Pictures, please
**One film of 60 s in which nobody shoots.** Act `queue`, nobody fetched yet, High, weapon lowered, walking. Five places, about 12 s each. A cut between them is fine.

| s | Stand | Look at | What should be seen |
|---|---|---|---|
| 0 | (-571, 13.8, -27) | the line along (-565, -33) to (-588, -43) | the driver counts, points twice at the last one, holds his head, goes back |
| 12 | (-572, 13.8, -45) | the shelter (-566, -38) | the woman gets up, looks at the front of the bus, sits down again. The lit card with her number |
| 24 | (-624, 14.1, -29) | up the ramp to (-641, 17.7, -52) | the porter with the soup cart, up or down. Does the cart lie on the ramp, and does he push it? |
| 36 | (-630, 17.7, -35) | along the deck to (-627, -21) and (-621, -15) | one lamp burns, goes out, he lifts his arms, it burns |
| 48 | (-604, 21.3, -38) | the parapet (-598, -32) and the drive behind it | the man at the wall, his lamp turns red, 4.5 s later the arrows |

Then, only if there is time, one still each: the shoes and the pot at (-625, 21.3, -16) from (-624, 21.3, -12), the bus of chairs at (-525, 9.6, -9) from (-531, 9.6, -4) in act `rain`, the bags at (-551, 14.3, -19) from (-551, 14.3, -24), the stop at (-650, 7.1, 110) from (-652, 7.1, 101) in act `out`, the crossing from (-516, 9, -84). I have checked by calculation that one can stand at each of these places and that nothing solid is in between. Nearer than 7 m the man at the lamps notices the camera, nearer than 4.5 m the porter does.

## Needs from others
- **Residents** (people made on the Mac): the woman from the shelter (role `elder`), the man at the parapet (`janitor`), the driver (`mechanic`). They are seen from close by and for long.
- **Models that do not exist, and what stands in for them:** a kettle (`flask` on a `can`), shoes (`boot`), suitcases (`bag`, `parcel`, `kit`, small `case`), a soup cart (`crate`, two `wheelRim`, `bucket`), a steering wheel (`wheelRim`), a road sign with a hand and a man (`crate` with `led`), a timetable case (`playbill`). The suitcases and the soup cart would gain most.
- **Sound:** none of the signals has a sound yet. The ones that need one: `look/pan` (a pan is struck), `soup/rolls` and `soup/crash` (wheels, then a clatter), `cross/white` (the ticking of the crossing), `look/warns` (one short whistle), `cases/fall`.
- **My lines in the files of the author of 13**, nothing else there:
  - `content/missions/13-bus-loop/index.ts`: the import of `life.ts`; `...lifeSetup,` at the end of `setup`; `...lifeProps,` at the end of `props`; `alive('life', life)` in the beats of `rain`, `queue`, `tower`, `out`.
  - `src/client/stage/missions/13.ts`: the import of `13-life.ts`; `counts(f) ||` before the driver at his door; `life(f, bay, yaw);` before "The tower: a fire basket".

## For the author of 13: the one change to the shape that would help most
**Make the ballroom the quiet one of the three.** From `npm run lab -- curve 13`, 72 games:

| Act | Lasts | What it is |
|---|---|---|
| rain | 2:05 | 71 % a fight on foot indoors |
| queue | 4:21 | 57 % a fight on foot indoors, 23 % in the open, 6 % on a roof |
| tower | 2:15 | 33 % on foot indoors, 26 % on a roof, 17 % no fight |
| out | 2:26 | 40 % no fight, 30 % on foot in the open |
| counted | 0:02 | nothing |

The length is right (10 to 14 minutes are wanted). The kinds are not: the student centre in `rain` and the ballroom in `queue` are the same fight twice, one right after the other. The longest stretch of it is 2:49 in the middle and longer than the allowed three minutes in 31 of 72 games. "Bring groups through" (GAMEPLAY.md, section 6) happens without the player, because the nine run off by themselves at 3.3 m/s once somebody has been near them.

- **Where:** the nine wait at (-537, 14.3, -12.5). Their way out is 45 m: (-548, -3.5), (-557, -12.5), (-551, -23), the door to the terrace at (-555, -27).
- **What:** the camp `dance` (5 to 9 men at (-512.5, 14.3, 12)) moves into their way and sleeps, for example round (-552, 14.3, -8). The nine go only as long as the player walks ahead of them within 8 m, at 1.2 m/s, and stop when a man turns over. Two or three stops make 60 to 75 s without a shot.
- **If somebody shoots:** it is what it is today, they run and the camp wakes up. Nothing that exists is lost.
- **What it gives:** a fourth kind of play (leading somebody quietly), a hole in the long indoor fight just where it gets too long, and three groups that are fetched in three different ways: quietly (ballroom), by a fight (Jackson), from above (top deck).

Second, much smaller: `counted` lasts two seconds and is therefore no fifth act for a player, only a door to the closing film.

## Open
**What I could not judge.** I have seen none of it. The tests say where everybody is, that nobody walks through a wall or floats, that everything ends and is the same for a late joiner. They do not say:
- whether one understands each cause without words, most of all 7 (that the lamps see him) and 10 (that the page is a prayer book);
- whether poses, turning of the cart, tilt on the ramp and the heights of small things on the ground look right;
- whether the red lamp of the lookout is noticed in time by somebody who does not know of it;
- whether it is too much on the loop. **The rule "at most two in sight of each other" is not kept there.** From the driver's line one sees the shelter (6 m), and with a clear line also the porter in the garage (39 m) and the bags behind the window (19 m). I left it, because the last two are small and dark from there. If the film says otherwise, the bags are the ones to take away.
