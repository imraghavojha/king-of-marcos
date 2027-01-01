# 03 Dine In and 04 New Year · mission logic

Build `948060b03749fb449dcdf103aaaeab497b33446b`, 1 January. Review only. No game page, film or sound. No repairs.
[Reproducer](logic-m03-04.mjs) uses seed 3 and four simulated players except for the solo and late join cases. From the root run each separately.

```sh
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m03-04.mjs 3
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m03-04.mjs 4
```

**Proven** means measured in the simulation or collision map. Quoted probe labels locate the cases. Fixtures place players, advance clocks or call a mission rule directly. They establish the outcome given the stated setup. **Read** means inferred from code. Dialogue refers to events only.
Paths start at `content/missions/03-dine-in` or `content/missions/04-new-year` unless qualified. Coordinates are world x,y,z. Times refer to simulation events.

*repaired (f9a44736d)* **03 · among · the wrong player is netted and moved. Proven, “stray” and “innocent return”.** Player 0 goes west to (2520,−31.4,−415.5). Wait until the net catches, then disconnect at 2.5 s. Player 1, still at (2738.60,−32.21,−398.40), inherits 12 net ticks and at 5 s lands on the porch (2654.04,−32.38,−339.28). The other two stay behind. Tie the timer to the departing player’s identity.
`hall.ts:89–112` indexes by array position. `src/sim/index.ts:323–344` removes the departing slot.

*repaired (f9a44736d)* **03 · house → keys · the dead Quartermaster starts counting. Proven, “quartermaster”.** Shoot him in the head beside the pantry trolley (2666.14,−32.29,−329.84), then free the cook. The damage probe fires four rifle rays from one metre in a single tick, taking 340 health to zero and emitting death for soldier 344. Calling the keys beat’s `staysBehind` after 1.4 s emits `host/beaten` and “Thirty-one sacks. Thirty. Let me count.” at zero health. The stage requests a seated actor there. Either protect him through the lethal hit or respect death thereafter.
`boss.ts:89–93,195–212`, `keys.ts:106`, `src/sim/combat.ts:145–180,468–474`, `src/sim/roles.ts:37–39`, `src/client/stage/missions/03.ts:539–546`. The probe isolates these two beats, skipping intervening combat.

**repaired (3840a0864) for [Continue](start-at.md).** Continue replays Below instead. Direct Out still needs the arena result. **04 · Out · an old save starts the riot again. Proven, “fallback”.** Load by act name after a checkpoint no longer fits. Stay on the field at (1317.32,−36.07,−183.37). Tick 1 sets both midnight and an early break. At +50 ticks all three grilles are active again. At +960 ticks the mission issues tower movement and Champion entrance cues. Keep the exits open and the fights over after midnight.
`src/sim/start-at.ts:103–124`, `evening.ts:48–57,733–735,784–814,943–952`. The probe uses the fallback entry point directly.

*repaired (03dddc547)* **04 · The tower · a player can close the route on friends. Proven, “under grille”.** During an early riot keep one player under grille B (1334.17,−36.03,−181.78) until the ring burns, another beyond it. Walk away. The first clear tick emits `grille/falls` and reactivates the gate which the tower act just opened. The lift interaction returns. The deferred closure should expire with the riot.
`evening.ts:747–756,790–797,917`. Fixture starts with this grille’s drop still pending.

*repaired (e055e0dd8)* **03 · lane · the cook boards a wreck. Proven, “wreck” and “push repairs wreck”.** Destroy the van at (2690,−32.3,−372) before anyone comes within 8 m. The probe sets health to zero. On successive ticks the mission sets `van/go`, removes the cook and emits `meal/load`. Nine seconds later the mission advances to ride with the van still at zero health and no route. The stage even orders her to board the wreck. If instead the van breaks once pushing starts, the next push tick restores 300 health, without a repair. The escape and dialogue should depend on a working van.
`index.ts:374–381`, `hall.ts:225–246`, `boy.ts:70–80`, `src/client/stage/missions/03.ts:577–594`.

