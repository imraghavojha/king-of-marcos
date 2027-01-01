# Top Down and Epiphany · logic review

Build `948060b03749fb449dcdf103aaaeab497b33446b`, seed 3, four in one local simulation. No game page, film or sound. No repairs.
**Measured** means the indicated simulation result, including any staged premise. **Read** means inferred from code. Times below are game seconds at 30 ticks/s.
Bare file names and the prefixes `09/` and `10/` refer to `content/missions/09-top-down` or `content/missions/10-epiphany`. Sim paths are relative to `src/sim`.

## Repeat

Run each separately from the root with [the probe](logic-m09-10.mjs). The quick lane stops after 60 seconds. The last two arguments select a zero-based, end-exclusive slice.

```sh
probe=docs/evidence/codex/logic-m09-10.mjs
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings "$probe" 09 cases
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings "$probe" 10 cases
# Replace “09 cases” above with “09 saves 0 4”, “09 saves 4 8”, “09 saves 8”, “10 saves 0 7”, “10 saves 7”.
```

`cases` sets positions, damage, prop completions, counters and elapsed ticks directly. It runs the actual callbacks or actTick on the built maps, with movement and combat omitted except where called. It tests the resulting logic. No route was played end to end.
`saves` starts each act separately, saves in memory, advances, restores, compares act and player coordinates and ticks again. It checks standing space against world.blocked and groundHeight. A prop inside its own model or a van blocking its own centre is not evidence of a fault.

## Findings

### 10 · The people being sought never appear while the party searches their rooms — measured
`list.ts:36–42,61–69,216–239`, `index.ts:66–81`, sim `director.ts:39–49`. In `houses` leave scouts in the saloon (−182,−24.59,648), taproom (−167,−25.39,647) and back of the row (−145,−26.19,638). Start `list` with the fourth at (−154.4,−25.89,662) below Okafor.
All four points passed collision checks. After two spawn cycles, zero of five prisoners existed. “Free three of five” pointed back towards her stairs at (−156.9,−25.9,649). A player within 12 horizontal metres of **any** guard or prisoner vetoes the whole house, even behind a wall. There is no timeout. Moving everyone to the street facing away produced all five within 15 ticks. Pre-position the people or give the party a way to find them without vacating the search area.

### 10 · An alarm leaves the only stated task impossible — measured
`market.ts:126–140,156–172,178–192,208`, `index.ts:164–188`. Aim without firing beside the rope pair (−212.4,−25.4,708) before listening. At tick 24 `coat/seen` ended **all** conversations. At tick 361 the target was still that pair, “Listen” active, progress frozen at 24/288. Even forcing completion of that prop left `heard/rope` unset and the act unchanged.
Reaching a roof viewpoint or stopping the trial still works by code. Give the player one of those goals once no conversation remains.

### 10 · Loading the final act can restart the trial and free nobody — measured
**repaired (3840a0864) for [Continue](start-at.md).** Continue goes back to market. Ordinary list reading remains separate. Sim `start-at.ts:14–28,103–120`, `index.ts:367–387`, `trial.ts:76–90,250–256`, `court.ts:125–156`. Use an act-only save or let a rejected checkpoint fall back to `names`. The judge was alive, the waiting room closed, and at tick 76 the reader called Grace Okafor for trial again. No `opened`, key or `mo/done` means the prisoners' exit cannot run.
Stay in the hall at (−180.4,−25.34,718.6). With three friends gone, `film/names` and `names/read` still fired at 47.4 s and the mission completed just after 64.4 s with the page unused. Reconstruct the victory before starting this act. The fallback is distinct from restoring an intact checkpoint.
**Read** for normal play. The function `reading` never checks the “Take the list” interaction at (−184.6,−24.1,702.2). It can ask for the list after it has been taken, or read without it and leave the prompt active (`index.ts:160,374`, stage `src/client/stage/missions/10.ts:452–465`). Make the prompt and handoff agree.

### 10 · A late guest materializes off the suspended bridge — measured
Sim `index.ts:273–298`, `server/room.ts:205–210`, `ring.ts:50–56`, `moment.ts:490–514`. In `star` join a lone friend on the planks before they drop. Host (−177.69,−12,729.10) had bridge support. The next slot appeared at (−176.47,−12,729.10), with no supporting piece and a highest surface of −14.31. The 1.22 m world-X offset tests obstruction but accepts air. Choose a supported spot on the bridge. This measures the join instant on the stationary piece. Subsequent fall and network correction untested.

