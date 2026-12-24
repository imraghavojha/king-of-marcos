state: ready
step: mission 4, second state, is measured (next section). The critic's five changes for mission 2 are done and can go in: whole games without help all finish, 10:49 to 14:23, also with four; tests under Tested. Waiting, and not mine: `tent.ts` in `build`, then `tent.patch` goes in; voices for the new lines
## Mission 4, second state, measured for its author
Commit ad413714 of `cloud/gladiator-try-2`, clean checkout, `tools/cloud/setup.sh --no-check`. Nothing repaired. Raw output unchanged at the top of this branch.

1. `m4b-moments.txt` (18 s, exit 1): **four of seven see it, three miss it, all three only at `thousands`**: plays along 21 %, goes down 17 %, stays behind 9 % (the second player there 87 %). `mast` is seen by everybody now, 67 to 99 % (before 6 to 68 %). `thousands` is worse than on d1fbb8b1 for plays along (59 %), goes down (28 %) and the first of stays behind (77 %), better for looks away (34 to 70 %), stops (37 to 88 %) and the second of stays behind (35 to 87 %).
2. `m4b-trace.txt` (26 s, exit 0): ran for all three, 195 lines, same shares as in 1.
3. `m4b-tests.txt` (96 s, exit 1): **47 of 49 pass, 2 fail, none skipped** (d1fbb8b1: 44 of 48). Fail: `road-04.test.ts:195` "in the dark, down on the ground, they are not found" and `road-04.test.ts:427` "the stage has seven fires…" (expected `limp`, actual `breathless`). `gladiator.test.ts` is all green, and so is the Champion.
4. `m4b-dbg.txt` (10 s, exit 1): 3 tests ran, 1 passes, 2 fail. Passes: "the Champion is with them, and nobody takes anybody". Fail: "in the dark, down on the ground, they are not found" (`road/found` is said at 24 s; the log shows the player as `crouch` all the time) and "the stage has seven fires…" (expected `limp`, actual `breathless`).
5. `m4b-types.txt` (4 s, exit 0): **empty, and that is the good result**: no error. Checked that it read the files, 1206 of the project, 23 of them of mission 4.

## The critic's brief for mission 2
All five are built, in their order, on build dd508b90. Everything can go in by itself. Seen the critic's way: the lab's person, whole games, **no help at all**, second by second.

| | Before (d5107b18; mission, `src/sim` and stage are the same there as in dd508b90) | Now |
|---|---|---|
| Alone, seeds 1 to 4 | 10:39, 11:12, 11:12, 11:33; down 0, 1, 1, 2 times | 11:55, 11:30, 10:49, 11:12; down 0, 1, 0, 0 times |
| Four, seeds 1 and 2 | **neither finished in 15:00**; down 15 and 11 times; one still in `out`, one 384 s in it | **12:36 and 12:27**; down twice each; `out` 126 and 86 s |
| Two, seeds 1 and 2 | not measured | 12:34 and **14:23**, nobody down |
| Marker jumps in `batteries` | alone 99 to 281, four 396 and 437 | 4 to 6 |
| Given lines that reached the screen, all games | 552 of 584 (six games) | 716 of 719 (eight games) |

New length: **10:49 to 14:23**, seven of eight under 12:40. Not shorter than ten minutes, because Walt waits longer now. The 14:23 is one that would rather fight: both cars stand beside them with the marker on them, and they stay in cover below the bank for over a minute. I left it, tuning for one seed would fit the mission to the dice. The same eight games on the state before the last small changes: 10:47 to 12:34.

**1. `out`.** Four players: before, more than 300 s and not through it, or 384 s. Now 78 to 126 s in four games.
- Rosa's car stops beside whoever is on foot, she calls "Get in! You drive!", the marker is her car. She waits half a minute, a whole one while somebody fights there.
- *My way:* from two on foot on Walt stops as well, or two of four stay behind. And at the door the marker already shows where to drive; lying on the car, it held players beside it in earlier rounds.
- Nobody alone and on foot is ridden down. *Further than asked:* in `out` nobody new comes from the streets at all, also with four. The reminder comes once.

