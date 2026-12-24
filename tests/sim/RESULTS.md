# Encounter and counter trials

These are results of the old missions, kept for their numbers. The scripts campaign, rhythm, replay, theatre, first-minute, old-main and river-balance went with those missions. Today `npm run lab` plays every mission, and `tests/sim/tick-cost.ts` measures the cost of a tick.

Run `node --experimental-strip-types tests/sim/variety.ts 24` from the repository root. These scripted probes measure how much a chosen response helps. Human players may discover different tactics.

In 24 tours the director produced 275 encounters. The bot saw an average of 9.63 of the ten combinations by the end of a tour. No combination repeated within the previous three. Each tour stopped at 12 encounters or three simulated minutes. The observer's health and ammunition were refreshed for the tour.

Each row below used 24 seven-second trials with no response and another 24 with a scripted response. Both used normal health and the same seeds. Damage includes any supporting units. The counter column counts successful actions, so one trial can contribute several.

| Specialist | Mean HP lost ignoring | Mean HP lost responding | Observations from the response scripts |
|---|---:|---:|---|
| Pavise | 68 | 29.33 | 8 shield kicks. Across pavises and porters, 16 flanking hits and 16 shield blasts |
| Hookman | 29.33 | 0 | 32 avoided pulls and 8 interruptions |
| Netter | 0 | 0 | 8 evasions, 8 blade cuts, 8 friendly rescues and 8 shot escapes. Restraint fell from 2.71 to 0.24 seconds |
| Falconer | 82.08 | 68 | 8 bird hits, 8 lure hits and 24 handler kills. The unopposed mark lasted 5.69 seconds. Loud gunfire can alert the crossbowman even without a mark |
| Siphoneer | 100 | 0 | 16 tank hits. Ignoring the spray was lethal in every stationary trial |
| Climber | 76 | 0 | 48 interrupted climbs across 24 fixtures |
| Hornblower | 12 | 0 | 24 stopped calls, preventing 24 reinforcement groups |
| Censer | 42 | 23.58 | 8 smoke dispersals and 16 interrupted casts |
| Duelist | 93.79 | 33.25 | 16 accepted duels won with a blade, 8 deliberately broken challenges |
| Lantern | 20 | 3.33 | 8 mirror hits and 8 turned-away flashes |
| Porter | 95 | 0 | 8 interrupted throws. 19 of 24 stationary players went down |
| Surgeon | 48 | 38 | 24 interrupted rescues |
| Looter | 19.17 | 13 | 24 stolen guns recovered by hitting the carrier |

The highest remaining damage after a counter came from the falconer and his crossbowman. The looter did the least direct damage among the armed attackers. Its important consequence is the inaccessible weapon slot until the gun is recovered. No response script went down in the seven-second samples. Longer co-op play and actual level sightlines still need human playtesting.

## Third pass

With the 2,511-panel Alkek tile, four moving players and 96 soldiers, the 360-tick probe measured 25.53 ms to prepare the game from decoded tiles and 1.89 ms for its first tick. The other ticks measured 1.21 ms median, 3.78 ms p95 and 7.02 ms maximum. All 52 sampled ascents and descents succeeded across Alkek, J.C. Kellam, LBJ, its garage, Strahan and the stadium. These checks sample selected flights within each building. Arba Building 2 was not yet available for the third pass.

The final 3,000-soldier mixed run measured 0.85 ms median, 2.53 ms p95 and 6.14 ms maximum. The separate terrain stress run measured 1.55 ms median, 10.85 ms p95 and 17.88 ms maximum with 14 of 500 ticks over 12 ms. No soldier in the 800-actor wall sweep was left behind. Timings vary on the shared machine.

A 20-seed weapon sweep used a pistol only to ignite propane. Careful solo players averaged 9.6 kills against the levy mix but never cleared all 12 using just the three tanks. With the knife they averaged 8.75 kills and cleared 40% of those trials. Closing on armored groups with only a blade still cost every careful player a down.

