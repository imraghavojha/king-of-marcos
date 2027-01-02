# Were tests made easier?

31 December 2026, by a reader who changed neither game nor tests. Compared: `213364adc` (the shipped, known-bad build) with `b212bd61f`, plus `8c5a1fb5b`. 166 older test files were changed, 5 deleted.

**Answer: mostly no, in 37 places yes (13 wrong, 24 weaker).** Most changes follow a new rule of the game, and many ask more than before. Where a limit was raised, the old one is often still kept or missed by a hair. Two things a player would feel are asked by no test I ran: friends who bump into each other, and the shot from the side that follows him.

How it was checked: every removed or changed line read. **Run** means the old limit against tonight's code, or the code broken on purpose to see whether the test turns red. Everything else is **read** only. Nothing here was played.

Not judged: 112 test files changed only between 24 and 28 December. A filter over them found six numbers that became laxer, listed at the end.

## Afterwards, 31 December, on 1813c07a5

The tables below are the finding of the morning. Since then, by the same reader, so somebody else has to check it:

- **New tests, each green today and red with the break named beside it:** `sim/jostle` (friends who meet in a passage, or online in the open, both feel it; going round is a test of its own), `sim/second` (the bow follows: 13 of 15 against 0 of 15 aimed once, 12 of 16 against 3 of 16), `core/saves-hold` (a save takes nothing from the fight). The six save tests are back in their stricter form, green.
- **Old limits back, green:** `lens` 1.9, `crash` exactly 1, `apart` 0.02, `epiphany-door` 0.54, `vaults` 25 cm after 0.2 s and 16 for the whole way.
- **`water-lake` 2.6 m back, green** on 1813c07a5.
- **`toll-road`, all 32 cases, each a test of its own: 31 green, one red** (wreck 2, 3.14: 11.96 m, 12 asked). My sentence of the morning, "does not quite get away", was wrong. More time does not help (11.96 after 40 s too), and yet the truck is not stuck: it is off the wreck after 4 s, 16.5 m from it after 13.5 s, and drives freely in circles, because the wheel of this test is blind. The test measures from the start. No fault of the game found. Proposal: ask for 15 m from the wreck instead, for all 32, decided by somebody else.

The lead's four rows (1813c07a5), read, run, and run again with people 7 cm narrower:

- `cars`: **right.** The true outline of the sedan and 0.25, which is what the engine keeps between man and car; red at 0.09 m with narrower men. The throw has a reason now for 11 m (measured 9.0); the 14.5 m of the fastest car (measured 13.2, once 10) still has none.
- `lanes`: **right.** Asks how deep somebody is in the wall; red with narrower men. A fifth of the time they have turned their shoulders there, and count as 0.2.
- `herd-apart`: **right, with no room left:** 134 asked, 134 measured. The reason is true in kind: with the engine switched off 143 come through today, so it costs nine men.
- `interactions`: **right.** Round distance from the turned table, 0.27 measured, 0.25 asked; red with narrower people.

## Wrong: the old demand has to come back

