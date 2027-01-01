# High Water and Command Performance — simulation review

Build `948060b03749fb449dcdf103aaaeab497b33446b`. Seed 3, four players in one simulation. No browser, picture or sound. **Proven** means measured state or emitted events. **Read** means a branch traced in code. No claim about audibility, animation or visibility.
Paths below are relative to `content/missions/07-high-water` or `content/missions/08-command-performance` unless qualified. Times are simulation seconds at 30 Hz.
Run [the probe](logic-m07-08.mjs) from the root. Pass one or more act names to isolate a case. It sets positions, advances clocks and supplies the indicated damage or prop completions. No route is played.

```sh
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m07-08.mjs 7 after drift dam water
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m07-08.mjs 7 tide lake horse
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m07-08.mjs 7 rain bed drum
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings docs/evidence/codex/logic-m07-08.mjs 8 load
```

## Progression and people

**07 · after — act-only Continue has no exit. Proven.** Finish the chase, save in the 19 s coda, then Continue on another build. An incompatible save keeps its act name (`src/client/core/solo-save.ts:64–81`, `src/sim/start-at.ts:103–123`). Loaded that way, the party returns to the starting lawn (503.5, −38.05, 189). At 20.03 s all four have 100 health, the goal is “Look around”, and both required flags are undefined.
In `index.ts:364`, completion requires `wave/over` and `dam/breaks`. Only the flood and lake setup create them (`moment.ts:194`, `dam.ts:168`, `lake.ts:95–96,571,634–635`). Neither runs here. The act should reach the closing shot after 19 s.

**08 · herald → fall — “Stay in the light” with no light. Proven.** Beat the Herald, then follow the mast cue. The probe supplies three strikes 42 ticks apart and sets the duel age past the nine-second demonstration. At mast, the mark at (149.62, −33.62, 259.05) is inactive and the objective target is null. Direct entry into fall without the fight counter gives an active light at sparks (143.63, −33.62, 259.52).
`big.ts:99–101` enables the light. `show.ts:478,499,179` then runs the fight again because `fight.ts:55` remembers that it started. `fight.ts:129–140,369–372` turns the mark off. The stage draws only an active mark (`src/client/stage/missions/08.ts:133–145`, read). Give the fire scene control of the light through the castle drop, where the safe place matters.

**08 · death — a blade on stage floors the party on the west bank. Proven.** Go back outside (84.88 to 87.88, −34.7, 269.23) before the last sword wave ends. Stay there. At act age 45 s the king starts, then after 16 s the first blade and “Duck when it comes!” trigger. Advance the remaining step deadlines and the third swing to 3.17 s. All four remain over 60 m away, all four get 66 ticks of knockdown. `big.ts:24,32–43,66`, `src/sim/big.ts:219–244,278–300`. The timeout bypasses gathering and facing. The final blow tests height alone. Limit the effect to the stage.

**07 · lake — you can rescue a dead man. Proven.** Kill the knight on the table at (433, −39.48, 86), bring the glass boat alongside and hold Use facing him. At zero health his rescue still triggers “Not in that you’re not. Take it off.” on tick 19. On tick 126 the game emits “That was my grandfather’s.” and records him aboard. His deck field remains zero. `lake.ts:77–79,282–287,341–355` skips dead bodies when boarding but counts their seats and runs their lines. Require a survivor for each rescue and count living passengers.

**07 · water → tide — killing the first man changes everyone’s part. Proven with a staged transition.** Approach the pin with four. Kill the knight while he waits on the terrace (500.5, −38.38, 186), before the lake forms. The probe jumps to tide with the same army. Slot 449 has zero health. The new base is 450, a levy at (498.41, −40.97, 111.09) meant for the lamp post. `marooned.ts:42–47,93–106`, `lake.ts:87,282,636`, `lakeside.ts:154–161`. Assign roles by stable identity. Every offset now reads one slot late, including the roof archer and swimmers. Reaching the terrace to deliver the shot was not tested.

**07 · tide — a dead archer still fires. Proven.** Kill the shed crossbowman at (473.6, −36.33, 154) before the door ride reaches 17 s. Keep one player aboard. The probe advances the ride timer with the door at (436.4, −41.87, 215.2). With his health zero the simulation emits a bolt from (473.6, −34.2, 154) and 1.6 s later queues “Sorry! Habit!” `lake.ts:423–428` tests rescue state only. Suppress both events if he died. No damage claimed.

**07 · water/tide — disconnects move the bridge guards. Proven.** Before the boat approaches, remove three players at once. The last of 15 guards moves from (439.18, −39.64, 186.9) to (442.23, −39.95, 186.9) in one tick. `marooned.ts:27,42–43,113–123` recalculates spacing for 12 without changing the lineup. Keep existing places when the party size changes. The death in the preceding probe concerns a separate group.