*repaired (e055e0dd8)* **03 · kitchen · serve through a solid roof. Proven, “roof” and “serve”.** Climb the hatch and hold Use for over 12 ticks above the trays at (2662.81,−28.70,−323.80). Player 0 gets the window bowl while the simulation reports no use action and a blocked sight line. Continue over the window place (2662.35,−28.70,−334.89) and it becomes served. The probe places the carrier at each point. Both ends need hand reach and a clear path.
`kitchen.ts:53–62,158–181`, `table.ts:13`. The long press uses only horizontal distance.

*repaired (e055e0dd8)* **03 · among → supper · a single aim changes the whole party’s act. Proven, “aim”.** Wait a tick at (2737,−32.2,−400), then aim. In the four-player fixture tick 2 says “Carry the bowls”, tick 3 “Reach the marker” for the booth. No guest entered. A solo player also reached supper. The mission stops checking for riders or collecting strays while supper waits for an indoor player. Skipping chores with a gun is intentional. Keep the camp response and entrance goal until someone gets inside.
`index.ts:106,214–215,222,241,253`, `kitchen.ts:221`, `hall.ts:89–90`, `src/sim/acts.ts:464–475`, `src/sim/big.ts:218–225`.

*repaired (9e9a2a758)* **04 · The bowl · the camera still targets the absent king. Proven, “king gone”.** Bring everyone into the royal box near (1246.59,−30.99,−190.26) for 0.7 s. Before answering, send a projectile near the throne and return to the grass. The probe injects that projectile. Over 20 s later the world still requests a 0.28 pull to (1243.91,−29.81,−187.85). Cancel it on departure. Actual camera movement unmeasured.
`king.ts:52–55,66–74,89`, `evening.ts:579–595`, `src/client/core/game.ts:575–584`.

*repaired (03dddc547)* **04 · The tower, tunnel · the crowd runs through the wall and floor. Proven, “runners”.** Follow the rush east. At 13.50 s on the runner clock, runner 6’s centre (1335.95,−36.01,−180.42) hits tunnel wall 30049 even at 1 cm radius. At 17.87 s runner 32 at (1348.64,−36.01,−183.41) is 0.620 m below the ramp. Narrow the files to the opening and follow the floor.
`runners.ts:9–14,51–69`, `places.ts:172`, `camp.ts:174–181`, `src/client/stage/stand.ts:442–450`. Positions sampled without player avoidance. No claim about which bodies are drawn.

*repaired (03dddc547)* **04 · Out → The road · a lone runner can abandon both cells. Proven rule, “exit alone”.** Stay outside the east gate (1372.67,−35.90,−219.71) while three friends and all prisoners remain inside. After 301 ticks the act accepts zero rescued. The timeout intentionally tolerates stragglers, but the next act cancels every prisoner’s route, including those still walking to the yard. A lone runner should not cancel the rescue another player is leading.
`evening.ts:161–167,955–974`, `road.ts:278–296,858–865`, `src/sim/runtime.ts:427–438`. The probe holds the prisoners inside. Cancellation read.

*repaired (03dddc547)* **04 · The road · somebody below the bridge counts as home. Proven, “under bridge”.** Get to the town marker (1419.17,−28.14,−344.70) while one follower is on the lower road directly underneath. `brought` includes `ours/1` at y −36.51, 8.37 m below. A player at that height fails the initial arrival test. Require the upper road for both.
`road.ts:270,816–842`. Placed the follower on the measured lower surface. Did not drive that route.

*repaired (c9c34604e)* **03 · ride · asked to enter a wreck. Proven, “dead plug active”.** Lose the car during the blackout near (2475,−30.8,−411). At rest the plug at (2477.33,−30.74,−409.63) activates. Complete it and the rule emits “It’s on! Get in, get in!” with zero vehicle health. Boarding requires positive health. Give a usable escape instruction. Tested the use completion directly.
`ride.ts:255–266,278–290,417`, `index.ts:396`, `src/sim/vehicles.ts:115–120`.