**2. Hoods.** Alone three on foot come, no wall and no bow. *Found on the way, the same fault in four more places:* the men at the corner, the clerk's, those at the chain and those who mend the gate also shot bolts for 34 from 27 to 55 m. Alone none of them does now.
- The critic's `takers('innLot')` as written never arrived: the engine lets nobody appear where somebody looks, and whoever pushes the cart looks at the inn all the way. They come from the washers then.

**3. `line`.** Before: 0:09 "That's the whole bridge.", 0:10 volley, 0:11 "Hold on to something.", and never the rule. Now: 0:07 the wall opens, 0:09 "They open up to shoot. That's when we go.", 0:14 through the wall. *Not 0:04:* the truck is not in reach before 0:07, also with `far` 130.

**4. `ines`.** Only the two sentences, at 4.8 and 7.6 s. The marker stays on Walt until he has said it. "Two days, Walt…" waits until she stands before him.

**5. The marker in `batteries`.** On the cars once the cart rolls, back when it has stood for 5 s. In `ines` on her way home it flipped at the edge of the bank, 40 times in 40 steps; now at most 3.

**6. The rest of the critique**
- Walt waits 40 s at the cart and complains twice. He says "Take the doors. You'll want doors." at the start of `gate`, not at the end of `batteries`: `fare` lies between, and nobody can drive there.
- A truck that went through the toll wall boils at its first pull.
- At the chain he waits 15 s before he takes the wheel. The gate no longer wounds whoever hung it on, only those who built it.
- Being seen in the queue costs something: then men from the bridge come after both of you. Unseen, nobody does.
- The closing scene is calm from its first tick.
- *Found on the way:* whoever hung over the edge alone was shot at by five crossbows with both hands full, 15 hits in 37 s in seed 2. Alone the bolts strike the wood beside him now: 0 to 2 hits in the four games, nobody down there. From two on nothing changed there.

**Sentences.** Every pair of ours in the same second is apart. A test plays five acts and fails when one is given while the one before can still be read. Gone: "That's the whole bridge.", "Hold on to something.", three about Ines, four about the receipt and at the gate. "Timber!" comes before the fall, "I liked that truck." four seconds after it, so the picture stands alone.
Counted over all nine acts in the games above: lines more than a second late 5.8 a game before, 1.1 now; replaced before one can read them 2.5 before, 1.6 now. The most frequent of those was the sergeant in `motel` over the friend on the phone; he waits three seconds longer since, and that one change is not counted yet.
Not mine to fix: what the friends on the phone and the soldiers' tricks say comes from the engine, and now and then falls between two of ours.

I found no place where the critic is wrong. Two things I could not follow to the letter: 0:04, and `innLot`.

## Mission 4, measured for the coordinator
Commit d1fbb8b1 of `cloud/gladiator-try`, clean checkout, `tools/cloud/setup.sh --no-check`. Nothing repaired. Raw output at the top of this branch.

**1. `npm run lab -- moments 04 --draw`** (16 s, exit 1, `m4-moments.txt`): **one of seven sees it, six miss it.** The lab wants more than half of a step in view, and lets a player refuse to look once each time.

| Player | | midnight | mast | tips | thousands | tunnel | look back |
|---|---|---|---|---|---|---|---|
| plays along | MISSED | 100 % | **28 %** | 100 % | 59 % | 100 % | 100 % |
| looks away | MISSED | 100 % | **37 %** | 100 % | **34 %** | 100 % | 67 % |
| stops | MISSED | 100 % | **6 %** | 100 % | **37 %** | 100 % | 100 % |
| runs back | MISSED | 100 % | **27 %** | 100 % | 30 %, refused, allowed | 99 % | 81 % |
| shoots elsewhere | saw it | 100 % | 51 % | 100 % | 6 %, refused, allowed | 100 % | 81 % |
| goes down | MISSED | 100 % | **38 %** | 100 % | **28 %** | 100 % | 87 % |
| stays behind, first | MISSED | 100 % | **28 %** | 100 % | 77 % | 100 % | 100 % |
| stays behind, second | | 100 % | 68 % | 100 % | **35 %** | 100 % | 100 % |

