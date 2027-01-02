# Bus Loop and Office Hours | progression review, 1 January

Build `948060b03749fb449dcdf103aaaeab497b33446b`. Seed 1. **Failed** for progression in both. No game page, film or audio. Times below are simulation or authored shot times. No production changes.

Run [the probes](logic-m13-14.mjs) from the repository root, one command at a time.
```sh
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m13-14.mjs city
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m13-14.mjs 13
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m13-14.mjs 14
```
**Proven** means the named probe reproduced the state or event. The city run uses four players, `startAt`, `save`, `resumeWhole` and a full tick at each act. Logic probes set positions, injuries, decisions or timers and call the game's `actTick` at selected ticks. These isolate conditions and skip intervening combat, travel and movement. **Read** marks predicted consequences or paths I did not reproduce. Both numbered runs include the same short Office Hours clock probes on flat ground. Use `clock` as the argument to run just those probes. No claim that a line was audible or that a camera shot played.

Local filenames below belong to `content/missions/13-bus-loop` or `14-office-hours`. Shared files start at `src/`. The owners are the respective mission teams, with the shared system named where it contributes.

## Failures that carry into the next act or save

1. *repaired (`36e6f88c8` with `1c18a4786`)* **14 forge → store, proven, “split” and “stage after resume”.** Start talking at (−651.85, −5.07, 224.32). Once the master says “Come here”, have player four reach the hill (−690, 7.5, 178). Everyone changes to store before the conversation finishes. Save and resume. The chain is disabled, the gun can still be taken and the bench camera condition is still true. No bench outcome was recorded.
   - `bench.ts:291–315,333,342–353`, `sim/acts.ts:461–475`, `sim/big.ts:195–210`. Leaving clears the truce but bypasses the bench ending. Only forge can finish that conversation.
   - **Read** from `client/stage/film/scenes/office-hours.ts:65–68`, `client/stage/index.ts:523`, `client/core/game.ts:351–352`. Every standing, unaimed player on foot keeps getting the dark close view and half movement input outside sprint. The encounter should release the camera, hand poses, pace and props together.

2. *repaired (`09581b55a`)* **14 site, proven, “join”.** On the moving load 4.1 s into its path, stand near the right rail (−774.15, 23.27, 278.4). A new second player joins at (−772.93, 23.27, 278.4), over ground at −1.86. Course support is 2 for the host and −1 for the guest. Twelve full ticks later the guest is in the air at y 22.42 while the host rides on.
   - `server/room.ts:207` in the repository root, `sim/index.ts:273–301`, `crane.ts:188–202`. New joins offset world x by 1.22 m and only check obstruction. They need support on the moving load. Reconnecting an existing slot has a separate path.

3. *repaired (`ed7b613a5`)* *open* for act-only Continue, assigned separately. **14 site, proven, “empty”.** Stand on the crane landing (−792.6, 25, 269.4) until hook begins. Never board. At hook age 2,699 ticks the load waits. At 2,700 it leaves empty. The rope snaps, the entrance breaks and forge begins with the player still upstairs. The ride should require a rider.
   - **repaired (3840a0864) for [Continue](start-at.md).** Continue goes back to site. The ordinary crane timeout remains open. `crane.ts:114–124,193–209`, `sim/big.ts:240–248,294–301`. The default 90 s deadline overrides the boarding test. The same bad starting point previously reported for direct forge entry is reachable in normal mission logic. **Proven** in “forge fallback” too, restoring by act name puts the player there with no running crane (`sim/start-at.ts:17–21,103–121`).

4. *repaired (65d02c1f4)* The [script](../../scripted/13-bus-loop.md) and the no-crossing test require a fallback. Lee’s fire flares at the post before the tilt. Only attaching the eye gets a cable pull and the driver’s answer.

   **13 tower, proven, “bridge”.** At (−603.88, 24.91, −37.884) stay on the garage side throughout the `across` step. Never use the eye. The goal still says “Attach the cable” at age 2,399 ticks. At 2,400 the driver announces “Got it!”, the cable becomes taut and the tower later falls. Out begins with `used('eye')` false.
   - `bridge.ts:365–371,555–564`, `sim/big.ts:298–301`, `client/stage/missions/13.ts:292–295`. The 80 s deadline completes the player's work. Require the hook or account for who attached it.