*repaired (f9a44736d)* **03 · home · one fall captures four people. Proven, “capture”.** On the route without the wash, have one player go down 35 s into the wait near camp (2737,−32.2,−400). `film/caught` fires and that player rises with 15 health. Three others at 100 have no nets. After 34 s a single downed or netted player satisfies the team condition. Show how the remaining players are caught before taking control.
`hall.ts:275–294`, `index.ts:449–451`. Tested the time and health condition directly.

*repaired (e055e0dd8)* **03 · keys · the roof answers for the missing man. Proven, “three on roof”.** Have one player stand still at (2659.60,−28.70,−330.31) above the gap while nobody is in the row. At the lantern’s final stop the patrol counts one seated guest and gets “Three.” despite 3.59 m of vertical separation. Require the hall floor. The fixture sets the last question’s timer.
`keys.ts:53–55,173–188`, `places.ts:16–19`.

*repaired (c9c34604e)* **03 · wash · a distant swing gives the party away. Proven, “remote noise”.** Leave a friend about 30 m behind as the belt starts. Have them swing at (2363.37,−28.78,−405.72) six seconds in. The mission reports `wash/found` and someone holding a sleeve before the searchers even spawn at 6.5 s. Localize the noise and require contact for that line. Injected the friend’s melee tick.
`ride.ts:293–303,345,364–369`, `src/sim/runtime.ts:80–82`.

*repaired (e055e0dd8)* **03 · among · cook hands over a bag from a locked cooler. Proven, “van before kitchen”.** Press Use beside the van at (2690,−32,−369) on the way in. The cook says “Here, take the bag” while she is at (2671.96,−32.29,−327.63) and still locked up. The one-time cue is spent. Wait for her arrival.
`index.ts:49–50,135`, `hall.ts:225–234`, `ride.ts:67`.

*repaired (e055e0dd8)* **03 · among · a bowl delivered without a carrier. Proven, “instant bowl”.** Stand one friend by the wagon door (2685.20,−32.05,−413.30) while another takes the second bowl from the pot (2695.70,−32.15,−404). Completing the pickup issues both `yours` and `given` on tick 11. Require the taker or an actual handoff to reach the car.
`life.ts:297–301,504`.

*repaired (d0299796a)* **03 · supper · penalized for a downed guest’s silence. Proven rule, “down during question”.** Put guest 4 down near (2657.83,−32.29,−334.14) during the question about orders. After nine seconds the rule records `answer/none` and adds 0.8 unease. It reassigns a departed guest’s question but ignores a downed guest’s input without reassigning. Ask a standing guest. The probe injects the down. Its likelihood during the truce is unknown.
`table.ts:116,151–156,169–186`.

*repaired (c9c34604e)* **03 · hide · remounting a dead mare. Proven rule, “mount dead mare”.** If the mare at (2347.95,−28.34,−360.88) has zero health at remount, her rider still gains the mounted flag and her body moves to y −900. Check health before mounting. The probe sets health during remount. Getting a lethal hit without alerting the patrol remains unproved.
`ride.ts:464–478,547–555`.

*repaired (9e9a2a758)* **04 · The bowl · destroyed stakes still trip riders. Proven, “stakes”.** Break the stakes at (1315.47,−36.03,−189.16) before the charge. Collision changes from blocked to free. The horse’s trip test stays true. Only an intact obstacle should fell it. Tested the collapse and predicate, inferred the fall.
`riders.ts:23–27,208–211`, `champion.ts:350–361`.

*repaired (9e9a2a758)* **04 · The bowl · warning torches outlive the charge. Proven, “charge”.** Let a rider at (1298.36,−36.03,−188.69) sound his horn just before round two times out at 90 s. Both lane endpoints remain active in round three. Clear them when he is dismissed. The stage reads the active flag without an expiry.
`evening.ts:381,417,703–715`, `riders.ts:131–137,233–237`, `src/client/stage/bowl/lanes.ts:14–22`.