`mast` lasts 7.9 s and fails for six of eight pairs of eyes, `thousands` lasts 6.0 s and fails for four (two more refused to look, which the rule allows). The rest is seen by everybody.

**2. `gladiator.test.ts` and `road-04.test.ts`** (82 s, exit 1, `m4-tests.txt`; only the path of the checkout is replaced in it): **44 of 48 pass, 4 fail, none skipped.**

| Fails | Where | Message |
|---|---|---|
| each way of breaking it works, once | `gladiator.test.ts:86` | `'The bowl' !== 'Out'`: expected the goal "Out", it is still "The bowl" |
| riders: in the dark, down on the ground, they are not found | `road-04.test.ts:200` | falsy: `t.said.includes('road/leave') && !t.said.includes('road/found')` |
| riders: the Champion is with them, and nobody takes anybody | `road-04.test.ts:242` | falsy: `t.said.includes('road/sir') && t.lines.includes('Go home, boys.') && t.said.includes('road/leave') && !t.said.includes('road/taken')` |
| life of the save: the stage has seven fires, one who limps, one on a back and three under blankets | `road-04.test.ts:435` | expected `'limp'`, actual `'breathless'` |

**3. `npm run lab -- 04`** (`m4-lab.txt`): 43 of 43 games, none broke off, 4.5 min. Started with `--share 1/1`, because the plain call keeps no json; the games are the same. Seconds in each act, seeds 1 · 2 · 3 (`control` only 1):

| Player | Below | The bowl | The tower | Out | The road | Whole |
|---|---|---|---|---|---|---|
| control | 48 | 372 | 116 | 29 | 250 | 13:35 |
| backtracker | 48 · 185 · 75 | 423 · 429 · 385 | 108 · 108 · 176 | 27 · 38 · 34 | 234 · 236 · 249 | 14:01 · 16:36 · 15:18 |
| driver | 83 · 308 · 69 | 410 · 322 · 574 | 112 · 135 · 69 | 30 · 27 · 27 | 248 · 258 · 236 | 14:44 · 17:30 · 16:15 |
| jumper | 224 · 200 · 409 | 558 · 457 · 349 | 148 · 111 · 160 | 25 · 27 · 26 | 243 · 240 · 245 | 19:57 · 17:15 · 19:49 |
| pacifist | 94 · 84 · 118 | 302 · 294 · 453 | 93 · 157 · 134 | 29 · 29 · 37 | 241 · 233 · 243 | 12:39 · 13:17 · 16:25 |
| pair | 48 · 52 · 72 | 325 · 294 · 346 | 149 · 75 · 112 | 28 · 29 · 23 | 221 · 230 · 237 | 12:51 · 11:21 · 13:10 |
| runner | 83 · 308 · 69 | 410 · 322 · 574 | 112 · 135 · 69 | 30 · 27 · 27 | 248 · 258 · 236 | 14:44 · 17:30 · 16:15 |
| sitter | 201 · 200 · 199 | 296 · 263 · 339 | 84 · 78 · 99 | 30 · 28 · 27 | 247 · 244 · 243 | 14:17 · 13:33 · 15:06 |
| speedrunner | 48 · 52 · 72 | 357 · 466 · 398 | 128 · 117 · 82 | 32 · 39 · 33 | 245 · 255 · 262 | 13:29 · 15:29 · 14:06 |
| trespasser | 77 · 72 · 142 | 354 · 361 · 431 | 174 · 74 · 164 | 29 · 30 · 30 | 237 · 250 · 239 | 14:32 · 13:07 · 16:47 |
| vandal | 83 · 308 · 69 | 410 · 422 · 574 | 112 · 168 · 69 | 30 · 28 · 27 | 248 · 242 · 236 | 14:44 · 19:29 · 16:15 |
| wanderer | 121 · 61 · 124 | 508 · 390 · 339 | 67 · 116 · 70 | 29 · 31 · 26 | 254 · 252 · 241 | 16:19 · 14:10 · 13:20 |
| **least** | 48 | 263 | 67 | 23 | 221 | 11:21 |
| **middle** | 83 | 388 | 112 | 29 | 243 | 14:44 |
| **most** | 409 | 574 | 176 | 39 | 262 | 19:57 |

