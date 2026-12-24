# Every test file

Written by `node tests/run.mjs --table`. 84 files: 723 pass, 13 fail, 8 skip, in 60 s with 4 at once.

| File | Seconds | Pass | Fail | Skip | What fails, or why it is left out |
|---|---|---|---|---|---|
| tests/missions/quiet-hours.test.ts | 17.1 | 5 | 0 | 0 |  |
| tests/net/pack.test.ts | 16.7 | 4 | 0 | 0 |  |
| tests/net/install.test.ts | 15.9 | 5 | 0 | 0 |  |
| tests/net/server.test.ts | 15.4 | 8 | 0 | 0 |  |
| tests/missions/gladiator.test.ts | 13.0 | 9 | 2 | 0 | **the evening reaches midnight and a way out with nobody lifting a hand**: 'evening/breaks'<br>**each way of breaking it works, once**: Expected values to be strictly equal: 'The bowl' !== 'Out' |
| tests/missions/water.test.ts | 12.9 | 7 | 0 | 0 |  |
| tests/missions/all.test.ts | 12.8 | 24 | 1 | 0 | **14-office-hours stands on ground that can be walked on**: Expected values to be strictly deep-equal: + actual - expected + [ + 'forge: roofmen is 11 m from ground they can walk to' + ] - [] |
| tests/sim/town.test.ts | 11.2 | 35 | 0 | 0 |  |
| tests/missions/explore.test.ts | 9.8 | 3 | 0 | 0 |  |
| tools/city/buildings/lots.test.ts | 8.8 | 4 | 0 | 0 |  |
| tools/city/buildings/stability.test.ts | 7.5 | 5 | 0 | 0 |  |
| tests/missions/command.test.ts | 7.0 | 5 | 1 | 0 | **every act has a finite picture, and every signal and prop a line in SIGNALS.md**: Expected values to be strictly deep-equal: + actual - expected + [ + 'actors/rope' + ] - [] |
| tools/city/buildings/facade.test.ts | 6.7 | 4 | 0 | 0 |  |
| tests/lab/picture.test.ts | 5.2 | 6 | 0 | 0 |  |
| tests/sim/pressure.test.ts | 3.9 | 12 | 0 | 0 |  |
| tests/characters/players-whole.test.ts | 3.9 | 1 | 0 | 0 |  |
| tests/missions/caught.test.ts | 3.9 | 4 | 0 | 0 |  |
| tests/missions/b-game.test.ts | 3.9 | 23 | 0 | 0 |  |
| tests/net/explore.test.ts | 3.9 | 1 | 0 | 0 |  |
| tests/missions/c-game.test.ts | 3.5 | 29 | 0 | 0 |  |
| tests/sim/course.test.ts | 3.4 | 14 | 0 | 0 |  |
| tools/city/heroes/strip-kit/access.test.mjs | 3.2 | 15 | 0 | 0 |  |
| tests/stage/stage.test.ts | 3.0 | 63 | 0 | 0 |  |
| tests/missions/strip.test.ts | 2.8 | 16 | 0 | 0 |  |
| tests/sim/nerve.test.ts | 2.5 | 6 | 0 | 0 |  |
| tests/net/codec.test.ts | 2.1 | 12 | 0 | 0 |  |
| tools/city/buildings/footprint.test.ts | 2.1 | 3 | 0 | 0 |  |
| tests/missions/west.test.ts | 1.9 | 12 | 0 | 0 |  |
| tests/sim/courage.test.ts | 1.8 | 8 | 0 | 0 |  |
| tests/sim/guide.test.ts | 1.8 | 2 | 0 | 0 |  |
| tools/city/buildings/shapes.test.ts | 1.7 | 1 | 0 | 0 |  |
| tests/sim/acts.test.ts | 1.7 | 22 | 0 | 0 |  |
| tests/lab/rules.test.ts | 1.6 | 8 | 0 | 0 |  |
| tests/lab/session.test.ts | 1.3 | 3 | 0 | 0 |  |
| tests/sim/water-and-traps.test.ts | 1.1 | 5 | 0 | 0 |  |
| tests/render/light.test.ts | 1.1 | 5 | 0 | 0 |  |
| tools/city/ground/height.test.ts | 1.0 | 13 | 0 | 0 |  |
| tests/sim/drag.test.ts | 1.0 | 11 | 0 | 0 |  |
| tools/perf/load.test.mjs | 1.0 | 5 | 1 | 0 | **first-view texture chains and every sound resolve to the exact original bytes**: "ENOENT: no such file or directory, open 'refs/perf/dist/packs/manifest.json'" |
| tests/sim/simulation.test.ts | 0.9 | 27 | 0 | 0 |  |
| tests/sim/specialists.test.ts | 0.8 | 22 | 0 | 0 |  |
| src/client/characters/army/mounts.test.ts | 0.8 | 3 | 0 | 6 | skipped: No built army pack |
| tools/city/buildings/tile-breaks.test.ts | 0.8 | 2 | 0 | 0 |  |
| tools/audio/listen/master.test.mjs | 0.7 | 3 | 0 | 0 |  |
| tests/sim/fourth.test.ts | 0.7 | 14 | 0 | 0 |  |
| tests/sim/toss.test.ts | 0.7 | 10 | 0 | 0 |  |
| tests/missions/c-signals.test.ts | 0.7 | 8 | 8 | 0 | **01-quiet-hours staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'road/house', + 'road/family', + 'road/jam', + 'road/shop', + 'road/bridge' + ]<br>**03-dine-in staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'horn' + ] - []<br>**04-new-year staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'mouth', + 'grilleA', + 'grilleB', + 'grilleS' + ] - []<br>**07-high-water staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'dam', + 'wedge0', + 'wedge1', + 'wedge2', + 'horn', + 'dam/breaks',<br>**08-command-performance staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'actors/rope' + ] - []<br>**13-bus-loop staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'film/topple' + ] - []<br>**14-office-hours staging cues have a description**: 'SIGNALS.md has no section for 14-office-hours'<br>**16-first-day staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'basket', + 'rack', + 'bar', + 'rope', + 'seat', + 'sky/opens', |
| tools/city/heroes/jc-kellam/effects.test.mjs | 0.7 | 3 | 0 | 0 |  |
| tests/sim/truck.test.ts | 0.7 | 6 | 0 | 0 |  |
| tests/sim/hook.test.ts | 0.7 | 8 | 0 | 0 |  |
| tools/city/heroes/strip-kit/detail.test.mjs | 0.6 | 4 | 0 | 0 |  |
| src/client/characters/army/army.test.ts | 0.6 | 17 | 0 | 2 | skipped: No built army pack |
| tests/sim/mission-tools.test.ts | 0.6 | 15 | 0 | 0 |  |
| src/client/characters/army/falls.test.ts | 0.6 | 9 | 0 | 0 |  |
| tests/sim/kick.test.ts | 0.6 | 12 | 0 | 0 |  |
| tests/sim/fifth.test.ts | 0.6 | 16 | 0 | 0 |  |
| tools/city/buildings/publish.test.ts | 0.6 | 5 | 0 | 0 |  |
| tests/sim/phone.test.ts | 0.6 | 6 | 0 | 0 |  |
| tests/stage/film/scenes.test.ts | 0.6 | 1 | 0 | 0 |  |
| tests/sim/charges.test.ts | 0.5 | 7 | 0 | 0 |  |
| tests/sim/parking.test.ts | 0.5 | 13 | 0 | 0 |  |
| tests/sim/interactions.test.ts | 0.5 | 9 | 0 | 0 |  |
| tests/core/play.test.ts | 0.4 | 7 | 0 | 0 |  |
| tests/core/first-visit.test.ts | 0.4 | 2 | 0 | 0 |  |
| tools/city/buildings/hero.test.ts | 0.4 | 6 | 0 | 0 |  |
| tests/stage/film/film.test.ts | 0.4 | 11 | 0 | 0 |  |
| tests/render/lights.test.ts | 0.4 | 2 | 0 | 0 |  |
| tests/sim/burden.test.ts | 0.4 | 6 | 0 | 0 |  |
| tools/city/buildings/check-names.test.mjs | 0.4 | 3 | 0 | 0 |  |
| tests/missions/opening.test.ts | 0.4 | 10 | 0 | 0 |  |
| tests/sim/hero-sets.test.ts | 0.4 | 5 | 0 | 0 |  |
| tools/city/buildings/mesh.test.ts | 0.3 | 4 | 0 | 0 |  |
| src/client/combat/bake/flight.test.mjs | 0.3 | 3 | 0 | 0 |  |
| tests/sim.test.ts | 0.3 | 2 | 0 | 0 |  |
| tools/city/heroes/stadium/runtime.test.mjs | 0.3 | 2 | 0 | 0 |  |
| src/client/combat/bake/prediction.test.mjs | 0.2 | 3 | 0 | 0 |  |
| tools/city/buildings/furniture.test.ts | 0.2 | 2 | 0 | 0 |  |
| tools/city/heroes/dorm-kit/reflections.test.mjs | 0.2 | 2 | 0 | 0 |  |
| tests/lab/reports.test.ts | 0.2 | 1 | 0 | 0 |  |
| tools/city/buildings/pack.test.ts | 0.2 | 5 | 0 | 0 |  |
| tests/core/names.test.ts | 0.2 | 2 | 0 | 0 |  |
| tests/lab/gather.test.ts | 0.1 | 2 | 0 | 0 |  |
| src/client/combat/bake/feel.test.mjs | 0.1 | 3 | 0 | 0 |  |
| tests/core/save.test.ts | 0.1 | 2 | 0 | 0 |  |
