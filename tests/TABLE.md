# Every test file

Written by `node tests/run.mjs --table`. 138 files: 1032 pass, 9 fail, 16 skip, in 271 s with 4 at once.

| File | Seconds | Pass | Fail | Skip | What fails, or why it is left out |
|---|---|---|---|---|---|
| tests/missions/quiet-hours.test.ts | 139.9 | 4 | 1 | 0 | **nobody starts with a gun, and three of them can be found at home**: Expected values to be strictly deep-equal: + actual - expected [ 'doubleBarrel', - 'huntingRifle', 'pistol', 'pumpShotgun' ] |
| tests/missions/epiphany.test.ts | 89.9 | 32 | 0 | 0 |  |
| tools/city/buildings/doors.test.ts | 64.0 | 1 | 0 | 0 |  |
| tools/city/buildings/roofs.test.ts | 61.7 | 3 | 0 | 0 |  |
| tests/missions/top-down-4.test.ts | 49.5 | 1 | 0 | 0 |  |
| tests/missions/top-down.test.ts | 39.3 | 18 | 1 | 0 | **the one who joins late starts beside a friend, and the tower waits for him as well**: Expected values to be strictly equal: 75 !== 100 |
| tools/city/buildings/fronts.test.ts | 34.7 | 4 | 0 | 0 |  |
| tests/missions/gladiator.test.ts | 34.2 | 12 | 0 | 0 |  |
| tools/city/buildings/yards.test.ts | 27.8 | 3 | 0 | 0 |  |
| tests/missions/every-2.test.ts | 22.5 | 6 | 0 | 0 |  |
| tests/missions/top-down-2.test.ts | 22.2 | 1 | 0 | 0 |  |
| tests/missions/every-1.test.ts | 21.9 | 6 | 0 | 0 |  |
| tests/lab/balance.test.ts | 20.5 | 2 | 0 | 0 |  |
| tests/missions/all.test.ts | 17.7 | 29 | 0 | 0 |  |
| tests/lab/moments.test.ts | 17.0 | 17 | 0 | 0 |  |
| tests/missions/top-down-1.test.ts | 16.9 | 1 | 0 | 0 |  |
| tests/net/server.test.ts | 15.2 | 7 | 1 | 0 | **online**: '1 subtest failed' |
| tests/missions/every-6.test.ts | 15.1 | 6 | 0 | 0 |  |
| tests/missions/every-5.test.ts | 14.4 | 6 | 0 | 0 |  |
| tests/missions/every-7.test.ts | 14.1 | 6 | 0 | 0 |  |
| tests/sim/town.test.ts | 13.9 | 39 | 0 | 0 |  |
| tests/missions/every-8.test.ts | 13.8 | 6 | 0 | 0 |  |
| tests/missions/every-3.test.ts | 13.7 | 6 | 0 | 0 |  |
| tests/missions/explore.test.ts | 12.7 | 3 | 0 | 0 |  |
| tests/missions/water.test.ts | 11.7 | 7 | 0 | 0 |  |
| tests/net/install.test.ts | 11.7 | 5 | 0 | 0 |  |
| tests/sim/director.test.ts | 11.0 | 9 | 0 | 0 |  |
| tools/city/buildings/stability.test.ts | 9.9 | 5 | 0 | 0 |  |
| tools/city/buildings/lots.test.ts | 9.9 | 4 | 0 | 0 |  |
| tests/missions/first-day.test.ts | 9.4 | 14 | 0 | 0 |  |
| tests/missions/every-4.test.ts | 8.8 | 6 | 0 | 0 |  |
| tests/net/pack.test.ts | 8.3 | 4 | 0 | 0 |  |
| tests/missions/command.test.ts | 7.7 | 6 | 0 | 0 |  |
| tools/city/buildings/facade.test.ts | 7.1 | 4 | 0 | 0 |  |
| tools/city/heroes/quad-evans/places.test.ts | 5.8 | 9 | 0 | 0 |  |
| tests/lab/picture.test.ts | 5.1 | 6 | 0 | 0 |  |
| tests/missions/b-game.test.ts | 5.1 | 11 | 0 | 0 |  |
| tools/city/buildings/strip.test.ts | 4.7 | 6 | 0 | 0 |  |
| tests/missions/caught.test.ts | 4.3 | 4 | 0 | 0 |  |
| tests/missions/west.test.ts | 4.0 | 9 | 0 | 0 |  |
| tools/city/buildings/works.test.ts | 3.5 | 3 | 0 | 0 |  |
| tests/sim/course.test.ts | 3.5 | 20 | 0 | 0 |  |
| tests/sim/pressure.test.ts | 3.4 | 13 | 0 | 0 |  |
| tests/stage/stage.test.ts | 3.3 | 51 | 1 | 5 | **12-quiet-floor starts from any act without stale props**: names draws two things under one name + actual - expected + [ + 'benchLamp' + ] - []<br>skipped: 09-top-down is made of acts now, the objectives this test stands in are gone<br>skipped: 12-quiet-floor is made of acts now, the objectives this test stands in are gone |
| tests/net/explore.test.ts | 3.2 | 1 | 0 | 0 |  |
| tests/missions/strip.test.ts | 3.0 | 16 | 0 | 0 |  |
| tools/city/heroes/quad-derrick/places.test.ts | 2.6 | 3 | 0 | 0 |  |
| tests/render/mains.test.ts | 2.6 | 5 | 0 | 0 |  |
| tests/sim/nerve.test.ts | 2.6 | 7 | 0 | 0 |  |
| tools/city/heroes/quad-academic/places.test.ts | 2.5 | 7 | 0 | 0 |  |
| tools/city/heroes/old-main/places.test.ts | 2.4 | 5 | 0 | 0 |  |
| tools/city/heroes/strip-kit/access.test.mjs | 2.3 | 15 | 0 | 0 |  |
| tools/city/heroes/quad-trauth-huffman/places.test.ts | 2.2 | 7 | 0 | 0 |  |
| tests/sim/squad.test.ts | 2.1 | 4 | 0 | 0 |  |
| tests/sim/courage.test.ts | 2.0 | 8 | 0 | 0 |  |
| tools/city/buildings/footprint.test.ts | 2.0 | 3 | 0 | 0 |  |
| tests/sim/control.test.ts | 2.0 | 1 | 0 | 0 |  |
| tests/missions/quiet-floor.test.ts | 2.0 | 10 | 0 | 0 |  |
| tests/lab/rules.test.ts | 1.9 | 10 | 0 | 0 |  |
| tools/city/heroes/quad-nueces/places.test.ts | 1.8 | 7 | 0 | 0 |  |
| tests/net/codec.test.ts | 1.8 | 12 | 0 | 0 |  |
| tests/missions/office.test.ts | 1.8 | 9 | 0 | 0 |  |
| tests/sim/herd.test.ts | 1.6 | 8 | 0 | 0 |  |
| tests/missions/gym.test.ts | 1.6 | 11 | 0 | 0 |  |
| tools/city/heroes/quad-math/places.test.ts | 1.6 | 3 | 0 | 0 |  |
| tools/city/heroes/quad-taylor-murphy/places.test.ts | 1.6 | 7 | 0 | 0 |  |
| tools/city/heroes/quad-comal/places.test.ts | 1.6 | 3 | 0 | 0 |  |
| tests/lab/session.test.ts | 1.5 | 3 | 0 | 0 |  |
| tests/sim/guide.test.ts | 1.5 | 2 | 0 | 0 |  |
| tools/guard/guard.test.mjs | 1.5 | 1 | 0 | 0 |  |
| tests/sim/acts.test.ts | 1.5 | 22 | 0 | 0 |  |
| tools/city/heroes/quad-lampasas/places.test.ts | 1.5 | 7 | 0 | 0 |  |
| tools/city/heroes/quad-brazos/places.test.ts | 1.4 | 7 | 0 | 0 |  |
| tools/city/buildings/shapes.test.ts | 1.3 | 1 | 0 | 0 |  |
| tests/sim/bands.test.ts | 1.3 | 7 | 0 | 0 |  |
| tests/lab/numbers.test.ts | 1.2 | 9 | 0 | 0 |  |
| tests/sim/big.test.ts | 1.1 | 8 | 0 | 0 |  |
| tests/lab/judge.test.ts | 1.1 | 5 | 0 | 0 |  |
| tests/sim/water-and-traps.test.ts | 1.0 | 5 | 0 | 0 |  |
| tests/sim/simulation.test.ts | 1.0 | 27 | 0 | 0 |  |
| tools/city/ground/height.test.ts | 0.9 | 13 | 0 | 0 |  |
| tests/render/light.test.ts | 0.8 | 5 | 0 | 0 |  |
| tests/sim/slabs.test.ts | 0.7 | 3 | 0 | 0 |  |
| tests/sim/drag.test.ts | 0.7 | 11 | 0 | 0 |  |
| tests/sim/phone.test.ts | 0.7 | 6 | 0 | 0 |  |
| tools/perf/load.test.mjs | 0.7 | 5 | 0 | 1 | skipped: refs/perf/dist is not here, it stays on the Mac |
| tests/sim/specialists.test.ts | 0.7 | 22 | 0 | 0 |  |
| tools/audio/listen/master.test.mjs | 0.7 | 3 | 0 | 0 |  |
| tools/city/heroes/strip-kit/detail.test.mjs | 0.6 | 4 | 0 | 0 |  |
| src/client/characters/army/mounts.test.ts | 0.6 | 3 | 0 | 6 | skipped: No built army pack |
| tests/sim/toss.test.ts | 0.6 | 10 | 0 | 0 |  |
| tools/city/buildings/tile-breaks.test.ts | 0.6 | 2 | 0 | 0 |  |
| src/client/characters/army/falls.test.ts | 0.6 | 9 | 0 | 0 |  |
| tests/sim/hook.test.ts | 0.6 | 8 | 0 | 0 |  |
| tests/missions/c-signals.test.ts | 0.6 | 13 | 3 | 0 | **01-quiet-hours staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'leads', + 'office/cables', + 'run/stone', + 'run/door' + ] - []<br>**03-dine-in staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'horn' + ] - []<br>**04-new-year staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'mouth', + 'grilleA', + 'grilleB', + 'grilleS' + ] - [] |
| tests/sim/mission-tools.test.ts | 0.6 | 15 | 0 | 0 |  |
| tests/stage/film/scenes.test.ts | 0.6 | 2 | 0 | 0 |  |
| tests/missions/c-game.test.ts | 0.5 | 8 | 0 | 0 |  |
| src/client/characters/army/army.test.ts | 0.5 | 17 | 0 | 2 | skipped: No built army pack |
| tests/sim/hero-sets.test.ts | 0.5 | 5 | 0 | 0 |  |
| tests/sim/fourth.test.ts | 0.5 | 14 | 0 | 0 |  |
| tests/stage/speakers.test.ts | 0.5 | 0 | 1 | 0 | **what a player says comes out of a player, not out of the goal**: Expected values to be strictly deep-equal: + actual - expected + [ + '01-quiet-hours: player speaks 149 m from the players', + '02-toll-road: player speaks 149  |
| tests/sim/charges.test.ts | 0.5 | 7 | 0 | 0 |  |
| tests/sim/parking.test.ts | 0.5 | 13 | 0 | 0 |  |
| tools/city/heroes/jc-kellam/effects.test.mjs | 0.5 | 3 | 0 | 0 |  |
| tools/city/buildings/hero.test.ts | 0.5 | 6 | 0 | 0 |  |
| tests/sim/truck.test.ts | 0.5 | 6 | 0 | 0 |  |
| tests/sim/fifth.test.ts | 0.5 | 16 | 0 | 0 |  |
| tests/core/first-visit.test.ts | 0.5 | 2 | 0 | 0 |  |
| tools/city/buildings/publish.test.ts | 0.5 | 5 | 0 | 0 |  |
| tests/sim/burden.test.ts | 0.4 | 6 | 0 | 0 |  |
| tests/sim/interactions.test.ts | 0.4 | 8 | 0 | 0 |  |
| tests/missions/opening.test.ts | 0.4 | 10 | 0 | 0 |  |
| tests/core/play.test.ts | 0.4 | 7 | 0 | 0 |  |
| tests/sim/armour.test.ts | 0.4 | 3 | 0 | 0 |  |
| tools/city/buildings/check-names.test.mjs | 0.4 | 3 | 0 | 0 |  |
| tests/sim/kick.test.ts | 0.4 | 12 | 0 | 0 |  |
| tests/sim.test.ts | 0.4 | 2 | 0 | 0 |  |
| tests/stage/film/film.test.ts | 0.4 | 19 | 0 | 0 |  |
| src/client/characters/army/life.test.ts | 0.4 | 1 | 0 | 1 | skipped: No built army pack |
| tests/render/lights.test.ts | 0.3 | 2 | 0 | 0 |  |
| tools/city/heroes/stadium/runtime.test.mjs | 0.3 | 2 | 0 | 0 |  |
| src/client/combat/bake/flight.test.mjs | 0.3 | 3 | 0 | 0 |  |
| tests/net/clock.test.ts | 0.3 | 2 | 0 | 0 |  |
| tests/sim/occupied.test.ts | 0.3 | 1 | 1 | 0 | **no building is held by the army in a mission that has not asked for it**: 'only 3 buildings have the set' |
| tools/city/buildings/mesh.test.ts | 0.3 | 4 | 0 | 0 |  |
| tests/lab/reports.test.ts | 0.2 | 1 | 0 | 0 |  |
| tools/city/buildings/furniture.test.ts | 0.2 | 2 | 0 | 0 |  |
| src/client/combat/bake/prediction.test.mjs | 0.2 | 3 | 0 | 0 |  |
| tools/city/heroes/dorm-kit/reflections.test.mjs | 0.2 | 2 | 0 | 0 |  |
| tools/city/buildings/pack.test.ts | 0.2 | 5 | 0 | 0 |  |
| tests/lab/anatomy.test.ts | 0.2 | 6 | 0 | 0 |  |
| src/client/characters/army/shock.test.ts | 0.2 | 2 | 0 | 0 |  |
| src/client/combat/bake/feel.test.mjs | 0.1 | 3 | 0 | 0 |  |
| tests/core/names.test.ts | 0.1 | 2 | 0 | 0 |  |
| tests/core/save.test.ts | 0.1 | 2 | 0 | 0 |  |
| tests/lab/gather.test.ts | 0.1 | 2 | 0 | 0 |  |
| tests/characters/players-whole.test.ts | 0.1 | 0 | 0 | 1 | skipped: the players built here are older than this program: raghav_home is missing |