- **Three quarters of it is two acts:** the bowl and the road. The road takes nearly the same for everybody, the bowl twice as long for some as for others.
- **`runner`, `driver` and `vandal` are one and the same game** with seeds 1 and 3, and `runner` and `driver` with seed 2 as well: whatever sets them apart does not arrive in this mission (my guess: hands tied, nothing to drive). They count as one witness, not as three.
- The two strangers (22:12 and 22:38, both to the end) get no acts from the lab.
- Broken rules outside the moment: `goal out of reach` ("no way on foot to Below, 51 m away", `jumper` seeds 1 and 3), `soldiers stacked` (3 s in the bowl, `jumper` seed 3), `stranger lost` (both, on the road, 81 s without getting nearer, they follow the fires).
- The moment again as in 1: one of seven sees it.

## Take over
Everything is on `cloud/toll-road`, with `build` as of dd508b90 merged. Files:

- `content/missions/02-toll-road/` (all of it), section 02 of `content/missions/SIGNALS.md`
- `src/client/stage/missions/02.ts`, `toll-kit.ts` (new models `tollWalkin`, `tollBuns`)
- `src/client/stage/index.ts`, seven lines, see point 2
- `tests/missions/toll-road.test.ts`, `strip.test.ts`

**1. The failing life test: mended. `pressure.ts` is right.**
In the games that failed the riders did not flee late: there were none. They were missing on 4 of 12 seeds with the new `pressure.ts` and on 4 of 12 with the old one; the change only threw the dice differently for the seed in the test. The cause was mine. Their place, `drive`, is seen from the bridge and from the gate, and nobody appears in plain view. Now they stand at a fixed place, [2744, -32.2, -430], from the start, and flee on 12 of 12.

**2. The changes in your files**
`src/client/stage/index.ts`:
- line 27: `import { material } from './bowl/kit.ts';`
- line 28: `import { rough } from './missions/toll-kit.ts';`
- line 29: `import { stageHorse } from '../characters/army/index.ts';`
- line 30: `import { tied } from '../../../content/missions/02-toll-road/camp.ts';`
- line 43: `let weave: ReturnType<typeof material> | undefined;`
- line 77, in `make`: `if (rough.has(n.model)) object.material = weave ??= material();`
- line 322, after `horses?.update`: `if (f.m.id === '02-toll-road') tied.forEach((h, k) => stageHorse(ctx, 200 + k, f.is('line', 'strip') ? { ...h, speed: 0 } : null));`

`material()` is on 15 models (`rough` in `toll-kit.ts`: tents, barricade, desk, cart, washing, picket), not on every name that begins with `toll`: glass, phones, a hot kettle and wet steel would have got cloth and mud.

`src/client/render/sky.ts`: **not touched.** The uniform exists there since 86eaa4c4, 0 by default, and is fed from `RIFTS` in `grade.ts`. Only this row is missing, and that file is not mine:
```ts
'02': { bearing: 240, width: 70, bright: 3, color: [1.06, 1, 0.84] },
```
The sun stands at 240°, the truck drives toward 218°. I have neither run nor seen it; the numbers are a first guess.

**3. Length and shape**
**Why one game took three times as long as the other** (3:38 and 11:31): by which car somebody came to the gate in, and where they stood there.
- My marker in `gate` lay on the car that can pull. Whoever happened to sit in it was through in 0:51. Whoever came on foot stood beside it and fought until somebody shot them, 5:57, and that fight had no end. The marker lies on the gate since the round before.
- The same fault had a second form that I only found now, on seeds I had not looked at before: in the small car, or on foot, there was no chain at all, because only a pickup or the big car can pull. Now Walt brings his.
- Whoever lost a fight late was put back with 4 to 18 rounds and the next box behind the enemy, and lost it again: 17:37 and 15:17. Now a box lies wherever the game is saved from the gate on.
- At the two ways up to the deck, the ramp and the workmen's stair, one or two people stood among up to twenty men who had followed them. Those from the houses are now called up onto the deck. That is also the quiet before the big moment.
- On the stair somebody with an empty gun stood between two shields above and a squad below, for up to a hundred seconds. That squad goes up with the others now, and on the last landing but one lie the workmen's things: rounds and a bandage.
- The ground between the gate and the ramp belonged to no act, so the engine took whoever walked there for somebody who had left the mission and sent riders after them, up the stair as well. And in `motel` the marker could send two people to and fro under the broken bridge for four minutes; the lab found that one. Both are mended and have a test.