| Test | Old → new | Commit | What we know | Do |
|---|---|---|---|---|
| `sim/jostle` two friends run into each other | both feel it → "or do not touch"; ends beyond -2.9 → -2.6 | 52e5c4e7f | Run: they pass at 0.68 m and feel nothing. With the push taken out of the code this test, `body` and `net/together` stay green | Lead them so that they must touch, and ask for both pushes. "Goes round" is a test of its own |
| `sim/interactions` freed follower and low furniture | room 0.25 → 0.19 m | cc66c5ca5 | Run: 0.25 is red at tick 42. The comment "so broad is a person for the engine" is untrue: 0.27 (`authority.ts`) | 0.25 back, repair the way |
| `sim/cars` thrown, soldier in a car | 8 → 10.5 m, 10 → 14.5 m; 0.03 → 0.06 m | a3a9a0ccf | Run: 8.4 m; 0.05 m in the car | Limit just above what a real throw gives, with its reason; 0.03 back |
| `sim/lanes` beside a wall | 0.2 → 0.26 m | cc66c5ca5 | Run: 0.238 | 0.2 back, find the cause |
| `sim/herd-apart` through the gate | 135 → 130 of 150 | cc66c5ca5 | Run: 134 | 135 back, or 133 with a reason |
| `motion/critic` turns to his way at the wall | 13 → 15 pictures | 66f8e0c10 | Run: red with 13 | 13 back |
| `characters/critic5` shoulder and wall | 0.12 → 0.13 m | 66f8e0c10 | Run: 0.13 in two of the cases | 0.12 back |
| `army/falls` foot over the ground | 0.12 → 0.13 m | 22d7bf5b2 | Run: one case, a hair over 12 cm | 0.12 back |
| `motion/leaps` free hand over the hips | 0.30 → 0.32 m | 66f8e0c10 | Run: 0.30 is red, but on a body nobody sees (below) | Ask the drawn body |
| `core/lens` rider; `vehicles/crash`; `driving/apart` stands still | 1.9 → 1.95; exactly 1 → over 0.8; 0.02 → 0.03 m | 66f8e0c10, 11e744285, a3a9a0ccf | Run: **all three old ones are green** | Old ones back |
| `missions/epiphany-door` two soldiers | 0.55 → 0.45 m | 34771ecc2 | Run: 0.549 | 0.54 |
| `missions/water-lake` the bus is towed | 3 → 1.2 m | 9fd5dcf50 | Run on 7af4d3aff: 2.83. Not run on the merged build: more than a minute | 2.6 |
| `missions/contact-12` the four who come along | follow a walking player, 0.5 m → stand and wait, 0.6 m | 6abce163c | Run: while they follow they come to 0.46 m, less than two bodies are wide | The walking case back beside the new one |

No reason stood beside any of these, except in `interactions` and, for the standing case, `contact-12`.

## Weaker: something slips through now

| Test | Old → new | Commit | What slips through, and how to ask it |
|---|---|---|---|
| `sim/second` shot from the side | a bot that turned, reset at 6 m → runs straight on; the old kind only "hit less than always" | 6661aa7ba | Run: the archer no longer follows him and it stays green, `bolt-ahead` too. Compare hits with and without `follow()` |
| `missions/quiet-hours` the truck | waits for all four, up to 60 s → must drive off with three friends 40 m away | 119115dac | A rule changed ("The player is free" allows it), I found no word of the owner. Friends beside it are protected: run, `boarding-01` turns red when they are no longer seated. Those left behind are not fetched: the act ends when anyone is on the bridge, the mission at most 26 s later. Ask that they can get there with the spare car |
| twelve save tests and `sim/second` | saved game against one never saved → both are saved, one is loaded | 7d340c200 | Reason written and true: saving makes the engine begin anew, which moves people by micrometres (in `ranks` by centimetres). Run: with a `save()` that stops every blow and every player, 598 of 599 tests in the files that save stay green. The one that turns red, in `drag`, uses `save()` for something else, to compare a player's own machine with the host. Six files still pass in the old form (`ease feed glance nerve pots second`): put it back there |
| `motion/stance leaps loaded-walk upper under` | measure the older gait (`body.drawn = false`) | 5a91866e5 | See the next section |
| `players/vaults` stock and face | whole vault → from 0.2 s on | 5a91866e5 | Run over the whole vault: 17.4 cm at a jog, 20.5 from standing, 26 and more at a run; 25 is asked. A gun in his face (10 cm, as it was at the wall) would pass in the first 0.2 s. Keep 25 afterwards and ask 16 for the whole way |
| `motion/seen` sprint | back 16–18.4° → 11° ± 20 %; elbows against RDR2 → over 45, bare hands | 5a91866e5 | Right to measure the drawn body. But the same ruler used to read about 5° more than the film, and now the film's number is asked of the ruler directly. Lay it on a film of the new body once |
| `driving/today` | the boat's sum taken out | 8c5a1fb5b | Its stopping is asked in `balks`. For its turning and pulling I found no number. Keep a sum driven without braking |
| `missions/breach` the blast | falls and hits → a counter | 32bd02f0f | Run: this test misses a blast that throws nobody, two others in the file catch it. Drop the counter |
| `missions/breach` the tower | comes down where he is → he is walked under it (`approachTower`) | 567d2d9d0 | Run: without that help it never strikes him. Say in the test that standing aside is allowed |
| `missions/fire-12` | all four jump and land → at least two jump, the rest alive | db547fe49 | Run: three jump. Ask for three, and where the fourth is |
| `missions/toll-road` dead cars | two about a wedged car → seven chosen pairs | 73592762c | The message says every car from each side. Run, all 32: 31 get away in 20 s. The one that does not quite, car 2 from the far side, is not among the seven. Take all, or say why not |
| `missions/toll-road` winch, pushers | 600 → 300, 20 → 10 m, five men → three | d4bd4b32c | Read. One helper more must still be felt: ask for a ratio |
| `missions/way-14` | hits count from the chain → 0.5 s later; watchers over 2 → over 1 | 77f5eb691 | The half second hides a shot fired too soon |
| `missions/aside-01` | six tests of stepping aside → speed below 5.5 | 24b5dae9f | The code is gone, rightly. The new one checks a constant. Ask that nobody is run into |
| `missions/roof-edge-16`, `top-down`, `top-down-way` | whoever falls is brought back → is not | 32bd02f0f, b49f766f1 | Allowed by the principles. Nobody asks what becomes of him |
| `missions/home-court` | board in the stand → new scene; five files deleted, three tests moved to a fixture that is not in the game | fcc710ba8 | `scoreboard-catch`, `climb-surface`, `skid-catch` now prove the engine, not mission 6. Name them so |
| `missions/water` | own men killed: none → any number that "fell"; front of the wave not asked in the last 3 m | 52bc8440e, 88df313fc | A number for the first, a reason for the second |
| `missions/water-drift` rope | crossbowmen shoot → are held still | b212bd61f | Leave them alone and count only what rope and water cost him |
| `missions/water-drift` ramming | she coasts → holds the throttle | 4c7ad1079 | One wading man takes the way off a boat of four tonnes. That is worth a test |
| `missions/wagons-11` | car through the wall below 1.5 → 3 m | 1c01d388a | Reason written. Ask that it is out again |
| `sim/boss-gait` | four fights → sixteen if four look bad | e936f0a03 | Same limit, but only bad luck gets a second try. Always sixteen |
| `sim/under` | 40 → 44 steps | cc66c5ca5 | Read. No reason |
| `net/cars` | at most 3 → 4 corrections, new: below 1.3 m | a3a9a0ccf | 1.3 m is a leap one sees. State names 0.54 |
| `missions/still-water` | empties in 6 → 9 s | b5ab50f16 | Read. The reason belongs beside it |