5. *repaired (`8db64406e`)* **14 gun, proven, “in motion” and “film”.** Start the hoist (−738.6, 16, 79.6). Finish lighting the fuse (−735.6, 15.9, 72.4) about 19 s into rotation. “Light the fuse” points at the gun bed. Damage goes to wagons (−694, 10.4, 116) while the recoil shot starting at 0.8 s picks the camp (−764, 16.2, 106).
   - `index.ts:201,223`, `works.ts:117–130,172–192,204–214`, `places.ts:112–116`, `client/stage/film/scenes/office-hours.ts:26–36`. The simulation keeps the previous stop until the next one starts. The camera picks the nearest bearing. Both should follow the shot. **Read** at `client/stage/missions/14.ts:151–157`, every impact also removes both the powder and the camp fire, even a watchtower hit.

6. *repaired (0ccb4aa2f)* A surviving bus must reach the bend, even for a split crew. Both wrecks still allow the scripted walk. The sister’s pickup, walkers and sleeper now belong at the hall.

   **13 out → counted, proven, “foot” and “both lost”.** Leave a friend near the bus at (−592.92, 13.4, −44.93). Have one walk to the lobby (−409.56, −6.86, 261.69) and wait just over 12 s with nobody aboard. Counted starts with the bus still at the loop. Alternatively destroy both buses and reach the lobby. This also completes the drive.
   - `index.ts:323–355`, `crowd.ts:224–237`, `client/stage/missions/13.ts:155–156,250–253,298–303`, `client/stage/film/scenes/bus-loop.ts:28–41`. The fallback should account for how the students reached the hall. At ending times 3.5 and 7.5 s the stage places the first walking passenger at (−593, 13, −41) and (−419, −5, 229). With both buses wrecked, the same actor is at (−526.25, 6.31, 59.24) at 5 s. **Read** the no-bus branch omits the sleeping student while the driver still counts eighteen.

7. *repaired (`8db64406e`)* **14 gun → learned → last, proven, “door”.** Send one ahead to (−581, 2.3, 145.3) before the shot. One tick after learned starts, last begins. After another 25 full ticks the mission has ended while three players are still west and the student is at (−649.62, −5.07, 219.56) in the probe seeded with her at the bench.
   - `index.ts:232,242,253–267`, `client/stage/missions/14.ts:167–171`, `client/stage/film/scenes/office-hours.ts:42–55`. **Read** the table gets a stand-in only if her record is absent. Her fixed porch lines at 5 and 12.6 s can address an empty table. The closing scene needs her present even if the rest of the party is allowed to skip the run.

## People, choices and timing

8. *repaired (`36e6f88c8` with `1c18a4786`)* **14 forge, proven, “no smith”.** Kill the sergeant at (−651.6, −5.07, 222.4) before entering the shop trigger. Approach the table. With zero living masters, the truce starts and the dead smith orders everyone to put their weapons down and come closer. His death should preclude that exchange.
   - `index.ts:78`, `bench.ts:291–310,342–354`, `sim/combat.ts:109–115,158–171`. **Read** `sim/voices.ts:41–51`, `client/stage/lines.ts:9,152–167` can hand his line to an unrelated soldier or the party.

9. *repaired (`36e6f88c8`)* **14 forge, proven, “question”.** At (−651.85, −5.07, 224.32), shake your head when asked if anyone noticed the student's absence, lay down the gun and stay silent. In the final exchange the question passes at tick 0 and “Say something!” at 260. At 308 the same required question is issued but the client's 20 s repeat filter drops it. At 568 she decides to stay. A second answer window should come with its question. `bench.ts:165–187,194–210`, `client/core/turns.ts:15–17,44–50`, `client/core/game.ts:559`.

10. *repaired (`36e6f88c8`)* **14 forge, proven, “caught”.** Keep looking at the green tank (−654.3, −3.9, 225.1) until caught. From that decision the probe reaches valve opening at tick 52, damage at 143 and scheduled wave impact at 263. Only the damage timer loses four seconds. The wave should accompany the blast. `bench.ts:152–156,229–232`, `works.ts:65–79`, `sim/blow.ts:7–11`, `shared/blow.ts:219–234`.

11. *repaired (0ccb4aa2f)* A nearby living player needs a clear path to the speaker at chest height. A friend inside can still call them.

   **13 queue, proven, “blind jackson”.** Approach from (−550.38, 18.43, −82.02). The standing space is clear. Three rays to the leader are blocked at 0.45, 1 and 1.65 m, and the chest ray hits drywall centred at (−550.19, 20.04, −81.46). Yet found/jackson fires with “We thought you were them.” Require a meeting through an opening. `places.ts:78–84`, `crowd.ts:71–75`, `sim/runtime.ts:142–148`.