**What is new. No wave, no longer walk.** Each is somebody who wants something, or a plan that goes wrong:
- **`strip`:** the people ask a question before they open ("What's a burger cost?"). Then they are ten, and Harold sits in the walk-in with the buns and wants to be asked. He carries them to the motel.
- **`fare`, new, "Be counted":** two engines have been heard, so the toll comes to them. A clerk, a lantern, guns down, stand in the headlights. He counts heads, looks into the wagons, finds a boot, takes a brick, wants money and writes a receipt. It holds the men at the gate back until the chain rattles. Raise a gun, and he runs and they come.
- **`gate`:** the first pull only tears out the small door, and the chain with it. The second needs the truck longer, or somebody at the winch at the same time.
- **`stall`, new, "Push":** the first car dies in the opening, the second cannot pass. Push by hand, faster together, or with a bumper. After 26 s everybody gets out from under the blankets.

**The army's new gestures:** the clerk and the man with the receipts `write`. The washing I left: he holds a hose, and `sweep` is a broom. Nothing in GESTURES.md fits the drill.

## Tested
**On the critic's state** (build dd508b90 merged):

| What | Result |
|---|---|
| `toll-road.test.ts` | 109 of 109, on the last state |
| `strip.test.ts` | 13 of 13 |
| `every-2.test.ts` | 6 of 6 |
| `tests/stage/*` | 76 pass, 4 fail, 11 skip themselves. The same four fail on untouched dd508b90: `mission 6: father and daughter…`, `one pulls the other along…`, `whoever films…`, `whoever pushes has both hands on the car…` |
| `npm run lab -- moments 02` | all seven see it, every part. Least: `falls`, 54 % for whoever looks away |
| `npm run lab -- 2 --seeds 3` | 43 of 43 games played, all 43 finish, nothing crashed. **Two rules broken, once each, see below.** The plain call without `--share 1/1` plays only 5 of the 43 here before its time is up and still says exit 0 |
| Whole games without help | eight of eight finish, see the critic's brief above |
| `npx tsc --noEmit` | only build's own errors, in `tests/sim/gait.test.ts` |

All tests and the moments ran on the last state. The whole games ran on it but for one line in `motel` that comes three seconds later. The lab ran before that line and before three others were timed anew, nothing else has changed since.

The two rules, neither the same as last time (then "soldiers stacked" and "waiting", both gone):
- **"goal out of reach"**, `jumper`, seed 2, after 3:00 in `line`: he has jumped 504 m away to the south-east, (2810, -29, -871), and there is no way back on foot. Nothing I changed in this round stands there. He finishes the game.
- **"stranger lost"**, `stranger`, seed 1, in `out`: whoever never looks at the marker had wandered off four hundred metres to the west in `fare`. Gate and pushing went on without him, Walt does both, and in `out` nothing in the far west calls him back. In the run before, same seed, he found it himself after 4:38. Left as it is; if you want it, a car horn at the gate that carries that far would be the way.

**Older, before the critic, for comparison.** Everything from here on:

**On 5b5672a6 and before, without that build:**

**`npm run lab -- curve 02`'s player and rules, one player** (its own `play`, run seed by seed).

| | f295c93c, yours | bc86e5b9 | 627215b4, before this round | Now | Measure |
|---|---|---|---|---|---|
| Seeds | 1, 2 | 1 to 4 | 1 to 4 | 1 to 20 | |
| Minutes, seeds 1 and 2 | 3:38, 11:31 | 3:30, 4:50 | 7:13, 8:13 | **10:42, 12:19** | 10 to 14 |
| Minutes, the others | | 5:55, 11:39 | 6:56, 7:13 | 10:13, 10:39, 11:11, 13:02, 10:54, **14:33**, 11:14, 11:25, 10:41, 10:06, 10:36, 12:40, 10:07, 11:54, 11:04, 13:02, 10:26, 11:23 | 10 to 14: 19 of 20 |
| Longest by shortest | 3.2 | 3.3 | 1.2 | 1.4 | |
| Acts | 5 | 5 | 7 | 9 | 5 or more |
| Longest stretch of one kind | 3:25 | 3:04 | 2:25 | none over the limit | 3:00 |
| Longest nothing | | 2 s | 3 s | 12 s | 1:00 |