### 09 · A scout can empty the hospital without helping anyone — measured in `09 saves 8`
`below.ts:152,196–205,233–238,274–290`, `index.ts:391–407,423–430`, sim `acts.ts:462–478`. In `ward` leave three players by the surgeon near (137.75,−25.69,60.92) and send the fourth downstairs to (144.12,−29,65.08) without touching the lamp. Entering two raised the whole party's weapons. The three rope interactions were already enabled.
Finish all three before the alarm and wait just over 45 s from slack. The later act's timer advanced the party to `saws`, then `last` the very next tick. At tick 1768 the hospital emptied, the surgeon offered a truce and the final patient appeared with the lamp unused. The probe forced the three uses and omitted enemy movement. A quiet route in real time is unproved. Preserve the early rope work without awarding the hospital rescue.

### 09 · One person at the steps cancels a rescue already crossing the bridge — measured
`below.ts:303–352`, `index.ts:422–430,455–476`, sim `acts.ts:449–462`. In `last`, carry the patient to (123.67,−25.69,43.92). Leave another player on the front steps at (124.61,−34.1,88.85) for just over 4 s.
The probe sampled the bridge warning and `out` together, with the patient still carried. Delivering him at the tailgate then fired `last/home` but stayed in `out`. There is no transition back to `drive`. Keep the delivery available while a teammate is carrying him. Leaving by the steps without undertaking the rescue is a supported route.

### 09 · Empty lift completes the ride — measured
`shaft.ts:38–49,93–98,149–161,204–218,309–316`, `index.ts:372`. In `lift`, leave three people by the loom (142.38,−18.37,64.06), load one bale, let the fourth go down on the platform (146.28,−18.37,58.74). That alone enables the brake and “Release the brake”. Revive him, release the brake and step back out during the wait.
At 9.03 s the lift started empty and lowered everyone's weapons. Sampling past the end returned `arrived=true` with all four still on five. The exit test checks horizontal distance only. Keep a way to board or wait for a rider. I did not establish an inescapable floor.

### 09 · Cutting an absent rope brings the next shore down early — measured
`below.ts:132–134,196–205,242–253`, stage `src/client/stage/missions/09-ways.ts:293–308`. In `saws`, alert the men, leave both at the windlass alive. With all four around the centre, rope 2 goes at tick 333 (11.07 s after alarm).
Approach (151.04,−29,55.67). The prop at (151.48,−28.2,54.86) remained active and in reach despite `two/gives/2` removing the knot from the stage code. Finishing “Cut rope” 4 s after it went made rope 1 go immediately at tick 453 instead of waiting 14 s. The calculation subtracts a cut twice when the rope was already gone. Retire the interaction with the rope.

### 10 · The helper pushes the generator into a solid object — measured in `10 saves 7`
`list.ts:312–322,354–362`, `door.ts:40–43`, sim `blocks.ts:59–76`. In `drag` pull sideways from the centre aisle to (−167.45,−25.39,650), stop making progress for 15 s and stay nearby. The probe checked the lateral path with the generator's 0.30 m radius and staged the takeover flags. After 85 helper ticks (2.83 s) the generator was at (−167.55,−25.39,651.70), blocked even at radius 0.15 m, height 0.80 m.
The player drag checks collision. The helper updates height alone and locks out player corrections. Use the same collision test for both. This differs from the earlier player-drag stall at z=653.04. Eventual escape untested.

### 09 · A carrier leaving strands his patient in midair — measured
`below.ts:292–328`, sim `index.ts:323–343`, `roles.ts:100–113`, `authority.ts:76–81`. Carry the last man across the bridge and leave the game. The next people update changed him to wait at (123.67,−24.84,43.92), 0.85 m above the measured deck (−25.69). Still there after a full tick. Wounded people are excluded from ordinary falling. Drop him at foot level as a manual drop does. No claim that he is unreachable.

