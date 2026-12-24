state: ready
step: length and shape: two new acts between the burger place and the gate, seven acts in all
## Take over
- `content/missions/02-toll-road/` (all of it; new: `ines.ts`, `cart.ts`), section 02 of `content/missions/SIGNALS.md`
- `src/client/stage/missions/02.ts`, `toll-kit.ts` (new models `tollBatteries`, `tollHood`)
- `tests/missions/toll-road.test.ts`

**1. The new parts**
The fight in `strip` was so long because it had no end: whoever was awake there stayed awake until the gate lay in the road. Now somebody blows a horn on the bridge as soon as the people are found, and two things come between.
- **Get Ines out** (`ines`). They count themselves, and one is missing. She sits locked in her car on the other carriageway, behind 21 stopped cars, and two men knock at her window and are polite. Sneak from car to car while the two warm their hands; walk past upright with the receipt from the scale, if somebody took it; lean on a horn at the other end so that everybody goes to look; or shoot. She opens to whoever knocks, her alarm goes off, and everybody is awake. Home on foot beside her, or in her car.
- **Batteries to the cars** (`batteries`). The same place again, changed: the sign is off, both hoods are open, and the toll has the batteries of all cars on a hand cart. One pulls, the others keep a few men off, then two hoods at once. Walt does all of it, slower, if nobody else does.

You named three kinds of play: repairing under cover, sneaking between stopped cars, getting somebody out of one. It is all three, one after the other, because they tell one story: nobody leaves without Ines, and nobody leaves without a battery.
- **`gate`:** no horses any more, fewer men, and the first minute belongs to whoever sits at the wheel.
- **`out`:** when the gate falls, whoever kept it runs. At the foot of the ramp nobody new comes. That is the room before the deck.

**Faults found on the way, all mine**
- Whoever only tapped the shafts of the cart kept Walt waiting for ever. 13 of 33 games of the lab hung there. Mended, with a test.
- In `out` the marker led a car from the town straight into what stands beside the open gate, for four minutes. Now through the gate first, with a test.
- With two players the slab fell before the one who was up first had turned round. Now it groans for 1.4 s and then goes.

**2. The deck** is declared as `Act.big`, in `out` (`index.ts`, `big,`), and the act ends only when it is over. Before it lies the drive up the ramp, after it the motel with `breath: 35`. Its last part, `falls`, is 1.4 s longer.

**3. The ten situations** all stand, one line each in NOTES.md. Nothing changed there.

## Tested
On commit aa4ed277. Nothing but this file has changed since.

**`npm run lab -- curve 02`, one player, played by the lab's person.** Before: commit bc86e5b9, 4 seeds. After: 8 seeds, because I had tuned on the first four.

| | Before | After | Measure |
|---|---|---|---|
| Minutes straight through | 3:30, 4:50, 5:55, 11:39 | 6:52, 7:28, 8:38, 8:48, 9:36, 9:39, 10:37, 12:06 | 10 to 14 |
| Half of them take longer than | about 5:20 | about 9:10 | |
| Acts | 5 | 7 | 5 or more |
| Kinds of play | driving, fight on foot, climbing, sabotage | and sneaking, pretending, rescue, hauling and repairing | 4 or more |
| Longest stretch of one kind | 3:04, in `out` | 3:40, in `gate`, one game of 8; the other seven 2:30 at most | 3:00 |
| Longest nothing | 2 s | 27 s | 1:00 |
| Stood still until the tool helped | on your Mac 22 times in 8 games | 7 times in 8 games: `gate` 4, `out` 3 | |

**It is still shorter than the measure in six games of eight,** by one to three minutes. Halfway through, it was at 11 to 14, but a good part of that was players standing still, and I have mended that. You wrote that the mission is long enough; by this tool it was not. See "Open".

| Command | Result |
|---|---|
| `npm run lab -- 02 --seeds 3 --budget 300`, and again with `--who` for those it had no time for | 28 of 28 and 19 of 19 finished, **no rule broken**. Of the 41 games, seed 3 of `wanderer`, `jumper`, `runner`, `sitter` and `vandal` was not played |
| `npm run lab -- moments 02 --draw` | all seven saw it. Whoever shoots elsewhere saw nothing of `falls`, which the lab allows |
| the same, "stays behind", more seeds | **not clean.** With 8 seeds, three pairs do not get to the deck in four minutes, one misses `trestle` and one `falls`. One of the two does nothing at all in these games |
| `npm run lab -- numbers 02 --minutes 18`, before the last change to the deck | 4 of 6 to the end. Nobody struck while helpless. 2 of 205 wounds without a tell, both by a crossbowman. The same group again within two: 20 times |
| `tests/missions/toll-road.test.ts` | 75 of 75, run in parts. New: every way to Ines and home, the cart with and without help, skipping both acts, restoring in both, what a late joiner sees, the marker at the open gate, the lost gate. For most of the new ones I took the code out and saw the test fail |
| `strip.test.ts`, `every-2.test.ts` for 02 | 13 of 13, 3 of 3 |
| `tests/stage/stage.test.ts` | 53 pass, 4 fail, the same four as before and none about 02 |
| `npx tsc --noEmit` | clean |

