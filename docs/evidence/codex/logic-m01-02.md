# 01 Quiet Hours and 02 Toll Road · mission logic

Build `948060b03749fb449dcdf103aaaeab497b33446b` · seed 1 · regular difficulty · review only.
[Reproducer](logic-m01-02.mjs) from the root, once for each argument `02`, `01map`, `02map`, `02extra`

```sh
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m01-02.mjs 02
```

**Proven** means measured in the simulation. **Read** means inferred from code. No game page, film, sound or network test. Times below are simulation ticks at 30 Hz.
Each case starts in isolation with four slots unless specified. The probes place people, finish specified interactions via Runtime.activate, and sample actTick, sometimes advancing the clock directly. The approach and survival in combat were outside these checks.
File names below are relative to `content/missions/01-quiet-hours` or `content/missions/02-toll-road`. Shared simulation files are under `src/sim`.

## 02 · Repair checks

Developer tested on `7a32d02eb`, seed 1. All 18 cases in [toll-logic.test.ts](../../../tests/missions/toll-logic.test.ts) failed against the mission and stage from `544e9b93e` and passed with the repairs. The span test runs two full ticks at the drop. The windlass test samples the count, activation, transition and reload. I also repeated 190 full ticks with held Use on both builds. Originally both cars stayed locked at tick 640. With the repair both locks cleared at 542 when the gate fell and were still clear at 640. The seat test inspects stage instructions. Seven existing tests passed across toll-grip, toll-board, cart-voice-02 and detours-02. All nine 02 act entries kept their names on an in-memory restore and tick. These checks do not establish real-time motion or multiplayer over a network.

The silent page reached its 12-minute idle limit waiting for a graphics turn to capture the first input. No picture was saved. Next, start `ines` beside `prop:ines/window:2.3`, hold E for the knock and check the return instruction with Tab. The second ride has only been checked in the stage data. After integration, replay the split at the gate with real clients. The act-only restores and the tray film need the shared owners below. No changes needed in offers, acts, players or runtime for these mission repairs.

## 02 · The falling span takes a driver from a different truck

*repaired (894dc643f)* The span takes its own riders and walkers. A driver elsewhere no longer holds up the climb.

**Proven, 02extra, out.** Park the starting pickup on the span at (2617, −18.6, −428). Three stand on the span. The fourth waits in the spare at (2713, −30.62, −430.9). Let the span drop.
The probe advances through the authored steps, then runs two full ticks. At 702 the distant driver has been ejected into a cab climb at (2713.63, −30.72, −429.32). At 703 he is at (2675.32, −25.49, −429.03), **38.66 m in one tick** toward the other pickup.
`big.ts:92–96,243` leaves drivers in their vehicles. `moment.ts:186–195,292–300` forces the entire living crew onto the held truck or slab. `src/shared/stunts.ts:377–392` moves a climber 40% of the gap. Only people on the falling structure should grab it. This exceeds the earlier on-foot displacement in [the mission audit](../../audit/missions-2-6-10-14.md).

### 02 · Fare can leave the convoy locked for the rest of the mission

*repaired (894dc643f)* The windlass and a shortcut past the count both end it and return the keys.

**Proven, 02, ticks 453–548.** Three stand at (2408.6, −29.05, −389.4) for the count. The fourth goes behind the gate to (2554.6, −31.3, −411). Once the clerk has taken the keys, finish the windlass without raising a weapon.
**Proven again, 02extra.** At (2555.6, −31.1, −411), hold Use from tick 453. In 190 full ticks the windlass goes from 0 to 49% at 496 to complete at 542. At 640 both cars remain locked in stall.
After three seconds the mission passes through `gate` to `stall`. Neither fare ending ran. Cars one and two still have `held=93`, even after save and reload. Weapons are still lowered, though aiming can raise them.
`index.ts:267–283,600`, `acts.ts:461–479`, `fare.ts:79–88,109–128`. The later completion wins, but only the missed ending returns the keys.
**Read consequence.** `vehicles.ts:116` denies entry, `road.ts:407` skips driving, and `stall.ts:29–34,45` releases only lock 92. “Push Walt’s car” can spend 60 seconds waiting for a car still at the diner. The motel timeout at `road.ts:368–379` can still finish the trip. Every exit from the count should release its locks.

### 02 · A fourth player breaks the truce by joining

*repaired (894dc643f)* Compare casualties with the guard detail that actually came.

**Proven, 02map, fare.** With three players, wait for the lanterns at (2408.6, −29.05, −389.4). At tick 453 five guards are alive and guns are down. Rejoin as the fourth. At tick 454 the same five guards are alive but the clerk declares “Not paid!” and the fight branch starts.
`fare.ts:59–66,122–128` spawns for the original party and then checks casualties against the current party. Joining should preserve the choice to pay.

