state: handoff
step: the gameplay pass is finished (`down`, `lift`, `last`), `cloud/next` is merged, 99 of 99 tests pass. Read `docs/handoff/top-down.md` first. `lift` and `last` are not in `cloud/next` yet

## Take over

### The gameplay pass, act by act

Every commit stands on the one before it. The numbers come from `tools/lab/zz-acts.ts`, eight games alone (seeds 1 to 8) and four with four players (seeds 1 to 4), the same seeds before and after.

**0. `1d28b614`: the finished state of `cloud/top-down`, on the new walk.** The numbers "before" are from here.

**1. `down`: `787e1dea`, and `b25127f8` for what one sees.** Files: `crate.ts` (new), `index.ts`, `above.ts`, `NOTES.md`, section 09 of `SIGNALS.md`, `tests/missions/top-down-crate.test.ts`; then `src/client/stage/missions/09-ways.ts` alone.

*Why nothing came:* nobody was ever placed on the way down, and `hush` in `above.ts` takes out whoever is still awake on nine. So it was no fault, it was empty.

*Now:* two of them carry a chest with a lamp on it down the same stairs. They stop on the way, talk, and one goes back for the hammer. One can wait at the edge of their light, go through a hole, take them from behind without a sound, or fight. If they are gone, the lamp can be carried.

| `down` | alone, before | alone, after | four, before | four, after |
|---|---|---|---|---|
| seconds | 55 | 62 | 51 | 55 |
| any of theirs near, % of the time | 65 | 81 | 40 | 68 |
| awake enemy near, % | 0 | 2 | 4 | 9 |
| attacked, % | 0 | 0.2 | 0.2 | 0.2 |
| health lost a minute | 0 | 0 | 0 | 0 |
| longest nothing, s | 11 | 12 | 14 | 9 |

The counter takes the two with the chest for men on a stage, not for enemies, as long as they have noticed nobody, so "awake enemy near" hardly moves. I therefore looked at them directly in six of the twelve games (alone 1 to 4, four 1 and 2): the chest came in all six, was within 18 m for 45 to 69 % of the act and within 9 m for 9 to 40 %, and 0.1 to 3.8 m away at the nearest. In four of the six they noticed somebody and it came to blows, and somebody took the lamp.

*The disobedient:* whoever runs past is on eight before they start, and never meets them. Whoever stands still is passed by. Whoever shoots is heard, and both are up there within 2 s. Whoever goes back walks into them, and they wonder first. 86 of 86 of my tests pass on `787e1dea`.

**2. `lift`: `d03de169`, `0d4aed37` for what one sees, and `1317ad84` for three and four players.** Files: `shaft.ts`, `index.ts`, `NOTES.md`, section 09 of `SIGNALS.md`, `tests/missions/top-down-way.test.ts`; `0d4aed37` is `src/client/stage/missions/09-ways.ts` alone.

*Why nothing came, a fault:* four men are meant to come down from six five seconds after the stairs have gone. They came after about 48, two floors further down, or never. Men who were awake on four, six and eight and had no way to five any more still filled the limit.

*Now:* those no longer count, and whoever comes after them does not wait for room: one lot down one stair, one down the other, both heard before they are seen. With three or four players they come first where the bales are, because all four are there by then and the first lot stood behind a wall. On the ride a stone falls that one hears for 2.8 s (28 health, never deadly, one step is enough), somebody on four stands eye to eye with them and says nothing, and on three there are bandaged hands in the doors.

| `lift` | alone, before | alone, after | four, before | four, after |
|---|---|---|---|---|
| seconds | 68 | 61 | 51 | 60 |
| awake enemy near, % | 88 | 82 | 72 | 78 |
| attacked, % | 6.0 | 8.1 | 3.6 | 0.6 |
| health lost a minute | 15.9 | 12.7 | 19.2 | 0.6 |
| downs, all games | 1 | 0 | 3 | 0 |
| longest nothing, s | 8 | 8 | 6 | 5 |

Alone the attacks are where the order wants them, at the lower end; the health lost is below its 20 to 60. It differs a lot from game to game: 0 to 22 % and 0 to 34 health over the eight. Nearly half of the act is the ride, which is quiet as long as nobody makes a noise. **With four the attacks are not there.** The 3.6 % and the health lost before came from one game (7.9 %, 224 health, all three downs); two others had 0.1 and 0.2 %, and the fourth never took the lift. Now all four take it, with 0.2 to 0.9 %, and lose next to no health. The men now stand 2 to 5 m from the players on both sides instead of 10 to 14 m away behind a wall, but four guns stop nearly all of them before they strike, as on the roof (1.1 % with four). Only more men would change that, and the order says those come last, so I left it.

*The disobedient* (alone, seed 3): whoever never moves on five is down after 17 s and begins the act again; whoever walks up and down there, after 19 s. Whoever stands still on the car gets the stone, 28, and arrives. Whoever shoots all the time is heard, falls faster, and is on three with 80 health. Nobody gets stuck.