The browser probe used mission 1 with the renderer, terrain, buildings and debug bodies. The Low median was 3.98 ms main and 5.88 ms GPU. The High median was 5.67 ms main and 9.62 ms GPU. The Low GPU figure exceeded its 5 ms budget. These results exclude finished character and combat modules.

## Fourth pass · compiled finale

The input-only campaign pilot ran seed 1 against the compiled terrain, buildings and three timber walls. The novice group finished 14 in 8:35 and 15 in 9:56. It had two downs in each and no resets. The last regular runs on the updated build finished in 9:55 and 10:17. The tests end when the objective graph succeeds. Some players can still be on a lower floor when a teammate completes the roof crossing.

| Regular four-player run | Peak roster | Peak fully active | Seconds per input decision | Standing still | Longest combat gap | Rear hits with no matched cue / all hits |
|---|---:|---:|---:|---:|---:|---:|
| Office Hours | 1,781 | 27 | 11.44 | 2.3% | 202.1 s | 0 / 14 |
| First Day of Class | 2,133 | 26 | 7.96 | 18.9% | 201.8 s | 0 / 14 |

The two novice runs averaged 10.89 and 8.16 seconds between decisions. One of 25 damage events hit from behind with no matching cue. No observed player exhausted all firearms. No six-second obstruction samples were recorded in either finale run at either skill.

A decision is a weapon change or a rising edge on fire, aim, jump, use, reload, melee, throw or dive, debounced per player for 24 ticks. The interval divides player-seconds by those actions. At one-second samples a living player who moved at most 20 cm counts as standing still. Dry measures the equipped weapon and empty checks all firearms. A cue is a ranged warning or a wind-up in the player's forward half-plane within 1.5 m of the eventual damage source in the previous three seconds. These are measurable proxies for choices and advance notice. They do not prove that someone noticed the warning.

The minute flags in rhythm.ts use 1 for threat, 2 for an input choice, 4 for a kill or new objective and 8 for a staged signal. Five of nine full regular Office Hours minutes and five of ten full First Day minutes recorded all four flags. The white sheet, truce and class sections intentionally keep their authored pacing. No filler spawns were added. The separate minute.ts lot probe recorded 20 wind-ups, 27 target, reload or weapon changes, 29 kills, seven distinct encounters and one hit from the front. It spent 32.7 seconds stationary and 4.6 seconds with its equipped firearm dry.

### Timing

The separate replay process timed every input submission and tick after initial level creation. The two final regular recordings took 17,847 and 18,510 ticks. Office Hours measured 0.048 ms median, 0.124 ms p95 and 5.526 ms maximum. First Day measured 0.087 ms median, 0.228 ms p95 and 6.404 ms maximum. The original pilot runs peaked at 5.228 and 6.794 ms, respectively. Neither exceeded 15 ms in that measurement. These roster sizes include the scripted spectators. Long spikes did occur in other shared-machine measurements, including a 117 ms pause in a replay in the pilot process. The 15 ms bound is not guaranteed under load.

### Repeat

Run from the repository root. The optional RECORD flag saves a local binary input trace under tests/sim for the separate timing replay. Recreate traces on the same build as the replay. The recordings are ignored by git.

```sh
RECORD=1 tools/heavy.sh node --experimental-strip-types tests/sim/rhythm.ts 14,15 4 1 1
tools/heavy.sh node --experimental-strip-types tests/sim/replay.ts 14,15 4 1
tools/heavy.sh node --experimental-strip-types tests/sim/rhythm.ts 14,15 4 0 1
tools/heavy.sh node --experimental-strip-types tests/sim/rhythm.ts 11,12,13,14,15 1 1 1
node --experimental-strip-types tests/sim/old-main.ts
node --experimental-strip-types tests/sim/minute.ts
```

