# Every test file

Written by `node tests/run.mjs --table`. 187 files: 1511 pass, 15 fail, 21 skip, in 393 s with 4 at once.

| File | Seconds | Pass | Fail | Skip | What fails, or why it is left out |
|---|---|---|---|---|---|
| tests/missions/water.test.ts | 129.3 | 28 | 0 | 0 |  |
| tests/missions/top-down-4.test.ts | 109.4 | 1 | 0 | 0 |  |
| tests/missions/home-court.test.ts | 97.1 | 35 | 0 | 0 |  |
| tests/missions/top-down.test.ts | 75.1 | 25 | 0 | 0 |  |
| tests/missions/epiphany.test.ts | 70.6 | 32 | 0 | 0 |  |
| tools/city/buildings/doors.test.ts tools/city/buildings/fronts.test.ts tools/city/buildings/roofs.test.ts | 68.1 | 8 | 0 | 0 |  |
| tests/missions/dine-in.test.ts | 56.2 | 41 | 0 | 0 |  |
| tests/missions/top-down-2.test.ts | 54.7 | 1 | 0 | 0 |  |
| tests/missions/quiet-hours.test.ts | 47.7 | 5 | 0 | 0 |  |
| tests/missions/still-water.test.ts | 43.3 | 29 | 0 | 0 |  |
| tests/missions/top-down-1.test.ts | 35.6 | 1 | 0 | 0 |  |
| tests/missions/gladiator.test.ts | 32.7 | 15 | 0 | 0 |  |
| tools/city/buildings/yards.test.ts | 29.2 | 3 | 0 | 0 |  |
| tests/sim/answers-shapes.test.ts | 28.0 | 7 | 0 | 0 |  |
| tests/missions/every-1.test.ts | 27.2 | 6 | 0 | 0 |  |
| tests/missions/every-2.test.ts | 23.1 | 6 | 0 | 0 |  |
| tests/missions/all.test.ts | 22.1 | 31 | 1 | 0 | **14-office-hours stands on ground that can be walked on**: Expected values to be strictly deep-equal: + actual - expected + [ + 'store: tanks is 3 m from ground they can walk to', + 'store: beacon is 6 m from ground the |
| tests/missions/every-8.test.ts | 21.5 | 6 | 0 | 0 |  |
| tests/lab/balance.test.ts | 20.9 | 2 | 1 | 0 | **whoever drives keeps to the road and arrives with a whole car**: "Cannot read properties of undefined (reading 'center')" |
| tests/missions/every-7.test.ts | 19.7 | 6 | 0 | 0 |  |
| tests/lab/moments.test.ts | 19.5 | 20 | 0 | 0 |  |
| tests/sim/director.test.ts | 18.7 | 12 | 0 | 0 |  |
| tests/missions/every-5.test.ts | 18.5 | 6 | 0 | 0 |  |
| tests/missions/explore.test.ts | 18.2 | 3 | 0 | 0 |  |
| tests/sim/answers-fair.test.ts | 18.0 | 5 | 0 | 0 |  |
| tests/missions/every-6.test.ts | 17.1 | 6 | 0 | 0 |  |
| tests/sim/town.test.ts | 17.1 | 40 | 0 | 0 |  |
| tests/net/server.test.ts | 15.8 | 8 | 0 | 0 |  |
| tests/missions/every-3.test.ts | 15.8 | 6 | 0 | 0 |  |
| tests/net/install.test.ts | 14.8 | 5 | 0 | 0 |  |
| tools/city/buildings/lots.test.ts | 14.5 | 4 | 0 | 0 |  |
| tests/missions/every-4.test.ts | 11.9 | 6 | 0 | 0 |  |
| tests/missions/command.test.ts | 11.7 | 6 | 0 | 0 |  |
| tests/missions/first-day.test.ts | 10.9 | 14 | 0 | 0 |  |
| tools/city/buildings/stability.test.ts | 10.9 | 5 | 0 | 0 |  |
| tests/sim/groups-director.test.ts | 10.7 | 10 | 0 | 0 |  |
| tests/sim/boss-yards.test.ts | 10.2 | 7 | 0 | 0 |  |
| tests/sim/crew.test.ts | 9.8 | 8 | 0 | 0 |  |
| tests/net/pack.test.ts | 9.6 | 4 | 0 | 0 |  |
| tools/city/buildings/facade.test.ts | 9.6 | 4 | 0 | 0 |  |
| tests/sim/groups-all.test.ts | 9.5 | 42 | 0 | 0 |  |
| tests/sim/answers.test.ts | 8.5 | 8 | 0 | 0 |  |
| tools/audio/listen/core.test.mjs | 7.7 | 12 | 0 | 0 |  |
| tools/city/buildings/strip.test.ts | 6.6 | 6 | 0 | 0 |  |
| tests/characters/players-whole.test.ts | 5.8 | 1 | 0 | 0 |  |
| tests/sim/pressure.test.ts | 5.4 | 13 | 0 | 0 |  |
| tests/lab/picture.test.ts | 5.3 | 6 | 0 | 0 |  |
| tests/missions/caught.test.ts | 5.2 | 4 | 0 | 0 |  |
| tests/missions/west.test.ts | 5.1 | 9 | 0 | 0 |  |
| tools/city/buildings/works.test.ts | 5.0 | 3 | 0 | 0 |  |
| tools/city/heroes/quad-evans/places.test.ts | 5.0 | 9 | 0 | 0 |  |
| tests/missions/b-game.test.ts | 4.9 | 4 | 0 | 0 |  |
| tests/stage/stage.test.ts | 4.6 | 43 | 3 | 11 | **12-quiet-floor starts from any act without stale props**: names draws two things under one name + actual - expected + [ + 'benchLamp' + ] - []<br>**wardrobe is metre scale after skinning away from the world origin**: "ENOENT: no such file or directory, open '/home/user/king-of-marcos/assets/built/characters/people/people.json'"<br>**the civilian wrist solves for a world grip on a rotated character without stretching**: "ENOENT: no such file or directory, open '/home/user/king-of-marcos/assets/built/characters/people/people.json'"<br>skipped: 06-home-court is made of acts now, the objectives this test stands in are gone<br>skipped: 09-top-down is made of acts now, the objectives this test stands in are gone<br>skipped: 05-still-water is made of acts now, the objectives this test stands in are gone<br>skipped: 12-quiet-floor is made of acts now, the objectives this test stands in are gone<br>skipped: 11-last-mile is made of acts now, the objectives this test stands in are gone |
| tests/sim/habits.test.ts | 4.4 | 16 | 0 | 0 |  |
| tests/sim/plays.test.ts | 3.8 | 9 | 0 | 0 |  |
| tests/missions/last-mile.test.ts | 3.8 | 12 | 0 | 0 |  |
| tests/sim/course.test.ts | 3.7 | 23 | 0 | 0 |  |
| tests/net/explore.test.ts | 3.5 | 1 | 0 | 0 |  |
| tools/city/heroes/quad-derrick/places.test.ts | 3.3 | 3 | 0 | 0 |  |
| tests/sim/boss-rules.test.ts | 3.2 | 12 | 0 | 0 |  |
| tests/missions/strip.test.ts | 3.2 | 13 | 0 | 0 |  |
| tools/city/heroes/quad-academic/places.test.ts | 3.2 | 6 | 1 | 0 | **quad-academic: missions 12 and 16 find the ground beside it unchanged**: Expected values to be strictly deep-equal: + actual - expected ... Skipped lines { '16/aisle1.0': [ -74, -13.65, 1, ... |
| tests/missions/quiet-floor.test.ts | 3.2 | 13 | 0 | 0 |  |
| tools/city/heroes/old-main/places.test.ts | 3.1 | 5 | 0 | 0 |  |
| tools/city/heroes/strip-kit/access.test.mjs | 2.9 | 15 | 0 | 0 |  |
| tests/sim/courage.test.ts | 2.8 | 8 | 0 | 0 |  |
| tests/sim/nerve.test.ts | 2.7 | 7 | 0 | 0 |  |
| tests/sim/control.test.ts | 2.7 | 1 | 0 | 0 |  |
| tests/sim/boss-basis.test.ts | 2.7 | 23 | 0 | 0 |  |
| tests/missions/office.test.ts | 2.6 | 9 | 0 | 0 |  |
| tools/city/heroes/quad-trauth-huffman/places.test.ts | 2.5 | 13 | 0 | 0 |  |
| tools/city/buildings/footprint.test.ts | 2.5 | 3 | 0 | 0 |  |
| tests/sim/big.test.ts | 2.5 | 9 | 0 | 0 |  |
| tools/city/heroes/quad-nueces/places.test.ts | 2.5 | 7 | 0 | 0 |  |
| tools/guard/guard.test.mjs | 2.5 | 1 | 0 | 0 |  |
| tests/render/mains.test.ts | 2.4 | 5 | 0 | 0 |  |
| tests/sim/squad.test.ts | 2.4 | 4 | 0 | 0 |  |
| tests/net/codec.test.ts | 2.4 | 12 | 0 | 0 |  |
| tests/sim/guide.test.ts | 2.3 | 2 | 0 | 0 |  |
| tests/sim/herd.test.ts | 2.2 | 8 | 0 | 0 |  |
| tests/lab/session.test.ts | 2.2 | 4 | 0 | 0 |  |
| tests/sim/groups-archers.test.ts | 2.1 | 7 | 0 | 0 |  |
| tests/sim/groups-engineers.test.ts | 2.1 | 6 | 0 | 0 |  |
| tests/sim/boss-rider.test.ts | 2.1 | 10 | 0 | 0 |  |
| tests/missions/gym.test.ts | 2.0 | 11 | 0 | 0 |  |
| tests/sim/acts.test.ts | 2.0 | 22 | 0 | 0 |  |
| tests/lab/rules.test.ts | 2.0 | 10 | 0 | 0 |  |
| tools/city/buildings/shapes.test.ts | 2.0 | 1 | 0 | 0 |  |
| tools/city/heroes/quad-brazos/places.test.ts | 2.0 | 7 | 0 | 0 |  |
| tests/sim/boss-herald.test.ts | 2.0 | 12 | 0 | 0 |  |
| tools/city/heroes/quad-math/places.test.ts | 1.9 | 3 | 0 | 0 |  |
| tools/city/heroes/quad-comal/places.test.ts | 1.9 | 3 | 0 | 0 |  |
| tools/city/heroes/quad-lampasas/places.test.ts | 1.8 | 13 | 0 | 0 |  |
| tests/sim/water-and-traps.test.ts | 1.7 | 5 | 0 | 0 |  |
| tools/city/heroes/quad-taylor-murphy/places.test.ts | 1.6 | 7 | 0 | 0 |  |
| tests/sim/boss-archivist.test.ts | 1.5 | 14 | 0 | 0 |  |
| tests/lab/numbers.test.ts | 1.5 | 9 | 0 | 0 |  |
| tests/sim/groups-shields.test.ts | 1.5 | 8 | 0 | 0 |  |
| tests/sim/groups-hooks.test.ts | 1.5 | 7 | 0 | 0 |  |
| tests/sim/groups-riders.test.ts | 1.4 | 5 | 0 | 0 |  |
| src/client/world/buildings/debris.test.ts | 1.4 | 4 | 0 | 0 |  |
| tests/sim/groups-falcon.test.ts | 1.4 | 5 | 0 | 0 |  |
| tests/sim/groups-drum.test.ts | 1.3 | 6 | 0 | 0 |  |
| tests/sim/groups-smoke.test.ts | 1.3 | 5 | 0 | 0 |  |
| tests/sim/simulation.test.ts | 1.3 | 27 | 0 | 0 |  |
| tests/sim/bands.test.ts | 1.3 | 7 | 0 | 0 |  |
| tools/perf/load.test.mjs | 1.3 | 5 | 0 | 1 | skipped: refs/perf/dist is not here, it stays on the Mac |
| tests/lab/quiet.test.ts | 1.3 | 4 | 0 | 0 |  |
| tests/sim/blocks.test.ts | 1.2 | 4 | 2 | 0 | **a friend sees the hands on it, over the net as well**: Expected values to be strictly deep-equal: + actual - expected [ [ + undefined, + undefined - 'safe', - 2 ],<br>**a post looks at whoever shoots, lets his friend come round the side, and is lost when he stands beside it**: 'tick 91: 1.7908131189221417' |
| tests/render/light.test.ts | 1.1 | 5 | 0 | 0 |  |
| tools/audio/listen/picture.test.mjs | 1.1 | 6 | 1 | 0 | **sixteen missions, no two alike, and nothing in them that does not exist**: Expected values to be strictly deep-equal: + actual - expected + [ + '05-still-water: no signal vent/boil', + '05-still-water: no signal vent/rush', + '05-still |
| tests/sim/specialists.test.ts | 1.1 | 22 | 0 | 0 |  |
| tests/sim/slabs.test.ts | 1.0 | 3 | 0 | 0 |  |
| tests/sim/drag.test.ts | 1.0 | 9 | 2 | 0 | **letting go stops, standing still for 0.3 s begins the revive**: Expected values to be strictly equal: 78 !== 57<br>**a plain press on a friend still revives in 1.4 s**: Expected values to be strictly equal: 78 !== 57 |
| tools/city/ground/height.test.ts | 1.0 | 13 | 0 | 0 |  |
| tests/sim/phone.test.ts | 1.0 | 6 | 0 | 0 |  |
| tests/lab/judge.test.ts | 1.0 | 5 | 0 | 0 |  |
| tests/sim/hook.test.ts | 1.0 | 8 | 0 | 0 |  |
| tests/sim/groups-unseen.test.ts | 1.0 | 2 | 0 | 0 |  |
| tests/missions/c-signals.test.ts | 1.0 | 14 | 2 | 0 | **01-quiet-hours staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'leads' + ] - []<br>**04-new-year staging cues have a description**: no line in SIGNALS.md + actual - expected + [ + 'mouth', + 'grilleA', + 'grilleB', + 'grilleS' + ] - [] |
| tools/audio/listen/crowd.test.mjs | 1.0 | 5 | 0 | 0 |  |
| tests/sim/shock.test.ts | 1.0 | 4 | 0 | 0 |  |
| tests/sim/mission-tools.test.ts | 1.0 | 15 | 0 | 0 |  |
| tests/stage/speakers.test.ts | 0.9 | 0 | 1 | 0 | **what a player says comes out of a player, not out of the goal**: Expected values to be strictly deep-equal: + actual - expected + [ + '01-quiet-hours: player speaks 149 m from the players', + '02-toll-road: player speaks 149  |
| tests/stage/film/scenes.test.ts | 0.9 | 2 | 0 | 0 |  |
| tests/sim/toss.test.ts | 0.9 | 10 | 0 | 0 |  |
| tests/sim/parking.test.ts | 0.9 | 13 | 0 | 0 |  |
| tests/sim/lookout.test.ts | 0.9 | 1 | 0 | 0 |  |
| tools/city/buildings/tile-breaks.test.ts | 0.9 | 2 | 0 | 0 |  |
| tests/sim/kick.test.ts | 0.9 | 12 | 0 | 0 |  |
| tests/sim/balk.test.ts | 0.9 | 2 | 0 | 0 |  |
| src/client/characters/army/falls.test.ts | 0.8 | 9 | 0 | 0 |  |
| tests/missions/c-game.test.ts | 0.8 | 2 | 0 | 0 |  |
| tests/sim/boss-champion.test.ts | 0.8 | 4 | 0 | 0 |  |
| tests/sim/groups-hears.test.ts | 0.8 | 2 | 0 | 0 |  |
| tests/sim/fifth.test.ts | 0.8 | 16 | 0 | 0 |  |
| src/client/characters/army/mounts.test.ts | 0.7 | 3 | 0 | 6 | skipped: No built army pack |
| tests/sim/charges.test.ts | 0.7 | 7 | 0 | 0 |  |
| tests/sim/interactions.test.ts | 0.7 | 8 | 0 | 0 |  |
| tests/sim/groups-ride.test.ts | 0.7 | 1 | 0 | 0 |  |
| tools/city/heroes/strip-kit/detail.test.mjs | 0.7 | 4 | 0 | 0 |  |
| tests/sim/fourth.test.ts | 0.7 | 14 | 0 | 0 |  |
| tests/sim/truck.test.ts | 0.7 | 6 | 0 | 0 |  |
| tests/missions/references.test.ts | 0.7 | 16 | 0 | 0 |  |
| tools/audio/listen/music.test.mjs | 0.7 | 4 | 0 | 0 |  |
| tests/sim/armour.test.ts | 0.7 | 3 | 0 | 0 |  |
| tools/city/heroes/jc-kellam/effects.test.mjs | 0.7 | 3 | 0 | 0 |  |
| tests/sim/hero-sets.test.ts | 0.6 | 5 | 0 | 0 |  |
| tools/city/buildings/publish.test.ts | 0.6 | 5 | 0 | 0 |  |
| tests/core/play.test.ts | 0.6 | 7 | 0 | 0 |  |
| tests/sim/burden.test.ts | 0.6 | 6 | 0 | 0 |  |
| src/client/characters/army/army.test.ts | 0.6 | 17 | 0 | 2 | skipped: No built army pack |
| tests/stage/people.test.ts | 0.6 | 0 | 1 | 0 | **tests/stage/people.test.ts**: 'test failed' |
| tests/lab/curve.test.ts | 0.5 | 5 | 0 | 0 |  |
| tests/stage/film/film.test.ts | 0.5 | 20 | 0 | 0 |  |
| tools/city/buildings/check-names.test.mjs | 0.5 | 3 | 0 | 0 |  |
| tools/city/buildings/hero.test.ts | 0.5 | 6 | 0 | 0 |  |
| tests/sim.test.ts | 0.5 | 2 | 0 | 0 |  |
| tests/core/crowd-camera.test.ts | 0.5 | 1 | 0 | 0 |  |
| tests/core/first-visit.test.ts | 0.5 | 2 | 0 | 0 |  |
| tools/audio/listen/calls.test.mjs | 0.5 | 10 | 0 | 0 |  |
| tests/render/lights.test.ts | 0.4 | 2 | 0 | 0 |  |
| tools/audio/listen/exact.test.mjs | 0.4 | 4 | 0 | 0 |  |
| src/client/characters/army/life.test.ts | 0.4 | 1 | 0 | 1 | skipped: No built army pack |
| tests/net/habits.test.ts | 0.3 | 1 | 0 | 0 |  |
| tools/city/heroes/stadium/runtime.test.mjs | 0.3 | 2 | 0 | 0 |  |
| src/client/combat/bake/flight.test.mjs | 0.3 | 3 | 0 | 0 |  |
| tests/client/trodden.test.ts | 0.3 | 2 | 0 | 0 |  |
| tests/lab/reports.test.ts | 0.3 | 1 | 0 | 0 |  |
| tools/city/buildings/mesh.test.ts | 0.3 | 4 | 0 | 0 |  |
| tests/net/clock.test.ts | 0.3 | 2 | 0 | 0 |  |
| tools/city/heroes/dorm-kit/reflections.test.mjs | 0.3 | 2 | 0 | 0 |  |
| tools/city/buildings/furniture.test.ts | 0.3 | 2 | 0 | 0 |  |
| tools/audio/listen/rooms.test.mjs | 0.3 | 5 | 0 | 0 |  |
| tools/city/buildings/pack.test.ts | 0.2 | 5 | 0 | 0 |  |
| src/client/combat/bake/prediction.test.mjs | 0.2 | 3 | 0 | 0 |  |
| src/client/characters/army/shock.test.ts | 0.2 | 2 | 0 | 0 |  |
| tests/sim/occupied.test.ts | 0.2 | 2 | 0 | 0 |  |
| tests/lab/share.test.ts | 0.2 | 3 | 0 | 0 |  |
| tests/lab/anatomy.test.ts | 0.2 | 6 | 0 | 0 |  |
| src/client/combat/bake/feel.test.mjs | 0.2 | 3 | 0 | 0 |  |
| tests/core/save.test.ts | 0.2 | 2 | 0 | 0 |  |
| tests/core/names.test.ts | 0.2 | 2 | 0 | 0 |  |
| tests/lab/gather.test.ts | 0.2 | 2 | 0 | 0 |  |
| src/client/combat/bake/haze.test.mjs | 0.1 | 2 | 0 | 0 |  |