**3. `last`: `eebecca0` and `8b8bc930`, please take both.** Files: `bridge.ts` (new), `below.ts`, `above.ts`, `drive.ts`, `index.ts`, `NOTES.md`, section 09 of `SIGNALS.md`, `tests/missions/top-down-bridge.test.ts` (new). Nothing in staging: the bolt already stays in the planks.

*Why nothing came, a fault of mine:* **the bridge was empty in all three whole games I followed.** The shots on the roof wake the six men on it, and when nine has to be quiet for the night guard, `hush` sent away everybody who was awake, them as well. It happens whenever somebody shoots on the roof, so hardly anybody who played from the beginning can have seen the lowered crossbows. My tests did not show it, because they begin right before the bridge; there is one now that begins on the roof.

*Now, and it is not a fight:* they stand in two rows, bows up from the moment somebody steps out, and lower them one after the other in front of whoever carries their man. A boy's hand shakes for 2.4 s, his bolt goes into the planks beside the carrier, and all of them have theirs up again. Whoever stands still for 1.6 s with the man on his back sees somebody push the boy's bow down. Whoever walks on gets another bolt beside him, never into him. Only a raised gun breaks it, and that is the act `out`, as before.

| `last` | alone, before | alone, after | four, before | four, after |
|---|---|---|---|---|
| seconds | 41 | 41 | 38 | 38 |
| any of theirs near, % of the time | 67 | 100 | 81 | 100 |
| attacked, % | 0 | 0 | 0 | 0 |
| health lost | 0 | 0 | 0 | 0 |
| longest nothing, s | 13 | 10 | 12 | 8 |

I also looked at the scene itself in eight games on `8b8bc930` (alone 1, 2, 4, 5, 6, 7 and four 1, 2): it happened in all eight, nobody was hurt, and none became a fight.

*The disobedient,* each a test: walks on, stands still, puts him down in the middle, goes across without him, and a friend who raises his gun.

Two lines came at the wrong moment and no longer do: his sister talked into the scene, and "Take him." could be said to somebody who had him on his back. "Just keep walking." comes when the bow is down, and not after the bridge.

### The mission as a whole, before and after

| | alone, before | alone, after | four, before | four, after |
|---|---|---|---|---|
| finished | 8 of 8 | 8 of 8 | 4 of 4 | 4 of 4 |
| seconds | 685 | 690 | 570 | 581 |
| downs in ten minutes | 0.11 | 0 | 3.42 | 1.81 |

"After" is `8b8bc930` for the eight games alone and `1317ad84` for the four with four players; `1317ad84` changes nothing for one or two. The order wants 1 to 2.5 downs alone and 2 to 4.5 with four, so by these machines the mission is still too gentle.

**New spoken lines: none.** No new line at the top of the screen either. Nothing in `src/sim` or `src/shared` was touched, and nothing in `lean.ts` or `places.ts`.

**What only people can judge**

- `down`: whether one waits for the chest in the dark of one's own accord, or thinks one has to fight.
- `lift`: whether one connects the grit with the stone in time, and whether the bandaged hands frighten first and are a relief afterwards.
- `last`: whether one understands without a word that standing still is the answer. In five of the eight games I looked at the machine walked on and got a second bolt beside it.
- With four: whether `lift` feels tight, now that they come from both sides, although they hardly get to strike.

### Before that: the critique (`critique/09.md` on `cloud/education-commons`), all of it but the act `lean`

It was read against an older build (`b6c51938`), so some of it was already mended. What was done, in its order:

1. **`cloth`.** The third hit takes the stairs. After the second one there are twenty seconds, and nothing falls while a cloth is hanging. No red over the bridge: those windows take no roll. New beyond the critique: a second lot of stones over the front lands between the *next* three blocks, so the third does something. And "That worked. Why did that work? Do another one." is said again; my last round had made that impossible.
2. **`down`.** He speaks at the window as soon as he is there. The door is gone: window, book, done. The goal is *His last round* until he follows, then *The red floor*, and "Stairs are blocked." comes only after that.
3. **`ward`, `saws`.** Two beds for one and two players, "Those two, at the window"; three for more. The beam takes 6 instead of 11.
4. **`drive`.** `carts` was mended before. "I think that was thank you." comes at the carts, where he turns round to them, and then the house falls.
5. **`lift`.** Nobody hears about the lift while nobody is on five. **The heap on four was already there and holds; that was not the cause.** I played his second game again on his build: the player was coming up the last steps from four to five when the stairs fell, and the landing that comes down there pushed them back into the hole, to three and past the lift. The stairs now wait for whoever is on them or on the last metre in front. A test plays it; before the change it ended on two, on both stairs.

*Meant, and not arrived:* if nobody gets out, the night guard does, three seconds after "He's come for his brother.", and puts his hand on the shoulder. The telephone is on nine, on the desk by his window; it rings from his round on, and only then can it be answered. Seven has no small situation of its own any more.

*Smaller:* "Somebody left a radio on." is gone; "I'm not dying on a roof." only while all of them are on the roof; "Cut the ropes" no longer twice.

Whole evenings of one machine that goes straight on, seconds in each part, before and now:

