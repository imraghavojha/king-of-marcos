# Last Mile and Quiet Floor · logic review

Build `948060b03749fb449dcdf103aaaeab497b33446b` · 1 January 2027 · progression failed. Review only.
[Small simulation checks](logic-m11-12.mjs), seed 1, four players unless stated. Run each separately from the repository root.

```sh
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m11-12.mjs 11
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m11-12.mjs 12
```

**Proven** means a simulation state, event or collision query. **Read** means the consequence follows from the cited code. No game page, film, network or audio. Times are simulation times at 30 Hz. Positions are world x,y,z. Paths without a prefix are in the numbered mission under `content/missions`.
The checks reuse one loaded town per mission, place players, activate props and inject damage to isolate decisions. They advance selected timers directly. They establish what happens in those states. Reaching the setups through normal play was outside this review.

## Blocks and skipped objectives

1. **11 · run · Proven, act-only Continue can never open the trunk.** Save during the drive home and continue on a different build. The fallback in `src/client/core/solo-save.ts:64–80`, `src/sim/start-at.ts:19–21,120` runs the skipped acts’ settle actions (`src/sim/acts.ts:93`). There is no theft. Wait beside the pickup at (−168.8,−25.46,686) for over 4.2 s, then reach Academy (−1101,19.45,18). Both solo and four-player checks stayed in `run` with no `stolen` or `lid`. The four-player target pointed back to the Square. Even loading the cooler again cannot call `theft` here.
   `index.ts:94,112,132–149`, `crew.ts:94`, `guest.ts:404–418`. Only theft sets `stolen`. The lid check requires it and `ready` only runs later. **Read** for an act-only `garage` start too. It moves the truck but never records the theft. Restore a playable return journey with Ybarra.

2. **12 · fire → door → names · Proven, a friend who stayed at spawn can finish for everyone.** Leave one at (−351,−3.69,40) while three return to floor four (−394.09,13,26.22). The next exit check takes the whole party to `names` with the exit still at 900 health. Advance the 38 s deadline. Mission complete, empty used-prop list, no reading. The test isolates the door from the earlier list pickup.
   `door.ts:163–173`, `index.ts:184–203`. One indoor player sets `within`, a different one supplies `me`. No crossing or door state required. After 25 s even pursuers stop counting. Require an escape by somebody who came in and an opportunity to read.

3. **12 · names · Proven, act-only Continue reverses a campaign loss.** Kill at least three of the six copyists in the gallery near (−416,26.5,9), escape and save at the bench (−346.65,−3.69,35.6) once `stacks/lost` fires. Reload by act name. The check kills all six, records the loss, then starts `names`. Six new copyists lead to `stacks/safe` at tick 4. Applying both signals in order changes `freed.binder` to true.
   `index.ts:35–44,195–199`, `fire.ts:447`, `ears.ts:135–139`, `content/missions/campaign.ts:27–43`. **Read** that the solo fallback retains the old choice, then the new one wins (`src/client/core/solo-worker.ts:66`, `src/client/core/game.ts:395,491`), restoring a helper in 16 (`content/missions/16-first-day/friends.ts:19,58–60`). Retain the actual survivors and record their outcome once.

4. **12 · fire → door · Proven, the remaining players can be sent back inside.** Leave three at the Quad starts (−349.6,−3.69,41.6 and nearby). At the last fire step let the only player indoors disconnect. In `door`, even after advancing the clock 100 s and rejoining outside, `within` is unset and the goal is inside at (−411,4,59.8). Someone has to go back into the building. `index.ts:186`, `door.ts:165–169` forget the visit before this act. Carry the escape history across the transition and roster changes.

5. **11 · load → chase · Proven, a driverless theft.** At the Square start the engine, then kill all three during their run from (−184.4,−25.05,690.6) to the cab, after the replacements check. Tick 69 marks the theft with zero crew. By tick 102 the pickup is at (−167.77,−25.51,686.14), no route. The order is to catch it.
   `crew.ts:67–99,195–203`, `index.ts:122`, `into.ts:28–32`. **Read** that boarding and driving it cannot update `truck/at` without a thief. Keep it healthy and stay beside it. The eight-minute timeout is the only remaining exit unless everybody gets over 60 m away after five minutes. Handle an interrupted theft immediately.

6. **11 · run → wagons → bed · Proven, Ybarra crosses town without the truck.** After the reveal, leave her and three friends at the Square (−173.09,−24.41,685.34). The check seeds that seated state. Send one to (−1101,19.45,18) and finish the pin. After 15 ticks she is on a different pickup at (−1075.6,19.67,13.35), over a kilometre away. `index.ts:149` checks any player and the lid. `wagons.ts:425–438,503–520` only attempts the walk if already within 36 m. Keep her actual location relevant to the crossing.