## The older gait: what a player still has

`body.drawn = false` makes a test measure the gait the game shows only until the recordings have loaded. Green or red there says nothing about the picture. Run on the drawn body:

| File | Passes | Verdict |
|---|---|---|
| `loaded-walk` | 0 of 4: a cycle of 0.59–0.64 s, 0.92–1.1 asked | **Move first.** Either he takes over three steps a second at a walk, or the ruler counts wrongly |
| `stance` | 4 of 9 | Move: feet 14–17 cm apart after a sprint, rifle hand, arms on a stair. The comparisons with "walk-11" and "walk-13" can go |
| `leaps` | 3 of 6 | Move: leaps of the head, the barrel past somebody near |
| `upper` | 0 of 5 | Move the gun from the hip: running backwards it points 152° away in the third picture. The shoulders are in `seen` |
| `under` | 1 of 8 | Move: legs that lean like a plank when he stops (88 pictures), feet 14 cm apart after a sprint, the stair. The free arm of the old run can go, both hands are on the gun now |

`seen`, head beside the wall: above 1.59 m → at most 3 cm below his own height. **Still protected**, and a better question, as the drawn man stands exactly 1.59.

## The special cases of the brief

- `tests/contact/severe.json`: no number was raised. 1,373 → 262 in all.
- 8d67a3610 (forge, 14), 7b8cdaf0d (trestle, 2), 4bef07165 (door keys): right, the first two ask more than before.
- 96958fa02: the bot in the office knows the jump. It proves that the mission can be finished, not that a player finds it.
- `army/mounts` driving prediction: right. The horse goes where he looks now, and 50 → 75 steps is the time it needs from a gallop.
- `quiet-hours` first shot: no limit changed, only a message was added (b3bf04288).
- `driving/today` new sums: right. Run: the old game gives exactly these with Node 22.18, and so does tonight's.
- Bus from 60 km/h, 16–23 → 21–27 m: right. The lower end is stricter, and an independent review asked for it.
- `lab/car`, `lab/players` (c47312aaa), `driving/boat-side`: right.
- `water` `tow()`: right for the test. It had hidden that a second press on the way to a door called it off. Run: from behind the pickup and the bus he then never got in. Repaired in 8c5a1fb5b.
- The mare (`water-lake`, 836126a68): right. 25 s was a guess, the new time follows the way.