| | alone, seed 1 | alone, seed 2 |
|---|---|---|
| `down` | 70, 50 | 71, 51 |
| `cloth` | 79, 73 | 82, 82 |
| `ward` | 132, 60 | 106, 59 |
| `saws` | 55, 46 | 39, 33 |
| until the house falls | 691, 591 | 628, 583 |

(These and the games with four are from `49297830`; after it only the telephone changed: it can no longer be answered before it rings.)

So it is about ten minutes for a machine now, on seed 2 a little less. The critique says to leave it so, and you said it is all right if it comes from leaving out.

**With four:** 7:59 and 7:55 (seeds 1 and 2). `ward` is better, the longest time one of them has nothing to do is 20 and 31 s (40 and 60 before). `down` is not: 33 and 46 s (27 and 28 before), because the door was a job for the third. There are the telephone, the candles and the sweeper for them, but these machines go for none of the three. People may.

### The lift in a game that begins with it, `3bd49dbb`

A commit of its own: one line in `shaft.ts`, and its test. Pushed off the mesh, the clock of the lift jumps; in a game that begins in that act this can be before the first tick. Tried: a start of exactly 0 stands still for good, as was read. Below 0 the lift does go on in the simulation, but the drawing (`09-ways.ts`) takes it for not begun and puts it back at the top. `Math.max(1, …)` cures both. What remains: whoever gets there that early waits until the 61st second of the game, because the clock cannot jump further. In the whole mission nobody is there that early.

Two tests, one for each case; both fail without the line. The only other start set into the past is in `lean.ts`, line 202.

### `lean` belongs to "Set pieces"

I no longer touch `lean.ts`, the leaning half in `places.ts` and `lean()` in `09.ts`. In `places.ts` and `09.ts` nothing of mine is open. **In `lean.ts` these are on this branch and not in build** (`git diff origin/build cloud/top-down -- content/missions/09-top-down/lean.ts`):

1. `SAFE`: whoever dies from `slides` on begins again on the half that stays. Without it "goes down" misses the moment on seeds 2 and 3.
2. `haul` copies the place (`[...at]`). Needed with 1: otherwise the player walks on in the list itself, and the restart place falls with him.
3. `caught`: whoever falls out of a window during `lean` is back on eight. Without it one player began again every three seconds without end.
4. Whoever hangs from the edge is taken by the collar, alone after 1.8 s, with friends after 3.5.
5. The picture of the last part lies above the raised edge, `torn(4.1, 1.5)` instead of `torn(3, 2.2)`. Without it "runs back" and "plays along" missed it although they looked at it.
6. `anyway` is 30 here and 36 in build.

`tests/missions/tower.ts` checks 2, and `nobody dies of a window while the house splits` in `top-down-way.test.ts` checks 3.

**A fault there that I found and left alone:** in every game that begins in an act after `lean`, everybody is called back to `cloth` after 25 s (tick 751; tried with `lift`, `ward`, `saws` and `last`). `gather()` finds nobody on eight, takes it for "somebody is further down already" and sends `goto: 'cloth'` (line 254) whatever act it is. Asking first whether the act is `down` or `lean` should do; I have not tried it.


`origin/build` is merged up to `88cbdb9`; the two commits after it touch only tools and docs. Nothing outside my own files is changed.

### 1. First of all: the mission that could stand still

- **The van.** Whoever got out and walked ahead was taken for somebody who breaks the truce. Now his sister drives home whoever does what, once they have been let pass; only a wrecked van, or a broken truce, ends the drive. If nobody ever looks round outside, it falls all the same after 40 s.
- **A restart without end in `lean`.** Out of the window, dead, back at the same window, every three seconds. Whoever falls there is up again.
- **A stone into the red cloth** did not come while somebody was on the ground.
- **The hospital could be over as it began.** Somebody who had fallen past the surgeon two floors earlier used up his patience of 130 s. It begins with the act now.
- Together with the new scene at the crack: whoever still hung from the edge when the rim came up hung there until the half fell. He is taken by the collar now, alone after 1.8 s, with friends after 3.5. And the picture of the last part lay half behind that rim, for people who looked straight at it.

### 2. A part for the third and fourth friend

(The numbers here and in the next two parts are those of the round before the critique.)

- **`down`: his last round is done for him.** Window, door, book, three places. Alone he does it himself, as before, and it is as quiet.
- **`ward`: under the crack.** The stone that shakes the lamp cracks the ceiling. One has the lamp, three men lie at the window, and every seven seconds a lump comes down on whoever carries one. A bed on its end holds it up, as long as somebody leans on it.
- **What made the difference was the marker.** It stood on one thing for all four. Now it shows whoever has his hands free what nobody has begun yet. That may be worth trying in other missions.

`crew.ts`, four players. The longest time one of them has nothing to do, in seconds:

