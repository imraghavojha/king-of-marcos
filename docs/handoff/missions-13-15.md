# Hand-over: missions 13, 14, 15 (25 December, 05:06 UTC; branch `cloud/missions-13-15`)

## 1. Who and what
You own missions 13 Bus Loop, 14 Office Hours, 15 Open Gym: `content/missions/{13-bus-loop,14-office-hours,15-open-gym}`, `src/client/stage/missions/{13,14,14-life,14-way,15}.ts`, their tests, their rows in `content/missions/SIGNALS.md`. Push to `cloud/missions-13-15` only.
Of others, touch only by agreement: `src/client/audio/told.ts` (rows of 13), `src/client/stage/siege/*` (they hold the pause `HANGS` = 4.8 s of 13's tower as numbers), everything in `src/sim` (Level engine), `tools/lab` (Test lab).
Counting and whole games are done by the testers. One or two tries of your own change are fine. Commits, proof and orders: `STATUS.md`.

## 2. Finished (all pushed, nothing uncommitted)
**Last session, the order "the player stands still for two minutes and is put at the goal":** six commits, A to F in STATUS.md, all in cloud/next 848d9849a. After it only the test of the broken stair (14), sixteen seeds instead of one, waits to be taken over.
- **13**: nobody can take the bus away before it leaves (3e054b66); the empty bus never drives away from whoever runs after it (9369b121); whoever is still on the garage after 50 s has its stair to himself (06ad220c). All three were traps for a person too. Six whole games finish without help; before, all six needed it.
- **14 `in`**: whoever hops off the load a second before the door still goes through it (42ba0d36).
- **Light where a person could be stuck** (order of the lead: light, a voice or a friend, never a marker): 14 `gun` from the street into the hall (fe70be68), 13 `out` down the garage's stair when the bus has gone (2d622797).
- **14 `store`, `gun`, `last`**: not the mission. The lab's player never shoots at a thing, and takes a thrown-away gun for a loaded one. Ordered from the Test lab (STATUS.md, "Needs from others", 3 and 4). Two questions on ammunition and numbers in `gun` lie with the lead.
**Before, all in cloud/next:** 13 the lamps in `rain` and `tower`, the way down the garage, one mark for the crew in `tower`, the hurt man (counted: no more downs with him), two neighbours, `tips` and `falls`. 14 the lamps to `store` and `gun`. 15 `officers` waits for the ride, somebody on the way up to the hall.

## 3. Open, in this order
1. **The counts** ordered in STATUS.md, "For the testers". 14 only after the Test lab's two repairs. The balance is decided elsewhere (how many soldiers attack at once): change nothing for it.
   **13 `out` with a crew**: the mark runs ahead of the bus as soon as one sits in it, and the others run after it or stay behind. The next thing to look at (`crowd.ts`).
   **Camera in 13 `tips`**: STATUS.md, "Needs from others", 0a. When it is there, look at the film again.
   **Rule for every big moment:** nothing within 1.5 m of the lens, and the thing that falls is in the picture; under 5 % of each step. `npm run -s lab -- moments <mission> --draw --seeds 3` ends with the check; one habit alone with `--habit 'plays along'` takes about 45 s. 13 is under the bar. 14 and 15 are not in the table on `cloud/lens-check`, and I have not run it for them: tester-k's count of the moments will show it.
2. **Strangers**: 14 `store` is found in 3 of 3, the tool only never shoots the window. 13 `tower` and `out`, 14 `site` (0 of 3 each) after the Test lab has given the stranger a sense of height. He counts a lamp as reached from the storey below, so stairs cannot be proven today.
3. **Pictures**: five ordered in STATUS.md. Nobody has seen any of the new lamps.
4. **Quiet stretches**: 13 `out` was 20 to 28 s, not measured again. 15 `officers`: the gallery inside the house, now and then 15 to 30 s.
5. Films of 13 and 15 come from the lead: the drive home of 13 (ground left of the road was a crumpled grey sheet), the grille in Blanco, the start of 13.
6. Over the house's own rails on Blanco's landings (23.7, 26.5, 29.4, 32.3 m) one can still climb into the well. The men throw casks over them, so a grille does not fit.
7. `way-14`, "along before the muzzle": fails with seed 2 (34 lost), already on 0db20099. Cause not looked for.
Do not: touch the bus's handling, add men to `officers`, put markers behind the wall in the last steps of 13 (people jump after them), let `look back` begin earlier than 4.9 s after `falls`.

## 4. Orders of the lead that hold
- "Perfection in what is already planned without adding more major contents."
- "A moment that a player can take away from himself is a fault of the moment."
- 15: "nobody misses the big moment by walking up the hill to Holland. The duel waits for the ride."
- Lost strangers: "repair by what one sees (light, people, sound, a path), not by another line at the top."
- Gameplay: enemy near at least 60 % in dangerous acts, attacks 8 to 20 %, longest stretch with nothing 15 s, health lost alone 20 to 60 a minute, finished as often as before, the disobedient too. New spoken lines only if needed, and listed.
- The repository will be public: no photos of people, personal details, mail addresses, keys or home paths in tracked files.

## 5. Learnt
- **The bar for a big moment:** a step passes in a seed if everybody but "runs back" saw it for more than half of its time, and over all if it passes in two of three seeds.
- **Scripts** lie in `missions-13-15/tools`. Copy them to `tools/` first, do not commit them there. `N="node --experimental-strip-types --no-warnings"` in every shell:
  - a stranger in one act: `$N tools/zz-stray.ts 13-bus-loop rain 1 220` (`UNTIL=<signal>`, `FROM=x,y,z` in front)
  - the way of an act and which lamps one sees every 7 m: `$N tools/zz-way.ts 14-office-hours gun [from] [to]`. **Run this first**: two lamps of the old ways could be seen from nowhere.
  - which spot sees which lamp, the floor, "IN A WALL": `EYES='x,y,z;..' LAMPS='x,y,z;..' $N tools/zz-sees.ts <mission> <act>`
  - where a crew stands and stays, second by second: `$N tools/zz-off.ts 4 1 queue 12` (`WHO=1`, `ALL=tower`, `GAP=1`, `FROM=x,y,z`)
  - what is near the lens in each step of 13's tower: `$N tools/zz-lens.ts 'looks away' 1` (`FOES=1`: the fight; `RUN=1`: a person who turns and runs, `KEYS=1` with it: only the forward key). Loose things while it tips: `$N tools/zz-loose.ts`
  - can one get away from a spot: `tools/zz-trap.ts`
  - one act of 15 with its quiet stretches: `$N tools/zz-acts15.ts officers 1 1` (`FROM=-1218,20.1,51`: from the captain; `LOG=1`: who is near)
  - all seven kinds of player: `$N tools/zz-seeds.ts 13-bus-loop tower 1`; where one looks: `$N tools/zz-see.ts 'looks away' 13-bus-loop tower 1`; a whole game: `$N tools/zz-whole.ts 13-bus-loop 4 1`
  - **why somebody stands still**: `$N tools/zz-still.ts 13-bus-loop 1 6 620` (crew, seed, until second; `FROM=<s>`, `NEAR=<n>`, `KIT=1`) says every second where he is, his ammunition, the mark and the men near; the last line says when he was helped. `zz-bus.ts <crew> <seed> <until>`: where the bus of 13 is and who is in it; `SPOTS='x,y,z,yaw;..' zz-wedge.ts`: what stands in front of it; `zz-pane.ts <file of zz-still>`: from where a pane of 14 `store` can be hit. A whole game takes one to two minutes
  - `zz-lost.ts <mission> <seed> <act,act>`: a stranger game of the lab told second by second (on the counted commit); `zz-gunstart.ts <seed> <x,y,z>`: 14 `gun` after he shot the window himself; `zz-left.ts <seed>`: 13 `out`, left on the roof without a bus
  - strangers through the lab: `npm run -s lab -- 14 --who stranger --seeds 3 --budget 1500` (without `--budget` it stops before the first game)
- **The stranger**: pull = log10(1 + cd), less with distance and visits; a fire counts by its size (up to 4.0, as much as 10000 cd). He needs a sight line, does not hear the bus's horn, and starts with up to 14 s in any direction.
- **Ground:** the new plaza of 13 is there if `assets/built/city/buildings/index.json` has the checksum 6c0f61d8 and `heroes/west-elliott-b.mesh` 4c9429b5.
- An act without `enter: 'done'` begins as soon as somebody stands in its region.
- The test player: a marker he cannot reach makes him bump, jump and turn away; one within 1.1 m holds him for five seconds; awake soldiers in sight turn him round.
- 13: `keep` holds by moving `starts` and `thens` together, or the barrels jump. `falls` starts at HANGS + 0.4, and told.ts counts from there. places.ts imports `edge` from bridge.ts, never the other way.
- A jump at a rail becomes a climb over it if the top is less than 1.94 m above one's feet and there is room for a man above it (`movement.ts`).
- A wounded person within 2.2 m takes the use key before anything one picks up. Keep him away from ammunition, or change his `kind` when he is done.
- The box of a step (`matters`) needs six of ten rays to arrive. If it reaches below the deck, whoever stands beside it on the roof misses the step: tried for `tips`, 22 to 29 %.
- "Put at the goal" comes after 120 s in which nobody got 3 m nearer to the mark, and 60 s later the next act is forced: the second of two such seconds is only the consequence of the first.
- **Begin a stranger where a person begins**, not where the act puts him: `zz-stray.ts` starts 14 `gun` inside the hall and said 4 of 4. A lamp behind him draws him back: let it go dark when the last of the crew has passed. Lamps for the way up are not seen on the way down.
- A replay is exact only on the commit that was counted. The machine has four processors: three processes at once at most, or the long tests run into their time limit.
- A rule "the bus waits if somebody is behind it" must ask whether somebody is ahead as well, or an idle friend holds it for ever.
- A mark for a crew must not follow `players.find(...)`: the first player is not the one in front.

## 6. Not proven
- 13: six whole games by the lab's player, two of them on the last state; the counts are ordered. The stair valve (D) in one seed only. 15 after its last change: `officers` in three seeds, no whole game; with four players nothing.
- 13 `tower`, `out` and 14 `site` for a stranger. All lamps, by eye.
- 13 `tower` with four: three seeds only.
- Signals `pass/*` and `hall/*` have no sounds. Unvoiced lines: 13 hurt, driver3, counts (4, 5, 9, 13, 14), fire, go, pedal, wood, door, ticket; 14 `stair`.
- 15 `field` stays under 60 % "near" by design: the line forms 100 m away.