## Pictures, please
At the hour the acts set, in rain.

**One film of `ines` by a person who does not know it,** from the counting at the burger place until she is back. *Does one understand without being told that one can wait until the two go to the fire? Is it tense, or only slow?*

**Stills**
| What | Camera | Target | Question |
|---|---|---|---|
| the other queue | 2494.9, -22.6, -360.3 | 2490.6, -25.5, -312.7 | does one see where the lanterns are, and where it is dark? |
| Ines at the wheel | 2489.5, -24.4, -307.2 | 2489.9, -25.2, -300.5 | does she sit in the seat, does the light show her? |
| the two at the fire | 2490.4, -24.2, -320.5 | 2490.2, -25.6, -311.8 | do they warm their hands, or stand in the fire? |
| act `batteries`: the cart and both hoods | 2405.5, -27, -377 | 2409, -28.3, -385.5 | is it a cart of batteries, do the hoods sit on the cars? |

Still wanted from last time: `line` and `out` filmed by a person who does not know the mission, and the stills of the camp, the barricade and the receipt from the state before (commit bc86e5b9 has the list).
## Needs from others
**Sky** (`src/client/render/sky.ts`), for the pale band at the horizon. It exists already: `strip` in line 274 glows under a closed deck where the sun is. Two things keep it out of this mission.
- Line 489 turns it down to a fifth in rain, `(1 - 0.8 * Math.min(1, weather.rain * 2))`, and it only begins at a sun of 7°. At 17:10 the sun stands at 5.2°, so 8% of it is left; at 17:38 it is 20%.
- Line 275 colours it like embers, `vec3(3.4, 1.55, 0.6)`. The brief wants it pale.

Wanted, for this mission only: a uniform `rift`, 0 by default and 1 for `02-toll-road`. Line 489: `lerp(<as now>, 1 - smoothstep(solar[1], 0.12, 0.2), rift)` in place of the last two factors, so that it still ends with the dusk. Line 275: `mix(vec3(3.4, 1.55, 0.6), vec3(1.7, 1.6, 1.35), rift)`. It then lies at 240°, and the truck drives toward 218°: in the windshield, a little to the right, above the wall. I have not run this. The wet road should mirror it by itself, because the mirror is made from the same sky.

**Horses at the picket** (`src/client/stage/index.ts`, `herd.ts`). A horse without a rider can only be drawn through `stageHorse`, and `Herd` is made for mission 15. Wanted: `stageHorse(ctx, 200 + k, { position, yaw, speed: 0, graze: 0.6 })` for three, places `deck(-15.8, 12.6)`, `deck(-14.2, 12.8)`, `deck(-12.9, 12.5)`, facing `NORTH + Math.PI`, while the act is `line` or `strip`.

**Cloth and wood** (`src/client/stage/index.ts`). Everything in `toll-kit.ts` is one flat material with colours per corner. `material()` in `src/client/stage/bowl/kit.ts` has grain, weave and mud. Wanted: use it for models whose name begins with `toll`. That is the largest step still possible for tents and barricade.

**Residents** (`src/client/stage/people.ts`). Four townspeople, drawn now as `neighbour`, `office`, `resident` and `janitor`:
- **Ines, the first to do:** about seventy, small, good coat, handbag she does not let go of, a night in a car behind her. She sits, walks and ducks. She is `people` id `ines`, kind `neighbour`
- the driver who has paid: about fifty, wet shirt, tie loosened, both hands on the wheel, endless patience
- the watcher on the motel roof: about seventeen, rain jacket too large, blanket, two nights without sleep
- the housekeeper: about sixty, cardigan over an apron, reading glasses on a cord. Nothing impresses her

**Sound** (`src/client/audio/cues.ts`, section 2). These are silent now:
```ts
[/^life\/kettle\/whistles/, ['steam', 2]], [/^life\/(stocking|wash)\/used/, ['steam', 3]], [/^life\/receipt\/used/, ['page', 3]], [/^life\/drill\/used/, ['drum.household', 3, 0, OPEN]],
[/^life\/wedding\/rattle/, ['plate.fall', -6], ['plate.fall', -8, 0.2]], [/^life\/window\/used/, ['car.door', 2], ['alarm.car', 0, 0.2]],
```
Everything new borrows a sound that exists: her alarm, the horn that sticks, the engines, the horn on the bridge. Missing is only the knuckle on her window, every 42 s from 0 to 15 (`roundAt(tick / 30) === 'knocks'` in `ines.ts`).