| | Before (seeds 1, 2) | Now (seeds 1, 2, 3) |
|---|---|---|
| `down` | 83, 83 | 27, 28, 28 |
| `ward` | 44, 50 | 40, 60, 31 |
| `lean` | 14, 9 | 10, 7, 0 |
| `cloth` | 21, 21 | 25, 14, 6 |
| `lift` | 19, 18 | 22, 33, 25 |
| `saws` | 11, 17 | 7, 11, 12 |
| `drive` | 20, 19 | 17, 51, 19 |

Each of the four does something that counts 31, 35, 32 and 40 % of the time (before: 22, 22, 33, 27). Two different things at once 12 % of the time (before 10).

**What is not good yet:** `ward` on seed 2. One of the four stood in one place for most of a minute, with five things to do around him; the first half minute there is quiet on purpose. In `drive` on seed 2 three of the machines lost their way on foot while the fourth drove. I would not build anything for either before people have played it.

### 3. One voice at a time

All sentences go through `voice.ts`: nobody begins while somebody talks, hints wait for three seconds of silence, and what one cannot do without is said in any case. `words.ts 09 --rule`:

| | Before, 1 / 4 players | Now, 1 / 4 / 4 / 4 |
|---|---|---|
| Cannot be read in time | 1 to 2 | 0 / 0 / 1 / 0 |
| Kept back by the client | 5 | 0 / 1 / 0 / 1 |

The one kept back is the players' own "Hey! They're walking off with our stuff!" (Need 5). Out of order until now, and mended: Lena asked who they were bringing when he was in the back already; "What do you usually put?" came after he had signed; the surgeon asked for "those three" when one was left.

### 4. Walk, jog, sprint

Nothing here needs 7.65 m/s. `tests/missions/top-down-gait.test.ts` plays the whole way down with `gait.on`.

### The curve

Not measured again with `shape.ts` since the critique; the table at the top is what I have. What I found on seed 4 the round before still stands: whoever drops through the gap after the leaning can walk off the open edge on six, and then half of the mission is left out.

## Tested

After merging `cloud/next`, on `c6f39b46`: 99 own tests, all pass; `tsc` clean; row 09 of `c-signals.test.ts` passes; `moments 09` 21 of 21 (splits 7/7/7, slides 7/7/7, hangs and falls 7/7/7); three whole games followed to `drive`, with the scene on the bridge in each. Everything below is from before the merge.

On `1317ad84`. `npm run lab -- 09 --seeds 3 --budget 1200`:

```
09-top-down
player                    finished  by accident  quiet s   KB/s  step ms   broken rules
stranger                  2 of 2                       0      0      0.0   4
moment, plays along       0 of 1                       0      0      0.0   2
moment, looks away        1 of 1                       0      0      0.0
moment, stops             1 of 1                       0      0      0.0
moment, runs back         0 of 1                       0      0      0.0   1
moment, shoots elsewhere  0 of 1                       0      0      0.0   1
control                   1 of 1                       0      8      7.5
moment, goes down         1 of 1                       0      0      0.0
moment, stays behind      0 of 1                       0      0      0.0   1 3
wanderer                  3 of 3                       0     17      8.3
jumper                    3 of 3                       0     13      8.5
sitter                    2 of 2                       0     13      8.7
runner                    2 of 2                       0      9      9.4
vandal                    1 of 1                       0      9      9.0
driver                    1 of 1                       0      9      8.5
backtracker               1 of 1                       0     14      8.2
speedrunner               2 of 2                       0     12      8.3
pacifist                  2 of 2                       0     13      8.1
pair                      2 of 2                       0     16      8.8
trespasser                2 of 2                       0     11      9.1
did not run: runner 2 more than 180 s of computing, stopped at 530 s of play in "ward"
did not run: vandal 2 more than 180 s of computing, stopped at 430 s of play in "lift"
did not run: driver 2 more than 180 s of computing, stopped at 510 s of play in "ward"
did not run: backtracker 2 more than 180 s of computing, stopped at 400 s of play in "lift"
stranger 2: found the way in 6 of 6 acts. roof alone (5:11), knocking alone (0:13), ward alone (0:00), saws alone (4:38), out alone (0:12), look alone (0:15)
stranger 1: found the way in 9 of 10 acts. roof alone (3:35), knocking alone (0:11), door alone (2:58), down NOT alone (2:56), lean alone (0:43), cloth alone (4:42), lift alone (0:00), ward alone (0:0
  1  moment missed       lean                        3 games   "slides" missed by whoever runs back, shoots elsewhere, stays behind. stays behind: "slides" in sight for 45% of the 16.8 s, more than ha
  2  moment missed       lean                        1 games   "splits" missed by whoever plays along. plays along: "splits" in sight for 50% of the 11.4 s, more than half is needed   (143, -7, 61) 0:
  3  moment missed       lean                        1 games   "hangs and falls" missed by whoever stays behind. stays behind: "hangs and falls" in sight for 35% of the 22.0 s, more than half is neede
  4  stranger lost       down                        1 games   81 s without getting nearer, still 18 m to go. Followed light "ways/deskLampfire" 3x, voice "neighbour: I’m on nights. Nobody told me it

31 games, 284 minutes of play in 1226 s (2948 s of computing). No time for 8 more. 4 did not run. Lists: content/missions/<mission>/LAB.md
```

