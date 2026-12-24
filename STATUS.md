state: pictures
step: the lead's five points, the ways in and the ten situations are built and tested; what is left needs eyes, and a few hands outside my folders
## Take over
- `content/missions/02-toll-road/` (all of it; new: `camp.ts`, `life.ts`), section 02 of `content/missions/SIGNALS.md`
- `src/client/stage/missions/02.ts`, `toll-kit.ts`, `src/client/stage/film/scenes/toll-road.ts`: they type-check, every model bakes without a hole in its numbers, and the stage tests about 02 pass. **Nobody has seen any of the new things**
- `tests/missions/toll-road.test.ts`

**Your list, point by point**
1. **Time.** It was night because the engine's hour is the sun's and runs 34 minutes behind the clock. Now 17:10 at the truck, 17:18 strip, 17:28 gate, 17:38 ramp, 17:50 motel, 18:00 and dark when the man with the tray comes. Early on only headlights, hazards, flares and fires are warm; the sign and the dining room are neutral. **The pale band is not in it:** it belongs to the sky, two lines, see "Needs from others".
2. **Lamps.** No bedside lamp is left in the mission. Iron lanterns with a candle, oil drums with holes, three road flares behind the crash, hazard lights with lenses on the dead cars, two of them with a dying battery.
3. **Camp.** The flat sheets were the city's own `camp` at the toll. It is switched off for this mission. Instead three ridge tents that sag and are pegged down, two of them lit from inside, and one can walk through them; toll desk, cart, pot over a fire, washing, picket with a trough, lanterns on crooks, luggage beside five of the stopped cars. A truck flattens all of it, and what is flat stays flat, for a late joiner as well. **There are no horses at the picket,** see "Needs from others".
4. **Barricade.** No white board is left. Guard rail on bent posts, cars on their sides, front doors with panels, pallets, backs of road signs, a felled oak with sharpened branches. The gate under the bridge is made of the same.
5. **Ways in.** That was the motel, a yard with one open side: 2 ways by the lab's own count, now 4. Two ladders lead over its roof. The act before it has 6 instead of 4. A test climbs both, up and down.

**Life in the places.** Ten situations, one line each in NOTES.md. Three of soldiers, two of townspeople, two traces, two that help or warn, one strange.

**Faults that were there before, found on the way.** Men strolled along the top of a breastwork instead of climbing over it. Since men glide along walls, all who walked along the rail ended up in one slot beside a tent, one inside the other. A car of the convoy pushed along whoever ran in front of it. And the marker went by the first player in the list: with two, it told the one in the truck to leave the ramp, because the other was still in town, and the truck scraped along the rail for two and a half minutes. It goes by whoever is furthest along now. And whoever climbed the stair on foot was fought back down it, two steps from the big moment, by riders on horseback and the whole wall: now nobody comes across, and a horse shies at the first step.

`tests/missions/strip.test.ts` is the same file in `build` and here, without the three supper tests.
## Tested
On commit 7181b59, which has `build` 8529f1c in it. In the first of the two merges mission 2 in `build` was my commit 0d99844 without a change, so my later state replaced it.

| Command | Result |
|---|---|
| `npm run lab -- 02 --seeds 3 --budget 300` | 31 games, **31 finished**, none by accident, **no rule broken**, at most 28 KB/s. 150 minutes of play. No time for 10 of the 41 |
| the same with `--who pair,trespasser,pacifist,speedrunner,backtracker,driver,vandal` | 22 of 22 finished, no rule broken. Of the 41 only seed 3 of `jumper`, `runner` and `sitter` was not played on this commit |
| `npm run lab -- moments 02 --draw` | all seven saw it. One part missed is allowed: whoever aims elsewhere saw nothing of `falls`, whoever looks away 37% of it |
| `npm run lab -- curve 02` | "nothing to complain about", three commits earlier |
| `tests/missions/toll-road.test.ts` | 58 of 58, run in parts. New: each of the ten situations passed by, used and spoiled; what a receipt, the light and the keys do; the same after a restore; both ladders; the convoy; the marker for two; patrols, riders on the stair, slots in the camp, the quiet of the motel |
| `tests/missions/strip.test.ts`, `every-2.test.ts` for 02 | 13 of 13, 3 of 3 |
| `tests/stage/stage.test.ts` | 42 pass, 4 fail, none of them about 02, see "Needs from others". The rest skip themselves |
| `npx tsc --noEmit` | clean |

`npm run lab -- numbers 02`, players who can be hurt, 12 minutes at most, one commit earlier:

| Crew | Seed | Result | Knocked out | Longest act |
|---|---|---|---|---|
| 1 | 1 | 355 s | 0 | `gate` 166 s |
| 1 | 2 | 210 s | 0 | `out` 88 s |
| 1 | 3 | 699 s | 3 | `out` 538 s |
| 2 | 1 | 270 s | 1 | `out` 117 s |
| 2 | 2 | 515 s | 1 | `out` 399 s |
| 4 | 3 | 281 s | 1 | `out` 117 s |

All six finished. That is one run: the same six on 6820773, before men could glide along walls, gave 4 of 6, with 18 times knocked out instead of 6. No wound of 112 without a tell (13 more not known), nobody of 4 struck while helpless. BAD: the same group again within two, 4 times together.
## Pictures, please
All in rain, at the hour the acts set. x, y, z in world metres.

**One film of 60 s in which nobody shoots,** act `strip`, on foot from (2502, -30.9, -412) west along the road: the drill on the left, the phones, the receipt, then behind the burger place the two with the shield. *Does one see what they are doing before they see you? Is there one too many?*