**Seed 8 takes 14:33.** It goes down in `ines`, `batteries` and `out` and needs 3:20 for `out` on foot. I left it: tuning on for one seed would fit the mission to the dice. Seeds 13 to 20 I had not used while building. They gave 10:07 to 13:02 the first time; after that only one radius changed (26 to 20 m), and the row above is from after it.

**More players:** two 12:54, 11:35, 14:00, 10:15 (seeds 1 to 4), four 13:03, 12:01 (seeds 1, 2). One of the six, four players on seed 2, has a stretch over the limit: 3:09 of the same fight from `strip` on.

Act by act, over the twenty: line 0:19, strip 0:55 to 1:06, ines 0:37 to 3:05, batteries 1:44 to 1:54, fare 1:50 to 2:09, gate 0:44 to 1:39, stall 0:54 to 1:27, out 1:09 to 3:20, motel 0:43 to 1:03. What still varies is `ines` and, for whoever walks, `out`.

**The table below ran on 5b5672a6, not on the merged state.**

| What | Result |
|---|---|
| `toll-road.test.ts` | 98 of 98, run in parts |
| `strip.test.ts` | 13 of 13 |
| `every-2.test.ts`, this mission | 3 of 3 |
| `stage.test.ts` | 46 pass, 0 fail, 11 skip themselves (other missions, objectives that are gone) |
| `npm run lab -- moments 02 --draw` | all seven see the big moment, every part. Least: `falls`, 54 % for whoever looks away |
| `npm run lab -- 02 --seeds 3`, in three groups | 36 of 36 games finish, control included. **Two rules broken, see below** |
| `npm run lab -- numbers 02 --minutes 18` | 3 of 3 alone and 3 of 3 together to the end. The same group again within two: 0 alone, 1 together |
| `npx tsc --noEmit` | one error, not mine, see "`build` itself" |

The two rules:
- **"soldiers stacked"**, seed 3, the same game under `runner`, `vandal` and `driver`: two riders of `chase` in the same charge on one spot, (2557, -31, -577), 1:25 in `line`. See Engine.
- **"waiting"**, `pair`, seed 3, `motel`: the lab's fastest two are at the motel after 4:55, before Walt's cars. They see them come for 18 s, then the closing scene begins; the lab counts both as 30 s with nothing to do. The game finishes.

## Tents, from `supple`
`02-tent.patch` on `cloud/supple` no longer fits `src/client/stage/missions/02.ts`: `build` has added an import on the same line since. I have fitted it again and changed nothing else in it: `content/missions/02-toll-road/tent.patch`. **It cannot go in yet**, because `src/client/stage/things/tent.ts` is not in `build`. Tried in a throwaway copy with their `things/` folder: types clean, `things` and `stage` tests 62 pass, 0 fail, 11 skip themselves. Take their folder in, then `git apply content/missions/02-toll-road/tent.patch`, then delete the file. Nobody has seen it drawn.

## Pictures, please
In rain, at the hour the acts set.

**One film of `fare`, `gate` and `stall` in one piece,** by a person who does not know them. *Does one understand that one may stand still? Does the jam read as a jam, and the dead car as something one can push?*

**Stills**
| What | Camera | Target | Question |
|---|---|---|---|
| the row in the headlights | 2414, -27.2, -398 | 2404, -28.4, -389 | is it a row of people being counted, or a heap? |
| Harold and the walk-in | 2375.4, -26.6, -358.4 | 2370.6, -27.2, -353.8 | is it a fridge door, do the buns sit in his arms? |
| the gate after the first pull | 2536, -29.4, -404 | 2549.6, -29, -411 | does one see that the small door is gone and the big ones hang in each other? |
| `stall` after 30 s | 2552, -29.6, -404 | 2566, -31, -411 | do five people push a car, or do they stand in it? |
| tents and barricade from the wall | 2.6 m left, 60 m up the bridge, eye height | the tents | cloth and wood now, or still one flat colour? |
| the three horses | from the truck in `line` | the picket on the right | do they stand on the road? |

