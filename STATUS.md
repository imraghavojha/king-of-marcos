state: handoff
step: read `docs/handoff/toll-road.md`. `strip` and `batteries` are done, `cloud/next` is merged in, and the marker in `motel` is mended

**For tonight's build: 7b955f5c, one commit, "the marker that has changed at the foot of the ramp stays changed".** Files: `content/missions/02-toll-road/index.ts`, `tests/missions/toll-road.test.ts`.
- The red test you saw ran before fff68294 was in `cloud/next`. With it the test is green, but one place was left: on the ramp itself, at height -30.3, every step up or down changed the marker between x 2720 and 2747. Now it has a memory and only goes back once somebody is really up there again.
- A new test stands at that place, at both edges of the ramp and at your 2677 to 2681. It was red before the change and is green now.

## Take over
In this order. Each works by itself, but a picture commit belongs to the act before it. 70da44bb merges `cloud/next` of 18:08 on top: only my own files had conflicts, there my acts stayed; in `SIGNALS.md` your new lines did.

| Commit | What | Files |
|---|---|---|
| a6bd31f6 | My finished state of mission 2, merged into the new walk | all of mission 2 |
| 49e1ec62 | Two faults that only show with the new walk: the light on the roof did not call the patrol away once it had heard the gate, and the marker in `motel` jumped | `index.ts`, `life.ts` |
| **2433de8c** | **Act `strip`** | `trap.ts` (new), `index.ts`, `NOTES.md`, `PLAN.md`, `tests/missions/trap.test.ts` (new) |
| 6931c576 | its picture: two carts, a lantern, the rope from the tailgate | `src/client/stage/missions/02.ts` |
| **e80163b9** | **Act `batteries`** | `tug.ts` (new), `cart.ts`, `index.ts`, `places.ts`, `road.ts`, `NOTES.md`, `PLAN.md`, `tests/missions/tug.test.ts` (new), `toll-road.test.ts` |
| b32d5e33 | its picture: the stolen battery, the cart that turns with whoever pulls. Take it together with e80163b9: that one moves the can of fire, this one draws it there | `src/client/stage/missions/02.ts` |
| 70da44bb | `cloud/next` of 18:08 merged in | only my files had conflicts |
| **7b955f5c** | **the marker in `motel`**, for tonight. Can also be cherry-picked onto `cloud/next` alone: tried, both marker tests are green there | `index.ts`, `toll-road.test.ts` |

No new spoken lines in either act. Paths without a folder are in `content/missions/02-toll-road/`.

### `strip`
**Why nobody touched him:** the car park slept until the first shot, and by then he had driven through it. Whoever woke waited 12 to 25 m from the door for his turn. Nobody wanted the truck.
**Now:** one cart stands across the way in, the second is rolled out behind him, and he hears it at least four seconds before it is shut. Poles at the windows, a hook over the tailgate. Out of it: shove the front one over (about 15 s), back out (the hook drops off in reverse), lift the shafts on foot, or shoot them.

Counter, whole games, 8 alone and 4 with four:

| | Alone before | Alone now | Four before | Four now |
|---|---|---|---|---|
| Seconds | 67 | 92 (79 to 116) | 71 | 86 |
| Enemy near | 93 % | 82 % | 86 % | 81 % |
| Somebody attacks | 5.6 % | 20.9 % | 2.7 % | **3.8 %** |
| Health lost a minute | 28.6 | 33.3 | 7.1 | 11.8 |
| Downs, all games | 0 | 0 | 0 | 0 |
| Longest nothing | 5 s | 15 s | 5 s | 7 s |

*Not reached:* with four, attacks stay under 8 %. The whole act takes 92 s alone and not 40 to 60: the box itself takes up to 34 s, the rest is the door and Harold.

### `batteries`
**Why nobody touched them, three faults:**
1. `scatter` sends everybody away in the first 14 s, also those the wheels had just called. Whoever took the cart at once met nobody at all.
2. Those who did come ran round the whole house and then waited at the edge for their turn.
3. The can of fire stood exactly where the cart has to go. With four players it did more harm than the men.