12. *repaired (`36e6f88c8`)* **14 forge, proven, “cut bell”.** Cut the rope at (−629.92, −3.8, 206.33), then hold fire for 16 ticks during the truce. Even with the bell marked used, drawing emits bell/runs and bell/rung and orders reinforcements. Respect the disabled alarm. `index.ts:104,171`, `bench.ts:233–238,309`, `works.ts:55–61`.

13. *repaired (`ed7b613a5`)* **14 site, proven, “trebuchets”.** Destroy both engines (−741, −1.6, 274) and (−711, −2.7, 274) before climbing. Look east from (−791.8, 7.4, 267.35). Zero living siege engines still give the horn, launch a stone after 1 s and hit the building at 3.4 s. A destroyed battery should stay silent. `siege.ts:14–19,28–56` uses fixed origins.

14. *repaired (`36e6f88c8`)* **14 forge, proven, “remote nod”.** During the first question at the table, let only player four look down and back up at the starting yard (−742, −4.54, 299). The smith accepts “yes”. A distant player looking around should not decide for the listener. `bench.ts:163–179,326`, `content/missions/03-dine-in/table.ts:24–40` check health and the head movement, with no distance or visibility test.

15. *repaired (`36e6f88c8`, `4420edc77`, `0fbd97ec7`)* **14 forge, proven, “taken” and “left”.** Player ID 2 takes the gun at (−648.3, −4.05, 223.9), then leaves. The cue remains `bench/by/2`. The roster is now [0,1,3], and Lay it down still accepts activation. **Read** the prop transfers to ID 3 without a handoff, or vanishes if the last slot left. The carrier should retain a stable identity or drop it. `bench.ts:311–316,358–361`, `sim/index.ts:329–342`, `client/stage/missions/14.ts:110–115`.

16. *repaired (0ccb4aa2f)* A van assignment resolves a group without putting it in line, in a bus seat or in the driver’s count. A missing leader gets the same treatment.

   **13 queue → tower, proven, “unarrived” and “count”.** Call the groups and block their routes for over 45 s without an active stop-sign dispute. The probe keeps all three at their starts. The driver promises a van for the stragglers, all three count as in, no group reached the kerb (−575.6, 13.99, −38.1), and 16 ticks later he calls “Eighteen”. Keep the fallback and count those actually present. `crowd.ts:97–126`, `index.ts:263,276,316–318`.

17. *repaired (65d02c1f4)* The rescue points at the student’s current position after a drop and checks the height of the safe spot as well as distance across the roof.

   **13 tower, proven, “dropped” and “under”.** Lift the wounded student during comes and put him down at (−615.8, 24.91, −36.9). The marker stays at his old place (−609.94, 24.91, −42.72). In a separate injected carry directly under safety (−608.5, 14.05, −31.89), he is declared safe 10.86 m below the intended floor. Track his position and storey. `bridge.ts:233,258–260,269–283`. I did not establish a path down before the rally.

18. *repaired (`8db64406e`)* **14 gun, proven, “before” and “after”.** Break the chain at (−650, −4, 220.4) just before a friend reaches the lawn and starts the hoist, so the boiler bursts just after the first attack is ordered. Both `gun/first/worse` and `gun/first` fire. The probe injects the pending burst and checks which attacks are ordered. I did not follow the arriving groups. **Read** turning off printers after 12 s can likewise order both versions. The chain is disabled on gun entry (line 204), so I did not establish this for the third wave. Each attack should choose one group. `index.ts:42–49,225–228`, `sim/acts.ts:410–420`.

19. *repaired (`8db64406e`)* **14 gun, proven, “untouched fuse”.** Go straight to the gun, run the hoist through the last stop and do nothing for another 14.6 s. With the student held at her starting bench 172 m away and the fuse unused, the script lights it and fires 2.2 s later. Let the fallback account for where she is. `works.ts:177–193`, `voice.ts:86`, `lines.ts:39`. Whether she actually gets stuck on her way there was not tested.