Still wanted from last time: `ines` filmed by a person who does not know it, and Ines at the wheel (2489.5, -24.4, -307.2 to 2489.9, -25.2, -300.5).
## Needs from others
**`grade.ts`:** the row above.

**Voices.** Seven new lines without one, in `lines.ts`:
| Who | Line |
|---|---|
| Rosa, and Walt in his car | "Get in! You drive!" |
| Rosa, and Walt in his car | "Okay. We'll walk from here. You go." |
| Walt | "Take the doors. You'll want doors." |
| Walt | "I'd pull it. But my back. Ask Rosa about my back." |
| Walt | "It's raining on the batteries. I'm only saying." |

**Session `sound`** (`src/client/audio/cues.ts`, section 2). These are silent now:
```ts
[/^life\/kettle\/whistles/, ['steam', 2]], [/^life\/(stocking|wash)\/used/, ['steam', 3]], [/^life\/receipt\/used/, ['page', 3]], [/^life\/drill\/used/, ['drum.household', 3, 0, OPEN]],
[/^life\/wedding\/rattle/, ['plate.fall', -6], ['plate.fall', -8, 0.2]], [/^life\/window\/used/, ['car.door', 2], ['alarm.car', 0, 0.2]],
```
New ones, all in SIGNALS.md: `harold/knocked` (a fist on a steel door), `harold/out` (a heavy latch), `fare/count` (a pencil), `fare/given` (coins), `fare/paid` (a page torn off), `gate/jams` (wood tears, iron catches), `stall/dies` (an engine that coughs and stops), `stall/all` (four car doors), `stall/starts` (it catches). And the knuckle on Ines' window, every 42 s from 0 to 15 (`roundAt(tick / 30) === 'knocks'` in `ines.ts`). What goes on by itself sends no signal, because it is counted from the tick: a phone from 0 to 14 s of `turn('phones', tick / 30)`, wipers, a knock from 4 to 7 s of every 15 of `towels`.

**Session "Residents"** (`src/client/stage/people.ts`), drawn now as `neighbour`, `office`, `resident`, `janitor`:
- the driver who has paid: about fifty, wet shirt, tie loosened, both hands on the wheel, endless patience
- the watcher on the motel roof: about seventeen, rain jacket too large, blanket, two nights without sleep
- the housekeeper: about sixty, cardigan over an apron, reading glasses on a cord. Nothing impresses her

And if there is room, two whom the story now stands on:
- **Ines:** about seventy, small, good coat, handbag she does not let go of. `people` id `ines`, kind `neighbour`; she sits, walks and ducks
- **Harold:** about sixty, paper hat, apron, thirty-one years in this kitchen. Key `harold`, role `janitor`, pose `carry`

**The lab's owner** (`tools/lab`, `src/lab`)
- `KINDS` in `shape.ts:29` still has this mission's old acts. Wanted: `line driving, strip rescue+fight, ines sneaking+rescue, batteries holding+sabotage, fare pretending, gate sabotage, stall rescue, out escaping+driving+climbing, motel -`.
- `curve` counts somebody who stands still because the scene asks for it as stuck: in `fare`, on 2 of 12 seeds, it put the player onto the marker after two minutes. Wanted: do not count while `weaponsLowered`.
- `seeker()` drives into the pedal: with a brick in the hand its key at a car's door means `jam`, and it presses it for ever. Wanted: throw the brick away, or walk round to the other side.
- `seeker()` in `tools/lab/players.ts:349` gets into a car only when the goal is more than 60 m away. If a marker lies on a car, its players stand beside it with "drive" on offer until somebody shoots them. I have taken my marker off the car; other missions may have the same. Wanted: also get in when the goal lies within 3 m of that car.
- `led()` in `src/lab/adapter.ts:182` replaces the mission's marker by the middle of `big.place` after 60 s in the act. Whoever sits in a car then steers straight at it. Before the last merge that held one person-like player at the stair under the bridge for two minutes; the same three games with the marker left alone (`after = 1e9`) all finished. Wanted: only when there is no target, or never for somebody in a vehicle.
- `tools/lab/players.ts`, picking things up: it takes what lies within 3 m of height, so two players stood on the workmen's stair for a minute over a rifle that lay under it. Wanted: give up after some seconds, or count the way there.
- `tools/lab/person.ts:75` takes men on their knees for enemies, because only `flee` and `knockdown` are left out. It aimed at one for two minutes. Wanted: leave out whoever kneels in fear.
- `vandal()` and `joyride()` in `tools/lab/players.ts:215` and `:235` were never called when I last looked, so `vandal` and `driver` play exactly what `runner` plays. After the `wanderer` line in `disobey().play`: `else if (name === 'vandal') { vandal(f, s, i); return f; } else if (name === 'driver') joyride(f, s, i);`. I ran them that way in a private copy; both found real faults here, now fixed.

