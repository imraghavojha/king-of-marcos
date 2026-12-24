# Every test file

Written by `node tests/run.mjs --table`. 93 files: 758 pass, 27 fail, 8 skip, in 88 s with 4 at once.

| File | Seconds | Pass | Fail | Skip | What fails, or why it is left out |
|---|---|---|---|---|---|
| tests/missions/every-7.test.ts | 37.2 | 4 | 2 | 0 | **07-high-water looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'dam: does not see jet#:jet jetFoot#:boil flock#:gull flock#:glide', + 'dam: does not see b<br>**16-quad looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Collect the white sheet: does not see standard#:pole rolled#:band', + 'Walk between the ar |
| tests/missions/every-1.test.ts | 21.8 | 5 | 1 | 0 | **09-top-down looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Hold the crossing: does not see crack:wire', + 'Get to the west window: does not see crack |
| tests/missions/every-2.test.ts | 18.9 | 4 | 2 | 0 | **02-toll-road looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'gate: does not see runs#:actor beam#:plank pumpsBurn:light motelSign:light motelYard:light<br>**10-epiphany looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Get above the steps: does not see track#:stripe', + 'Break up the trial: still sees stay:p |
| tests/net/server.test.ts | 15.7 | 8 | 0 | 0 |  |
| tests/missions/every-6.test.ts | 14.8 | 5 | 1 | 0 | **06-home-court looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Shoot the scoreboard down: does not see fallenBoard:fallenBoard floorboard#:plank boardDus |
| tests/missions/quiet-hours.test.ts | 14.3 | 5 | 0 | 0 |  |
| tests/missions/gladiator.test.ts | 14.0 | 9 | 2 | 0 | **the evening reaches midnight and a way out with nobody lifting a hand**: 'evening/breaks'<br>**each way of breaking it works, once**: Expected values to be strictly equal: 'The bowl' !== 'Out' |
| tests/missions/every-8.test.ts | 13.5 | 3 | 3 | 0 | **08-command-performance looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'herald: does not see burn#:blaze, still sees rig/deck-rag:band', + 'herald: does not see b<br>**16-first-day looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'wall: does not see arm/cook:rifle far/basket:light, still sees match:light', + 'quad: does<br>**16-first-day holds four players in every act, sends them all of it, and needs less than 40 KB/s for each**: Expected values to be strictly deep-equal: + actual - expected + [ + 'quad: 51 KB/s for player 1', + 'quad: 51 KB/s for player 2' + ] - [] |
| tests/missions/every-5.test.ts | 11.2 | 5 | 1 | 0 | **05-still-water looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Tie off: does not see line:rope', + 'Put out the lamp: does not see lastHood:hood, still s |
| tests/missions/every-4.test.ts | 11.0 | 4 | 2 | 0 | **04-new-year looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'Below: does not see paint#:dust jeta#:waterJet jetb#:waterJet', + 'The bowl: does not see <br>**04-new-year goes on the same way every time a checkpoint in the middle of an act is loaded**: 'Out, loaded twice: soldiers differ, [361,145,8,1260.616,-36.517,-314.011] and [361,145,8,1260.697,-36.52,-314.083]; [362,145,8,1258.067,-36.55,-316.394] and [3 |
| tests/missions/all.test.ts | 11.0 | 24 | 1 | 0 | **14-office-hours stands on ground that can be walked on**: Expected values to be strictly deep-equal: + actual - expected + [ + 'forge: roofmen is 11 m from ground they can walk to' + ] - [] |
| tests/missions/water.test.ts | 10.5 | 7 | 0 | 0 |  |
| tests/missions/every-3.test.ts | 10.4 | 5 | 1 | 0 | **03-dine-in looks the same to somebody who joins late as to somebody who was there**: Expected values to be strictly deep-equal: + actual - expected + [ + 'lane: does not see tipped:table tipped#:table hallBroken:light flour#:crate hatch:light ro |
| tests/net/install.test.ts | 10.4 | 5 | 0 | 0 |  |
| tests/sim/town.test.ts | 9.5 | 35 | 0 | 0 |  |
| tests/net/pack.test.ts | 9.4 | 4 | 0 | 0 |  |
| tests/missions/explore.test.ts | 9.4 | 3 | 0 | 0 |  |
| tools/city/buildings/lots.test.ts | 8.5 | 4 | 0 | 0 |  |
| tools/city/buildings/stability.test.ts | 7.0 | 5 | 0 | 0 |  |
| tests/missions/command.test.ts | 6.2 | 5 | 1 | 0 | **every act has a finite picture, and every signal and prop a line in SIGNALS.md**: Expected values to be strictly deep-equal: + actual - expected + [ + 'actors/rope' + ] - [] |
| tests/lab/picture.test.ts | 5.6 | 6 | 0 | 0 |  |
| tools/city/buildings/facade.test.ts | 5.1 | 4 | 0 | 0 |  |
| tests/characters/players-whole.test.ts | 4.2 | 1 | 0 | 0 |  |
| tests/sim/pressure.test.ts | 3.3 | 12 | 0 | 0 |  |
| tests/missions/caught.test.ts | 3.3 | 4 | 0 | 0 |  |
| tests/stage/stage.test.ts | 3.0 | 63 | 0 | 0 |  |
| tests/net/explore.test.ts | 2.9 | 1 | 0 | 0 |  |
| tests/sim/course.test.ts | 2.8 | 14 | 0 | 0 |  |
| tests/missions/c-game.test.ts | 2.5 | 29 | 0 | 0 |  |
| tools/city/heroes/strip-kit/access.test.mjs | 2.4 | 15 | 0 | 0 |  |
| tests/missions/strip.test.ts | 2.3 | 16 | 0 | 0 |  |
| tests/sim/nerve.test.ts | 2.1 | 6 | 0 | 0 |  |
| tests/sim/courage.test.ts | 1.9 | 8 | 0 | 0 |  |
| tests/missions/west.test.ts | 1.8 | 12 | 0 | 0 |  |
| tools/city/buildings/footprint.test.ts | 1.8 | 3 | 0 | 0 |  |
| tests/net/codec.test.ts | 1.6 | 12 | 0 | 0 |  |
| tests/missions/b-game.test.ts | 1.6 | 23 | 0 | 0 |  |
| tests/sim/guide.test.ts | 1.6 | 2 | 0 | 0 |  |
| tools/city/buildings/shapes.test.ts | 1.5 | 1 | 0 | 0 |  |
| tests/lab/rules.test.ts | 1.4 | 8 | 0 | 0 |  |
| tests/sim/acts.test.ts | 1.4 | 22 | 0 | 0 |  |
| tests/lab/session.test.ts | 1.1 | 3 | 0 | 0 |  |
| tests/render/light.test.ts | 1.0 | 5 | 0 | 0 |  |
| tests/sim/water-and-traps.test.ts | 1.0 | 5 | 0 | 0 |  |
| tools/city/ground/height.test.ts | 1.0 | 13 | 0 | 0 |  |
| tools/perf/load.test.mjs | 1.0 | 5 | 1 | 0 | **first-view texture chains and every sound resolve to the exact original bytes**: "ENOENT: no such file or directory, open 'refs/perf/dist/packs/manifest.json'" |
| tests/sim/simulation.test.ts | 0.9 | 27 | 0 | 0 |  |
| tools/audio/listen/master.test.mjs | 0.8 | 3 | 0 | 0 |  |
| tests/sim/drag.test.ts | 0.8 | 11 | 0 | 0 |  |
| src/client/characters/army/falls.test.ts | 0.7 | 9 | 0 | 0 |  |
| src/client/characters/army/mounts.test.ts | 0.7 | 3 | 0 | 6 | skipped: No built army pack |
| tools/city/heroes/strip-kit/detail.test.mjs | 0.7 | 4 | 0 | 0 |  |
| tests/sim/specialists.test.ts | 0.6 | 22 | 0 | 0 |  |
| tests/sim/phone.test.ts | 0.6 | 6 | 0 | 0 |  |
| tools/city/heroes/jc-kellam/effects.test.mjs | 0.6 | 3 | 0 | 0 |  |
| tests/sim/hook.test.ts | 0.6 | 8 | 0 | 0 |  |
| tests/stage/film/scenes.test.ts | 0.6 | 1 | 0 | 0 |  |
| tools/city/buildings/tile-breaks.test.ts | 0.6 | 2 | 0 | 0 |  |
| tests/sim/toss.test.ts | 0.6 | 10 | 0 | 0 |  |
| tests/sim/kick.test.ts | 0.6 | 12 | 0 | 0 |  |
| tests/sim/truck.test.ts | 0.6 | 6 | 0 | 0 |  |
| tests/sim/fifth.test.ts | 0.6 | 16 | 0 | 0 |  |
| tests/missions/c-signals.test.ts | 0.6 | 8 | 8 | 0 | **01-quiet-hours staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'road/house', + 'road/family', + 'road/jam', + 'road/shop', + 'road/bridge' + ]<br>**03-dine-in staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'horn' + ] - []<br>**04-new-year staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'mouth', + 'grilleA', + 'grilleB', + 'grilleS' + ] - []<br>**07-high-water staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'dam', + 'wedge0', + 'wedge1', + 'wedge2', + 'horn', + 'dam/breaks',<br>**08-command-performance staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'actors/rope' + ] - []<br>**13-bus-loop staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'film/topple' + ] - []<br>**14-office-hours staging cues have a description**: 'SIGNALS.md has no section for 14-office-hours'<br>**16-first-day staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'basket', + 'rack', + 'bar', + 'rope', + 'seat', + 'sky/opens', |
| src/client/characters/army/army.test.ts | 0.6 | 17 | 0 | 2 | skipped: No built army pack |
| tests/sim/fourth.test.ts | 0.6 | 14 | 0 | 0 |  |
| tests/sim/mission-tools.test.ts | 0.6 | 15 | 0 | 0 |  |
| tests/sim/charges.test.ts | 0.5 | 7 | 0 | 0 |  |
| tests/sim/interactions.test.ts | 0.5 | 9 | 0 | 0 |  |
| tests/sim/parking.test.ts | 0.5 | 13 | 0 | 0 |  |
| tests/render/lights.test.ts | 0.5 | 2 | 0 | 0 |  |
| tests/sim/burden.test.ts | 0.5 | 6 | 0 | 0 |  |
| tests/net/clock.test.ts | 0.5 | 0 | 1 | 0 | **after a checkpoint the players still know how long the act has been going**: the act is 15 ticks old, the players are told 55 55 !== 15 |
| tests/core/first-visit.test.ts | 0.4 | 2 | 0 | 0 |  |
| tests/sim/hero-sets.test.ts | 0.4 | 5 | 0 | 0 |  |
| tests/core/play.test.ts | 0.4 | 7 | 0 | 0 |  |
| tools/city/buildings/publish.test.ts | 0.4 | 5 | 0 | 0 |  |
| tests/stage/film/film.test.ts | 0.4 | 11 | 0 | 0 |  |
| tests/missions/opening.test.ts | 0.4 | 10 | 0 | 0 |  |
| tests/sim.test.ts | 0.4 | 2 | 0 | 0 |  |
| tools/city/buildings/hero.test.ts | 0.4 | 6 | 0 | 0 |  |
| tools/city/buildings/check-names.test.mjs | 0.4 | 3 | 0 | 0 |  |
| tools/city/heroes/stadium/runtime.test.mjs | 0.3 | 2 | 0 | 0 |  |
| src/client/combat/bake/flight.test.mjs | 0.3 | 3 | 0 | 0 |  |
| tools/city/buildings/mesh.test.ts | 0.2 | 4 | 0 | 0 |  |
| tests/lab/reports.test.ts | 0.2 | 1 | 0 | 0 |  |
| src/client/combat/bake/prediction.test.mjs | 0.2 | 3 | 0 | 0 |  |
| tools/city/buildings/furniture.test.ts | 0.2 | 2 | 0 | 0 |  |
| tools/city/heroes/dorm-kit/reflections.test.mjs | 0.1 | 2 | 0 | 0 |  |
| tests/core/names.test.ts | 0.1 | 2 | 0 | 0 |  |
| tools/city/buildings/pack.test.ts | 0.1 | 5 | 0 | 0 |  |
| src/client/combat/bake/feel.test.mjs | 0.1 | 3 | 0 | 0 |  |
| tests/core/save.test.ts | 0.1 | 2 | 0 | 0 |  |
| tests/lab/gather.test.ts | 0.1 | 2 | 0 | 0 |  |
