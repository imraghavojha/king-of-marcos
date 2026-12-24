# Every test file

Written by `node tests/run.mjs --table`. 128 files: 967 pass, 22 fail, 16 skip, in 199 s with 4 at once.

| File | Seconds | Pass | Fail | Skip | What fails, or why it is left out |
|---|---|---|---|---|---|
| tests/missions/epiphany.test.ts | 63.4 | 32 | 0 | 0 |  |
| tests/missions/quiet-hours.test.ts | 62.4 | 5 | 0 | 0 |  |
| tools/city/heroes/quad-evans/places.test.ts | 40.1 | 9 | 0 | 0 |  |
| tests/missions/top-down-2.test.ts | 34.2 | 1 | 0 | 0 |  |
| tests/missions/top-down.test.ts | 31.8 | 19 | 0 | 0 |  |
| tests/missions/top-down-4.test.ts | 30.1 | 1 | 0 | 0 |  |
| tools/city/buildings/fronts.test.ts | 24.4 | 4 | 0 | 0 |  |
| tests/missions/gladiator.test.ts | 24.1 | 11 | 0 | 0 |  |
| tools/city/buildings/yards.test.ts | 20.3 | 3 | 0 | 0 |  |
| tests/missions/every-1.test.ts | 18.6 | 5 | 1 | 0 | **09-top-down looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'knocking: does not see radioLed:led carried/#:spool trail/#:curtain', + 'knocking: does no |
| tests/lab/balance.test.ts | 17.4 | 2 | 0 | 0 |  |
| tests/missions/every-2.test.ts | 16.2 | 4 | 2 | 0 | **02-toll-road looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'gate: does not see runs#:actor pumpsBurn:light motelSign:light motelYard:light motelDoor:l<br>**10-epiphany looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'court: does not see canvas:tent powder#:dust small:tent spark:flame dropped#:torchPole dro |
| tests/net/server.test.ts | 15.2 | 8 | 0 | 0 |  |
| tests/lab/moments.test.ts | 13.8 | 17 | 0 | 0 |  |
| tests/missions/all.test.ts | 13.8 | 29 | 0 | 0 |  |
| tests/missions/every-8.test.ts | 13.7 | 4 | 2 | 0 | **08-command-performance looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'herald: does not see burn#:blaze, still sees rig/deck-rag:band', + 'herald: does not see b<br>**16-first-day looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'wall: does not see arm/cook:rifle far/basket:light, still sees match:light', + 'quad: does |
| tests/missions/every-6.test.ts | 13.5 | 4 | 2 | 0 | **06-home-court looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Shoot the scoreboard down: does not see fallenBoard:fallenBoard floorboard#:plank boardDus<br>**14-office-hours looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'hammering: does not see valve#:steam storeFire#:blaze, still sees shed:storeShed drum#:che |
| tests/missions/top-down-1.test.ts | 13.2 | 1 | 0 | 0 |  |
| tests/missions/every-7.test.ts | 11.6 | 4 | 2 | 0 | **07-high-water looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'dam: does not see jet#:jet jetFoot#:boil flock#:gull flock#:glide', + 'dam: does not see b<br>**15-open-gym looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'stampede: does not see alarmFlash:light dust#:silt dustHigh#:silt hallDust#:silt fallDust# |
| tests/missions/water.test.ts | 11.4 | 7 | 0 | 0 |  |
| tests/net/install.test.ts | 10.5 | 5 | 0 | 0 |  |
| tests/missions/every-5.test.ts | 10.1 | 4 | 2 | 0 | **05-still-water looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Tie off: does not see line:rope', + 'Put out the lamp: does not see lastHood:hood, still s<br>**13-bus-loop holds four players in every act, sends them all of it once, and needs less than 40 KB/s for each**: Expected values to be strictly deep-equal: + actual - expected + [ + 'counted: 41 KB/s for player 0', + 'counted: 41 KB/s for player 1' + ] - [] |
| tests/missions/every-3.test.ts | 10.1 | 5 | 1 | 0 | **03-dine-in looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'lane: does not see tipped:table tipped#:table hallBroken:light flour#:crate hatch:light ro |
| tests/sim/town.test.ts | 9.6 | 38 | 0 | 0 |  |
| tests/missions/explore.test.ts | 9.3 | 3 | 0 | 0 |  |
| tools/city/buildings/lots.test.ts | 9.0 | 4 | 0 | 0 |  |
| tests/net/pack.test.ts | 8.3 | 4 | 0 | 0 |  |
| tests/missions/every-4.test.ts | 8.0 | 3 | 3 | 0 | **04-new-year looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Below: does not see paint#:dust jeta#:waterJet jetb#:waterJet', + 'The bowl: does not see <br>**04-new-year goes on the same way every time a checkpoint in the middle of an act is loaded**: 'Out, loaded twice: people differ, ["far/3","follow",1359.48,-35.958,-203.006] and ["far/3","follow",1359.486,-35.96,-203.454]'<br>**12-quiet-floor looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'candles: does not see coil#:rope, still sees rope#:rope ropeLight:light', + 'quiet: does n |
| tools/city/buildings/stability.test.ts | 7.9 | 5 | 0 | 0 |  |
| tests/missions/first-day.test.ts | 7.8 | 14 | 0 | 0 |  |
| tools/city/buildings/facade.test.ts | 6.6 | 4 | 0 | 0 |  |
| tests/missions/command.test.ts | 6.6 | 6 | 0 | 0 |  |
| tools/city/heroes/quad-derrick/places.test.ts | 5.4 | 3 | 0 | 0 |  |
| tests/lab/picture.test.ts | 5.2 | 6 | 0 | 0 |  |
| tests/missions/b-game.test.ts | 4.9 | 11 | 0 | 0 |  |
| tools/city/heroes/quad-academic/places.test.ts | 4.1 | 7 | 0 | 0 |  |
| tools/city/heroes/quad-trauth-huffman/places.test.ts | 3.8 | 7 | 0 | 0 |  |
| tests/sim/pressure.test.ts | 3.7 | 13 | 0 | 0 |  |
| tools/city/heroes/old-main/places.test.ts | 3.6 | 5 | 0 | 0 |  |
| tests/missions/caught.test.ts | 3.5 | 4 | 0 | 0 |  |
| tests/net/explore.test.ts | 3.5 | 1 | 0 | 0 |  |
| tests/stage/stage.test.ts | 3.4 | 50 | 2 | 5 | **12-quiet-floor starts from any act without stale props**: names draws two things under one name 153 !== 154<br>**blackout, toppling, active shot points, repeated signals and moving props**: "Cannot set properties of undefined (setting 'position')"<br>skipped: 09-top-down is made of acts now, the objectives this test stands in are gone<br>skipped: 12-quiet-floor is made of acts now, the objectives this test stands in are gone |
| tools/city/heroes/quad-nueces/places.test.ts | 3.3 | 7 | 0 | 0 |  |
| tests/sim/course.test.ts | 3.0 | 19 | 0 | 0 |  |
| tools/city/heroes/quad-math/places.test.ts | 2.9 | 3 | 0 | 0 |  |
| tools/city/heroes/quad-comal/places.test.ts | 2.7 | 3 | 0 | 0 |  |
| tools/city/heroes/strip-kit/access.test.mjs | 2.7 | 15 | 0 | 0 |  |
| tools/city/heroes/quad-taylor-murphy/places.test.ts | 2.5 | 7 | 0 | 0 |  |
| tests/sim/nerve.test.ts | 2.5 | 6 | 0 | 0 |  |
| tests/missions/quiet-floor.test.ts | 2.4 | 9 | 0 | 0 |  |
| tests/missions/office.test.ts | 2.4 | 9 | 0 | 0 |  |
| tests/missions/strip.test.ts | 2.3 | 16 | 0 | 0 |  |
| tests/render/mains.test.ts | 2.3 | 5 | 0 | 0 |  |
| tests/missions/west.test.ts | 2.2 | 12 | 0 | 0 |  |
| tests/net/codec.test.ts | 2.2 | 12 | 0 | 0 |  |
| tools/city/buildings/footprint.test.ts | 2.2 | 3 | 0 | 0 |  |
| tools/city/heroes/quad-lampasas/places.test.ts | 2.2 | 7 | 0 | 0 |  |
| tests/sim/courage.test.ts | 1.9 | 8 | 0 | 0 |  |
| tests/sim/squad.test.ts | 1.8 | 4 | 0 | 0 |  |
| tools/city/heroes/quad-brazos/places.test.ts | 1.8 | 7 | 0 | 0 |  |
| tests/lab/rules.test.ts | 1.8 | 10 | 0 | 0 |  |
| tools/guard/guard.test.mjs | 1.7 | 1 | 0 | 0 |  |
| tests/sim/guide.test.ts | 1.7 | 2 | 0 | 0 |  |
| tools/city/buildings/shapes.test.ts | 1.6 | 1 | 0 | 0 |  |
| tests/lab/session.test.ts | 1.5 | 3 | 0 | 0 |  |
| tests/sim/acts.test.ts | 1.4 | 22 | 0 | 0 |  |
| tests/missions/gym.test.ts | 1.4 | 11 | 0 | 0 |  |
| tests/sim/herd.test.ts | 1.4 | 6 | 0 | 0 |  |
| tests/sim/big.test.ts | 1.1 | 7 | 0 | 0 |  |
| tests/sim/simulation.test.ts | 1.0 | 27 | 0 | 0 |  |
| tests/sim/drag.test.ts | 1.0 | 11 | 0 | 0 |  |
| tests/sim/water-and-traps.test.ts | 0.9 | 5 | 0 | 0 |  |
| tests/lab/judge.test.ts | 0.9 | 4 | 0 | 0 |  |
| tools/audio/listen/master.test.mjs | 0.9 | 3 | 0 | 0 |  |
| tests/sim/slabs.test.ts | 0.9 | 3 | 0 | 0 |  |
| tests/sim/phone.test.ts | 0.9 | 6 | 0 | 0 |  |
| tools/city/buildings/tile-breaks.test.ts | 0.8 | 2 | 0 | 0 |  |
| tests/missions/c-game.test.ts | 0.8 | 8 | 0 | 0 |  |
| tools/city/ground/height.test.ts | 0.8 | 13 | 0 | 0 |  |
| tools/perf/load.test.mjs | 0.8 | 5 | 0 | 1 | skipped: refs/perf/dist is not here, it stays on the Mac |
| tests/render/light.test.ts | 0.8 | 5 | 0 | 0 |  |
| tests/sim/hook.test.ts | 0.8 | 8 | 0 | 0 |  |
| tools/city/heroes/strip-kit/detail.test.mjs | 0.8 | 4 | 0 | 0 |  |
| src/client/characters/army/mounts.test.ts | 0.7 | 3 | 0 | 6 | skipped: No built army pack |
| tests/stage/speakers.test.ts | 0.7 | 0 | 1 | 0 | **what a player says comes out of a player, not out of the goal**: Expected values to be strictly deep-equal: + actual - expected + [ + '01-quiet-hours: player speaks 149 m from the players', + '02-toll-road: player speaks 149  |
| tests/sim/toss.test.ts | 0.7 | 10 | 0 | 0 |  |
| tests/stage/film/scenes.test.ts | 0.7 | 2 | 0 | 0 |  |
| tests/sim/specialists.test.ts | 0.7 | 22 | 0 | 0 |  |
| tests/missions/c-signals.test.ts | 0.7 | 13 | 3 | 0 | **01-quiet-hours staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'leads', + 'office/cables', + 'run/stone', + 'run/door' + ] - []<br>**03-dine-in staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'horn' + ] - []<br>**04-new-year staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'mouth', + 'grilleA', + 'grilleB', + 'grilleS' + ] - [] |
| src/client/characters/army/falls.test.ts | 0.7 | 9 | 0 | 0 |  |
| src/client/characters/army/army.test.ts | 0.7 | 17 | 0 | 2 | skipped: No built army pack |
| tests/sim/kick.test.ts | 0.7 | 12 | 0 | 0 |  |
| tests/stage/film/film.test.ts | 0.6 | 18 | 0 | 0 |  |
| tools/city/heroes/jc-kellam/effects.test.mjs | 0.6 | 3 | 0 | 0 |  |
| tests/sim/interactions.test.ts | 0.6 | 8 | 0 | 0 |  |
| tests/sim/mission-tools.test.ts | 0.6 | 15 | 0 | 0 |  |
| tests/sim/charges.test.ts | 0.6 | 7 | 0 | 0 |  |
| tools/city/buildings/hero.test.ts | 0.6 | 6 | 0 | 0 |  |
| tools/city/buildings/publish.test.ts | 0.6 | 5 | 0 | 0 |  |
| tests/sim/hero-sets.test.ts | 0.6 | 5 | 0 | 0 |  |
| tests/sim/parking.test.ts | 0.5 | 13 | 0 | 0 |  |
| tests/sim/truck.test.ts | 0.5 | 6 | 0 | 0 |  |
| tests/sim/fifth.test.ts | 0.5 | 16 | 0 | 0 |  |
| tests/missions/opening.test.ts | 0.5 | 10 | 0 | 0 |  |
| src/client/combat/bake/flight.test.mjs | 0.5 | 3 | 0 | 0 |  |
| tests/sim/fourth.test.ts | 0.5 | 14 | 0 | 0 |  |
| tests/sim.test.ts | 0.5 | 2 | 0 | 0 |  |
| tests/core/play.test.ts | 0.4 | 7 | 0 | 0 |  |
| tests/core/first-visit.test.ts | 0.4 | 2 | 0 | 0 |  |
| tests/sim/burden.test.ts | 0.4 | 6 | 0 | 0 |  |
| src/client/characters/army/life.test.ts | 0.4 | 1 | 0 | 1 | skipped: No built army pack |
| tests/render/lights.test.ts | 0.4 | 2 | 0 | 0 |  |
| tools/city/buildings/check-names.test.mjs | 0.4 | 3 | 0 | 0 |  |
| tools/city/heroes/stadium/runtime.test.mjs | 0.4 | 2 | 0 | 0 |  |
| tools/city/buildings/mesh.test.ts | 0.3 | 4 | 0 | 0 |  |
| tests/lab/reports.test.ts | 0.2 | 1 | 0 | 0 |  |
| src/client/combat/bake/prediction.test.mjs | 0.2 | 3 | 0 | 0 |  |
| tests/net/clock.test.ts | 0.2 | 0 | 1 | 0 | **after a checkpoint the players still know how long the act has been going**: the act is 15 ticks old, the players are told 55 55 !== 15 |
| tools/city/buildings/furniture.test.ts | 0.2 | 2 | 0 | 0 |  |
| tests/lab/anatomy.test.ts | 0.2 | 6 | 0 | 0 |  |
| tools/city/buildings/pack.test.ts | 0.2 | 5 | 0 | 0 |  |
| src/client/characters/army/shock.test.ts | 0.2 | 2 | 0 | 0 |  |
| tools/city/heroes/dorm-kit/reflections.test.mjs | 0.2 | 2 | 0 | 0 |  |
| tests/lab/gather.test.ts | 0.2 | 2 | 0 | 0 |  |
| src/client/combat/bake/feel.test.mjs | 0.2 | 3 | 0 | 0 |  |
| tests/core/save.test.ts | 0.1 | 2 | 0 | 0 |  |
| tests/core/names.test.ts | 0.1 | 2 | 0 | 0 |  |
| tests/characters/players-whole.test.ts | 0.1 | 0 | 0 | 1 | skipped: the players built here are older than this program: raghav_home is missing |