**Engine** (`src/sim`)
- Men the director or the street life sends stop in one another: `director` at (2726.5, -27.5, -615.5), `strip/street` at (2442.5, -26.7, -292.4), where a patrol halts on two who sit there already. Seen in the first round only.
- Two street patrols walk the same way, one inside the other: `line/street` at (2533, -31, -478) after five minutes in `line`. Worked around for this mission only (`through` in `road.ts`).
- **Two men on one spot.** In the last run: two riders of `chase` in `mountedCharge` at (2557.1, -30.9, -576.9), 1:25 in `line`, `runner`, seed 3; in the run before, two of `hunt` in `brace` at (2480.7, -30.5, -631.6), 5:19. In earlier rounds: two riders of `hunt` (`director.ts:590`), sent after a `wanderer` who had left the mission, gallop on the spot at (2593.3, -31.3, -592.6), 3:52 in `line`, `wanderer`, seed 1. And at (2982.7, -29.6, -502.1), 4:46 in `out`, `vandal`, seed 2: a levy who runs after somebody 200 m away is caught there for 50 s, until a sergeant of the street life is caught on him. Wanted: whoever runs for some seconds without getting anywhere goes round or gives up. I cannot mend it from the mission.
- Riders follow people up a stair 1.4 m wide. Worked around here as well (`shies`). Wanted: no path for `cavalry` over pieces that are stairs.
- Whoever is stunned while falling lands unhurt: `army.ts:578` has no `wound` as line 1255 has. And `heave.ts:309` stuns him anew on every steep slab, so he lies there for ever. Worked around for the trestle (`fell` in `moment.ts`).
- Fear without a way out: a rider with `panic` gallops on the spot, two of them at (2620, -32, -430) and (2637, -25, -421).
- The director repeats itself: `special/horn` is the most frequent group by far, and `numbers` calls that BAD.

- `material()` in `src/client/stage/bowl/kit.ts` is made for a hall: always `sheltered`, so it never gets wet, and it paints mud up to 0.95 m above a model's origin. Wanted: `material(sheltered = true)`, and I call it with `false`.

**`build` itself**
- `npx tsc --noEmit` has errors that are not mine: `tests/sim/gait.test.ts`, lines 54 to 56, "Expected 2 arguments, but got 1".
- `tests/stage/speakers.test.ts` failed before and after my change in `stage/index.ts` on 627215b4. It still fails on this branch, with the same words for every mission it lists ("player speaks 149 m from the players").
## Open
- **Nobody has seen any of the new parts.** They type-check, the numbers are sound, and that is all I know. Whether standing still in `fare` is tense or only long needs a person.
- **Harold's lines have no voice,** like all new ones. They are captions until somebody speaks them.
- Whoever knows the mission is quicker: a raised gun ends `fare` at once, the winch opens the gate without a second pull, and a bumper pushes faster than hands.
- If something keeps Walt from driving up to the gate for 40 s, he is put there. I have not seen it happen.
- Whoever does nothing at all in `ines` stays there and is reminded every 45 s.
- On foot the marker in `out` still changes between three places near the ramp.
