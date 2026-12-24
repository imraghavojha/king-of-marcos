# Every test file

Written by `node tests/run.mjs --table`. 101 files: 831 pass, 21 fail, 9 skip, in 121 s with 4 at once.

| File | Seconds | Pass | Fail | Skip | What fails, or why it is left out |
|---|---|---|---|---|---|
| tests/missions/epiphany.test.ts | 44.9 | 28 | 0 | 0 |  |
| tests/missions/gladiator.test.ts | 34.5 | 11 | 0 | 0 |  |
| tests/missions/every-1.test.ts | 23.3 | 5 | 1 | 0 | **09-top-down looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Hold the crossing: does not see crack:wire', + 'Get to the west window: does not see crack |
| tests/missions/quiet-hours.test.ts | 17.8 | 5 | 0 | 0 |  |
| tests/missions/all.test.ts | 16.6 | 27 | 0 | 0 |  |
| tests/missions/water.test.ts | 16.5 | 7 | 0 | 0 |  |
| tests/missions/every-8.test.ts | 15.8 | 4 | 2 | 0 | **08-command-performance looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'herald: does not see burn#:blaze, still sees rig/deck-rag:band', + 'herald: does not see b<br>**16-first-day looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'wall: does not see arm/cook:rifle far/basket:light, still sees match:light', + 'quad: does |
| tests/net/server.test.ts | 15.7 | 8 | 0 | 0 |  |
| tests/missions/every-2.test.ts | 15.5 | 4 | 2 | 0 | **02-toll-road looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'gate: does not see runs#:actor pumpsBurn:light motelSign:light motelYard:light motelDoor:l<br>**10-epiphany looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'names: does not see canvas:tent powder#:dust small:tent spark:flame dropped#:torchPole dro |
| tests/sim/town.test.ts | 14.8 | 38 | 0 | 0 |  |
| tests/missions/every-3.test.ts | 14.7 | 5 | 1 | 0 | **03-dine-in looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'lane: does not see tipped:table tipped#:table hallBroken:light flour#:crate hatch:light ro |
| tests/missions/every-4.test.ts | 14.1 | 4 | 2 | 0 | **04-new-year looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Below: does not see paint#:dust jeta#:waterJet jetb#:waterJet', + 'The bowl: does not see <br>**04-new-year goes on the same way every time a checkpoint in the middle of an act is loaded**: 'Out, loaded twice: people differ, ["far/3","follow",1359.48,-35.958,-203.006] and ["far/3","follow",1359.486,-35.96,-203.454]' |
| tests/missions/every-6.test.ts | 14.1 | 4 | 2 | 0 | **06-home-court looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Shoot the scoreboard down: does not see fallenBoard:fallenBoard floorboard#:plank boardDus<br>**14-office-hours looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'hammering: does not see valve#:steam storeFire#:blaze, still sees shed:storeShed drum#:che |
| tests/net/install.test.ts | 13.2 | 5 | 0 | 0 |  |
| tests/missions/explore.test.ts | 12.9 | 3 | 0 | 0 |  |
| tests/missions/every-5.test.ts | 12.3 | 4 | 2 | 0 | **05-still-water looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Tie off: does not see line:rope', + 'Put out the lamp: does not see lastHood:hood, still s<br>**13-bus-loop holds four players in every act, sends them all of it, and needs less than 40 KB/s for each**: Expected values to be strictly deep-equal: + actual - expected + [ + 'counted: 41 KB/s for player 0', + 'counted: 41 KB/s for player 1' + ] - [] |
| tests/missions/first-day.test.ts | 11.9 | 14 | 0 | 0 |  |
| tests/missions/every-7.test.ts | 11.7 | 5 | 1 | 0 | **07-high-water looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'dam: does not see jet#:jet jetFoot#:boil flock#:gull flock#:glide', + 'dam: does not see b |
| tests/net/pack.test.ts | 9.7 | 4 | 0 | 0 |  |
| tests/lab/moments.test.ts | 9.0 | 12 | 0 | 0 |  |
| tools/city/buildings/lots.test.ts | 8.4 | 4 | 0 | 0 |  |
| tools/city/buildings/stability.test.ts | 8.0 | 5 | 0 | 0 |  |
| tests/missions/command.test.ts | 7.9 | 6 | 0 | 0 |  |
| tests/lab/picture.test.ts | 6.6 | 6 | 0 | 0 |  |
| tools/city/buildings/facade.test.ts | 6.3 | 4 | 0 | 0 |  |
| tests/characters/players-whole.test.ts | 4.8 | 0 | 1 | 0 | **every player is whole at every level of detail, in the poses of play**: node:fs:440 return binding.readFileUtf8(path, stringToFlags(options.flag)); ^ Error: ENOENT: no such file or directory, open '/home/user/king-of-marcos/assets/b |
| tests/sim/pressure.test.ts | 4.2 | 13 | 0 | 0 |  |
| tests/missions/caught.test.ts | 4.1 | 4 | 0 | 0 |  |
| tests/net/explore.test.ts | 3.8 | 1 | 0 | 0 |  |
| tests/stage/stage.test.ts | 3.7 | 57 | 0 | 0 |  |
| tests/missions/b-game.test.ts | 3.4 | 15 | 0 | 0 |  |
| tests/sim/course.test.ts | 3.2 | 16 | 0 | 0 |  |
| tests/sim/nerve.test.ts | 3.0 | 6 | 0 | 0 |  |
| tests/missions/office.test.ts | 2.9 | 9 | 0 | 0 |  |
| tools/city/heroes/strip-kit/access.test.mjs | 2.9 | 15 | 0 | 0 |  |
| tests/sim/courage.test.ts | 2.4 | 8 | 0 | 0 |  |
| tests/sim/squad.test.ts | 2.4 | 4 | 0 | 0 |  |
| tests/missions/west.test.ts | 2.3 | 12 | 0 | 0 |  |
| tests/net/codec.test.ts | 2.3 | 12 | 0 | 0 |  |
| tests/missions/strip.test.ts | 2.2 | 16 | 0 | 0 |  |
| tests/sim/guide.test.ts | 2.0 | 2 | 0 | 0 |  |
| tools/city/buildings/footprint.test.ts | 1.9 | 3 | 0 | 0 |  |
| tools/city/buildings/shapes.test.ts | 1.7 | 1 | 0 | 0 |  |
| tests/sim/acts.test.ts | 1.7 | 22 | 0 | 0 |  |
| tests/lab/session.test.ts | 1.5 | 3 | 0 | 0 |  |
| tests/lab/rules.test.ts | 1.5 | 8 | 0 | 0 |  |
| tests/sim/water-and-traps.test.ts | 1.2 | 5 | 0 | 0 |  |
| tests/missions/gym.test.ts | 1.2 | 8 | 2 | 0 | **horses never jump and always leave**: 'front 0 at 9.8: 1.17 m'<br>**the line waits until somebody is on the grass, and then it comes**: Expected values to be strictly equal: + actual - expected + 'officers' - 'field' |
| tests/sim/simulation.test.ts | 1.0 | 27 | 0 | 0 |  |
| tools/city/ground/height.test.ts | 1.0 | 13 | 0 | 0 |  |
| tests/sim/specialists.test.ts | 1.0 | 22 | 0 | 0 |  |
| tests/render/light.test.ts | 1.0 | 5 | 0 | 0 |  |
| tests/sim/drag.test.ts | 1.0 | 11 | 0 | 0 |  |
| tools/audio/listen/master.test.mjs | 0.9 | 3 | 0 | 0 |  |
| tests/sim/toss.test.ts | 0.9 | 10 | 0 | 0 |  |
| tests/sim/hook.test.ts | 0.8 | 8 | 0 | 0 |  |
| tools/perf/load.test.mjs | 0.8 | 5 | 1 | 0 | **first-view texture chains and every sound resolve to the exact original bytes**: "ENOENT: no such file or directory, open 'refs/perf/dist/packs/manifest.json'" |
| src/client/characters/army/mounts.test.ts | 0.8 | 3 | 0 | 6 | skipped: No built army pack |
| tests/sim/truck.test.ts | 0.8 | 6 | 0 | 0 |  |
| tests/stage/film/scenes.test.ts | 0.8 | 2 | 0 | 0 |  |
| tools/city/heroes/strip-kit/detail.test.mjs | 0.8 | 4 | 0 | 0 |  |
| tests/sim/hero-sets.test.ts | 0.7 | 5 | 0 | 0 |  |
| src/client/characters/army/falls.test.ts | 0.7 | 9 | 0 | 0 |  |
| tools/city/buildings/tile-breaks.test.ts | 0.7 | 2 | 0 | 0 |  |
| tests/sim/fourth.test.ts | 0.7 | 14 | 0 | 0 |  |
| tools/city/heroes/jc-kellam/effects.test.mjs | 0.7 | 3 | 0 | 0 |  |
| tests/sim/phone.test.ts | 0.7 | 6 | 0 | 0 |  |
| tests/sim/fifth.test.ts | 0.7 | 16 | 0 | 0 |  |
| tests/missions/c-game.test.ts | 0.7 | 15 | 0 | 0 |  |
| tests/core/play.test.ts | 0.7 | 7 | 0 | 0 |  |
| tests/sim/mission-tools.test.ts | 0.6 | 15 | 0 | 0 |  |
| src/client/characters/army/army.test.ts | 0.6 | 17 | 0 | 2 | skipped: No built army pack |
| tests/sim/parking.test.ts | 0.6 | 13 | 0 | 0 |  |
| tests/missions/c-signals.test.ts | 0.6 | 13 | 3 | 0 | **03-dine-in staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'horn' + ] - []<br>**04-new-year staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'mouth', + 'grilleA', + 'grilleB', + 'grilleS' + ] - []<br>**15-open-gym staging cues have a description**: 'SIGNALS.md has no section for 15-open-gym' |
| tests/sim/kick.test.ts | 0.6 | 12 | 0 | 0 |  |
| tests/stage/film/film.test.ts | 0.6 | 18 | 0 | 0 |  |
| tests/render/lights.test.ts | 0.5 | 2 | 0 | 0 |  |
| tests/sim.test.ts | 0.5 | 2 | 0 | 0 |  |
| tests/sim/charges.test.ts | 0.5 | 7 | 0 | 0 |  |
| tools/city/buildings/hero.test.ts | 0.5 | 6 | 0 | 0 |  |
| tests/sim/burden.test.ts | 0.4 | 6 | 0 | 0 |  |
| tests/sim/interactions.test.ts | 0.4 | 8 | 0 | 0 |  |
| src/client/characters/army/life.test.ts | 0.4 | 1 | 0 | 1 | skipped: no reason given |
| tests/missions/opening.test.ts | 0.4 | 10 | 0 | 0 |  |
| tests/core/first-visit.test.ts | 0.4 | 2 | 0 | 0 |  |
| tools/city/buildings/publish.test.ts | 0.4 | 5 | 0 | 0 |  |
| tools/city/buildings/check-names.test.mjs | 0.4 | 3 | 0 | 0 |  |
| tools/city/buildings/mesh.test.ts | 0.3 | 4 | 0 | 0 |  |
| tools/city/heroes/stadium/runtime.test.mjs | 0.3 | 2 | 0 | 0 |  |
| tests/net/clock.test.ts | 0.3 | 0 | 1 | 0 | **after a checkpoint the players still know how long the act has been going**: the act is 15 ticks old, the players are told 55 55 !== 15 |
| src/client/characters/army/shock.test.ts | 0.3 | 2 | 0 | 0 |  |
| src/client/combat/bake/flight.test.mjs | 0.3 | 3 | 0 | 0 |  |
| tools/city/buildings/furniture.test.ts | 0.2 | 2 | 0 | 0 |  |
| tests/lab/reports.test.ts | 0.2 | 1 | 0 | 0 |  |
| src/client/combat/bake/prediction.test.mjs | 0.2 | 3 | 0 | 0 |  |
| tools/city/heroes/dorm-kit/reflections.test.mjs | 0.2 | 2 | 0 | 0 |  |
| tools/city/buildings/pack.test.ts | 0.2 | 5 | 0 | 0 |  |
| tests/core/save.test.ts | 0.2 | 2 | 0 | 0 |  |
| src/client/combat/bake/feel.test.mjs | 0.2 | 3 | 0 | 0 |  |
| tests/lab/gather.test.ts | 0.2 | 2 | 0 | 0 |  |
| tests/core/names.test.ts | 0.2 | 2 | 0 | 0 |  |