20. *repaired (`ed7b613a5` with `1c18a4786`)* **14 site → store, read.** While a friend rides, go ahead into the hill near (−690, 7.5, 178). Site allows a regional skip mid-ride. The load keeps moving but the later ride steps and their signals can no longer run. Cross into store before rope and the signal for the snapped cable is lost even as the load drops and strikes. Let the ride finish consistently for the people still aboard. `crane.ts:160–177,193–209`, `index.ts:42,121,179`, `sim/acts.ts:461–475`, `client/stage/missions/14.ts:22–36`.

21. *repaired (`36e6f88c8` with `1c18a4786`)* **14 forge, read.** Enter forge on foot (for example, a friend entering upper Ingram above the street region), then go to the bench (−651.85, −5.07, 224.32). The master asks whether you are smiths who came through his door on a beam even on foot. Only his shorter remark about the door checks `crane/in`. Use the entry actually taken. `bench.ts:40,191–210,321`. Separately “walk in” found the chain live in site. “dead smith” forced its use and checked the shop after the delay. It got both bench/rule and bench/won for an already freed student. The probe skipped the intervening blast ticks.

## Placement against the city and stage collision

22. *repaired (`8db64406e`, `6c844b20c`)* **14 store approach, proven, “city” and “heal”.** Stand injured under the heal at (−722, 12.6, 122). The floor is 9.72. Stage placement returns 12.628 because the gap exceeds its 2.5 m correction. Pickup reach fails and health stays 45. Put the heal within standing reach. `index.ts:99`, `places.ts:85`, `sim/world.ts:649–651`, `sim/offers.ts:184–186`, `client/stage/common.ts:196–203`.

23. *repaired (`8db64406e`)* **14 site and forge, proven coordinates, consequences read.** Check the ammo at (−646.7, 4.83, 219.4) in class3. A 4 cm radius probe from 5 cm to 17 cm above it overlaps furnishing 76357, a partition body at (−646.43, 5.06, 219.49). The slope brick and ammo share (−690, 7.5, 178), 72 cm above ground. Stage separates the second prop by 75 cm, both pickup tests use the same elevated point. Align the pickup locations and their props. `index.ts:87,92–94`, `places.ts:75,87`, `client/stage/common.ts:195–204`, `sim/offers.ts:184–190`. No claim these three are unreachable.

24. *repaired (0ccb4aa2f)* The beckoning student waits on the aisle side. All 15 waiting followers cleared the same body probe.

   **13 queue, proven placement, “student”.** Look beside the ballroom leader before calling anyone. The stage places ballroom2 at (−537.23, 14.30, −11.6). A 25 cm radius body from 10 cm above the feet overlaps partition 119984. Give the waiting student clear space. `client/stage/missions/13.ts:108–113,129–132`, `sim/world.ts:671–708`. I did not measure the final pose after client adjustments.

## Bus Loop repair checks

Developer tested on `0ccb4aa2f`. Repeated all six findings with the seed 1 probe on `8e9000083`. In [the regression cases](../../../tests/missions/progression-13.test.ts), nine failed against those original mission and stage files and the real-hook control passed. All ten passed with the repairs. The tests step selected act ticks and inspect stage instructions, with the actual city for Jackson and the ballroom. The relief trip happens off screen. No change to act-only Continue or to Office Hours. [Handoff](../../audit/repair-13.md).

## Checks that held and limits

- All five Bus Loop and six Office Hours act starts survived the four-player checkpoint round trip and tick. The second bus spawned at (−668, 10, −84). A downed player alone in the lobby did not start its timer. Neither mission requires a horse.
- Two authored crane quiet positions (−655.5, −5, 230.6) and (−652.2, −5, 230.4) intersect parapets in the initial city. I excluded them as failures because impact changes the site and `sim/big.ts:104–112` checks for standing room.
- No permanent lock proved. No input journey, network session, complete checkpoint replay, final rendering or audio tested. First follow-up for the mission and multiplayer owners is a live four-player split at the bench followed by a reload and a new join during the crane swing.

## Office Hours repair checks

Developer tested on the changes through `6c844b20c`. The original findings above describe the pre-repair build. [The regression tests](../../../tests/missions/office-split.test.ts) exercise the saved signals, client line filter, stage notes, real moving deck, pickups and student navigation. On `8e9000083` all 26 fault cases failed. With the repairs those and a full route check passed. The route check advances the student's errands on the open city map, without intervening combat. The room and film still need independent play. [Handoff](../../audit/office-hours-repair.md).