**Now:** two take hold of the other end of the cart and pull it back. Alone one holds it, a friend or Walt wins it, and whoever of the two is hit lets go. Others come from the side nobody looks at and go for whoever has it. At the cars one takes a battery off the cart and runs: hit him and it drops, let him go and it stands by the fence.

Counter, whole games as they are. The lab's player never holds the shafts (see Needs), so Walt pulls, 40 s late, in every one of them:

| | Alone before | Alone now | Four before | Four now |
|---|---|---|---|---|
| Seconds | 111 | 137 (115 to 247) | 119 | 119 |
| Enemy near | 16 % | 35 % | 55 % | 63 % |
| Somebody attacks | 0.4 % | 4.0 % | 1.9 % | 3.7 % |
| Health lost a minute | 10.3 | 20.7 | 18.7 | 13.8 |
| Downs, all games | 0 | 3 | 3 | 1 |
| Longest nothing | 24 s | 29 s | 12 s | 12 s |

The same with a player of mine who does hold them, counted from the moment the cart moves. This is what people will play:

| | Alone before (8 games) | Alone now (16) | Four before (4) | Four now (4) |
|---|---|---|---|---|
| Seconds | 52 | 65 | 35 | 42 |
| Enemy near | 40 % | **67 %** | 24 % | **69 %** |
| Somebody attacks | 1.7 % | **8.5 %** | 0.5 % | **3.4 %** |
| Health lost a minute | 3.1 | **8.7** | 9.5 | **21.4** |
| Downs, all games | 0 | 0 | 0 | 3, all in one game |
| Longest nothing | 15 s | 17 s | 9 s | 5 s |

*Not reached:* health lost alone stays under 20 a minute, attacks with four under 8 %, and the longest nothing alone is 17 s in one game of 16, not 15. I did not add men for it. Health swings a lot between games, 0 to 38, so eight games are too few to tune by.

### The whole mission, after both
Alone 8 of 8 finished, 10.9 to 13.4 minutes, downs per ten minutes 1.54, 0, 0, 0, 0.75, 0, 0.92, 0. With four players 4 of 4 finished, 11.7 to 14.9 minutes, 0.20, 0, 0.21, 0.67 for each. **Both are below the 1 to 2.5 and 2 to 4.5 of the orders.** I left it: the orders are for these two acts, and the other acts are not mine to make harder in this round.

### The disobedient ones
Scripted players. For `batteries` one game alone and one with three each, before and after.

| | `strip` | `batteries` |
|---|---|---|
| runs past | shut in 4 s after the warning, out about 16 s later | cut down on the road after 7 s, as before |
| stands still | the axle breaks after 34 s and the way is open; goes on standing and dies later | Walt pulls after 40 s, they take the other end; without a shot he dies, as before, but about 20 s sooner |
| goes back | at once: free. Later: the hook is off after 3 s, the other cart over in 7.5 s | the same as standing still |
| shoots at once | open after 4 to 5 s | the pair is hit before it pulls, the others come all the same. My script stands still while it shoots, and loses, as before |

Nobody gets stuck with nothing happening. **But whoever never fires a shot in `batteries` does not get through it alone**, neither before nor now: he is put back to the start of the act each time. With two friends, hauling at once, it takes 39 s without a shot; three who all stand about do not get through either.

## Tested
On the joined state, 7b955f5c: `toll-road.test.ts` 110 of 110, trap 12 of 12, tug 8 of 8, strip 13 of 13, every-2 6 of 6, stage 46 passed, 0 failed, 11 skipped. `tsc` clean, also `gait.test.ts` now.
Twelve whole games on it, with somebody who holds the cart: 8 of 8 alone in 10.0 to 12.2 minutes, 4 of 4 with four in 9.8 to 12.9. From the moment the cart moves, alone and with four: enemy near 68 and 70 %, attacks 9.3 and 6.0 %, health lost 19 and 22 a minute, longest nothing 20 and 6 s. `strip`: near 83 and 76 %, attacks 21.5 and 4.6 %, health 39 and 21. Downs per ten minutes alone 0.87 and 0.94 in two games, else 0; with four 0, 0.22, 0, 0.78 each.

