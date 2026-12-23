# Opening missions · second pass

This is the earlier balance baseline. The [full-client review](PLAYTHROUGH.md) documents the subsequent venue, timing and vehicle changes.

**All 300 compiled-city runs finished.** Across ten seeds, three skills and two team sizes, every mission finished without a checkpoint reset. A novice party lost three players in one restaurant run. All regular solo runs passed the seven-minute target, or eight minutes in the stadium. The 12–20 minute first human run is still a design estimate.

## Regular solo runs

The first five columns give the mission, average completed time, mean longest gap between incidents, mean longest gap without player shots or damage, and mean non-knife shots. The last column counts distinct incident clusters. All time columns are simulated time.

| Mission | Finish | Quiet | Without firing or taking damage | Shots | Clusters |
|---|---:|---:|---:|---:|---:|
| [Quiet Hours](01-second.png) | 7m 56s | 42.6s | 45.3s | 174 | 10.8 |
| [Toll Road](02-second.png) | 7m 21s | 33.2s | 33.2s | 156 | 12.6 |
| [Dine In](03-stage.png) | 7m 13s | 53.4s | 157.1s | 63 | 10.6 |
| [New Year](04-second.png) | 8m 45s | 31.9s | 52.2s | 90 | 17.0 |
| [Still Water](05-stage.png) | 7m 25s | 39.5s | 423.7s | 7 | 14.7 |

[All 30 groups, including co-op and failures](opening-results.csv) · [Prop and event directions](../../content/missions/SIGNALS.md)

Quiet measures the longest interval without a shot, hit, projectile, explosion or one of the particular staged events listed in [the runner](opening-runs.ts). It includes events such as a guard inspection, a hand under the glass or a chain rising. A cluster begins after at least 15 seconds without any of those events. This measures scripting rhythm. It cannot establish how tense a player felt. The restaurant truce and stealth crossing exceed 60 seconds under the stricter original combat-only measure. A quiet boat crew can finish without shooting at all.

## What changed and what to watch

- **Quiet Hours** starts with one levy. A wedged door, toppleable ladder, trapped passenger and parking cut lead to 312 waiting soldiers plus a seven-person file before the courtyard fight. The doorstep, upper-floor descent, second breach and balcony hooks remain provisional. The generic Building 2 shell still lets players drop through a hole. Refit these marks when the Arba room survey is available. The courtyard capture predates the final westward adjustment of the second column.
- **Toll Road** gives the medic an extraction route, a moving vehicle to watch, two lower road choices and a battery to bring uphill. A visible bolt and spoken warning precede the archer. Reaching the concrete pier screens the first shooter before the next can fire. The shield line spans the two real decks, 26 and 34 files with two more ranks behind. A direct impact breaks the gate and scatters the formation. The alternative flank still works. Novice solo failures fell from four to zero per ten runs.
- **Dine In** uses the new restaurant, including the cooler, ladder, roof, lane, actual case stack and overhead rack. The cobbler can divert the guard. If shooting breaks the roof under the team, the service wall can open a way back to the lane. The actor at the booth and the simulation capsule both appear in the debug capture. Check that the character and staging modules show one seated Quartermaster in a normal run. One team repeatedly wiped at the dining-room checkpoint with only five health left. A single physical first-aid tin by the counter now gives a surviving player a way through. Compare [the room alone](03-second.png) with [staging on](03-stage.png).
- **New Year** uses the east concourse, electrical room, six light cues, 396 spectators in the west seats, four mounted passes, a loose horse line and the raised firing box. The Champion keeps one soldier id. His start mark resets at each pass. A continuous horse turn would look better. A timed-out or lost truck rejoins at the charge on foot. The survey also confirms the Strahan loading dock and service gates for the next chapter.
- **Still Water** uses the landing survey, eight vent marks, a crewed watch boat, submerged divers and a repair that can be shortened by leaving the helm and cutting the line from the deck. [The patrol capture](05-second.png) isolates sim bodies. [The staged capture](05-stage.png) shows the actual well and the crack. The watch boat lies in wait. Its crew responds to a loud passage. The motor stall has sound and visual directions, a low-speed check and a restart sequence. The controller still accepts throttle during the stall.

