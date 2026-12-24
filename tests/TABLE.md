# Every test file

Written by `node tests/run.mjs --table`. 175 files: 1380 pass, 14 fail, 20 skip, in 253 s with 4 at once.

| File | Seconds | Pass | Fail | Skip | What fails, or why it is left out |
|---|---|---|---|---|---|
| tests/missions/epiphany.test.ts | 68.5 | 32 | 0 | 0 |  |
| tools/city/buildings/doors.test.ts tools/city/buildings/roofs.test.ts tools/city/buildings/fronts.test.ts | 67.5 | 8 | 0 | 0 |  |
| tests/missions/quiet-hours.test.ts | 46.1 | 5 | 0 | 0 |  |
| tests/missions/still-water.test.ts | 42.3 | 26 | 0 | 0 |  |
| tests/missions/top-down.test.ts | 34.7 | 19 | 0 | 0 |  |
| tests/missions/gladiator.test.ts | 33.3 | 14 | 1 | 0 | **the evening reaches midnight and a way out with nobody lifting a hand**: The expression evaluated to a falsy value: assert.ok(said.includes('stadium/encore') && said.includes('complete')) |
| tests/missions/dine-in.test.ts | 32.7 | 30 | 0 | 0 |  |
| tests/missions/top-down-4.test.ts | 30.8 | 1 | 0 | 0 |  |
| tests/sim/answers-shapes.test.ts | 30.3 | 7 | 0 | 0 |  |
| tools/city/buildings/yards.test.ts | 30.2 | 3 | 0 | 0 |  |
| tests/lab/balance.test.ts | 23.6 | 3 | 0 | 0 |  |
| tools/city/heroes/quad-evans/places.test.ts | 23.3 | 9 | 0 | 0 |  |
| tests/missions/every-1.test.ts | 20.7 | 6 | 0 | 0 |  |
| tests/missions/every-2.test.ts | 19.6 | 6 | 0 | 0 |  |
| tests/missions/top-down-2.test.ts | 18.5 | 1 | 0 | 0 |  |
| tests/missions/all.test.ts | 17.6 | 30 | 0 | 0 |  |
| tests/net/server.test.ts | 15.8 | 8 | 0 | 0 |  |
| tests/missions/every-8.test.ts | 15.4 | 6 | 0 | 0 |  |
| tests/lab/moments.test.ts | 15.0 | 18 | 0 | 0 |  |
| tests/sim/answers-fair.test.ts | 14.9 | 5 | 0 | 0 |  |
| tests/missions/top-down-1.test.ts | 14.6 | 1 | 0 | 0 |  |
| tests/missions/every-6.test.ts | 14.4 | 6 | 0 | 0 |  |
| tests/sim/director.test.ts | 14.4 | 12 | 0 | 0 |  |
| tests/missions/every-7.test.ts | 13.6 | 6 | 0 | 0 |  |
| tests/sim/town.test.ts | 13.0 | 39 | 0 | 0 |  |
| tests/missions/explore.test.ts | 12.6 | 3 | 0 | 0 |  |
| tests/missions/water.test.ts | 12.5 | 7 | 0 | 0 |  |
| tests/missions/every-3.test.ts | 11.8 | 6 | 0 | 0 |  |
| tools/city/buildings/lots.test.ts | 10.9 | 4 | 0 | 0 |  |
| tests/net/install.test.ts | 10.8 | 5 | 0 | 0 |  |
| tests/sim/groups-director.test.ts | 10.2 | 10 | 0 | 0 |  |
| tests/missions/every-5.test.ts | 9.9 | 6 | 0 | 0 |  |
| tests/net/pack.test.ts | 8.8 | 4 | 0 | 0 |  |
| tests/missions/first-day.test.ts | 8.6 | 14 | 0 | 0 |  |
| tools/city/buildings/stability.test.ts | 8.6 | 5 | 0 | 0 |  |
| tests/missions/every-4.test.ts | 8.1 | 6 | 0 | 0 |  |
| tools/audio/listen/core.test.mjs | 7.8 | 12 | 0 | 0 |  |
| tests/sim/boss-yards.test.ts | 7.5 | 7 | 0 | 0 |  |
| tests/sim/groups-all.test.ts | 6.9 | 42 | 0 | 0 |  |
| tests/missions/command.test.ts | 6.9 | 6 | 0 | 0 |  |
| tools/city/buildings/facade.test.ts | 6.4 | 4 | 0 | 0 |  |
| tests/sim/answers.test.ts | 5.9 | 8 | 0 | 0 |  |
| tools/city/buildings/strip.test.ts | 5.5 | 6 | 0 | 0 |  |
| tools/city/buildings/works.test.ts | 5.4 | 3 | 0 | 0 |  |
| tools/city/heroes/old-main/places.test.ts | 5.3 | 5 | 0 | 0 |  |
| tests/lab/picture.test.ts | 5.1 | 6 | 0 | 0 |  |
| tests/missions/west.test.ts | 4.8 | 9 | 0 | 0 |  |
| tests/sim/pressure.test.ts | 4.5 | 13 | 0 | 0 |  |
| tests/missions/caught.test.ts | 4.5 | 4 | 0 | 0 |  |
| tests/stage/stage.test.ts | 4.5 | 50 | 1 | 6 | **12-quiet-floor starts from any act without stale props**: names draws two things under one name + actual - expected + [ + 'benchLamp' + ] - []<br>skipped: 09-top-down is made of acts now, the objectives this test stands in are gone<br>skipped: 05-still-water is made of acts now, the objectives this test stands in are gone<br>skipped: 12-quiet-floor is made of acts now, the objectives this test stands in are gone |
| tools/city/heroes/quad-trauth-huffman/places.test.ts | 4.4 | 13 | 0 | 0 |  |
| tests/sim/habits.test.ts | 4.1 | 16 | 0 | 0 |  |
| tests/missions/b-game.test.ts | 4.0 | 11 | 0 | 0 |  |
| tests/net/explore.test.ts | 4.0 | 1 | 0 | 0 |  |
| tests/sim/course.test.ts | 3.8 | 22 | 0 | 0 |  |
| tools/city/heroes/quad-taylor-murphy/places.test.ts | 3.2 | 7 | 0 | 0 |  |
| tests/missions/quiet-floor.test.ts | 3.0 | 10 | 0 | 0 |  |
| tools/city/heroes/quad-academic/places.test.ts | 2.9 | 7 | 0 | 0 |  |
| tests/sim/nerve.test.ts | 2.9 | 7 | 0 | 0 |  |
| tests/render/mains.test.ts | 2.9 | 5 | 0 | 0 |  |
| tools/city/heroes/quad-derrick/places.test.ts | 2.8 | 3 | 0 | 0 |  |
| tests/missions/strip.test.ts | 2.8 | 13 | 0 | 0 |  |
| tests/sim/boss-basis.test.ts | 2.6 | 23 | 0 | 0 |  |
| tools/city/heroes/quad-lampasas/places.test.ts | 2.6 | 13 | 0 | 0 |  |
| tests/net/codec.test.ts | 2.5 | 12 | 0 | 0 |  |
| tests/lab/rules.test.ts | 2.4 | 10 | 0 | 0 |  |
| tests/sim/boss-rules.test.ts | 2.4 | 12 | 0 | 0 |  |
| tests/missions/office.test.ts | 2.4 | 9 | 0 | 0 |  |
| tests/sim/courage.test.ts | 2.3 | 8 | 0 | 0 |  |
| tools/city/heroes/quad-nueces/places.test.ts | 2.2 | 7 | 0 | 0 |  |
| tools/city/buildings/footprint.test.ts | 2.1 | 3 | 0 | 0 |  |
| tests/sim/control.test.ts | 2.0 | 1 | 0 | 0 |  |
| tools/city/heroes/strip-kit/access.test.mjs | 2.0 | 15 | 0 | 0 |  |
| tools/guard/guard.test.mjs | 1.9 | 1 | 0 | 0 |  |
| tests/sim/squad.test.ts | 1.9 | 4 | 0 | 0 |  |
| tests/sim/guide.test.ts | 1.9 | 2 | 0 | 0 |  |
| tests/sim/herd.test.ts | 1.8 | 8 | 0 | 0 |  |
| tools/city/heroes/quad-math/places.test.ts | 1.8 | 3 | 0 | 0 |  |
| tests/sim/boss-rider.test.ts | 1.7 | 10 | 0 | 0 |  |
| tests/sim/big.test.ts | 1.7 | 9 | 0 | 0 |  |
| tests/sim/groups-archers.test.ts | 1.7 | 7 | 0 | 0 |  |
| tools/city/heroes/quad-comal/places.test.ts | 1.7 | 3 | 0 | 0 |  |
| tools/city/buildings/shapes.test.ts | 1.7 | 1 | 0 | 0 |  |
| tests/sim/groups-engineers.test.ts | 1.7 | 6 | 0 | 0 |  |
| tests/missions/gym.test.ts | 1.6 | 11 | 0 | 0 |  |
| tests/sim/acts.test.ts | 1.6 | 22 | 0 | 0 |  |
| tests/sim/groups-shields.test.ts | 1.6 | 8 | 0 | 0 |  |
| tools/city/heroes/quad-brazos/places.test.ts | 1.5 | 7 | 0 | 0 |  |
| tests/lab/session.test.ts | 1.5 | 3 | 0 | 0 |  |
| tests/sim/groups-smoke.test.ts | 1.4 | 5 | 0 | 0 |  |
| tests/sim/boss-herald.test.ts | 1.4 | 12 | 0 | 0 |  |
| tests/sim/groups-hooks.test.ts | 1.3 | 7 | 0 | 0 |  |
| tests/sim/groups-drum.test.ts | 1.3 | 6 | 0 | 0 |  |
| tests/lab/numbers.test.ts | 1.3 | 9 | 0 | 0 |  |
| tests/sim/water-and-traps.test.ts | 1.2 | 5 | 0 | 0 |  |
| tests/sim/boss-archivist.test.ts | 1.2 | 14 | 0 | 0 |  |
| tests/sim/simulation.test.ts | 1.1 | 27 | 0 | 0 |  |
| tests/sim/groups-riders.test.ts | 1.1 | 5 | 0 | 0 |  |
| tools/perf/load.test.mjs | 1.1 | 5 | 0 | 1 | skipped: refs/perf/dist is not here, it stays on the Mac |
| tools/audio/listen/crowd.test.mjs | 1.0 | 5 | 0 | 0 |  |
| tests/sim/bands.test.ts | 1.0 | 7 | 0 | 0 |  |
| tests/sim/groups-falcon.test.ts | 1.0 | 5 | 0 | 0 |  |
| tools/city/ground/height.test.ts | 1.0 | 13 | 0 | 0 |  |
| tests/lab/judge.test.ts | 1.0 | 5 | 0 | 0 |  |
| tests/render/light.test.ts | 1.0 | 5 | 0 | 0 |  |
| tests/sim/drag.test.ts | 1.0 | 11 | 0 | 0 |  |
| tests/sim/specialists.test.ts | 1.0 | 21 | 1 | 0 | **contingents change movement and the Guild breaks through occupied buildings**: Expected values to be strictly equal: 100 !== 0 |
| src/client/world/buildings/debris.test.ts | 0.9 | 3 | 0 | 0 |  |
| tests/sim/groups-unseen.test.ts | 0.9 | 2 | 0 | 0 |  |
| tests/lab/quiet.test.ts | 0.9 | 4 | 0 | 0 |  |
| src/client/characters/army/mounts.test.ts | 0.9 | 3 | 0 | 6 | skipped: No built army pack |
| tests/sim/toss.test.ts | 0.9 | 10 | 0 | 0 |  |
| tests/sim/slabs.test.ts | 0.9 | 3 | 0 | 0 |  |
| tests/sim/shock.test.ts | 0.8 | 4 | 0 | 0 |  |
| tools/city/buildings/tile-breaks.test.ts | 0.8 | 2 | 0 | 0 |  |
| tests/sim/groups-hears.test.ts | 0.8 | 2 | 0 | 0 |  |
| tests/sim/groups-ride.test.ts | 0.8 | 1 | 0 | 0 |  |
| tests/sim/phone.test.ts | 0.8 | 6 | 0 | 0 |  |
| src/client/characters/army/falls.test.ts | 0.8 | 9 | 0 | 0 |  |
| tests/missions/c-signals.test.ts | 0.8 | 14 | 2 | 0 | **01-quiet-hours staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'leads' + ] - []<br>**04-new-year staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'mouth', + 'grilleA', + 'grilleB', + 'grilleS' + ] - [] |
| tests/sim/hook.test.ts | 0.8 | 8 | 0 | 0 |  |
| tests/sim/mission-tools.test.ts | 0.7 | 15 | 0 | 0 |  |
| tests/missions/c-game.test.ts | 0.7 | 8 | 0 | 0 |  |
| tests/sim/boss-champion.test.ts | 0.7 | 4 | 0 | 0 |  |
| tests/sim/fourth.test.ts | 0.7 | 13 | 1 | 0 | **stuck distant ranks find space around a barricade instead of walking in place**: The expression evaluated to a falsy value: assert.ok((g.s.counters['sim/flank'] ?? 0) + (g.s.counters['sim/replan'] ?? 0) > 0) |
| tests/stage/speakers.test.ts | 0.7 | 0 | 1 | 0 | **what a player says comes out of a player, not out of the goal**: Expected values to be strictly deep-equal: + actual - expected + [ + '01-quiet-hours: player speaks 149 m from the players', + '02-toll-road: player speaks 149  |
| tests/sim/parking.test.ts | 0.7 | 12 | 1 | 0 | **an ordinary rank routes around the bumper and a penitent charges across the roof**: The expression evaluated to a falsy value: assert.ok(side > 2) |
| tests/stage/film/scenes.test.ts | 0.7 | 2 | 0 | 0 |  |
| tools/audio/listen/music.test.mjs | 0.7 | 4 | 0 | 0 |  |
| tools/city/heroes/jc-kellam/effects.test.mjs | 0.7 | 3 | 0 | 0 |  |
| tests/sim/kick.test.ts | 0.7 | 12 | 0 | 0 |  |
| tests/missions/opening.test.ts | 0.7 | 5 | 5 | 0 | **each watch responds at most once and a broken hull leaves an exit**: The expression evaluated to a falsy value: assert.ok(index >= 0)<br>**a hard wake breaks the patrol stealth route and the boat remains usable**: The expression evaluated to a falsy value: assert.ok(index >= 0)<br>**the propeller cannot foul outside the drifting zone or strand a drifting crew**: The expression evaluated to a falsy value: assert.ok(index >= 0)<br>**taking the glass boat early trades the keys for a pursuit**: The expression evaluated to a falsy value: assert.ok(index >= 0)<br>**the searchlight passes above a crouched player in the hall**: The expression evaluated to a falsy value: assert.ok(index >= 0) |
| src/client/characters/army/army.test.ts | 0.6 | 17 | 0 | 2 | skipped: No built army pack |
| tests/sim/fifth.test.ts | 0.6 | 16 | 0 | 0 |  |
| tools/city/buildings/publish.test.ts | 0.6 | 5 | 0 | 0 |  |
| tests/sim/interactions.test.ts | 0.6 | 8 | 0 | 0 |  |
| tests/sim/armour.test.ts | 0.6 | 3 | 0 | 0 |  |
| tests/sim/hero-sets.test.ts | 0.6 | 5 | 0 | 0 |  |
| tests/sim/truck.test.ts | 0.6 | 6 | 0 | 0 |  |
| tests/sim/charges.test.ts | 0.6 | 7 | 0 | 0 |  |
| tests/sim/burden.test.ts | 0.6 | 6 | 0 | 0 |  |
| tools/city/heroes/strip-kit/detail.test.mjs | 0.6 | 4 | 0 | 0 |  |
| tests/core/first-visit.test.ts | 0.5 | 2 | 0 | 0 |  |
| tests/core/play.test.ts | 0.5 | 7 | 0 | 0 |  |
| tests/stage/film/film.test.ts | 0.5 | 19 | 0 | 0 |  |
| src/client/characters/army/life.test.ts | 0.5 | 1 | 0 | 1 | skipped: No built army pack |
| tools/audio/listen/picture.test.mjs | 0.5 | 5 | 1 | 0 | **sixteen missions, no two alike, and nothing in them that does not exist**: "ENOENT: no such file or directory, open '/home/user/king-of-marcos/reports/standin-audio/sounds.json'" |
| tests/core/crowd-camera.test.ts | 0.4 | 1 | 0 | 0 |  |
| tools/city/buildings/hero.test.ts | 0.4 | 6 | 0 | 0 |  |
| tests/render/lights.test.ts | 0.4 | 2 | 0 | 0 |  |
| tests/sim.test.ts | 0.4 | 2 | 0 | 0 |  |
| tools/audio/listen/calls.test.mjs | 0.4 | 9 | 0 | 1 | skipped: no pack here: tools/cloud/setup.sh --audio |
| tools/city/heroes/stadium/runtime.test.mjs | 0.4 | 2 | 0 | 0 |  |
| tools/city/buildings/check-names.test.mjs | 0.4 | 3 | 0 | 0 |  |
| tools/audio/listen/exact.test.mjs | 0.4 | 4 | 0 | 0 |  |
| src/client/combat/bake/flight.test.mjs | 0.4 | 3 | 0 | 0 |  |
| tests/net/clock.test.ts | 0.3 | 2 | 0 | 0 |  |
| tools/audio/listen/rooms.test.mjs | 0.3 | 5 | 0 | 0 |  |
| tests/net/habits.test.ts | 0.3 | 1 | 0 | 0 |  |
| tests/lab/reports.test.ts | 0.3 | 1 | 0 | 0 |  |
| tools/city/buildings/mesh.test.ts | 0.3 | 4 | 0 | 0 |  |
| src/client/combat/bake/prediction.test.mjs | 0.2 | 3 | 0 | 0 |  |
| tools/city/buildings/furniture.test.ts | 0.2 | 2 | 0 | 0 |  |
| tools/city/heroes/dorm-kit/reflections.test.mjs | 0.2 | 2 | 0 | 0 |  |
| src/client/characters/army/shock.test.ts | 0.2 | 2 | 0 | 0 |  |
| tests/lab/anatomy.test.ts | 0.2 | 6 | 0 | 0 |  |
| tests/sim/occupied.test.ts | 0.2 | 0 | 0 | 2 | skipped: the city built here is older than this program: only 3 buildings can be held |
| tools/city/buildings/pack.test.ts | 0.2 | 5 | 0 | 0 |  |
| tests/lab/gather.test.ts | 0.1 | 2 | 0 | 0 |  |
| tests/core/save.test.ts | 0.1 | 2 | 0 | 0 |  |
| tests/core/names.test.ts | 0.1 | 2 | 0 | 0 |  |
| src/client/combat/bake/feel.test.mjs | 0.1 | 3 | 0 | 0 |  |
| tests/characters/players-whole.test.ts | 0.1 | 0 | 0 | 1 | skipped: the players built here are older than this program: raghav_home is missing |