### 09 · The wreck still takes passengers — measured
`drive.ts:82–155,184–191,452–459,466`, `index.ts:445,461`. Destroy the van at (93,−23.2,22.4) before anybody drives. With zero vehicle health the boarding code still moved Lena into the seat (92.69,−22.73,22.08). The probe sampled dialogue at the exit and got “Somebody drive. Slowly.” and both horns. The five-second walk fallback worked. Stop boarding and asking for a driver when the vehicle is lost.

### 09 · The surgeon speaks after all three die — measured in `09 saves 8`
`index.ts:384–385`, `people.ts:205–223`, `below.ts:109–118,274–278,362`, sim `population.ts:89–92`. With four players the single surgeon definition scaled to three, at (137.37,−25.69,60.34), (138.58,−25.69,60.59) and (137.61,−25.69,61.49).
Kill them during the first three seconds of `ward` and approach the table. The probe applied lethal bullet damage before the first check. With no surgeon alive the welcome still fired, the lamp turned active, and five seconds later the surgeon asked for light to sew. No `ward/shot` was recorded because that grace period absorbs player damage too. Check for a living speaker and separate crash damage from a deliberate attack. No claim that the three kills are easy.

### 09 · A downed player rescues the guard — measured
`above.ts:54–88`, `people.ts:174–183`, `tower.ts:14–15`, `index.ts:284–299`. Hear the door at (152,−3.73,54.99), go down there just before its 20 s timeout. Three friends stayed at roof height 8.15. At tick 602 the door opened, the guard said “I’m on nights”, `guard/found` fired and the party advanced to `down`. The timed opening is deliberate. Require somebody on their feet for the rescue itself.

### 09 · Cloth changes hands and windows — measured
`cloth.ts:60–106`, sim `runtime.ts:235–254,453–455`, `acts.ts:271–285`. Give two players cloth and stand at (141.12,−18.37,72.06) and (133.21,−18.37,66.27). Only the first gets the hang point. With 23/24 ticks worked there, move him away. The point moved 9.8 m and kept 23/24 at the other window. Keep work at the window where it was done.
Leave with cloth in slot 1 and join afresh in that slot (`server/room.ts:183–207`, sim `index.ts:273–343`). The replacement still had `cloth/1=100` without taking a roll. Clear personal counters on permanent departure. Separately, **read** at `cloth.ts:68–76` and sim `roles.ts:61–72`, the nearest by route gets a roll even when somebody else pressed Use.

### 10 · The floor below counts as her room even with intact stairs — measured
`houses.ts:112–115,142,164–173`, `index.ts:254,269–277`, `list.ts:267–275`. In `wire` wait at (−154.4,−25.9,662), 4.41 m below Okafor. With the stairs test true and all others off-site, tick 361 started the defence and work increased. The destroyed-stairs exception applies anywhere within 9 horizontal metres, even outside. The same predicate ends `houses`. Reserve it for a broken route.

### 10 · One player in the hall moves and heals the others — measured
`moment.ts:137–155,279–315`. In `star`, wait under the dome at (−179.4,−25.34,724), with the rest outside at the generator. The probe advanced the wait to 25 s and downed a teammate at (−169.92,−25.39,665.97) just before the check. Three `moment/hauled` events moved the others into court. The downed player arrived crouching with 70 health at (−175.49,−25.3,725.16) without a rescue. The group catch-up is intentional. It silently bypasses the downed state and can interrupt the alternative roof route.

### 10 · The key can be both acquired and still offered — measured
`captain.ts:156–185,198–209`, `index.ts:351–364`. In `court` kill the kneeling judge while his belt is active. The probe set his kneeling state at his initial seat near (−184.01,−25,703.05). `who=-1` and `key=true` but the belt stayed active at the last position. On the third kneel instead, “It is on my belt” fired with `key=true`, belt unused and disabled. Remove the stale offer or make taking it necessary, and match the line to the result.

### 10 · Four credited conversations compete for one voice — measured
`market.ts:18–23,172–192`, `index.ts:188`, `src/client/core/turns.ts:33–62`. Start listening between kneels, one at each of (−211,−24.7,687.3), (−212.4,−25.4,708), (−209.4,−25.9,714.3), (−206,−26.4,732). All four conversations were credited at tick 487 and the act advanced. The mission submitted 16 lines. Only four passed the client queue by that tick, none from the rows or book pair. The other lines were too old to survive the act change. Credit what can be heard. The probe ran the queue without playing audio.

