# Finale checks

The scripts cover both sides of the supply run, the library alarm, a moving line of passengers, three independent counterweight engines and a nonlethal ending. All five definitions load by folder id. The optional campaign reducer is pure. The default mission loader supplies standalone defaults.

## Reproduction

Run from the repository root. The first suite needs no asset packs. The placement review and city runs use the locally built height field, tile index and panels.

```sh
node --experimental-strip-types --test tests/missions/c-game.test.ts
node --experimental-strip-types tests/missions/c-runs.ts 12
node --experimental-strip-types tests/missions/c-runs.ts 2 11 city
node --experimental-strip-types tests/missions/c-runs.ts 1 12-13-14-15 trace 1 2 city
node --experimental-strip-types tests/missions/c-ridge.ts
node --experimental-strip-types tests/missions/c-places.ts
node --experimental-strip-types tests/missions/c-places.ts --graded
node --experimental-strip-types tools/city/heroes/alkek/check.mjs
```

The pilot sends normal input frames at 30 Hz. No health, ammo, pose or time overrides. Skill changes turn precision, reaction, range, shot error and driving speed. The test alternates routes and stealth choices by seed. Two checkpoint restores, a 15-minute timeout or a city pilot stuck in place for 45 seconds ends an attempt. The focused branch tests separately set up individual objectives, trigger damage or set deadlines to check the reactions.

## Encounter sweep

The fast sweep flattens the heights of 11, 12, 13 and 15 to isolate encounters from unfinished stairs and room access. The Quad uses the real height field plus the three authored timber walls. These times show how quickly a bot with perfect knowledge of the route can advance. The target minutes in each design note have not been validated in a blind human run. The shortest scripts still need more play, especially the library hunt and the house fight.

**356 of 360 attempts completed.** Each cell gives the successful mean time and failures per 12 seeds. Shot counts are the range across skill means. Quiet is the mean longest interval with no player shot, player damage or explosion. Horses can still be pursuing during a quiet interval.

| Mission | Players | Novice | Regular | Skilled | Shots per party | Quiet seconds |
|---|---:|---|---|---|---:|---:|
| 11 | 1 | 7:39 · 2/12 | 5:32 · 0/12 | 4:24 · 0/12 | 17–24 | 102–204 |
| 11 | 4 | 7:37 · 0/12 | 5:32 · 0/12 | 4:26 · 0/12 | 73–85 | 109–194 |
| 12 | 1 | 1:25 · 0/12 | 1:29 · 0/12 | 1:26 · 0/12 | 8–14 | 35–36 |
| 12 | 4 | 1:25 · 0/12 | 1:26 · 0/12 | 1:25 · 0/12 | 28–41 | 51–52 |
| 13 | 1 | 5:34 · 0/12 | 5:23 · 0/12 | 4:49 · 0/12 | 68–125 | 47–54 |
| 13 | 4 | 5:33 · 0/12 | 5:27 · 0/12 | 4:54 · 0/12 | 312–360 | 47–52 |
| 14 | 1 | 2:16 · 1/12 | 2:06 · 0/12 | 2:15 · 1/12 | 100–113 | 23–27 |
| 14 | 4 | 2:05 · 0/12 | 2:09 · 0/12 | 2:07 · 0/12 | 262–294 | 23–28 |
| 15 | 1 | 1:58 · 0/12 | 1:55 · 0/12 | 1:53 · 0/12 | 34–62 | 46–47 |
| 15 | 4 | 1:55 · 0/12 | 1:54 · 0/12 | 1:56 · 0/12 | 183–239 | 45–47 |

Two solo attempts failed at the Square remount and two during the remaining captains. Both road routes passed in the separate city driving runs. The captain fight puts the most pressure on ammunition. One attempt exhausted every active weapon in the party at the same time. Reserve weapons and the poleaxe remain available. Other missions did not hit this condition. The library is generous with bolts and the early road has too little pressure when the driver outruns an entire relay.

The road check with real tiles completed **12 of 12** attempts over both routes. Mean times for novice, regular and skilled drivers were 8:14, 6:30 and 5:44 solo and 8:11, 6:27 and 5:46 for four. No live hostile registered six consecutive seconds of blocked movement in either final sweep. This samples the AI jam counter once per second and does not test every interior path. The longest two-run city batch took 2.1 seconds of wall time. The separate real-height ridge test reached the king, passed the line and let go without moving the player by script after initial placement.

