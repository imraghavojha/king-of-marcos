# Hand-over: missions 13, 14, 15 (24 December, evening; for a cloud session with only the repository)

## 1. Who and what
You own missions 13 Bus Loop, 14 Office Hours, 15 Open Gym: `content/missions/{13-bus-loop,14-office-hours,15-open-gym}`, `src/client/stage/missions/{13,14,14-life,14-way,15}.ts`, their tests, their rows in `content/missions/SIGNALS.md`. You work on a branch from `cloud/next`; the cloud coordinator merges and builds.
Of others, touch only by agreement: `src/client/audio/told.ts` (rows of 13), `src/client/stage/siege/*` (Gladiator part 2; their files hold the pause `HANGS` = 4.8 s of 13's tower as numbers, so tell them if it changes).
Counting and playing through is done by the Sonnet testers: order it with commit, mission, act, seeds and bar.

## 2. Finished
- **15**: every step of the ride seen by 7 of 7 in three seeds. Suites gym, life-15, blanco-15 (94), stairs-15 (11). **New tonight, in `cloud/next` 50c741c8:** a grille beside the last two flights of Blanco Hall (`stairs.ts`, `well-15.test.ts`). Before, about 200 test jumps on each side ended in the open well; now none.
- **14**: every step seen by 6 or 7 of 7 in three seeds. Suites office, way-14, stair-14.
- **13**, in `cloud/next` since fb54fb29 (`13-bus-loop/{index,bridge}.ts`, `west.test.ts`):
  - `falls` is seen by everybody but "runs back" in all three seeds (`results/falls-seed*.txt`). It waits until all stand on the deck and face the tower, at most 26 s; `look back` comes at 4.9 s.
  - `out` opens only when the tower act is over (`enter: 'done'`). Whoever walked south in the rain used to skip the queue and the tower. Lab: 11 of 11 disobedient games finish.
  - `street` passes with two of three seeds ("goes down" misses it in seed 2, 44 %). Suites west, life-13, turn-13, home-13, acts: 95 of 95.
- Whole games by the lab's person (tables act by act: `missions-13-15/results/whole-*.txt`, `j3-four.txt`):

| | finished | minutes | downs per game |
|---|---|---|---|
| 13 alone, before tonight | 8 of 8 | 6.7 to 17 | 2.5 (0, 0, 0, 1, 3, 4, 4, 8) |
| 13 alone, as it is tonight | 3 of 3 | 8.6 to 12 | 0, 1, 1 |
| 13 with four, before | 1 of 2, one stayed in `tower` for 30 min with 86 downs | 17 | 14 and 91, all four together |
| 13 with four, with the repair of `falls` | 3 of 3 | 13 to 20 | 13, 20, 30, all four together |
| 15 alone | 8 of 8 | 8 to 10.5 | 0.6 |
| 15 with four | 2 of 2 | 8 | 0 and 5 |

## 3. Half done, in this order
1. **13 on the new plaza.** Every number of 13 here comes from the old one. The suites west, turn-13 and home-13 play on empty ground and say nothing about it. Order from the testers: whole games of 13, eight alone and two with four, on a machine with the new ground (section 5); look at `rain`, where the plaza is.
2. **Films** of 13 and 15 from tonight's build: the lead orders them and sends the folders. Look at the drive home of 13, the ground left of the road (it was a crumpled grey sheet at 0:39 of the older film), the grille in Blanco, the start of 13.
3. **Strangers** (somebody who never reads the marker; three seeds on the new walk, `results/j3-lost13.txt`, `j3-lost14.txt`, step by step in `l-stray.txt`). Repair by light, people, sound or a path, never by another line at the top.
   - 13 `rain`, lost 3 of 3: twelve lamps `way0` to `way11` of the same brightness inside the student centre. He goes back and forth between them, the fire on floor 2 and the sign at the crossing (`life/sign`). They need an order: each a little brighter than the last, towards the bus.
   - 13 `tower`, lost 3 of 3: he stays at the bus, where the lamps, the people and the driver's voice are, 41 m from the goal. Nothing leads to the garage stair at (-610, 14, -10). The `garage` lamps hang elsewhere.
   - 13 `out`, 1 lost, 1 more needed the marker: found when one starts in the act, not when one comes from the roof.
   - 14 `site`, lost 3 of 3: twelve stair lamps, two for every storey, draw him up and down again. He comes to 5 m (seed 1) or 14 m (seed 2) of 25, turns round and goes back to a lamp below. A lamp he has passed should no longer draw him: light only what lies above, or let somebody go up ahead.
   - 14 `store`, 1 of 3: the fires in the workshop (`burnt`, `fire`) hold him. `forge` and `gun` are found by all three now.
4. **Quiet stretches** over the bar of 15 s: 15 `officers`, 29 to 104 s with nobody within 25 m, mostly on the way from the field to the hall and on the stair. 13 `out`, 20 to 28 s. No more men in `officers` (order): move those who are there.
5. **Downs.** 15 is far too easy: with four 0.36 in ten minutes each, goal 2 to 4.5. For 13 with four two tools disagree: the coordinator's `zz-acts.ts` says 0.31, `zz-whole.ts` here gives about 2.5 to 3.8. Find out why before you change anything.
6. Over the house's own rails on Blanco's landings (23.7, 26.5, 29.4, 32.3 m) one can still climb into the well. The men throw casks over them, so a grille does not fit. The test prints how many. The lab's vandal 2 never got up; whether he does now nobody has looked.
Do not: touch the bus's handling, add men to `officers`, put markers behind the wall in the last steps of 13 (people jump after them), let `look back` begin earlier than 4.9 s after `falls` (it lands at 4.6, and Dhruv would talk over the crash).

## 4. Orders of the lead that still hold
- "A moment that a player can take away from himself is a fault of the moment." 13 `street`: "let the moment wait for them or come to them, with no clock."
- Lost strangers: "repair by what one sees (light, people, sound, a path), not by another line at the top."
- "Measure in the cloud"; "the new walk is the only one that counts."
- Gameplay (`reports/gameplay/orders.md`, `acts.md`): enemy near at least 60 % in dangerous acts, attacks 8 to 20 %, longest stretch with nothing 15 s, health lost alone 20 to 60 a minute, downs 1 to 2.5 alone and 2 to 4.5 with four, finished as often as before, the disobedient too. New spoken lines only if needed, and listed. The field must not outdo the big moment.
- Nothing new of any size: finish and polish what is planned. Every report ends with what is not proven.
- The repository will be public: no photos of people, personal details, mail addresses, keys or home paths in tracked files.
- Open with the lead: in 15 one can go from the gym straight up to Holland and miss `ready` to `duel` (5 of 25 lab games). It is in the plan. Shall it stay?

## 5. Learnt
- **The bar for a big moment:** a step passes in a seed if everybody but "runs back" saw it for more than half of its time, and over all if it passes in two of three seeds.
- **Scripts** lie in `missions-13-15/tools` beside this file (the `.sh` files one level up only work on the Mac). Copy them to `tools/` first, they import from there. `N="node --experimental-strip-types --no-warnings"`:
  - all seven kinds of player, one seed: `$N tools/zz-seeds.ts 13-bus-loop tower 1` (one kind only: add its name; 14: `14-office-hours site`, 15: `15-open-gym ride`), 5 to 10 minutes
  - where one stands and looks in each step: `$N tools/zz-see.ts 'looks away' 13-bus-loop tower 1`
  - a whole game, act by act: `$N tools/zz-whole.ts 13-bus-loop 4 1` (players, seed); `LOG=tower` in front: every ten seconds of that act
  - a stranger in one act: `$N tools/zz-stray.ts 13-bus-loop rain 1 220`; `officers` and `field` of 15 with falls: `$N tools/zz-acts15.ts officers 1 1`
  - several at once, with the checksum of the ground: `bash tools/zz-bundle.sh '<command>' '<command>'`
  - a test: `$N --test tests/missions/west.test.ts`. Strangers through the lab: `npm run -s lab -- 14 --who stranger --seeds 3 --budget 1500` (without `--budget` it stops before the first game)
- **Ground:** the new plaza of 13 is there if `assets/built/city/buildings/index.json` has the checksum 6c0f61d8 and `heroes/west-elliott-b.mesh` 4c9429b5. c0e87c54 is the old one.
- The test player: a marker he cannot reach makes him bump, jump and turn away; one within 1.1 m holds him for five seconds; awake soldiers in sight turn him round; two players on one marker push each other.
- 13: `keep` holds by moving `starts` and `thens` together, or the barrels jump. `falls` starts at HANGS + 0.4, and told.ts counts from there. places.ts imports `edge` from bridge.ts, never the other way.
- A jump at a rail becomes a climb over it if the top is less than 1.94 m above one's feet and there is room for a man above it (`movement.ts`). Where another flight lies overhead there is no room.
- `c-signals` fails for eight other missions, not for these.

## 6. Running or waiting
Nothing of these missions runs any more. Nothing lies uncommitted: all code of 13 to 15 is in `cloud/next` fb54fb29.
Gladiator films 13's tower when their new fire is good. The lead orders the films of 13 and 15 from the test lab and sends the folders. Residents offer a panicking crowd for 13 (`src/client/stage/panic.ts`), optional.

## 7. Not proven
- No picture yet of: the grille, 15's passes and stairs, 13's hanging tower with its sound, the start of 13 on the new plaza.
- 13 on the new plaza: no whole game yet.
- Whether four players still get stuck in `tower` now and then: one of two games did before the repair of `falls`, none of three after it, and the cause was not looked for.
- Whether anybody still falls down Blanco's stairwell in a full lab run. Six games of `officers` had no falls.
- Signals `pass/*` and the new `hall/*` have no sounds. Unvoiced lines: 13 driver3, counts (4, 5, 9, 13, 14), fire, go, pedal, wood, door, ticket; 14 `stair`.
- 15 `field` stays under 60 % "near" by design: the line forms 100 m away. The ditch of the order was not built.