### 10 · The flask still asks after its keeper flees — measured
`stalls.ts:12–14,87–91,107,125`. With a weapon out, stand by the chair (−209.7,−25,696.4) in `market`. After `seat/over` the “Ask for a sip” prop was in reach. Activating it succeeded but no `seat/taken`, no response and health stayed 50. The prop can stay active another minute after the handler has stopped. Withdraw it when he goes.

### 10 · Two people qualify as one lookout — measured in `10 saves 0 7`
`market.ts:215–222`, `index.ts:188,206`, sim `runtime.ts:162–177`. Put the first player on the roof (−199.5,−15.3,668.8), facing away. Only the second, at ground level (−181.78,−25.34,709.74), looks at the dock. The simulation returned player 1 as the observer but classified the view as ROOF and left `market` at tick 31 with no conversation. Test height and sight on the same player.

### 10 · One spectator starts below the boards — measured in `10 saves 0 7`
`seats.ts:39`, `crowd.ts:29–38`, `places.ts:161–163`. Start `market` and wait one tick. Soldier 330 (`file1`) was at (−170.93,−25.37,695.76), 0.25 m below the top of the added boards (−25.12) at his centre. The authored seat is even lower at −25.62. Start on the support. Duration and visible clipping untested.

### 09 · Wrong instructions when nobody moves — read
- `index.ts:277,282,466,473`, sim `acts.ts:410–442`. Wait for directions in `knocking` near (136.98,8.15,61.93), or in `out` by (124.61,−34.1,88.85) with a friend inside. The repeated knock every 7 s and horn every 11 s reset the 45 s inactivity clock forever. Neither idle hint gets its turn. Count changes in progress separately from looping sounds.
- `index.ts:370`, `shaft.ts:93–98,158,204–218`, `lines.ts:70`. With ballast loaded but no brake release, wait at the loom until a nudge. “Bales on the elevator roof. We need the weight.” still runs. After landing, standing on the car can give “Release the brake” for up to 12 s while the target is the surgeon two floors below the starting point. Use the boarding or disembarking instruction that fits.
- `people.ts:134–165`. Block the guard or draw him away during `down` on nine. After 25 s en route, the window or book is marked checked regardless of his position, even if on a different floor directly below. For the book at (137.94,−3.73,62.18), expect the player to be asked to finish instead of the guard reporting success remotely.

## Checks and limits

- **Measured** all 13 act starts per mission retained act and four player positions after in-memory restore and ticked again. The first 09 batch hit the quick limit after `ward`, then `saws` through `look` ran separately. The first eight used `resumeWhole` (two restores around a tick). The repeat script uses a single restore after a tick. No browser storage, live clients, full-route checkpoints, or film skips tested.
- The geometry scan covers player starts, initial people, soldiers, vehicles and prop centres plus the staged cases. It cannot establish reachability or how models look. The judge's chair, horse centres and prop mounts were not counted as confirmed overlaps.

- **repaired (3840a0864) for [Continue](start-at.md).** Continue goes back to market before the trial. **Measured correction** to `docs/audit/missions-2-6-10-14.md:58`. Act-only `houses` does have a way out. At (−154.9,−21.49,661.5) the light was still off at 80 s. Triggering the awning shot then running `trial` and `hers` lit it and reached `list` at tick 3151. The fallback omits the stop, even though the objective assumes it (`index.ts:234–254,392–400`, `trial.ts:176–180,250–256`). Restore the trial outcome or direct players back to the square.
- **Read** at `10/index.ts:139–141,162–388` and `10/moment.ts:143–155`. Both horses are optional. Losing them does not remove an act prerequisite. The 09 wreck fallback and the 10 spawn recovery above both worked in the probes.
- **Read** at `09/lean.ts:51–53,303–324`. `NOTES.md:51` gives 75 s for returning from eight without the guard. This build can commit to `lean` at 35 s. The code governs the timing reported here.
- **Next** for the mission teams, repeat the split bars and the split hospital with live players, including a retry while split. For shared simulation, inspect fresh joins on narrow pieces and dropping wounded people on departure. No game files changed.