**08 · bridge → page — the reader stays 69 m away. Proven.** Let one player cover the bus at (143, −36.03, 315) with three still on stage, one down. With nobody aboard or making progress, age the wait to 36 s. The act advances. The two healthy stragglers move from the stage into bus 0, the downed one stays behind. At 7.5 s the line “It just stops. Where’s the last page?” fires for cast1 at (142.19, −33.67, 254.55), bus at (142, −36.06, 324). Act-only Continue into `page` reproduces it with no staged wait, cast1 at (142.22, −33.67, 253.8).
The escape timeout deliberately allows missing actors. The ending still expects this one seated with the paper. Use somebody who boarded or account for their absence. `show.ts:277–283,387–403`, `index.ts:257–266`, `lines.ts:94–96`, `src/client/stage/missions/08.ts:66–70,467–476`, `src/client/stage/film/scenes/command-performance.ts:28–33`. The line and positions are measured. The shot is inferred.

**08 · bridge — the replacement bus inherits the first bus’s passengers. Proven.** Let cast0 reach the first bus, then wreck it. In the herald probe’s staged bridge, cast0 boards at tick 6. The spare arrives at (118, −35.87, 322). The actor is at (142, −36.43, 319.86) but still counted aboard since tick 6. `index.ts:251`, `show.ts:260–265,313–316,372,402`. Reassign them to reach the spare. The client reuses the boarding cue against whichever bus is alive (`src/client/stage/missions/08.ts:22–26,66–74`, read).

**08 · play — an old save sends the cast replacements outside. Proven.** Continue by act name after inspection. The party starts at (84.88, −34.69, 269.23) with “Take their places” and no costumes. `call.ts:21` returns no entrance when called from queue, `src/sim/start-at.ts:17–22` uses mission start and `wardrobe.ts:39` restores coats only in call. Resume at the stage entrance with the disguise that got the party through inspection.

## Interactions and cues

**08 · herald — the light points at a broken trap. Proven.** Open the east trap under an actor before the duel. Approach the lever during the duel. With floor panel 507 gone and its opening already registered, “Lure him into light” targets (150.65, −32.7, 252.23) and lights the hole at (150.38, −33.67, 257.32). `fight.ts:56,131,403–409` tests whether this machine wounded him. `show.ts:131–135,207–212` cannot credit that opening twice. Exclude broken rigs from targeting. Other rigs and the timed throw remain.

**07 · water — the last pin pulls itself. Proven.** Gather on the mud (462.4, −43.44, 48.5), let the pin become active, then never press Use. Age the step to 24 s. `gives` starts, the pin switches off and `dam/goes` is set although `used('pin')` is false. `moment.ts:74–83,189–194`, `src/sim/big.ts:294–300`. Either wait for the pull or explain what broke the dam. The existing wait test at `tests/missions/water.test.ts:254–258` stays away from the trigger.

**07 · dam — the repair limit can be bypassed indefinitely. Proven branch.** After two repairs pull the west wedge (457.8, −41.1, 45.6) again, leave everyone over 26 m away and wait 40 s. The probe sets two prior repairs and leaves just one man-at-arms at (503, −40, 19). The wedge reactivates half worked and the counter stays at two. Both “They’re putting it back in” and “Somebody already started on this one” fire that tick. `dam.ts:62–81`, `life.ts:427–428`, `index.ts:213`. Respect the same cap and the burned spares when nobody is nearby.

**07 · dam — one bus rider removes the whole party’s goal marker. Proven.** Pull the east brace first and remain seated (487.34, −40.67, 42.37). The probe supplies the brace completion. Both other wedges remain active, the goal remains “Break the dam open”, and the target is null. `pins.ts:158–166`, `index.ts:203`. Keep the next wedge available to the other three players.

**07 · horse/drift — duplicate rescues after act-only Continue. Proven state.** Return to the table at (433, −39.48, 86). In horse, table, rice and post already count as landed. In drift, so do roof, drum and mare. All those Use props are active. `lake.ts:102,111,342` skips processing for them. Only offer rescues that can change something.

**07 · lake → drift — a wreck returns as the chase bus. Proven.** Wreck the tagged bus and leave its passengers unrescued. With the 300 s deadline passed, health goes from 0 to 400 and the bus moves from (482.99, −41.16, 43.44) to (467, −41.14, 26.11) within two ticks. `lake.ts:491–497,537`. Keep track of the wreck or use a different bus. The boat’s deliberate health floor also restored it to 160.

**07 · drift — missed passengers count as landed. Proven state.** Let the bus reach the jam (326.04, −41.16, 210) without taking anyone off. The probe advances its route distance to the last 10 cm. `used('save/bus')` remains false but `lake/is/bus` becomes 2. `lake.ts:80,288–290,545` counts this as saved and starts the bank walk. Allow the chase to end while distinguishing missed and rescued passengers.

**08 · wardrobe — the wrong player gets the crown. Proven.** Player 0 waits at (140, −35.29, 272.3). Only player 1, at (141.9, −35.29, 271.5), holds Use on the king rack. At tick 30 the hold succeeds. The crown goes to 0, the plain coat to 1. Disconnect and return 0 and he still has the crown. `wardrobe.ts:45–59` selects the first player within 4 m (`src/sim/runtime.ts:142–148`), even though only 1 worked. Give it to the user.