*repaired (9e9a2a758)* **04 · The bowl · gift that never becomes usable. Proven, “throw”.** Have a friend light the fuse just as the crowd throws the knife to (1310.81,−36.02,−186.46). After 50 ticks the 42-tick gift is still active and only the two ammo pickups exist. The break skips landing forever for gifts 0–3. Retreating east of local x 38 with the whole party also suspends landing until someone returns. Finish throws already started.
`crowd.ts:197–212,345–356`, `src/client/stage/missions/04.ts:254–263`. Injected favour and the break. Retreat case read.

*repaired (9e9a2a758)* **04 · The bowl · orders against a fallen tower. Proven, “tower already down”.** Destroy the siege tower at (1295.95,−36.03,−246.95) before the riders finish. The next round orders “Bring down the Guild’s tower” and emits `tower/rolls` despite an existing `tower/down`. Acknowledge the early kill. The round can still end.
`evening.ts:245–255,427,435–455`, `siege.ts:73–82`. Tested by zeroing engine health.

*repaired (9e9a2a758)* **04 · The bowl · a downed friend still triggers enemies. Proven.** Fall outside at (1372.67,−35.90,−219.71) with three inside. The 45th stray tick still sounds the horn and queues a hunt. Fall instead by the siege tower at (1298.95,−36.07,−246.95) and its attack delay is raised to 20 every tick despite no standing player near. Check living players in both rules.
`evening.ts:507–509,839–855`. See “downed outside” and “downed blocks siege”.

*repaired (9e9a2a758)* **04 · The bowl · hide indefinitely from the passage hounds. Proven, “hounds”.** Stop at the tunnel exit (1330.76,−36.01,−181.28) before anyone passes local x 38. After 26 s the timer is still undefined. Each check substitutes the current tick as the start. Start the 25 s wait on entry. This does not stop the round clock or other enemies.
`index.ts:166–171`, `evening.ts:599–610,669`.

*repaired (9e9a2a758)* **04 · The bowl · a bet on a fifth round. Proven, “wager”.** Save the first bet at the barrels (1325.35,−35.11,−207.37) for the Champion. Its event records round 5, which can never settle. Stop offering bets after round three.
`life.ts:306–331`, `evening.ts:712–716`. Injected the use event.

## Other paths read in code

<<<<<<< HEAD
- **04 · The tower.** Stay east of the tunnel at (1350.14,−36.0,−184.2) with everyone outside the bowl for 24 s after “Up the lit ladder”. Then run onto the field. The timer runs from `tm` while the scene waits for a guest. Once `climb` starts, midnight can shut the ladder in 0.5 s while everyone is still approaching (1264.59,−36.01,−177.72). Allow time to reach the ladder from the field. `moment.ts:178–183,201–205,283–303`, `src/sim/big.ts:218–243,294–301`.
- **04 · The bowl.** Start the king’s audience at (1246.59,−30.99,−190.26) and have another player stay on the grass. The round clock keeps running during the audience. Fire a bolt near the king, then force the Champion to kneel. After 2.5 s the herald still says the absent king is watching. Gate his line on presence. `king.ts:52–78`, `evening.ts:579–595,658–676`, `champion.ts:784–788`, `lines.ts:45`.
- **04 · The bowl.** Wreck the pickup at (1318.19,−36.03,−163.49) and get out. At 38 s into round two Dhruv still advertises the truck if nobody is in any vehicle. Check the pickup’s condition. `evening.ts:405`, `lines.ts:31`, `places.ts:61–64`.
- *repaired (d0299796a)* **03 · kitchen → supper.** Serve both requested bowls solo without spilling, then sit at (2658.51,−32.29,−336.77). The selected line says “Four bowls”. Match it to the actual order. After a spill the stage checks whether this player has *ever* spilled, so even a replacement tray can be shown empty. Reset that state on pickup. `kitchen.ts:30,74–81,163–171`, `index.ts:276`, `lines.ts:72`, `src/client/stage/missions/03.ts:277–281`.
- *repaired (d0299796a)* **03 · supper.** Take four spoonfuls at (2658.51,−32.29,−336.77), then leave while a new guest takes that seat. The new guest inherits the seat’s exhausted allowance. If an earlier guest leaves after serving, the table can ask the wrong person about the mourner. Preserve player identity through the meal. `table.ts:80–85,196,211–221`, `kitchen.ts:132–141`, `src/sim/index.ts:323–344`.