Before the merge, on b32d5e33: `toll-road.test.ts` 109 of 109, `strip.test.ts` 13 of 13, `trap.test.ts` 12 of 12, `tug.test.ts` 8 of 8, `every-2.test.ts` 6 of 6, `stage.test.ts` 46 passed, 0 failed, **11 skipped** (missions that are being made anew). `tsc` clean but for `tests/sim/gait.test.ts`, which is not mine. The 109 ran before the last small change (the battery follows the runner's arm); the five tests about the batteries ran again after it.
In `toll-road.test.ts` I changed two tests of the batteries: they looked for the old group `rush`, which alone does not come any more.
The big moment: `npm run lab -- moments 02` with the new player: **seen by seven of seven in seeds 1 and 3, by six of seven in seed 2** (`runs back` has `falls` in sight for 38 % of its 4.4 s). So it passes. The weakest step in all seeds is `falls`.
Not run: the tests of other missions.

## Pictures, please
Nobody has seen any of it. Two are enough to decide:

| What | Where | Question |
|---|---|---|
| `strip`, five seconds after `trap/shut` | from behind the driver, and once from the side at 12 m | does one understand that the truck is shut in, and that somebody hangs on to it? |
| `batteries`, at `tug/pull` | from the side, 6 m from the cart | does one see two people pull against one, or three people beside a cart? |

Still wanted from before: one film of `fare`, `gate` and `stall` in one piece, by a person who does not know them.

## Tents, from `supple`
`02-tent.patch` on `cloud/supple` no longer fits `src/client/stage/missions/02.ts`: `build` has added an import on the same line since. I have fitted it again and changed nothing else in it: `content/missions/02-toll-road/tent.patch`. **It cannot go in yet**, because `src/client/stage/things/tent.ts` is not in `build`. Tried in a throwaway copy with their `things/` folder: types clean, `things` and `stage` tests 62 pass, 0 fail, 11 skip themselves. Take their folder in, then `git apply content/missions/02-toll-road/tent.patch`, then delete the file. Nobody has seen it drawn.

## Needs from others
**The lab's player never holds a heavy thing** (`tools/lab/players.ts:441`). It taps the key when `p.use` is `pull`, and lets go again. So Walt pulls the cart in every lab game, and the tug-of-war is hardly ever measured. Wanted: hold `use` while `p.dragging` is a string or `p.use === 'pull'`, and walk to the marker.
**Sounds.** Only the calls of the bands are heard so far. Wanted for `trap/crash`, `trap/glass/left` and `/right`, `trap/pole`, `trap/over`, `trap/back`, `trap/lifted`, `trap/axle`, `tug/pull` (a rope, wood, wheels that turn back), `battery/taken`, `battery/dropped`, `battery/fence`.
**`content/missions/SIGNALS.md`:** these are not in section 02 yet, the file is outside what I may change now. What they mean stands in `trap.ts` and `tug.ts`.
**Props are not solid** for people on foot, so one can walk through the carts of the box. And there is no hedge at that place: "back out through the hedge" became the other cart.

*From the rounds before, still open:*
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
- `tests/stage/speakers.test.ts` failed before and after my change in `stage/index.ts` on 627215b4. It still fails on this branch, with the same words for every mission it lists ("player speaks 149 m from the players").

## Open
**What only people can judge:**
- `strip`: whether the box is frightening or only annoying, and whether anybody thinks of driving backwards.
- `batteries`: whether one understands without a word that they pull the other way, and that a friend's hands would win it.
- Whether the thief is noticed at all while somebody has his hands in an engine.
- Whether the first 7 seconds at the cart are still quiet enough after Ines.

*From before:*
- **Nobody has seen any of the new parts.** They type-check, the numbers are sound, and that is all I know. Whether standing still in `fare` is tense or only long needs a person.
- **Harold's lines have no voice,** like all new ones. They are captions until somebody speaks them.
- Whoever knows the mission is quicker: a raised gun ends `fare` at once, the winch opens the gate without a second pull, and a bumper pushes faster than hands.
- If something keeps Walt from driving up to the gate for 40 s, he is put there. I have not seen it happen.
- Whoever does nothing at all in `ines` stays there and is reminded every 45 s.
- On foot the marker in `out` still changes between three places near the ramp.
