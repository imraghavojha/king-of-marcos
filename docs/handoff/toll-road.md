# Handoff: mission 2, "Toll Road"

## 1. Who and what
You own mission 2 of King of Marcos, a browser co-op shooter for one to four players. The job now is the gameplay pass: acts in which the planned danger did not arrive are made dangerous by their logic, one commit each.
- **Yours:** `content/missions/02-toll-road/`, `tests/missions/toll-road*`, `strip.test.ts`, `trap.test.ts`, `tug.test.ts`. `NOTES.md` there says where everything is, `PLAN.md` what the mission is.
- **Of others, only where an act must show something, each time a small commit of its own:** `src/client/stage/missions/02.ts`. "others add to these files too".
- **Not yours:** `src/sim`, `src/shared`, `tools/lab`, `content/missions/SIGNALS.md`, everything else. Wishes go into `STATUS.md`, "Needs from others", with place and reason.
- **Branch:** `cloud/play-02`, and no other. `tools/cloud/README.md` has the rules of the cloud.

## 2. Finished
| Commit | What | Proof |
|---|---|---|
| a6bd31f6, 49e1ec62 | the finished mission on the new walk | is in `cloud/next` |
| 2433de8c, 6931c576 | act `strip`: two carts shut the truck in. Second commit: its picture | alone, 8 games: attacks 5.6 to 20.9 % of the time, health lost 28.6 to 33.3 a minute |
| e80163b9, b32d5e33 | act `batteries`: a tug-of-war for the cart, a thief. Second commit: its picture, belongs to it | alone, from the moment the cart moves: enemy near 40 to 67 %, attacks 1.7 to 8.5 %, health 3.1 to 8.7 |
| 70da44bb | `cloud/next` of 18:08 merged in | no file of others changed |
| 7b955f5c | the marker at the foot of the ramp in `motel` stays changed | the new test was red before it (2720, 2747, 2720 …) and is green |

On the joined state (7b955f5c): `toll-road.test.ts` 110 of 110, trap 12, tug 8, strip 13, every-2 6 of 6, stage 46 passed and 11 skipped (missions being made anew). `tsc` clean.
Twelve whole games on it, with somebody who holds the cart: 8 of 8 alone in 10.0 to 12.2 minutes, 4 of 4 with four in 9.8 to 12.9. From the moment the cart moves, alone and with four: enemy near 68 and 70 %, attacks 9.3 and 6.0 %, health lost 19 and 22 a minute, longest nothing 20 and 6 s. `strip`: near 83 and 76 %, attacks 21.5 and 4.6 %, health 39 and 21. Downs per ten minutes alone 0.87 and 0.94 in two games, else 0; with four 0, 0.22, 0, 0.78 each.

## 3. Half done
Nothing is in the middle. **The next step:** read `STATUS.md`, then wait for what the coordinator says about `strip` and `batteries`, or for the next acts. Only these two acts of mission 2 were ordered.
Do not touch `moment.ts`, add no waves, start no act without an order.

## 4. Orders that still hold
From `git show origin/build:reports/gameplay/orders.md`, and from the coordinator:
1. "For every act: first find out why the planned danger does not arrive. If it is a fault, repair it, measure again, and perhaps you are done."
2. Pressure before numbers: nearer, another side, an aim of their own. More men last.
3. One hears or sees it at least 2 s before it can hurt. Then it grows, turns once, lets go.
4. At least two ways through, in quiet acts one without a shot.
5. Nothing takes control away twice in a row: one at a time on a player, 20 s apart, always with a tell and a way out alone. Nobody appears in view.
6. No new line at the top of the screen. "New spoken lines only if the act cannot be understood without them; list them, they still need a voice."
7. The big moment stays the largest: "change nothing in the big moment itself".