*repaired (894dc643f)* An interrupted count honours the receipt.

**Proven, 02map, receipt then aim.** Separately, let the count proceed, take the receipt, then aim before the clerk finishes speaking. The isolated fare loop records paid at tick 3218 and broken at 3219, with “Not paid!” after the receipt. `fare.ts:79–88,128,199–213` still honours paid at the gate. The clerk and guards should agree on payment. The probe models aiming by raising weapons directly.

### 02 · One passenger can cost everyone the ending

*open* Repeated in the client’s Film.play with four healthy players and no enemies. The tray scene started with everyone on foot. With one passenger, Film.play returned false. The simulation still requested the scene at tick 846 and ended 511 ticks later. The film owner needs to admit passengers for tray while retaining combat checks. The mission must still end for a party that stays aboard.

**Proven trigger, 02map, motel.** One reaches (2747, −32, −445). Leave another seated in the truck away from the court. Wait for both cars to time out. The simulation requests `film/tray` at tick 846 while slot four still has vehicle 0. It completes 511 ticks later (`road.ts:368–379`, `index.ts:722–729`).
**Read client consequence.** `src/client/stage/film/film.ts:177,395–399` rejects the live film for everyone if any player rides. `src/client/stage/film/index.ts:27–41` omits tray from both the permitted vehicle list and the completion fallback. `src/client/stage/index.ts:429–446` consumes the request even when refused. The steward still has an in-world walk. The closing shots should play or be offered again after dismount.

### 02 · Act-only resumes rebuild the wrong scene

- **repaired (3840a0864) for [Continue](start-at.md).** Ines restarts at line. The missing diner state remains open in direct starts. **Proven, 02map, ines.** Load by act name after freeing the diners. The first player starts back at (2736.38, −27.65, −631.11), the opening bridge lane, over 400 m from the missing woman. `start-at.ts:17–21` asks the preceding beacon while still in line. `index.ts:156–161,468,503,514` points back to Walt, then to Ines. In 02extra the bar is still active, freed is unset and the first target is Walt at (2378.6, −28.1, −362.4). The search should begin where the diners counted off.
- **repaired (3840a0864) for [Continue](start-at.md).** Stall also goes back to line. The gate and convoy still need settlement. **Proven, 02extra, stall.** Resume by act after pulling the gate down. Start beside it at (2550.29, −31.15, −411.13). The gate is up. Walt's car remains at (2411, −29.1, −386). `index.ts:582–610` has no gate settlement, `road.ts:105,384` provides no driver here with the gate closed. At tick 1801 `stall.ts:45` starts the car despite no stall or push. The restored gate and convoy should match the job.

### 02 · The toll beam breaks under a pedestrian

*repaired (e7589e33b)* Check the occupied vehicle in the toll area before breaking the beam or holing the pickup.

**Proven, 02map, line.** Leave three in the pickup at (2737.88, −27.63, −629.93) and have one walk to (2575.7, −25.51, −424). At sampled tick 2 the gate breaks and the distant pickup gets `truck/holed`. At the tow this forces even a healthy engine to boil.
`index.ts:457–458`, `road.ts:54`, `load.ts:81`. Riding anywhere and reaching the beam are separate team tests. Only the vehicle actually hitting the beam should count.

### 02 · Wrecks still have working tasks

- *repaired (7a32d02eb)* Walt, the beacon and the thieves skip wrecks. A missing engine rules out the two-engine call and wagon exchange. **Proven, 02map, batteries.** Destroy both cars before connecting batteries at (2413.4, −28.4, −385.2) and (2405.4, −28.1, −388.4). Finish the two jobs. At sampled tick 305 both are accepted, then the clerk announces two engines. `cart.ts:105–115,128–138`, `fare.ts:59–66` never check car health. The dialogue and tasks should account for the wrecks. This sets health to zero directly. Blast damage can reach held cars in `combat.ts:657–661`.
- *repaired (7a32d02eb)* Both switches close and the reply depends on the alarm actually ringing. **Proven, 02map, ines.** Wreck the sedan at (2489.92, −26.46, −300.53) before knocking. Ines gets out, but the knock and distraction horn stay active. Just after 3.2 s she comments on the alarm even though the wreck branch never issued it. `ines.ts:207–230`. Retire the prompts and the alarm exchange on that branch.
- *repaired (7a32d02eb)* Rosa checks whether the spare runs. **Proven, 02extra, out.** Destroy the spare at (2713, −30.62, −430.9) and approach on foot. Rosa still directs the player to its keys at sampled tick 458. `index.ts:683` tests for an empty seat but overlooks health. `moment.ts:176` correctly skips the wreck when choosing a substitute.
- *repaired (7a32d02eb)* Skipping either act closes its abandoned switches. **Proven, 02extra and 02map.** Leave someone at the sedan before knocking, or at Harold's freezer (2371.2, −26.9, −354.4) while Knock is available. Have another reach the motel yard early. In `out`, Ines is already home but both switches remain live, or Harold's Knock stays active with no handler. `ines.ts:201–208`, `harold.ts:22–30`, `index.ts:627`. Skipping should also end those interactions.