**08 · wood — a moving friend cancels a correct pose. Proven.** At the first cue, stand still at (145.06, −33.67, 260.32). Let player 0 cross at (144.22, −33.67, 260.45). Both are inside. Player 0 moves at 1.55 m/s and player 1 stands still, yet progress stays zero. `scenes.ts:163–172` picks the first body before testing the pose. The client accepts any correct player (`src/client/stage/missions/08.ts:139–145`, read). Apply the same rule to progress. The same order affects crouching.

**08 · storm — partial performance earns full credit. Proven.** Stand in the mast light at (146.07, −33.67, 255.53) for 32 ticks, then leave the light. Age the cue past 26 s. Progress is still 0.381, but `obeyed` increments and `house/claps` fires. `scenes.ts:173–178,230–232`. Let timeouts advance the scene without recording an unfinished cue as performed.

**08 · storm — applause rewards a dead understudy. Proven.** Kill the man at the mirror (133.26, −35.29, 260.18), then applaud at his old place. The probe completes the prop at zero actor health. Tick 4 emits `life/understudy/proud` and raises house favour to 1. `life.ts:59–62,121–129,156` still calls the reward. Disable the prompt when he goes.

**08 · queue → wardrobe — cut rope moves only in the stage code. Proven signal mismatch.** Complete Cut the rope on the west catwalk (138.51, −28.69, 259.86) before the show. Tick 4 records `rig/swung` and disables the handle, but no `rig/swing` time exists. `life.ts:100–105`, `show.ts:191–205,212–217`, `machines.ts:34–41`. The client animates from the first signal (`src/client/stage/missions/08.ts:165–169`). The simulation needs the second to hit anyone, release actors or reset the handle before scenes.

**08 · fall — cutting the curtain after killing the Herald throws. Proven in strict simulation.** After he yields, wait past the 40-tick protection, kill him, then shoot the last of the three ties at stage height +5 m (middle at 146.85, −28.67, 260.87). `show.ts:214,222` defaults depth to 99 when the boss has no health and reads x on null. Skip the hit test without a live boss. The probe supplies lethal damage and tie activations. Live hosts catch this single failed beat (`src/sim/index.ts:487–490`, `server/host-sim.ts:52`, `src/client/core/solo-worker.ts:60`, read). No live crash claimed.

## Other paths read

- **07 dam, (483, −40.7, 43.4).** Wreck the chained bus before starting the east brace, finish the west and middle by hand, then wait for help. The marker correctly switches to the brace at (470.6, −41.1, 45.6), but the idle line still says “The bus. Just drive it away.” `pins.ts:166–179`, `index.ts:224`, `lines.ts:80`. Point out the hand pull when the bus is dead.
- **07 horse, (466, −40.6, 127).** Take the mare first, return her to the slip (460.6, −39.6, 210.5) with other rescues outstanding. That landing enters “Save the horse too”. Two seconds later comes “There’s a horse out there.” The mare is already walking to her stall. The objective and line should follow who remains. `index.ts:303–320`, `lake.ts:358–393,660,691`.
- **07 rain, life jacket (485.2, −37.2, 211).** Stand close while a friend reaches for the jacket. The closest living player by horizontal distance receives the 60 health minimum during the wave. The actual user can keep the ordinary 35. Tie the benefit to who pressed Use. `life.ts:414,434`, `moment.ts:180`.
- **08 call, inspection (140.3, −35.29, 250.61).** Have the first actor walk away or go down once asked to bow. The inspector finishes the 6.5 s request without checking presence or health again and can give the shove cue to nobody. If all walk away he still says “Go on. Next!” at 40 s. `call.ts:25–31,53–71`. Advance to the next present actor.

## Scope and controls

- For all 10 acts of 07 and 13 of 08, entered by name, saved after two ticks, compared the next tick before and after `goOn` with that point. Act, first player's position and objective target rounded to centimetres, goal and big step matched. This includes bad starts. Full state, real save files, long-term replay and network clients were not compared.
- Collision at tick 3 of each opening uses `World.groundHeight` and `blocked` (`src/sim/world.ts:671`) on players, people, soldiers and pickups. A 0.22 m radius, 1.45 m upright body beginning 8 cm above the mark and a 45 cm floor tolerance flag only 07’s man deliberately stuck 0.76 m in mud (426.17, −44.69, 149.16, `life.ts:118`). Every initially active Use prop had a sampled free standing point in reach (`src/sim/offers.ts:98–106`). Paths to those points and later moving scenery remain untested.
- Lines are event evidence. The client queues, drops and interrupts lines (`src/client/core/turns.ts:32–63`). No audible overlap established. No whole game or test suite. No game changes.
- Next, replay a real cross-build Continue into 07 after and a continuous 08 duel through the falling castle. The mission teams own the state checks. The save and stage teams can compare the same points in the client.