Not everybody got a turn there, and four were stopped because I had other things running beside it. So the nine players who misbehave once more, three seeds each, with nothing beside them:

```
09-top-down
player                    finished  by accident  quiet s   KB/s  step ms   broken rules
sitter                    3 of 3                       0     14      7.1
runner                    3 of 3                       0     17      7.5
control                   1 of 1                       0      8      6.1
vandal                    3 of 3                       0      9      7.9
driver                    3 of 3                       0     17      7.0
backtracker               3 of 3                       0     14      6.8
pair                      3 of 3                       0     27      8.0
speedrunner               3 of 3                       0     12      7.0
pacifist                  3 of 3                       0     13      7.9
trespasser                3 of 3                       0     11      7.7

28 games, 328 minutes of play in 1004 s (3129 s of computing). Lists: content/missions/<mission>/LAB.md
```

- Taken together: every one of the eleven players who misbehave finishes on seeds 1 to 3, and so do the control and both strangers. `lift` costs as much computing as before (1.2 ms a step after 1.0, one game alone).
- The rules that are broken are the big moment (1 to 3, see below) and one stranger who got lost in `down` for a while, who has no marker and follows light and voices. In the round before both strangers were lost in up to four acts.
- `tests/missions/top-down*.test.ts`: 98 tests, all pass. Row 09 of `c-signals.test.ts` passes; rows 01, 02, 03, 04, 12 and 16 fail, and fail the same way on `1d28b614`.
- `npx tsc --noEmit`: clean.
- `moments 09`, seven habits, seed 1: the same figures to the percent on `1d28b614` and on `eebecca0`; four of seven miss a part of the leaning on both. That was the old `lean`: with the new one it is 21 of 21, see above.
- **Not done:** `tests/net/life.ts`, and any picture or sound of the new things. Nobody has seen or heard them.
- `src/client/stage/panic.ts` is not used: none of the three orders has a crowd that flees.

## Pictures, please

For the gameplay pass, three are enough:

- **Film, act `last`, alone, from the door to the van:** once somebody who stands still when the bolt comes, once somebody who walks on. Does one see that it is a boy, that his hand shakes, and who pushes the bow down?
- **Film, act `lift`, two players, from the third stone to three:** the men on both stairs, the grit and the stone, the face on four, the hands in the doors. With the patch for the sounds in it, if possible.
- **Film, act `down`, alone, waiting at the edge of the light:** does the chest with its lamp look like something heavy that two people carry down a stair?

From before:

1. **Film, act `lift`, two players:** pulling the bales while four men come down. Does one understand without a word that they have to go to the shaft, and that the other one had better cover?
2. **Film, from `lift` to `ward`.** The ride on the roof of the car: is it clear that one stands on something that is being loaded? Can one see the two men below, and the basket coming up?
3. **Film, from `last` to `look`.** Do nearly two hundred men who make room look like a crowd, or like pieces being pushed? Does one see who the brother is?
4. Still, act `door`: the crooked frame with the light under it. Does one see that it will not open, and where the bar is one floor up?
5. Stills: the hospital with the crack over the beds; the archive with the three ropes, and the same ropes from outside at the windlass; the aerial lying down and standing.
6. Film, 60 s, nobody shoots, down from ten to one with a stop at each small situation: boots (10), sweeper (9), telephone (9, while the guard does his round), window cleaner (6), copier (4), listener (2), seventh bowl (1). Do they look like men with something to do?
7. Still open from before: the leaning through the player's eyes, from `lean` to `cloth`; and from outside, (175.5, −5.4, 101.7) → (148.3, −5.4, 64.4).
8. Film, act `down`, three friends: the round for him. Do they find window and book by the marker, and is it still the quiet floor?
9. Still, act `ward`: the bed on its end under the crack, once leaning and once held up. Does one see that it holds the ceiling?
10. Film, 30 s, act `drive`, from "Now what does this one want?" to the carts, one player who does nothing: the night guard gets out and puts his hand on the shoulder. Does one see him get out, or does he pop up beside the van? And at the carts: does he look back while somebody says "I think that was thank you."?

## Needs from others

**First, for the gameplay pass: `src/client/audio/detail.ts`, table `'09'`.** The orders want everything heard two seconds before it can hurt. The signals are sent in time, but no table has a sound for them, so today the stone in the shaft, the men on the stairs and the chest are silent. These rows close that. Tried in a copy: `signals.mjs --silent` goes from 28 open to 8 for this mission (those are older), and the sound tests fail in the same four places with and without them. I could not listen to it, the levels are taken from the neighbours.