Run and red as they should be when the code is broken: a person 7 cm narrower (`interactions`), a pickup 52 cm shorter (`apart`, `hull`), a horse that climbs 90 cm (`legs`), sitting down at once (`boards`), no current (`still-water`).

## Right

110 files, for three reasons: they follow a rule of the game that changed (walk to the door, look at the thing, nobody is moved by hand, shorter work, tyres), they ask more than before, or they only got new tests. 26 of all changed files only got lines added.

- `characters/army`: army, mounts
- `characters/motion`: gait
- `characters/mover`: mover
- `characters/players`: boarding
- `combat/bake`: prediction
- `stage`: aside
- `vehicles`: stance
- `tests/characters`: aims, beside
- `tests/client`: curtain, pocket-controls
- `tests/core`: drive-orbit, saves-hold
- `tests/lab`: car, players
- `tests/missions`: approach-16, cell-exit-04, class-door-16, command-departure, command-walls, command, contact-15, cook-03, courier-01, detours-08, dine-in, directions-01, epiphany-clear, epiphany, exit-12, first-day, forge-space-14, gantry-08, getaway-01, gladiator, gym, hand-off-12, home-13, hood-01, idle-voices, jam-11, ladder-16, last-mile, last-volley-16, life-04, life-11, life-12, life-15, lived-01, lobby-15, office-bench, press-16, quiet-floor, rampart-16, reins-11, road-04, rooms-12, screen-14, siege-09, stairs-15, strip, tower-04, water-bed, water-contact, water-life, water-shallows, west
- `tests/net`: car-exact, together
- `tests/sim`: acts, bereft, big, body, bolt-ahead, boss-rider, boss-yards, course, drag, fifth, fourth, groups-engineers, guns, heed, horse-corner, horse, mission-tools, parking, simulation, slab-grid, specialists, stride, toss, trees, truck, wedged
- `tests/sim/driving`: driving, hull, mended, met, people
- `tests/stage`: bus-08, hood-11, horn-15, horns-06, market-10, meet, north-12, wings-08
- `tests/stage/film`: film

## Laxer between 24 and 28 December, found by a filter, not judged

`epiphany` way 2.5 → 1.5 m; `home-court` father heard within 6 → 15 s; `sim/burden` 2 → 1.9; `net/cars` lies 50 → 105 steps; `sim/cars` down 37 → 80 steps; `render/fires` night 5000 → 1200.

## What I would do first

1. Friends who bump into each other, and the shot from the side: tests that turn red when the code is taken out.
2. `loaded-walk` on the drawn body.
3. The old limits back. `lens`, `crash` and `apart` pass with them at once; `epiphany-door` and `water-lake` only need a number near the measured one. The others need a repair in the game first, or a written reason.

## Missions 7, 11 and 15, 1 January 2027

Changed, with the reason in the text of each test:

- `tests/missions/water.test.ts`: two. "One that is half out": he stands before the wedge, since his old place is inside a fire basket that has a body now. "Whoever pulls the pin": the last pin no longer comes out by itself (`9a45bc0a3`), so he pulls it first.
- `tests/missions/water-drift.test.ts`: two. `cut()` looks at the rope before it presses. In "run the boat into them" the soldiers who have fled into the river in front of the boat are taken out first, so the test no longer shows that the boat gets through them.
- `tests/missions/water-lake.test.ts`: the roof case asks the opposite of before. Somebody who is ashore reads nothing on the wall of the shed.
- `tests/missions/herd-15.test.ts`: the bar of the front gate is lifted first. It has had a body since 31 December. No limit changed.

New: "beside the shed the key keeps its meaning" (7), "the three on the kerb sit" (11), `starts-03.test.ts` (3), `src/client/stage/way-light.test.ts`.