The compiled stair retest included the newly available Arba Building 2. Soldiers completed 64 of 64 sampled traversals across seven venues, including both directions on all six paired runs at Arba. Its 48-soldier four-player sample measured a 2.46 ms p95 and 9.43 ms maximum. Alkek's 96-soldier sample measured a 3.38 ms p95 and 9.32 ms maximum. This is a selection of routes, not an exhaustive reachability proof.

## Fifth pass

These solo campaign samples use the mission pilots with the compiled city. Downs are per run and include retries. Opening and middle results use the pilots' rounded means. The final act harness reports total downs, divided here by the number of trials. The level assets and pilot routes were changing during these checks, so compare repeated runs on the same build.

| Mission | Regular clears | Regular downs | Novice clears | Novice downs |
|---|---:|---:|---:|---:|
| 3 · Dine In | 4/4 | 0.8 | 4/4 | 1.0 |
| 4 · New Year | 4/4 | 0.5 | 4/4 | 0.5 |
| 5 · Still Water | 4/4 | 0 | 4/4 | 0 |
| 6 · Home Court | 3/3 | 0.7 | 3/3 | 1.7 |
| 7 · High Water | 4/4 | 0 | 3/4 | 4.3 |
| 8 · Command Performance | 6/6 | 1.2 | 6/6 | 1.7 |
| 9 · Top Down | 3/3 | 1.3 | 3/3 | 1.7 |
| 10 · Epiphany | 3/3 | 0.3 | 3/3 | 1.7 |
| 11 · Last Mile | 2/2 | 0.5 | 1/1 | 1 |
| 12 · Quiet Floor | 1/1 | 0 | 1/1 | 0 |
| 13 · Bus Loop | 1/1 | 0 | 1/1 | 1 |
| 14 · Office Hours | 2/2 | 1.5 | 1/1 | 1 |
| 15 · First Day | 0/2 | 2 before stall | — | — |

The theatre baseline was zero downs in two regular runs. The six regular runs with the new reserve groups averaged 429 seconds, 122 shots, no restores and no six-second stalls. Six novice runs averaged 432 seconds, 131 shots and 0.2 restores. The same damage profiles and attack wind-ups apply throughout. The quieter missions still permit a clean run. High Water has the widest gap between skill levels. A novice stopped at the west bank after repeated downs, then exhausted the retry budget at the bracing party in a separate run with a longer per-objective timeout.

The two skilled four-player Quad runs previously reported one captain stuck. The repeated pair cleared with zero jams, zero restores and zero downs. The regular tower and Square runs reported no six-second jams. A novice tower run still reported a climber near (144, 5, 57).

First Day stopped at **Take the attic stair** near (-27.09, 4.97, -2.20), even with additional groups disabled. In the sampled Old Main tile the marker (-30.44, 4.97, -3.57) has no floor at that height. A temporary test using (-21.4, 4.97, -2.25) at the actual stair foot reached **Climb to the ridge**, then stopped at (-8.04, 17.02, -10.57). The authored level and bot routes have not been changed here.

The 800-active, 3,000-total four-player synthetic benchmark measured 1.06 ms mean, 0.84 ms median, 2.27 ms p95, 2.81 ms p99 and 4.02 ms maximum over 660 sampled ticks. An earlier run on the shared machine had a 52.54 ms maximum with a 3.33 ms p95. These runs do not establish a hard upper bound. The three groups of small weapon trials ran at 5,534 to 7,425 simulated seconds per wall second.

```sh
node --experimental-strip-types --test tests/sim/fifth.test.ts
TEAM=1 SKILL=1 tools/heavy.sh node --experimental-strip-types tests/missions/opening-runs.ts 4 3 city trace
tools/heavy.sh node --experimental-strip-types tests/missions/b-runs.ts 8 6 1 1 trace
tools/heavy.sh node --experimental-strip-types tests/missions/c-runs.ts 2 14 trace 4 2
tools/heavy.sh node --experimental-strip-types tests/missions/c-runs.ts 2 14-15 trace 1 1
tools/heavy.sh node --experimental-strip-types tests/sim/bots.ts 10
```

## Sixth pass