7. **11 · porch · Proven, act-only Continue finishes at the wrong end of town.** Load this act. Tick 76 completes at (−172.07,−25.37,687.07) without Ybarra, target (−1513,26.4,−199). `src/sim/start-at.ts:17–21` evaluates the previous beacon with her still in the trunk. `guest.ts:383–390`, `index.ts:201–211` then need only 2.5 s. Resume at her house with her present.

## People, vehicles and scene timing

8. **12 · dark · Proven, the Archivist hits through solid cover.** Pass him on the opposite side of an obstruction on five. The check finds clear standing positions at (−410,17.4,45.5) and (−410,17.4,47.5). Move at 0.8 m/s, then stop. Running the boss logic alone produces `blind/lifts`, `blind/strikes`, health 100 → 38. `World.covered` is true between their chests. `blind.ts:85–104` uses horizontal distances without testing the blow against the obstacle. Block both the reach and the impact.

9. **11 · bed / ride · Proven, five occupants in four places.** Board with all four, or load `ride`. At tick 3, (−1086.91,19.09,18.53), occupants are `[6,0,1,2,3]`. Ybarra takes index 0. `wagons.ts:301–308,381–418` bypasses capacity. **Read** that players 2 and 3 share the right bed position. `src/client/characters/players/index.ts:446–454` clamps to the fourth seat, `src/client/vehicles/specs.ts:77–82`, `src/client/vehicles/car.ts:413–414`. Only indexes 2 and 3 get balance checks (`src/sim/bed.ts:39–46`). Give everyone separate footing and the same fall rules.

10. **11 · run · Proven, loading a full state undoes travel on foot.** Leave Ybarra seated, go ahead to (−583,0.2,167) and reload. All four previously on foot are now in vehicle 0 at (−172.1,−25.12,681.56). The test seeds the revealed passenger, then uses `resumeWhole`. `crew.ts:420–453,469–477` invokes the wipe regrouping on every restore, including a manual save. **Read** for `gold` too. Respect the saved party positions on Continue.

11. **11 · ride · Proven, boarding revives a casualty.** Down the fourth passenger at (−1086.56,19.24,19.3) while the others remain aboard. After 121 ticks, no help, `hers/up` replaces downed/0 with driving/45. The bleed field still contains 479, though normal revive processing only runs while downed. `wagons.ts:381–396,412–421,546`, `src/sim/players.ts:381`. The missing-player loop also includes dead players and runs after 14 s in `bed` (line 520). Separate boarding from rescue.

12. **12 · fire · Proven, missing speakers and an unsupported sheet.** Kill the copyists (−416,26.5,9 and around), Archivist, novices, sleeper and all candidate carriers before the fire reaches them. Step through the deadlines. No chain or holders assigned, yet the script emits the scribe’s fire and books lines, both Archivist instructions, and `fire/spread` at smoke. `fire.ts:44,52,56,147–155,263–275,395` treats an empty pair as ready. A second check kills just the two assigned porters after the line catches. Both dead, exam monk alive, no replacement, still `fire/spread`. **Read** that the stage raises a sheet at (−394.48,13.95,20.62) anyway (`src/client/stage/missions/12-fire.ts:201–206`). Use surviving speakers and require actual carriers or an alternate escape.

13. **12 · fire · Proven by advancing deadlines, travel can expire.** Stay by the list (−413.16,26.2,14.17). The scene reaches `over` with no banner slide or sheet jump. `fire.ts:38–58,129–134`, `src/sim/big.ts:239–245,278–301`. The start deadline disables both catch-up paths, every travel gate has a timeout, then the grabs expire. A late player needs a usable way down. No claim that all other stairs are impassable.

14. **12 · fire · Proven, a door push triggers the alarm an act later.** A friend at the south door (−411.3,3.18,56.6) pushes during the fire. `breakIn` is consumed, no `pushed` counter or active lock. After the scene the alarm starts and both “Shoot the red lock!” and “Well. Now they know.” are issued on the same tick. `index.ts:22,98–99,184`, `fire.ts:349–359,447–457`, `door.ts:96–117`. Process the push when offered. Same-tick events do not establish audible overlap.

15. **11 · load / chase · Proven with zero truck health injected.** Wreck the pickup at (−172,−25.36,685.5), load the cooler, start it. Tick 69 emits “They have the truck!” and sets speed 7 on a wreck. Advance beyond the seven-second lock. All four move to the garage (first at −604.39,12.98,−70.07), truck health 300. `crew.ts:65–99`, `index.ts:122`, `into.ts:43–55`. Resolve the wreck before scripting a theft.

16. **11 · ride · Proven with zero truck health injected.** Wreck her pickup on departure under cover. Tick 4 leaves vehicle 20 at (−1086.92,19.08,18.52) with all five IDs, creates vehicle 21 at (−1086.9,19.09,18.53) with driver 6 again. `wagons.ts:370–377,428–444` spawns directly over the wreck before passengers exit. Use a free space and transfer the driver once. She keeps health at or above 216 after each tick, so the wreck requires lethal damage within one tick. Ordinary combat frequency untested.