```diff
diff --git a/src/client/audio/detail.ts b/src/client/audio/detail.ts
index 6ee169a1..44b575cf 100644
--- a/src/client/audio/detail.ts
+++ b/src/client/audio/detail.ts
@@ -178,11 +178,18 @@ export const DETAIL: Record<string, Record<string, Told>> = {
     'door/heard': near('door', ['knock', 8, 0, URGENT], ['knock', 8, 0.35], ['knock', 9, 0.7]), 'bar/taken': near('bar', ['grab.metal', 5]), 'bar/on/#': near('me', ['grab.metal', -4, 0, HERE]), 'door/open': near('door', ['heave.crack.wood', 6], ['break.wood', 5, 0.3], ['rubble.trickle', 2, 0.5]), 'ten/woken': near('ten', ['crowd.break', 3, 0, WARN], ['cloth.snap', 3, 0.1], ['imp.wood', 5, 0.5], ['imp.wood', 5, 0.7]), 'ten/sky': near('ten', ['wind.gust', 2, 0, OPEN], ['crowd.gasp', 2, 0.8, OPEN]),
     'guard/pane': near('pane', ['imp.glass', 0]), 'guard/handle': near('handle', ['gear', 16, 0, URGENT], ['gear', 15, 0.3]), 'guard/book': near('book', ['quill', 4], ['page', 0, 1.1]), 'phone/yours': near('phone', ['foot.concrete', 13]),
     'mast/down': near('mast', ['boulder.pass', 4, 0, WARN], ['heave.hit.metal', 6, 0.5, BIG], ['mast.creak', 5, 0.9], ['spark', 3, 0.8]), 'mast/up': near('mast', ['mast.creak', 5], ['gear', 8, 0.7]), 'mast/slips': near('mast', ['wind.gust', 3, 0, WARN], ['mast.creak', 8, 0.2, WARN]), 'mast/held': near('mast', ['grab.metal', 4], ['pa.click', 4, 0.6]), 'radio/answer': near('radio', ['pa.click', 6]), 'eight/desks/#': near('ahead', ['shelf.fall', 6, 0, OPEN], ['chairs', 5, 0.3]), 'five/stairs': near('below', ['collapse.start', 6, 0, WARN], ['collapse.fall', 5, 0.6, OPEN], ['collapse.settle', 0, 3, OPEN]),
+    // Two with a chest on the stairs one is about to go down. Their steps come long before their lamp.
+    'crate/steps': near('above', ...steps(8, 'foot.concrete', 16, 0.55, 0, URGENT), ['heave.hit.wood', -6, 1.6], ['heave.hit.wood', -6, 3.3]), 'crate/down': near('crate', ['heave.hit.wood', -2, 0, URGENT], ['lantern.shutter', 0, 0.5]), 'crate/hammer': near('crate', ['tell.grumbles', 2], ...steps(6, 'foot.concrete', 14, 0.42, 0.6)), 'crate/found': near('above', ['grab.metal', 0]), 'crate/up': near('crate', ['haul', 0], ...steps(5, 'foot.concrete', 14, 0.55, 0.5)), 'crate/there': near('crate', ['heave.hit.wood', -2]),
+    'crate/wonders': near('crate', ['tell.grumbles', 5, 0, WARN]), 'crate/heard': near('crate', ['strike.shout', 4, 0, WARN], ['blade.draw', 3, 0.3]), 'crate/free': mute('the lamp burns on'), 'crate/lamp/#': near('me', ['lantern.shutter', 0, 0, HERE]),
+    'five/after/#': near('above', ...steps(9, 'foot.concrete', 18, 0.24, 0, URGENT), ['strike.shout', -2, 0.9], ['rubble.trickle', 0, 1.4]),
     // One rides on its roof and sees nothing but a wall. The lift tells it all by ear.
+    // The stone has to be heard for as long as it falls, 2.8 s, louder each time it hits a wall.
+    'lift/pebbles/#': near('above', ['rubble.trickle', 4, 0, WARN], ['heave.hit.stone', -8, 0.6], ['heave.hit.stone', -5, 1.3, URGENT], ['heave.hit.stone', -2, 1.9, WARN], ['boulder.pass', 0, 2.3, WARN]), 'lift/stone': near('@car', ['heave.hit.stone', 7, 0, BIG], ['rubble.trickle', 3, 0.3]), 'lift/face': still(1.2), 'lift/hands': near('ahead', ['heave.creak.metal', 4, 0, WARN], ['heave.creak.metal', 3, 0.9]),
     'lift/load0': near('@car', ['heave.hit.stone', -4], ['rope.strain', 4, 0.2]), 'lift/load1': near('@car', ['heave.hit.stone', -3], ['rope.strain', 5, 0.2]), 'lift/brake': near('brake', ['gear', 11], ['chain', 4, 0.1]), 'lift/go': near('@car', ['sig.lift.gate', 5], ['sig.lift.steps', 5, 1.2, OPEN]), 'lift/stops': near('@car', ['gear', 20, 0, URGENT], ['foot.concrete', 23, 0.7]), 'lift/chest': near('below', ['heave.hit.wood', -4, 0, URGENT], ['lantern.shutter', 3, 0.5]), 'lift/looks': still(1.2),
     'lift/knock': near('below', ['knock', 6, 0, URGENT], ['knock', 6, 0.3, URGENT]), 'lift/jam': near('above', ['sig.lift.jams', 7, 0, WARN], ['spark', 5, 0.1], ['spark', 4, 0.4]), 'lift/hook': near('hook', ['shove', 4], ['heave.creak.metal', 3, 0.2]), 'lift/lamp': near('four', ['lantern.shutter', 6, 0, WARN]), 'lift/free': near('@car', ['heave.crack.metal', 2], ['sig.lift.steps', 5, 0.4, OPEN]), 'lift/heard': near('below', ['strike.shout', 4, 0, WARN], ...steps(4, 'foot.concrete', 16, 0.2, 0.4)), 'lift/cut': near('@car', ['rope.torn', 6, 0, WARN], ['sig.lift.drops', 7, 0.05, BIG]), 'lift/down': near('@car', ['heave.hit.metal', 6, 0.4, OPEN], ['plate.fall', 3, 1]),
     'ward/light': look, 'ward/hit': near('above', ['heave.hit.stone', 6, 0, BIG], ['rubble.trickle', 4, 0.3], ['pocket.bottle', 5, 0.35], ['pocket.bottle', 4, 0.6]), 'ward/lifted': near('ward', ['haul', -2], ['tell.wound', -4, 0.2]), 'ward/bed/#': near('ward', ['cloth.snap', -8], ['tell.wound', -6, 0.3]), 'ward/empty': still(1.2), 'last/up': near('ward', ['haul', -2], ['tell.wound', -5, 0.3]), 'last/home': near('litter', ['cloth.snap', -8], ['tell.wound', -8, 0.5]),
     // Four hundred men lower what they had aimed. It goes along the bridge like rain that stops.
+    'bridge/raised': near('bridge', ...again(6, 0.12, ['crossbow.wind', 3, 0, WARN])), 'bridge/shakes': near('bridge', ...again(8, 0.28, ['shield.clack', -8])), 'bridge/bolt': mute('the bolt itself is heard'), 'bridge/up': near('bridge', ...again(6, 0.07, ['shield.clack', 4, 0, WARN])), 'bridge/pushed': near('bridge', ['cloth.snap', -4], ['tell.grumbles', -2, 0.3]),
     'bridge/lowers': near('bridge', ...again(9, 0.24, ['shield.clack', 2, 0, OPEN], 0.6), ['mass.stir', 0, 0.4, OPEN]), 'pact/broken': near('bridge', ['strike.shout', 5, 0, WARN], ...again(5, 0.1, ['crossbow.wind', 7, 0.3, BIG])), 'drive/off': near('me', ['engine.start', -2, 0, HERE]), 'drive/halt': near('ahead', ['strike.shout', 5, 0, WARN], ['cart.roll', 4, 0.4]), 'drive/stood': still(2), 'drive/looks': near('me', ['foot.gravel', 8, 0, HERE], ['foot.gravel', 8, 0.7, HERE], ['foot.gravel', 8, 1.4, HERE], ['knock', -10, 2.1, HERE]), 'drive/pass': near('ahead', ['strike.shout', 0], ['cart.roll', 5, 0.7], ['heave.creak.wood', 2, 0.5]),
     'drive/throw': near('above', ['treb.release', 6, 0, BIG], ['boulder.pass', 5, 0.5, BIG]), 'drive/kin': still(1.5, ['foot.gravel', 14], ['foot.gravel', 14, 0.5]), 'drive/found': still(-2, ['body.fall', 3], ['imp.glass', -12, 0.5]), 'drive/touched': t(['cloth.snap', -10]), 'drive/through': look, 'drive/lena': t(['car.door', 3], ['engine.start', 0, 0.8]), 'drive/broken': near('ahead', ['strike.shout', 5, 0, WARN], ['shield.clack', 6, 0.2, URGENT], ['horn.guild', 4, 0.8, WARN]), 'drive/home': t(['engine.tick', 3, 0.6], ['car.door', 3, 1.2]),
     'boots/tried': t(['cloth.snap', -7]), 'boots/taken': t(['imp.wood', 0]), 'boots/off': t(['tell.grumbles', 2], ['imp.wood', -4, 0.4]), 'boots/back': t(['imp.wood', 0], ['imp.wood', 0, 0.4]), 'cake/cut': t(['knife.stab', -8], ['spoon', 3, 0.3]), 'six/window': t(['paper.flutter', -3], ['imp.cloth', -4, 0.2]), 'copier/sheet/#': t(['page', 3]), 'copier/hung': t(['page', 2], ['sig.laugh.one', 0, 0.8]),
```