The stress probe used 3,000 soldiers, 800 active, four firing players and 22 parked cars. Across two 660-tick samples the means were 1.64 and 1.59 ms, p95 was 2.99 and 2.85 ms, and p99 was 4.91 and 4.08 ms. The maxima were 13.82 and 5.32 ms. The first run exceeded 12 ms at the tail. These results measure simulation on the shared Mac, with no rendering or transport overhead.

### First minute

The four scripts below each use one seed per mission and only player inputs. Idle sends no actions. Reverse backs up while changing heading every five seconds. Lost ignores the objective and turns every four seconds. Miss runs toward the displayed marker with a swinging aim, fires short bursts and taps use. A moving script holds use when down. Results are simulation probes, not a judgment of camera or animation.

Idle and reverse both finished all fifteen opening minutes without going down. Before the opening changes, idle recorded four downs and two restores in missions 2 and 14. Reverse's longest run of one-second samples with less than 12 cm of travel fell from seven to four seconds. The inaccurate shooter advanced past the first objective in 13 missions, up from nine, and recorded 27 downs, up from 24. More of those runs reached combat. This shooter is still punished quickly in the stadium and theatre. Low travel can also mean waiting at a correct marker.

| Mission | Parked rows | Lost downs | Miss downs | Miss restores | Objectives seen by Miss | Longest low travel for Miss, s |
|---|---:|---:|---:|---:|---:|---:|
| 01-quiet-hours | 75 | 2 | 1 | 0 | 4 | 30 |
| 02-toll-road | 2 | 0 | 3 | 1 | 1 | 9 |
| 03-dine-in | 0 | 0 | 2 | 1 | 2 | 2 |
| 04-new-year | 58 | 0 | 4 | 1 | 2 | 3 |
| 05-still-water | 53 | 0 | 1 | 0 | 4 | 9 |
| 06-home-court | 91 | 0 | 2 | 1 | 2 | 1 |
| 07-high-water | 25 | 0 | 2 | 1 | 2 | 0 |
| 08-command-performance | 20 | 0 | 3 | 1 | 2 | 7 |
| 09-top-down | 72 | 0 | 0 | 0 | 2 | 21 |
| 10-epiphany | 9 | 2 | 3 | 1 | 2 | 7 |
| 11-last-mile | 817 | 0 | 0 | 0 | 2 | 9 |
| 12-quiet-floor | 0 | 0 | 2 | 1 | 2 | 1 |
| 13-bus-loop | 68 | 0 | 1 | 0 | 1 | 24 |
| 14-office-hours | 11 | 0 | 1 | 0 | 2 | 1 |
| 15-first-day | 80 | 0 | 2 | 0 | 3 | 3 |

### Encounter recommendations

The river test uses the compiled terrain, mission actors, actual pilot and parking roster. It runs four seeds per skill with no edits to mission files. On the current build all four novices and four regulars completed High Water. **Pull the first pin** improved with one change. Replace the one scalable crossbowman at `stage` with a hookman at the same mark. His shorter reach limits overlap with the archer at `bank` in the next hold. Novice downs went from 19 to 11 and retries from seven to three across four runs. Regular downs went from zero to one, with no retries. All eight pilots still finished. Adding a second shield at the bridgehead, or changing the fire pot at the lower bridge, cost a novice clear. Keep those beats intact.

These additional author suggestions are hypotheses for the next playtest. They preserve a silent route and avoid changing shared enemy damage.