All 15 focused tests and the standalone TypeScript check passed. The repository check stopped at unresolved placement imports in the other mission blockout and the building material comparison in the city generator.

## Placement and camera checks

- **11** · The road pilot follows actual centreline bends in city mode. It needs a spare near the river when a lance or crash ends the run there. An earlier cavalry spawn loaded tile `0_2`. Its only entry had zero panels and no corresponding binary. Moving the riders farther up University Drive restored the browser launch. The client should ignore zero-panel entries when gathering mission tiles.
- **12** · On the unexcavated terrain the north wing has several metres of earth through its lower rooms. The mission has an alternate theatre stair on those builds. With the hero team's grade pass the desk, gallery, stairs, candles and fifth-floor sound marks pass the point checks. The fifth-floor camera shows the intended narrow sightlines. The shelf cues need audible, spatial playback. The brief marker pulse is a fallback.
- **13** · Both plan sets locate the doors and four decks. The tower approach originally put the first climbers directly on the player. Moved the arrival to the top of the vehicle ramp. The line has working turn destinations but needs visible passengers and an actual boarding animation. The last driver has no physical bus mesh in the reviewed vehicle module.
- **14** · The Quad has a clear axis under the trees. In the current game the engines use debug bodies and the walls are absent unless the host supplies the exported panel sets. This is the most serious gap in the siege. The placement test uses foot positions, not proof of an unbroken navigation path.
- **15** · The king reads clearly between the red towers, backlit from the east. The loaded shell has a ridge without upper rooms. A ladder only activates on a missing-floor check. Revisit the foyer, east split, west stair, dormer, attic exit, rack and adjacent seat when a final Old Main place list ships.

The direct city bots are useful for road checks and short probes. In multi-level areas they run straight into rails, walls or door frames. They do not prove an end-to-end city clear for 12–15. The separate hero checks passed 35 library, 18 student centre and 14 garage routes with the excavation applied.

## Muted browser and frame cost

Run the first command once for each mission id. Replace `c-eye.js` with `c-moment.js` for the staged camera checks. The first moves the real worker-driven player. The second starts a local simulation at a chosen objective and feeds its snapshot to the same camera. Neither run represents an uninterrupted human playthrough.

```sh
node tools/bench/shot.mjs --query 'play&mission=12-quiet-floor&debug=bodies&tier=low&only=render,terrain,buildings,vehicles,vegetation,ui' --eval tests/missions/c-eye.js --size 960x540
npm run bench -- --query 'play&mission=14-office-hours&debug=bodies&only=render,terrain,buildings,ui' --tiers low,high --frames 80 --still
```

| Quad start | GPU median / p95 ms | Main median / p95 ms | Draws | Triangles |
|---|---|---|---:|---:|
| Low | 14.46 / 20.25 | 4.20 / 5.24 | 267 | 1,113,555 |
| High | 13.28 / 17.95 | 4.67 / 6.85 | 299 | 1,531,041 |

Shared M1 Max, WebGPU. Low exceeds GPU budget and emitted a shader error at `material.ts:188`. High is close to budget. These are diagnostics for the whole starting scene, with placeholders and partial modules. No M2 Air measurement. All five later objective camera captures returned without page errors. The comparisons used local reference photos only. No external assets added.

## Host requests

1. Expose checkpointed numeric mission values, vehicle health and seats, engine state, incoming and outgoing projectile ownership, and a safe actor exit for a living boss. The late scripts currently reuse the typed adapter from mission 6 for these and for updating the moving objective target. Make the rotated wall panels available to the predictor, renderer and simulation in the same order.
2. Apply the venue excavation consistently before terrain rendering, local movement and server simulation. Give soldiers and followers reachable paths between decks. Support a bus boarding destination and a handoff when a passenger changes carrier.
3. Pass campaign snapshots to the three factories. Record cleared stops and dead or paroled captains only on the successful timeline. Bind the scene signals for the load, chipped sedan, library acoustics and candles, shutters, wheel stop, banners, crossing and first class.