What goes on by itself sends no signal, because it is counted from the tick: a phone from 0 to 14 s of `turn('phones', tick / 30)`, wipers, a knock from 4 to 7 s of every 15 of `towels`.

**Lab** (`tools/lab`, `src/lab`)
- `person()` and `seeker()` in `tools/lab/players.ts:344` get into a car only when the goal is more than 60 m away. When the marker lies on a car, they stand beside it or on its roof with "drive" on offer, up to two minutes. Seen with seed 7 alone and seed 2 of two players; it is part of what `curve` still counts as stuck in `gate`. Wanted: `away > 60 ||` the goal lies within 3 m of that car.
- `led()` in `src/lab/adapter.ts:182` replaces the mission's marker by the middle of `big.place` after 60 s in the act. Whoever sits in a car then steers straight at it. Before the last merge that held one person-like player at the stair under the bridge for two minutes; the same three games with the marker left alone (`after = 1e9`) all finished. Wanted: only when there is no target, or never for somebody in a vehicle.
- `tools/lab/players.ts`, picking things up: it takes what lies within 3 m of height, so two players stood on the workmen's stair for a minute over a rifle that lay under it. Wanted: give up after some seconds, or count the way there.
- `tools/lab/person.ts:75` takes men on their knees for enemies, because only `flee` and `knockdown` are left out. It aimed at one for two minutes. Wanted: leave out whoever kneels in fear.
- `vandal()` and `joyride()` in `tools/lab/players.ts:215` and `:235` are never called, so `vandal` and `driver` play exactly what `runner` plays. After the `wanderer` line in `disobey().play`: `else if (name === 'vandal') { vandal(f, s, i); return f; } else if (name === 'driver') joyride(f, s, i);`. I ran them that way in a private copy; both found real faults here, now fixed.

**Engine** (`src/sim`)
- Mended in `build` meanwhile, thank you: the spearman who stopped a car again and again, and the pose worked out many times in a tick.
- Men the director or the street life sends stop in one another: `director` at (2726.5, -27.5, -615.5), `strip/street` at (2442.5, -26.7, -292.4), where a patrol halts on two who sit there already. Seen in the first round only.
- Two street patrols walk the same way, one inside the other: `line/street` at (2533, -31, -478) after five minutes in `line`. Worked around for this mission only (`through` in `road.ts`).
- Riders follow people up a stair 1.4 m wide. Worked around here as well (`shies`). Wanted: no path for `cavalry` over pieces that are stairs.
- Whoever is stunned while falling lands unhurt: `army.ts:578` has no `wound` as line 1255 has. And `heave.ts:309` stuns him anew on every steep slab, so he lies there for ever. Worked around for the trestle (`fell` in `moment.ts`).
- Fear without a way out: a rider with `panic` gallops on the spot, two of them at (2620, -32, -430) and (2637, -25, -421).
- The director repeats itself: `special/horn` is the most frequent group by far, and `numbers` calls that BAD.

**Others**
- `tests/stage/stage.test.ts`: at least one test needs `assets/built/characters/people/people.json`, which is not in the cloud's packed inputs, also after the new `setup.sh`. "12-quiet-floor starts from any act" finds two things under one name (144, 145). "blackout, toppling, active shot points" fails with "Cannot set properties of undefined (setting 'position')"; I did not look for the cause.
## Open
- **Nobody has seen any of it.** The queue, the cart, the hoods, Ines in her seat, the light between the cars: they type-check and come out with sound numbers, and that is all I know. She may stick out of the car.
- **Whether sneaking to her is tense or only slow** needs a person. The lab's players mostly shoot.
- Whoever does nothing at all in `ines` stays there and is reminded every 45 s. She does not come by herself before somebody has opened, because then there would be nothing to do.
- **One to three minutes are missing for whoever goes straight through.** I did not fill them with men or distance. People look at things, and the lab does not: it passes `strip` in 15 s, where four of the ten situations are. If you want it longer, I would let the plan go wrong once more between the gate and the ramp: one of the two cars breaks down with people in it, and they have to choose between pushing it and moving everybody into the truck. Say so and I build it.
- **`gate` is the weakest act.** 1 to 4 minutes, depending on luck, and the one stretch that is too long lies there.
- `out` takes one to four minutes now instead of up to seven. On foot the marker there still changes between three places near the ramp. I tried a calmer one: two of eight pairs reached the deck with it instead of five, so I took it out again.
- The phone friend may ring in `batteries`. I have left it: there is no sneaking there.