* **4, Fight up the stand.** Keep the first 16 seconds intact. At 22 seconds, move the hookman from `approach` to the exit at `aisle`, keeping the crossbowman at `top`. Leave the early hounds alone. The inaccurate shooter already went down four times in the opening.
* **5, Put out the lamp.** Only if `ctx.counters.horn` is set, send the netter at `bank` on entry and delay the crossbowman at `trail` by three seconds. Keep the porter at `bank`. This lets the second threat arrive as the light goes out. Preserve the empty pier after a clean crossing.
* **9, Get off the roof.** A direct marker follower now reached the opening gap, then dropped past the banquet floor. Point first to `roofB` and switch to `banquet` once the player enters the stairwell. Retain the damage warning and the escape timer.
* **10, Fight across the bar.** At 16 seconds, pair the `streetEast` crossbowman with a hookman at `taproomBack`. Reduce the 32-second levy count from five to four. This puts the combination inside the room and keeps the total headcount.
* **12, Cut the bell rope.** Keep the quiet route. After the bell, substitute one netter at `data` for one of the four levies at `west`. Keep the existing clapper shortcut so players can escape before the 31-second penitents.
* **13, Cover the main stair.** Keep the porter at `market` at six seconds. Replace the simultaneous looter with one crossbowman at `gallery` after ten seconds. Keep the chair route free of that addition.

### Reproduction

```sh
node --experimental-strip-types --test tests/sim/parking.test.ts
tools/heavy.sh node --experimental-strip-types tests/sim/bots.ts 1 --parked
tools/heavy.sh node --experimental-strip-types tests/sim/first-minute.ts
tools/heavy.sh node --experimental-strip-types tests/sim/river-balance.ts base pin
```

## Seventh pass

Both solo pilots played each mission with seed 1, the published city index, mission tiles, terrain cuts, parking, authored hooks and set visibility. Each run used normal input frames. The runner stops after four retries, 240 seconds on one objective, 1,650 seconds in a mission or 45 wall seconds. The table shows elapsed game seconds including retries.

| Mission | Regular seconds | Regular downs | Novice seconds | Novice downs |
|---|---:|---:|---:|---:|
| 1 | 281 | 0 | 280 | 0 |
| 2 | 323 | 0 | 327 | 0 |
| 3 | 317 | 1 | 317 | 2 |
| 4 | 427 | 1 | 427 | 1 |
| 5 | 332 | 0 | 332 | 0 |
| 6 | 422 | 0 | 416 | 2 |
| 7 | 375 | 0 | 671 | 6 |
| 8 | 340 | 0 | 331 | 1 |
| 9 | 425 | 1 | 418 | 3 |
| 10 | 463 | 3 | 356 | 2 |
| 11 | 586 | 0 | 724 | 0 |
| 12 | 449 | 0 | 454 | 0 |
| 13 | 507 | 0 | 511 | 0 |
| 14 | 623 | 0 | 685 | 1 |
| 15 | 652 | 0 | 781 | 4 |

**30 of 30 clears.** Regular pilots went down 6 times in total and novices 22 times. Mission 9 initially stalled on both settings with or without the new furniture. The roof under the original marker fell at 18 seconds, before its 34-second check. Both pilots completed a rerun after the mission owner refitted the opening with the marker at `[153.2, 8.15, 68]`. The table uses the published mission data, with no in-memory area edits.

The initial mission 11 and 13 stalls also occurred without furniture. They cleared with parking disabled. Drivers can now push a wreck in low gear without taking collision damage every tick, and a glancing impact moves it aside. Both pilots cleared with parking restored. In 14, a direct line to the moving sheet ran into a wall and a raised slab. The solo route marker can now indicate the first reachable turn during a lowered-weapon escort. The real destination and movement inputs stay under mission and player control.