## Other findings

17. **12 · quiet · Proven, one player removes someone else’s shoes.** Player 0 waits at (−401.08,3.18,20.6). Only player 1 presses Use at (−399.75,3.18,21.15), with the correct offer. Tick 3 emits `life/shoes/off/0`. `life.ts:507–516,283–293` gives the quieter run to the nearest player. Apply it to the one who pressed.

18. **12 · quiet · Proven, cutting the alarm cable after pushing does nothing.** One pushes at (−411.3,4,56.6), another finishes cutting at (−419.5,4.2,84). `cable/cut` fires, alarm remains, panel health 900. `index.ts:96`, `door.ts:105–130` only checks the cable on the first push. Once ringing, remove the offer or let it affect the alarm.

19. **12 · dark / names · Proven, act-only starts restore the wrong floor or props.** Reload `dark` reached on five. Start on two at (−406,3.18,34.5), target (−398,3.18,20). Reload `names` at the bench and both `list` upstairs and `names` outside are active, along with the cable and both door pushes. `src/sim/start-at.ts:17–21`, `index.ts:128,142–151,161,176–177,189–195`, `fire.ts:456–459`. Settle skips prior arrival actions. Resume on the correct floor with the taken list and past interactions cleared.

20. **11 · run · Proven state, read presentation.** On the same fallback as 1, return to (−176.2,−25.23,684.9). `cooler` is active. Using it re-enables the bonnet and the dead-engine line (`index.ts:78–79,98,107`) although `src/client/stage/missions/11.ts:81,133–137,195` treats it as loaded and gives no hood lamp outside `load`. Retire those props with the opening.

21. **11 · load · Proven, the dog can die and leave “Stroke the dog” active.** Inflict lethal damage at (−179.91,−25.2,684.31). Zero live dogs, active prop. `life.ts:113–132,142,386` only heals a surviving dog and returns before disabling the interaction. **Read** that there is no response and a fresh dog can appear near the porch (lines 115–123). Remove a dead target’s prompt and preserve the outcome.

22. **11 · run / gold · Read, Ybarra keeps following the wrong player.** Get Ybarra to follow player 0 on foot at the Square (−171,−25.47,693). Have 0 run away while 1 stays with her. `guest.ts:459–464` finds 1 but only sets a leader if she was not already following. `src/sim/roles.ts:97–114,133` still aims at a living 0. Reassign when the intended guide changes. To probe, seed `her=3`, set `person:'ybarra'` to follow 0, leave 1 within 5 m, move 0 over 80 m away and inspect `g.runtime.person('ybarra').player` after one tick.

23. **11 · run / gold · Read, full bike still takes her.** Bring two players on the dirt bike from (−177,−25.2,697.5) to within 3 m of Ybarra on foot. `guest.ts:26,44–49,109–117,441–445` accepts anything with fewer than four people, puts her in the generic back-seat offset, and reserves no seat. The bike has two places (`src/shared/vehicle.ts:23`, `src/client/vehicles/specs.ts:139–153`). Check actual capacity before boarding. Compare `her/car` with the bike id after calling `guest` in the above road state with both seats occupied.

24. **11 · load and 12 · candles · Read, opening timers.** Watch without skipping at (−171,−25.4,693) and (−351,−3.7,40). The cooler reminder is due at tick 91 and “Seventh floor” at 391 (`index.ts:95` and `index.ts:118`). Control is withheld for 10.5 and 14 seconds respectively. `src/client/stage/film/scenes/{last-mile.ts:33–38,quiet-floor.ts:16–20}`, `src/client/stage/film/compose.ts:55–57`, `src/client/core/game.ts:351–374`, `src/sim/index.ts:615`. The simulation can spend both reminders before control returns. Check on film. `src/client/core/turns.ts:35–65` queues lines, so simultaneous script calls alone do not prove overlapping voices.

## Collision checks and limits

- **Proven coordinates.** Checked the act starts on foot, scene standing marks, placed people, pickup and spare vehicle centres against world collision. The two blocked Archivist patrol targets (−398,17.4,14) and (−406,17.4,23) resolve to nearby navigation points (−397.5,17.4,14.5) and (−407.5,17.4,22.5) in `places.ts:103`, `ears.ts:69–93`. The copyists’ 0.30 m rise matches stool positions (`src/client/stage/missions/12.ts:140`). Neither measurement proves a stuck actor.
- **Good.** All 15 act names and short save/restore cycles ran. Every Use prop had at least one standing sample in reach on initial geometry with activation forced. The alarm lock opened to a pistol shot from (−411,4.73,60), and shooting the rope at (−396.6,6.4,16.1) cut it.
- The samples do not prove paths, moving clearances or rendered contact. Next, the mission and save owners should replay 1–4 from real saves, then check the four-player ride with independent views. No game files changed.