### 02 · Walt's car jumps to the chain

*repaired (e7589e33b)* Keep steering when watched. Unseen recovery checks occupancy, sight and recent routes at both ends and finishes the leg.

**Proven timeout, 02extra, gate.** Keep the Suburban blocked at the diner after Walt sets off. Stand beside it at (2414, −29, −385). The probe holds the initial position by advancing the clock past 75 s. At tick 3054 the car goes from (2411, −29.1, −386) to (2537.2, −31.31, −413) in one update. No test of the observer or destination, and the route still says leg zero.
`road.ts:114–133`. The car should physically approach the gate when somebody is watching. No attempt to hold the car there in real time.

### 01 · The first rifle disappears on an act-only resume

**repaired (3840a0864) for [Continue](start-at.md).** The required scene leaves the rifle (25080f252). Continue goes back to home. Late arrivals remain separate. **Proven, 01map.** Resume at `armed` with only the act name, as after an incompatible save. At (3575.13, −31.94, −375.20) the first player has no guns and there is no rifle in the pickups, including the hall (3583.6, −32, −370). The left file is ordered into combat after 0.3 s.
`run.ts:579` supplies the rifle only during the preceding “quiet” step. `start-at.ts:17–21,120` skips that step. `index.ts:226,384–395,546`, `ease.ts:32,66` leave only three extra guns for four, none on the rack solo. Other guns farther away remain available. Restore the hall rifle when rebuilding this act.
**Read, late arrival.** Begin `armed` with two, take the two hall guns, then admit two guests. The one-time rack was sized for two. Guests start empty (`src/sim/index.ts:273–321`), and `guide.ts:433–442` cannot refill a missing weapon. A returning player with stored kit has a different path in `away.ts:124–134`.

### 01 · Ana stays at shoulder height after the carrier leaves

**Proven, 01map, full ticks 1–9.** In `armed` lift Ana at (3552.25, −31.94, −376.75), then leave the party. She changes from carry to wait at y = −31.09. Eight ticks later her simulation position is still 0.85 m above collision ground. She should land where the carrier left.
`src/sim/index.ts:328–342` releases drags. `roles.ts:100–113` abandons the carry without lowering her. `authority.ts:77` skips wounded people. Her drawn pose remains untested.

### 01 · Only the first player's position scatters the marchers

**Proven, 01map, drive ticks 1–3.** Leave slot one back at the pickup. Slot four reaches the column (2679.68, −32.28, −437.78). Even at a marcher's position `drive/part` is false. Move slot four back and put slot one's dead body there instead. The order to break ranks fires.
`drive.ts:411–416` tests only `players[0]`, without health. The living player who reaches the group should be enough.

### 02 · The bridge cavalry response cannot fire

*repaired (e7589e33b)* Both responses use the time of the first loss.

**Proven, 02, line.** Stop at the rail (2638.27, −26, −496.98), shoot down the middle file and wait in range. At tick 200 the left group has joined but the answer has not fired.
`index.ts:454–456` increments hurtAt only in “left”. `acts.ts:410–419` stops asking after it fires at 61. The cavalry response needs more than 180. The cavalry should answer while the shooter remains in range.

### 01 · Two conversations stop after the first event

**Proven, 01map, home, solo.** Stand by the TV (3520.2, −25.36, −295.6) from second 16 through 24. Glow fires, then the TV clock stops at 5.03 s. The roommate's reply needs more than 7. Separately reach the dryer (3512.88, −31.86, −283.48) and wait six seconds. The first line fires, the clock stops at 1.03 s in this probe, and the warning needs more than 5.
`index.ts:318–325,346–354`, `acts.ts:410–419`. Both timers belong to single-use beats. The follow-ups should measure from the first event. The dryer delay can vary with intervening beats.

### 01 · The box keeps working after the stage removes it

**Read, home → run.** Stay upstairs through the horn, then buzz at (3517.73, −24.46, −290.04) and have a friend open the box at (3506, −30.96, −283). `src/client/stage/missions/01.ts:272–280` submits both objects only in home. `index.ts:259–279,384–395` leaves their interactions live. The models and uses should end together.
**Read, home.** With four people, hold the buzzer for two seconds, release, then go downstairs together. It wedges indefinitely even with a crew. `blocks.ts:98–103` never tests party size despite the solo exception described at `index.ts:276–278`.

