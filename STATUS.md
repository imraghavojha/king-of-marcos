state: working
step: the gameplay pass on `cloud/play-09`. `down` is finished and can be taken. `lift` and `last` are written and in this branch, but not measured yet: please leave them until they are named here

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

On `8cb035d2`. `npm run lab -- 09 --seeds 3 --budget 1500`:

```
09-top-down
player                    finished  by accident  quiet s   KB/s  step ms   broken rules
stranger                  2 of 2                       0      0      0.0   1 2 3 4
moment, plays along       1 of 1                       0      0      0.0
control                   1 of 1                       0     10      6.8
moment, runs back         1 of 1                       0      0      0.0
moment, looks away        1 of 1                       0      0      0.0
moment, stops             1 of 1                       0      0      0.0
moment, shoots elsewhere  1 of 1                       0      0      0.0
moment, goes down         1 of 1                       0      0      0.0
moment, stays behind      1 of 1                       0      0      0.0
wanderer                  3 of 3                       0     12      7.3
jumper                    3 of 3                       0      8      7.4
runner                    3 of 3                       0     12      8.4
sitter                    3 of 3                       0     13      6.9
vandal                    3 of 3                       0     12      8.3
driver                    3 of 3                       0     12      8.5
backtracker               3 of 3                       0     11      7.8
speedrunner               3 of 3                       0     10      7.7
pacifist                  3 of 3                       0     10      8.2
pair                      3 of 3                       0     31     16.4
trespasser                3 of 3                       0     12      8.2
stranger 2: found the way in 8 of 10 acts. roof alone (1:46), knocking alone (0:44), door alone (1:38), cloth NOT alone (3:36), lift NOT alone (3:23), ward alone (2:10), saws alone (0:25), last alone (0:13), out alone (0:12), look alone (0:15)
stranger 1: found the way in 5 of 9 acts. roof alone (0:57), knocking NOT alone (3:17), door NOT alone (3:30), cloth NOT alone (3:38), lift NOT alone (4:29), ward alone (1:14), saws alone (1:44), out alone (0:14), look alone (0:15)

43 games, 406 minutes of play in 1032 s (3197 s of computing).
```

- **The stranger is new in this table and not new in the mission.** It has no marker and only follows light and voices, and rules 1 to 4 are the four acts in which it got lost. I played six of them on the state before this round and six on this one: three of six got lost in both, only on other seeds. By acts it was 4 of 51 before and 7 of 52 now, so I cannot rule out that it has become a little worse. Lost before in `door` (2), `cloth`, `lift`; now in `door` (2), `cloth` (2), `lift` (2), `knocking`. The light it runs after most is the one on the server racks on seven. With the marker nobody gets lost.
- `moments 09`: 21 of 21, seven habits on seeds 1 to 3.
- `tests/missions/top-down*.test.ts`: 76 tests, all pass. Row 09 of `c-signals.test.ts` passes again: five rows were missing in `SIGNALS.md`.
- `npx tsc --noEmit`: nothing in my files; `tools/lab/arrow.ts` and `tests/sim/gait.test.ts` as they stand in build.
- **Not done again this round:** `tests/net/life.ts`, and the step time of one game alone on the machine (the slowest hundredth was 6.8 ms, your aim is 6). In the lab, several games at once, it is 7 to 9, the pair 16, as before.
- Nobody has seen any of it.

## Pictures, please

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

- **The whole tower does not lean, half of it does.** The other half has to stand: one jumps to it, and the rest of the mission goes down through it.
- Only in act `down`: if somebody is below eight for good before anybody has reached the boards, the leaning is left out and the boards open. From act `lean` on nobody can leave it out.
- A crew of four can split up over the new parts. The tests play one, two and four to the end, but how two of them share the lamp and the beds has only been seen by machines.
- The first stone's corner is a way down for whoever falls through it, and then the rest of the radio call is left out.
- In the opening a hand should take the cup. No body can do that yet, so it goes over the edge.
- The sloped red sheet above the beam round the roof is still only drawn. One sees it from outside.
- `reports/gameplay/orders.md` has three orders for this mission (`down`, `lift`, `last`). None of them is begun: I have asked twice whether they are for me. The one for `down` puts two sappers on the stairs of the quiet floor, where his round is; the critique has just made that shorter. Both fit only if they come after it.