**Bars,** eight games alone, four with four. Dangerous act: enemy near at least 60 % of the time, somebody attacks 8 to 20 %, longest nothing 15 s, health lost alone 20 to 60 a minute. Quiet act: longest nothing 25 s, no health lost for the careful. Whole mission: downs per ten minutes 1 to 2.5 alone, 2 to 4.5 with four, finished as often as before, no standstill. Then the disobedient: runs past, stands still, goes back, shoots at once.
**Big moment:** a step needs 5 s from its first sound to its end, 3.5 s if people look there already or a warning has drawn them. It passes if six of seven see it in two of three seeds (`docs/SETPIECES.md`).
**Engine and director:** "Whoever wants to touch the engine or the director (src/sim: director, acts, population, answers, crew, big, land, navigation; also server, transport, prediction) asks first", in `STATUS.md`: mission, act, what should happen, what happens now. `quiet: 'no waves'` and `send` with a plan often do it.
**Look:** ends in the dark, only headlights and torches are warm, no bedside lamps, "Do not tune colours against green." "Never more waves, longer walks or more doors to open." Brands differ from the real ones by one letter. No pictures are rendered in the cloud: ask for a few.
**Hand over:** a finished act is one commit that can go into build by itself, at the top of `STATUS.md` under "Take over", with files and numbers. No pull requests, no force-push, no `*.glb`, `data/`, `assets/built/`.

## 5. Learnt
- **The lab's player never holds the cart** (it taps the key), so Walt pulls it 40 s late in every plain lab game. Use `HANDS=1 HOLD=1` below, or `batteries` looks emptier than it is.
- **Eight games are too few for health lost:** the same rules gave 4 and 21 a minute. Use 16 before tuning.
- Ruled out as cures: guards who notice sooner (`strip`), lighter and faster men in place of the porter (`batteries`: attacks fell from 8.5 to 2 %).
- `scatter` sends everybody away in the first 14 s of an act, also those just sent. Name the groups to keep.
- A plan (`formBand`) leads in straight lines only. `by()` in `tug.ts` goes round the house.
- Men arrive only where nobody looks. If they must stand there from the start, they belong in the population of `line`.
- Any fire is real. The can in the car park stood in the way of the cart and hurt more than the men. Four players shoot the gas bottles too.
- Two hands on the cart are faster than whoever chases it. So with friends the pair stands there before.

```bash
git fetch origin && git checkout -b play-02 origin/cloud/play-02 && tools/cloud/setup.sh --no-check
tests/missions/toll-road-tests.sh          # the 110, about 3 minutes, in the background
HANDS=1 HOLD=1 tests/missions/toll-road-acts.sh <folder> "1:1 1:2 1:3 1:4 1:5 1:6 1:7 1:8" 5.5 strip batteries hold   # 100 s
tests/missions/toll-road-acts.sh <folder> "1:1 1:2 1:3 1:4 1:5 1:6 1:7 1:8 4:1 4:2 4:3 4:4"      # whole games, 6 to 7 minutes
node --experimental-strip-types --no-warnings tests/missions/toll-road-odd-batteries.ts still 1 1  # still past back shoots pulls
npm run lab -- moments 02 # who sees the big moment, 9 minutes. After seed 3 it waits for a graphics chip for ever: stop it there
```

## 6. Running or waiting
Nothing runs. Waiting for others: `src/client/stage/things/tent.ts` in build, then `tent.patch` goes in; voices for seven lines; sounds and `SIGNALS.md` rows for `trap/*`, `tug/*`, `battery/taken|dropped|fence|home`; the lab's player at the cart. All in `STATUS.md`.

## 7. Not proven
- Nobody has seen either act. Is the box frightening or annoying? Does one understand without words that they pull the other way, and is the thief noticed?
- Not reached: with four players attacks stay under 8 % in both acts; `strip` takes 92 s and not 40 to 60; downs over the whole mission are below the bar.
- Whoever never fires a shot alone in `batteries` does not get through it, as before.
- Proven, but by the lab's players only: the big moment. `npm run lab -- moments 02` with the new player: **seen by seven of seven in seeds 1 and 3, by six of seven in seed 2** (`runs back` has `falls` in sight for 38 % of its 4.4 s). So it passes. The weakest step in all seeds is `falls`.