From before:

1. **`src/shared/course.ts`, `overlap()`: half of the cost of `lean`.** Every body is worked out against all 56 blocks of the leaning half, also those ten metres off. Tried in a copy, act `lean`, seed 1: mean 4.0 → 2.6 ms, slowest hundredth 28 → 12 ms, and after 1153 steps the players and soldiers stand exactly where they stood without it.

```diff
@@ -472,7 +472,10 @@ export class Course {
       if (!this.here(i)) continue;
       const { min, max, solids } = this.placed(i, this.now);
       if (x + r < min[0] || x - r > max[0] || z + r < min[2] || z - r > max[2] || y + h < min[1] || y > max[1]) continue;
-      for (const s of solids)
+      for (const s of solids) {
+        // Out of reach of this block, whichever way it is turned.
+        const mx = x - s.c[0], my = (low + high) / 2 - s.c[1], mz = z - s.c[2], far = Math.hypot(s.h[0], s.h[1], s.h[2]) + (high - low) / 2 + r;
+        if (mx * mx + my * my + mz * mz > far * far) continue;
         for (let j = 0; j < n; j++) {
           const Y = (n > 1 ? low + ((high - low) * j) / 2 : low) - s.c[1], X = x - s.c[0], Z = z - s.c[2];
           const o = [0, 1, 2].map((k) => s.r[k * 3] * X + s.r[k * 3 + 1] * Y + s.r[k * 3 + 2] * Z);
@@ -493,6 +496,7 @@ export class Course {
           this.found = i;
           for (let m = 0; m < 3; m++) this.normal[m] = s.r[m] * n0[0] + s.r[m + 3] * n0[1] + s.r[m + 6] * n0[2];
         }
+      }
     }
     return deep;
   }
```

   And `src/sim/army.ts:475`, from my last round, if it is still open: a man who is dazed while `a.jam[i] === 5` is searched a way out in every step. I go round it in `dazed` in `people.ts`.