## What the probes cover

- **Proven, “resume”.** Saved and reloaded a fresh `startAt` fixture at every act, then ticked once. All 15 loaded. In 04 the four stadium acts raised player 0 from 36 to 80 health, while The road and all 03 entries preserved 36. This is a deliberate restore benefit in `evening.ts:874–880`. These entry fixtures cover the first tick only.
- *open* **03 · act-only Continue.** Wash advances to hide and hide advances to home on tick one, reproduced on `1ac4de4ea`. Both belong to the shared `src/sim/start-at.ts` repair. See [cutscenes and progression](../../audit/cutscenes-progression.md).
- *repaired (c9c34604e)* **03 · wash · proven, “join on belt”.** A guest joining 22 ticks into a seeded wash starts on foot at (2354.33,−28.43,−376.53) while the driver occupies a squeeze line at (2353.11,−28.43,−376.53). The new guest has no assigned seat. The belt has already cleared vehicle occupancy. A late guest should have the same protection until the doors open. `src/sim/heave.ts:61–77`, `src/sim/index.ts:278–287,320`, `ride.ts:366–369`.
- *repaired (c9c34604e)* **03 · ride · proven predicate, “detour at wash”.** Approaching the bay at (2354.21,−28.34,−379.25) without reaching a road waypoint sets `wash/near` with no blackout. The route marker can still point to the first bend. Update the route when someone bypasses it. `ride.ts:257,408–412,423–430`. Tested the endpoint only. The intact route around the triggers is unproved.
=======
- *repaired (03dddc547)* **04 · The tower.** Stay east of the tunnel at (1350.14,−36.0,−184.2) with everyone outside the bowl for 24 s after “Up the lit ladder”. Then run onto the field. The timer runs from `tm` while the scene waits for a guest. Once `climb` starts, midnight can shut the ladder in 0.5 s while everyone is still approaching (1264.59,−36.01,−177.72). Allow time to reach the ladder from the field. `moment.ts:178–183,201–205,283–303`, `src/sim/big.ts:218–243,294–301`.
- *repaired (9e9a2a758)* **04 · The bowl.** Start the king’s audience at (1246.59,−30.99,−190.26) and have another player stay on the grass. The round clock keeps running during the audience. Fire a bolt near the king, then force the Champion to kneel. After 2.5 s the herald still says the absent king is watching. Gate his line on presence. `king.ts:52–78`, `evening.ts:579–595,658–676`, `champion.ts:784–788`, `lines.ts:45`.
- *repaired (9e9a2a758)* **04 · The bowl.** Wreck the pickup at (1318.19,−36.03,−163.49) and get out. At 38 s into round two Dhruv still advertises the truck if nobody is in any vehicle. Check the pickup’s condition. `evening.ts:405`, `lines.ts:31`, `places.ts:61–64`.
- **03 · kitchen → supper.** Serve both requested bowls solo without spilling, then sit at (2658.51,−32.29,−336.77). The selected line says “Four bowls”. Match it to the actual order. After a spill the stage checks whether this player has *ever* spilled, so even a replacement tray can be shown empty. Reset that state on pickup. `kitchen.ts:30,74–81,163–171`, `index.ts:276`, `lines.ts:72`, `src/client/stage/missions/03.ts:277–281`.
- **03 · supper.** Take four spoonfuls at (2658.51,−32.29,−336.77), then leave while a new guest takes that seat. The new guest inherits the seat’s exhausted allowance. If an earlier guest leaves after serving, the table can ask the wrong person about the mourner. Preserve player identity through the meal. `table.ts:80–85,196,211–221`, `kitchen.ts:132–141`, `src/sim/index.ts:323–344`.

## What the probes cover