### Other scene and dialogue paths

- **Read, 01 overpass.** Drive to (2577, −25.5, −426) alone and let the title run uninterrupted. “No. No no no. Come on.” gets two independent playback requests. Film at 0.7 s (`src/client/stage/film/scenes/overpass.ts:63`, `src/client/audio/film.ts:125–128`), mission at tick 46 (`index.ts:742`, `lines.ts:69`, `src/client/audio/cues.ts:269–292`). The solo Raghav clip is listed as 2.264 s in the built sound manifest. The second request can overlap the first. Count the line once. Actual mixer output untested.
- *open* Film.play started the live tray scene with zero film lines and set the filming class that hides the HUD. The film owner needs caption timing for the three existing mission lines without a second voice request. **Read, 02 motel.** Arrive on foot in the yard (2747, −32, −445) and watch the tray. At 2.5, 7 and 11.5 s the three closing lines go to the ordinary HUD (`index.ts:725–727`, `src/client/ui/index.ts:29–34,97`). The film hides that HUD and has no lines of its own (`src/client/stage/film/film.ts:101,195,380–384`, `src/client/stage/film/scenes/toll-road.ts:40–46`). A player without audio needs the closing dialogue too.
- *repaired (7a32d02eb)* The question and Harold’s timers pause until someone can hear them again. **Read, 02 strip.** Use the bar at (2387.06, −28.11, −359.18), then run back to the scale (2392, −28.6, −377) or farther. The door keeps asking for proof, an absent player answers at 8.5 s and the diners admit the team after 15.5 s. `index.ts:243–247,275` accepts a past request instead of checking for a listener. `harold.ts:22–33` then runs the freezer conversation even if everyone is gone.
- *repaired (7a32d02eb)* The return instruction now says “Bring Ines back”. **Read, 02 ines.** Knock at (2489.92, −26.46, −300.53) and drive away with Ines. The target returns to the diner, but asking still yields “Climb bank to Ines” until she gets home (`index.ts:499–504,520`, `src/client/ui/index.ts:173–176,201–204`). The goal should reflect the return.
- *repaired (7a32d02eb)* The stage takes the latest boarding after the latest dismount, independently of the original sedan. **Read, 02 ines.** After she steps out, pick her up in the starting truck, let her step out again away from the diner and switch to another car. `ines.ts:105–110,162–188` tracks the latest car. `src/client/stage/missions/02.ts:258–269` selects the lowest index ever signalled and requires her original sedan to be healthy and within 110 m. She can be staged in the first truck or missing from the second. `told.ts:8–16` retains both signals across reload.

### 02 · Cans keep calling soldiers after one pull

*repaired (e7589e33b)* The lure requires a completed pull. Wind and the nine-second recovery remain independent.

**Proven, 02map, strip.** Pull the wedding cans once at (2579.6, −31.93, −429.4) and let go. The lure's timestamp is 2, then 272, then 542 without another activation. It should follow each pull independently of the separate wind cycle.
`life.ts:105,163,241,245` polls permanent use history (`runtime.ts:192–194,250–254`) every nine seconds. The 40-second wind cycle has a separate radius and does not set this timestamp.

### Checks and limits

- **Proven, both map modes.** Saved, restored and ran one full tick at each of six 01 and nine 02 act entries. All kept the act id. These were in-memory checkpoints from direct starts. Browser storage and mid-act coverage remain unverified. The fallback faults above concern reconstruction from the act name.
- **Measured at entry only.** Both map modes compare actors, use points and pickups to World.groundHeight and World.blocked, including the course, parked cars and stage bodies. In 01 run, runner3 starts at (3480, −32.60, −322), 0.38 m below support (`index.ts:138,144–146,390`). In a direct truck start, a truck/street soldier's 0.25 m radius test overlaps at (3517.5, −32, −359.5), by poolGlass (`run.ts:158`, `population.ts:331–350`). Neither measurement establishes persistence after physics.
- *meant* These are pickup coordinates. The stage snaps the models to support in `src/client/stage/common.ts`. **Measured, 02.** Ammo starts 0.42 m above support in stall (2563.4, −31.2, −404.6) and 0.37 m above in out (2658, −32, −410), `index.ts:610,631`. The stage grounds these objects (`src/client/stage/common.ts:196–205`). No claim that they look airborne. Elevated hand points and the man leaning into the car are not counted as faults.
- **Ruled out, 01.** Taking the cables while someone else waits by the truck advances the shared job. The mechanic can finish without player input. The client replaces the old goal text on the return (`src/client/ui/index.ts:202–204`).
- Next, the mission owners should repeat the split-party cases with real inputs. Shared owners should check carry release, act-only resumes and film admission. No game code changed.