2. `src/shared/course.ts`, `loose()`: things that have come to rest are tried again in every step for as long as the floor is steep, and all of it is worked out anew when the start of a piece changes. Leaving things alone that have rested for a second would do. (With director-learns.)
3. `src/sim/lure.ts`, `stepTo`: four ways for everybody (`lane & 3`). More than four men led to different places throw each other's way out. (With director-learns.)
4. `tools/lab/person.ts` and `players.ts`: nobody there can pull a `heavy` thing. They stand beside my bales until the house lets them slide. Holding use while `p.use === 'drag'` for something that is no person, and walking to the goal, would do. Every mission with a `heavy` needs it.
5. Player barks ("Hey! They're walking off with our stuff!") begin into a sentence of the mission although `crew.spoke` is set, and the client then keeps them back.
6. `src/sim`: a piece that waits. The half hangs until everybody has seen it, and for that I move `course.state.starts` myself. And a `when` for the end of a `big`; today only `goto` or `lasts` end it.
7. `src/sim`, `Land`: soldiers do not know course pieces. `rubble` in `people.ts` cuts the squares out by hand.
8. The engine takes a table top for a floor and puts people on it. `tables` in `people.ts` puts them beside it.
9. `src/sim`: `weaponsLowered` binds only the four. A truce in which the others stop too is hand work (`truce` in `below.ts`).
10. `src/sim`: a wounded man who is hidden (`mode: 'hide'`) can still be lifted by somebody standing over him. I move him away as well.
11. `src/sim/mission.ts`: `active: false` in the definition of a prop is accepted and does nothing. Only `setProp` in the setup works.
12. `src/client/audio`: `cloth/horn` (I send `host/recall` in its place), `ward/crack`, and `five/askew`, wood that slides over floorboards. In `detail.ts:179` `guard/handle` and `phone/yours` are never sent any more, and may go.
13. `src/client/stage/lines.ts`: a place for the speakers `surgeon` and `caller`, the second at the telephone on nine, as if down a line. Both fall back to the party.
14. Street population walks against glass at (118, −33, 59), (130, −32, 35) and (123, −31, 30).
15. `tools/city/heroes/jc-kellam`: the lobby's curved wall (panels 1709 to 1719) runs out through the outer wall beside the entrance. This mission takes three of them out, others near the tower still have it.
16. Weather: torn cloud with a hard low sun. There is only `overcast`.
17. Residents: a **window cleaner** (overall, harness, cap). `janitor` stands in for him.
18. `src/sim`: soldiers who come down the ramp in front of the tower, around (131.9, −34.0, 86.7), stand up to 0.4 m deep in it. I have not looked for the cause.

## Open

- `lift` with four players: attacked 0.6 % of the time. More men would be the next step, and I did not take it.
- `knocking`: six of eight games alone lose 76 health there at once, and with four each of them does (171 and 331 a minute, the same before). It is one fall: the machine walks off the torn west edge of the roof, around (-10, 1.6) in the tower, and lands on nine. No order names it, so I left it. Whether people take that way I cannot say.
- `ward`, alone: in one game of eight nothing happens for 26 s, one more than the 25 allowed. It was 20 at most before.
- **The whole tower does not lean, half of it does.** The other half has to stand: one jumps to it, and the rest of the mission goes down through it.
- Only in act `down`: if somebody is below eight for good before anybody has reached the boards, the leaning is left out and the boards open. From act `lean` on nobody can leave it out.
- A crew of four can split up over the new parts. The tests play one, two and four to the end, but how two of them share the lamp and the beds has only been seen by machines.
- The first stone's corner is a way down for whoever falls through it, and then the rest of the radio call is left out.
- In the opening a hand should take the cup. No body can do that yet, so it goes over the edge.
- The sloped red sheet above the beam round the roof is still only drawn. One sees it from outside.