- *meant* (04) **Proven, “resume”.** Saved and reloaded a fresh `startAt` fixture at every act, then ticked once. All 15 loaded. In 04 the four stadium acts raised player 0 from 36 to 80 health, while The road and all 03 entries preserved 36. This is a deliberate restore benefit in `evening.ts:874–880`. The two known 03 fallback skips are already in [cutscenes and progression](../../audit/cutscenes-progression.md). These entry fixtures cover the first tick only.
- **03 · wash · proven, “join on belt”.** A guest joining 22 ticks into a seeded wash starts on foot at (2354.33,−28.43,−376.53) while the driver occupies a squeeze line at (2353.11,−28.43,−376.53). The new guest has no assigned seat. The belt has already cleared vehicle occupancy. A late guest should have the same protection until the doors open. `src/sim/heave.ts:61–77`, `src/sim/index.ts:278–287,320`, `ride.ts:366–369`.
- **03 · ride · proven predicate, “detour at wash”.** Approaching the bay at (2354.21,−28.34,−379.25) without reaching a road waypoint sets `wash/near` with no blackout. The route marker can still point to the first bend. Update the route when someone bypasses it. `ride.ts:257,408–412,423–430`. Tested the endpoint only. The intact route around the triggers is unproved.
>>>>>>> ef726af96
- The first-tick scan checks players, people, pickups and living non-engine soldiers against the installed world with a narrow upright volume and floor query. It cannot judge seated poses. No new issue claimed from that scan. The tunnel probe separately samples the moving crowd.
- No permanent progression lock established. The next check is a four-player run from the tower through both cells with one player waiting beyond the east gate. Record the prisoner routes across the act change. No browser, network session or full playthrough in this review.


## 03 repair checks

Developer tested on `d0299796a`. I repeated the simulation probes on `1ac4de4ea`. All 22 new tests failed against that revision’s mission and stage files and passed with the repairs. Four existing tests passed in both runs. Nine existing bench, kitchen, supper, entrance and Quartermaster tests passed, as did the longer wash fight with the sleeve line. Local logs in `reports/logic-03/` are `against-original.log`, `regressions.log`, `existing.log` and `wash-contact.log`. TypeScript passed before each commit.

The full solo and four-player serving test reached the short queue’s one-minute limit. I withdrew the longer batch while it was still queued at the lead’s usage cutoff. Rerun the full serving test and the remaining longer cases in `tests/missions/dine-in.test.ts` in parts. Across completed selections, 36 tests passed. The silent kitchen page reached tick 19 beside the cold tray but closed at its idle limit after a long graphics wait. There is no picture of the spill or replacement. The stage test checks the requested soup and steam models only. Repeat the spill and pickup in play. No full playthrough, network session or independent acceptance yet.

- `f9a44736d` keeps the net with the same guest across departures and waits until the whole crew is down or netted. Lethal damage leaves the Quartermaster dead. Only a living surrender passes him to the stage or lets him speak for a guest.
- `e055e0dd8` keeps armed guests in camp until entry, checks the floor and hand reach, and follows the second bowl’s carrier. The cook must reach the van to hand over the bag. A wreck stops the push and boarding. Reaching it still allows the delivery-car escape.
- `c9c34604e` ends the ride on a wreck, recognizes a later bend, seats late arrivals on the next wash tick before the doors open, and separates hearing a fight from catching a sleeve. A dead mare stays down. The detour test places the car at the bay, without driving the bypass.
- `d0299796a` keeps a guest’s answers and portions with that guest, asks someone standing after a fall, and restores soup and steam on replacement trays. The existing solo test in `tests/missions/dine-in.test.ts` expected the four-bowl line after serving two. It now requires the existing invitation to sit for two, and still requires the four-bowl line for four. Review that expectation independently.

The new cases live in `tests/missions/logic-03.test.ts`, `tests/missions/seat-03.test.ts` and `tests/stage/trays-03.test.ts`. No shared simulation file changed. The mission uses the existing reach and grip checks. The next independent check is a four-player run with a departure during the net, a replacement at supper and a join during the wash.
