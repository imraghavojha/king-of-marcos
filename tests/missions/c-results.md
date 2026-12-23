# Finale checks · second pass

All **30 regular solo runs** finished on the compiled city. Times below are mean elapsed simulation time including rescues and retries. Both choices of road, alarm and hill approach are represented. Each regular solo mean cleared the requested minimum. These measurements cannot establish the length or difficulty of a blind human run.

| Mission | Regular solo, six seeds | Failed | Minimum | Mean shots | Longest break, mean |
|---|---:|---:|---:|---:|---:|
| Last Mile | 9:41 | 0/6 | 8:00 | 34 | 189 s |
| Quiet Floor | 7:21 | 0/6 | 7:00 | 21 | 171 s |
| Bus Loop | 8:46 | 0/6 | 8:00 | 83 | 67 s |
| Office Hours | 9:37 | 0/6 | 8:00 | 127 | 230 s |
| First Day of Class | 10:40 | 0/6 | 10:00 | 60 | 217 s |

The break metric resets on a player shot, damage to a player or an explosion. Driving, bow volleys that miss, hauling the cart and walking under truce still count as breaks. **The longest combat gaps exceed 30–60 seconds.** The cold drive, prisoners' walk and morning of class in particular need a human pass. The six-seed regular pilot ran its equipped gun dry at least once in one run each of 11, 14 and 15. It had access to a different slot. Bolt supply in 12 remains generous.

## Other pilots

All other cells ran two seeds. The number after the time is failed attempts. A failure means two checkpoint restores, a 27½-minute cap or an immobilized party for over 85 seconds. Pilot path failures and combat losses both count. The checks used a shared checkout with changing geometry. The sheet combines the latest completed run for each cell, including retests of the updated navigation and road routes.

| Mission | Party | Novice | Regular | Skilled |
|---|---|---|---|---|
| 11 | 1 | 11:54 · 0/2 | 9:41 · 0/6 | 8:36 · 0/2 |
| 11 | 4 | 12:02 · 0/2 | 9:45 · 0/2 | 8:40 · 0/2 |
| 12 | 1 | 7:37 · 1/2 | 7:21 · 0/6 | 7:29 · 0/2 |
| 12 | 4 | 6:01 · 0/2 | 6:07 · 0/2 | 6:21 · 0/2 |
| 13 | 1 | 8:50 · 0/2 | 8:46 · 0/6 | 8:45 · 0/2 |
| 13 | 4 | 8:27 · 0/2 | 8:23 · 0/2 | 8:23 · 0/2 |
| 14 | 1 | 10:31 · 0/2 | 9:37 · 0/6 | 10:20 · 0/2 |
| 14 | 4 | 9:24 · 1/2 | 8:51 · 0/2 | 9:01 · 0/2 |
| 15 | 1 | 10:17 · 1/2 | 10:40 · 0/6 | 10:44 · 0/2 |
| 15 | 4 | — · 2/2 | 9:20 · 0/2 | 9:11 · 0/2 |

**75/80 completed.** Five attempts did not finish. One solo novice missed the library treatment table and one four-player novice party lost the low ground. The remaining three were at Old Main. One solo pilot missed the catwalk. Two novice parties stalled at the attic stair or the wind-loaded standard. These were pilot attempts with no automated correction to player positions. A team win means the objective graph reached completion, even if some players stayed behind.

## How to reproduce

The pilot drives and fights through the same input frames as a player. It uses a half-metre path search, sightline checks and surveyed driving bends. It knows the intended destinations and the sound source. Skill changes aim, reaction, acquisition range and driving speed. All runs now load the built height field and city tiles at their original elevations. The Quad additionally loads the mission's three compiled palisades. No bot health, ammo, tick rate or position overrides are used for the complete runs.

```sh
node --experimental-strip-types --test tests/missions/c-*.test.ts
node --experimental-strip-types tests/missions/c-runs.ts 6 11-12-13-14-15 trace 1 1 city
node --experimental-strip-types tests/missions/c-runs.ts 2
node --experimental-strip-types tests/missions/c-places.ts
node --experimental-strip-types tests/missions/c-doors.ts
```