**Stills**
| What | Camera | Target | Question |
|---|---|---|---|
| 17:10, from the truck | 2716, -25.2, -607 | 2620, -24, -480 | is it an afternoon that is ending, and not a night? |
| the camp | 2590, -23.2, -446 | 2578, -25, -428 | do the tents stand like tents, does the light come through the cloth? |
| the barricade | 2612, -24.2, -462 | 2600, -25, -452 | is it made of things one knows? |
| receipt | 2433.5, -28.4, -387.5 | 2430, -29.2, -382.5 | do the wipers lie on the glass, does the driver sit in the seat and not through it? |
| phones, while one rings | 2440.5, -29, -419 | 2438, -29.8, -423 | is the light enough for three faces? |
| the shield under the jet | 2347, -26.9, -366 | 2351.6, -27.7, -370 | does it read as water? |
| wedding car | 2577.5, -30.4, -425.5 | 2582.4, -31.2, -429 | cake, veil, cans: funny and sad, or only clutter? |
| the one on the roof | 2747, -31, -436 | 2736.4, -27, -448.4 | does one notice the light from the yard? |

Still wanted from last time: a film of `line` and one of `out` by a person who does not know the mission.
## Needs from others
**Sky** (`src/client/render/sky.ts`), for the pale band at the horizon. It exists already: `strip` in line 274 glows under a closed deck where the sun is. Two things keep it out of this mission.
- Line 489 turns it down to a fifth in rain, `(1 - 0.8 * Math.min(1, weather.rain * 2))`, and it only begins at a sun of 7°. At 17:10 the sun stands at 5.2°, so 8% of it is left; at 17:38 it is 20%.
- Line 275 colours it like embers, `vec3(3.4, 1.55, 0.6)`. The brief wants it pale.

Wanted, for this mission only: a uniform `rift`, 0 by default and 1 for `02-toll-road`. Line 489: `lerp(<as now>, 1 - smoothstep(solar[1], 0.12, 0.2), rift)` in place of the last two factors, so that it still ends with the dusk. Line 275: `mix(vec3(3.4, 1.55, 0.6), vec3(1.7, 1.6, 1.35), rift)`. It then lies at 240°, and the truck drives toward 218°: in the windshield, a little to the right, above the wall. I have not run this. The wet road should mirror it by itself, because the mirror is made from the same sky.

**Horses at the picket** (`src/client/stage/index.ts`, `herd.ts`). A horse without a rider can only be drawn through `stageHorse`, and `Herd` is made for mission 15. Wanted: `stageHorse(ctx, 200 + k, { position, yaw, speed: 0, graze: 0.6 })` for three, places `deck(-15.8, 12.6)`, `deck(-14.2, 12.8)`, `deck(-12.9, 12.5)`, facing `NORTH + Math.PI`, while the act is `line` or `strip`.

**Cloth and wood** (`src/client/stage/index.ts`). Everything in `toll-kit.ts` is one flat material with colours per corner. `material()` in `src/client/stage/bowl/kit.ts` has grain, weave and mud. Wanted: use it for models whose name begins with `toll`. That is the largest step still possible for tents and barricade.

**Residents** (`src/client/stage/people.ts`). Three townspeople, drawn now as `office`, `resident` and `janitor`:
- the driver who has paid: about fifty, wet shirt, tie loosened, both hands on the wheel, endless patience
- the watcher on the motel roof: about seventeen, rain jacket too large, blanket, two nights without sleep
- the housekeeper: about sixty, cardigan over an apron, reading glasses on a cord. Nothing impresses her

**Sound** (`src/client/audio/cues.ts`, section 2). These are silent now:
```ts
[/^life\/kettle\/whistles/, ['steam', 2]], [/^life\/(stocking|wash)\/used/, ['steam', 3]], [/^life\/receipt\/used/, ['page', 3]], [/^life\/drill\/used/, ['drum.household', 3, 0, OPEN]],
[/^life\/wedding\/rattle/, ['plate.fall', -6], ['plate.fall', -8, 0.2]], [/^life\/window\/used/, ['car.door', 2], ['alarm.car', 0, 0.2]],
```
What goes on by itself sends no signal, because it is counted from the tick: a phone from 0 to 14 s of `turn('phones', tick / 30)`, wipers, a knock from 4 to 7 s of every 15 of `towels`.

**Lab** (`tools/lab`, `src/lab`)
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
- **Nobody has seen any of it.** Light, colours, models, faces, whether the lanterns do what they should: not judged. The numbers of the light are estimates from what other missions use.
- **Whether it is fun, or funny: not judged.** Machines show that the ten situations run, end and get in nobody's way. Whether anybody smiles at a stocking in the soup needs a person.
- **From the truck at 15 m/s one sees `kettle` and `stocking` for a second or two.** They are for whoever stops or walks.
- The driver sits in a car that was not made to have somebody in it when nobody drives. The driver may stick out of it.
- **`out` can still take nine minutes,** and the same crew needs four minutes on one seed and twelve on the next. I made `out` smaller for somebody alone: two of its groups did not count the players at all. The lab's person turns to everybody they see, twenty metres from the ramp. Whether a real one walks past them, only a real one can show.
- With seed 2 the first of two players sees a fifth of `trestle`: they aim at somebody behind them while it breaks. Whoever aims elsewhere the whole time misses `falls`, and with seed 8 so does whoever goes down. The lab allows one part.
- The way over the motel's roof works, but nothing in the yard says so except the light up there.
- The marker in `line` changes every fifty metres. I do not know whether that looks like help or like nerves.