The safe-swap compiler checked 914 tiles and 244 heroes. Across 37 venues the compiled data identifies 997 existing furniture panels and 1,905 additional attached collision boxes. A capsule at the middle of each additional box was obstructed in all 1,905 probes. Meshes created only by client code cannot be discovered by the compiler. Lifted-car handling was verified with an elevated test mesh. See [the authoring format](../../tools/city/buildings/HERO.md#furniture-collision) and [set synchronization](../../src/sim/MISSIONS.md#hero-sets).

```sh
tools/heavy.sh node --experimental-strip-types tests/sim/campaign.ts 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15
tools/heavy.sh node --experimental-strip-types tests/sim/campaign.ts 9 --control
tools/heavy.sh node --experimental-strip-types tools/city/buildings/compile.ts --check
```


## Eighth pass

The pickup comparison ran one solo seed per skill per mission, first with the original manual pickups and then immediately after adding automatic supplies. These are paired observations, not estimates across seeds. All thirty runs reached the end in each pass. Total time fell from 13,460 to 13,336 seconds, downs from 26 to 24 and checkpoint restores from five to four. Missions 6, 7, 9, 10 and 15 crossed 10% in novice time. No regular time moved by 10%. Mission 8 had a change in downs on both settings despite a smaller time change.

| Mission | Regular seconds | Regular downs | Novice seconds | Novice change | Novice downs | Novice restores |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 281 | 0 | 280 | +0.0% | 0 | 0 |
| 2 | 323 → 339 | 0 | 327 → 344 | +5.2% | 0 | 0 |
| 3 | 317 | 1 | 317 → 319 | +0.6% | 2 | 0 |
| 4 | 427 | 1 | 427 | +0.0% | 1 | 0 |
| 5 | 332 | 0 | 332 | +0.0% | 0 | 0 |
| 6 | 416 → 409 | 0 | 429 → 370 | -13.8% | 2 → 1 | 1 → 0 |
| 7 | 394 → 389 | 0 → 1 | 476 → 372 | -21.8% | 3 → 1 | 1 → 0 |
| 8 | 346 → 325 | 1 → 0 | 348 → 362 | +4.0% | 2 → 3 | 0 → 1 |
| 9 | 423 → 424 | 1 | 418 → 596 | +42.6% | 2 → 5 | 0 → 2 |
| 10 | 405 → 403 | 1 | 478 → 421 | -11.9% | 5 → 3 | 2 → 1 |
| 11 | 586 | 0 | 724 → 725 | +0.1% | 0 | 0 |
| 12 | 449 | 0 | 454 | +0.0% | 0 | 0 |
| 13 | 507 | 0 | 511 | +0.0% | 0 | 0 |
| 14 | 623 | 0 | 685 | +0.0% | 1 | 0 |
| 15 | 652 | 0 | 773 → 675 | -12.7% | 3 → 2 | 1 → 0 |

The later full-feature check is separate. Other authors were changing mission content and pilots in the shared checkout. In the follow-up the regular pilot finished 15/15. The novice initially exhausted four restores during the Herald fight in mission 8. Disabling the climb in a diagnostic replay restored the clear. A trace showed a mantle starting as the player walked across the open side of a damaged stage. Requiring a jump or contact with the lip let the same novice complete in 365 seconds with three downs and one retry. That brought the novice results to 15/15 with the rerun. The pickup comparison above is from the earlier isolated run. No mission settings were retuned for these tests.

The original theatre report had 20/24 four-player completions. The local pre-climb check with automatic pickups finished 23/24, with one wall-time cutoff. With the first climb implementation, eight four-player seeds on each of novice, regular and skilled finished 24/24 with no reported six-second jams. The refined trigger also cleared all 24 team seeds. Regular and skilled both finished 8/8 in the standard runner. Three novice runs hit its 30-second wall-time cutoff on the busy host. Replaying all eight novice seeds with the same game-time limits and retry budget, without that wall-time limit, gave 8/8 clears. Separate tests open both actual traps and exercise the same climb for a player, a companion and a soldier. Input prediction is compared at each step.

```sh
tools/heavy.sh node --experimental-strip-types tests/sim/campaign.ts
tools/heavy.sh node --experimental-strip-types tests/missions/b-runs.ts 8 8 4 0 trace
tools/heavy.sh node --experimental-strip-types tests/missions/b-runs.ts 8 8 4 1 trace
tools/heavy.sh node --experimental-strip-types tests/missions/b-runs.ts 8 8 4 2 trace
tools/heavy.sh node --experimental-strip-types tests/sim/theatre.ts 0
node --test --experimental-strip-types tests/sim/interactions.test.ts tests/sim/water-and-traps.test.ts
```