Arguments after trial count are mission numbers, trace or another token, party size and skill from 0 to 2. The optional CHAPTER and AT environment variables start a targeted probe and are left unset for full runs. The focused tests separately arrange failures and restore state. All 24 contract, staging and branch tests passed. The focused strict TypeScript check passed. The repository typecheck passed. The full suite passed 181 of 182 tests. The cut-download resume assertion failed in tests/net/install.test.ts.

## What to play next

- **11** · The regular route now takes in the apartment district, kitchens, stadium or market, courthouse, Hopkins crossing, arena and Sessom ridge. The jump actually launches the car. Passengers can tend the hose while another shoots. A spare near the landing prevents a wreck from sending the team back across town. A driver at full throttle can still outrun the first two packs too easily.
- **12** · Both the quiet desk approach and alarm recovery now climb the hero stairs. The loud route saves a binder, crosses a second set of grilles and topples real wooden partitions. The trolley can be left to fight, waxed, pushed by two people or rushed at the cost of ringing the bell. Check whether the caster interruption earns its length. Positional quill, chain and cough playback still needs listening validation. No speakers were used.
- **13** · Tested the ballroom link, boarding turns, garage ramps, lower drain, upper bridge and return to the amphitheatre. The wheelchair and passenger leaders change escorts, then leave the pedestrian list on boarding. The other passengers are presentation work. Check whether the lift reversal is clear enough without extra text.
- **14** · 1,710 posed soldiers plus active specialists, wall bows, ladders and two towers. A runner can lose the captured tower and still reach the engine park. Real impacts breach the barriers. Every regular run detected at least one long navigation stall, usually a captain behind History. Lowering the colours still ends the encounter. The return under the white sheet is the main pacing risk.
- **15** · The hill holds 2,050 posed soldiers before the bearer and active units. Both tower lines, the repair walk, roof, living king, alternate sky decisions, return through the building and classroom 201 now use the hero's real floors. The line attaches to winding-stair landings below the lookouts. The door probe found that some exports require a jump at the lip. Check the west and south entries whenever the terrace changes. The traveller's last question about the seat should land after the room goes quiet.

A blocked actor holds an exit if cut off and re-engages when someone approaches in sight. The test still records active actors blocked for six seconds. A lantern, a sapper, a surgeon and the siege leaders registered stalls in regular runs. A successful party does not prove all soldiers found routes. In co-op, one agent can lead while another is still on the stairs. The test harness now checks movement of the entire party. Real-floor pathfinding is expensive. The six regular solo batches took about 6–40 wall seconds each on the shared Mac. A two-seed four-player finale can take over two minutes, largely because the pilot searches separately for each person left behind on another storey. This is slower than the original seconds-per-run goal.

## Muted browser checks

The shared harness drove the first player from the opening view of each mission and captured separate staged beats. The new large formations were also checked at eye level with the debug bodies. The Low 960 × 540 Quad opening reported 627 draws and 1,591,310 triangles. The hill reported 571 draws and 1,105,890 triangles. Both reported 16.66 ms median, 16.67 ms p95 and no page errors. These are refresh-limited debug captures. The full character and stage cost remains unmeasured for the new ranks.

```sh
node tools/bench/shot.mjs --query 'play&mission=15-first-day&debug=bodies&tier=low&only=render,terrain,buildings,vegetation,ui' --eval tests/missions/c-eye.js --size 960x540
```

Use c-moment.js instead of c-eye.js for the staged checks. The first pass also measured the stationary Quad before adding the ranks. Median GPU and main time were 14.46 and 4.20 ms on Low, 13.28 and 4.67 ms on High. A shader error affected that Low measurement. No M2 Air measurement and no new external assets. After keeping the camera on the closing seam for its full 4.6 seconds, both regular solo finale routes passed a further test at a mean of 10:38.

## Integration requests

1. Use the same async `missionFor(id, campaign)` in the client, worker and server. Apply `record` to the winning timeline's signals. The reducer also preserves whether the party left a thread in the sky.
2. Append `fortifications` from the Quad place file to the host's and predictor's compiled buildings and draw the same panels. The standalone tiles-only loader does not do this. Check the staging sheet for the travel of the white sheet and the kneeling wave under the rising arrows.
3. Expose saved mission counters, moving prop and target positions, vehicle condition, projectile ownership and a safe nonlethal actor exit through MissionContext. The missions currently share the typed host adapter from 06. Route soldiers to an accessible floor and handle distant targets outside the local navigation field.