The regular solo groups all recorded zero seconds with every firearm dry at one-second sampling. Ammo can still feel generous at supper and on the field. The obstruction check counts a sample per active soldier with at least 90 ticks of accumulated obstruction. Most regular solo routes reported zero, with occasional contacts at the restaurant and lake. Some co-op routes still have prolonged obstruction, especially on the bridge. No required group permanently blocked the regular teams in this run.

The escorts, power sequence and lake events use authored timing windows. A team which reaches every destination early can spend time waiting for the staged action. Test whether the players can see the moving subject or danger, especially in the long truce and drift sections. The bot knows every destination and prop. It does not measure search time or how easy those choices are to read.

## Integration requests

1. Give the vehicle controller an action to inhibit throttle for a tagged vehicle, preserving steering and residual drift. Apply it to glass on motor/dead and clear it on motor/start. Include the flag in saves and restores. A short path for the watch boat would turn the stationary ambush into a moving patrol.
2. Give the mounted boss a turn target and charge state between passes. Match the staged Quartermaster to the named neutral actor. Keep people and spectator poses across corrections and restores.
3. Check the remaining Arba marks, the seat risers and the two-deck path costs before treating the navigation pass as final. Panel numbers are from the Tapo Bell and toll gate build. Recheck them whenever those models change.

## Reproduce

Run from the repository root after installing the city height field and compiled tiles.

```sh
node --experimental-strip-types --test tests/missions/opening.test.ts
node --experimental-strip-types tests/missions/opening-runs.ts 10 city
TEAM=4 SKILL=0 FIRST=1 node --experimental-strip-types tests/missions/opening-runs.ts 1 3 city trace
node tools/bench/shot.mjs --query 'play&mission=03-dine-in&debug=bodies&tier=low&only=render,terrain,buildings,vehicles,stage&linger=45' --size 960x540 --eval tests/missions/opening-eye.js --out tests/missions/03-stage.png
node tools/bench/shot.mjs --query 'play&mission=05-still-water&debug=bodies&tier=low&only=render,terrain,buildings,vehicles,stage&beat=Look%20through%20the%20glass&linger=45' --size 960x540 --eval tests/missions/opening-eye.js --out tests/missions/05-stage.png
npm run bench -- --query 'play&mission=04-new-year&debug=bodies&only=render,terrain,buildings,vehicles,stage' --still --tiers low,high --frames 60
```

The [pilot](opening-pilot.ts) sends ordinary frames at 30 Hz. No health, ammunition or position overrides. Aim refreshes every nine, five or two ticks with decreasing error. Odd seeds favour the careful route, even seeds take risks. A second checkpoint restore, 125 seconds on one objective (240 on the courtyard) or 20 minutes overall ends a trial. Four players share a local sim. This does not test network transport. Wall times averaged 0.10–1.45 seconds per run across groups on the shared Mac.

Focused TypeScript and 23 tests passed. The repository typecheck reported missing Man.physics fields in army/falls.ts, missing 06, 08 and 09 placement imports and a material comparison in tools/city/buildings/style.ts. The muted browser harness reached the requested beats in all five missions. The extra captures with staging enabled reached supper and the sky reflection. No new outside assets were added.

## Browser cost

The shared M1 Max ran the New Year start for 60 measured frames with the staging module and debug bodies. The camera stayed on the east concourse. These numbers do not measure the 396-spectator reveal or final art on an M2 Air.

| Tier | GPU median / p95 ms | Main median / p95 ms | Draws | Triangles |
|---|---|---|---|---|
| Low | 4.66 / 8.53 | 4.09 / 5.45 | 174 | 632,897 |
| High | 8.86 / 14.32 | 6.48 / 7.57 | 190 | 925,806 |

The medians fit both budgets. GPU p95 exceeds both the 5 ms Low estimate and the 14 ms High target.
