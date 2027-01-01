# Command Performance repairs

The [simulation review](../evidence/codex/logic-m07-08.md) gives the places, timers and steps. Repeated its mission 08 probe on `a0c5f1510` with four players, seed 3. The new inspection test also reproduced the shove at an empty mark. All 13 original regression cases failed before the changes.

| Commits | What changed in mission 08 |
| --- | --- |
| `ed4455457` | In `fight.ts` the Herald finishes his bow and the castle can still rise, but only the duel controls the rig light. Stopping the entire fight would strand a lowered castle. In `big.ts` the third blade and the rise cue use the same stage bounds as the play. The 45 s timeout stays. |
| `c170dfb6b` | In `fight.ts` and `show.ts` the broken east panel rules out the lever, the swing uses the stage's signal from either release, and the curtain can fall with no live Herald. |
| `7705053d7` | In `scenes.ts` either pool accepts anyone in the right pose and a partial cue can expire without applause. In `life.ts` a dead or fleeing understudy cannot take applause. In `call.ts` the inspector finishes with a departing player and skips the shove. In `wardrobe.ts` a completed hold uses the grip and reach that counted on that tick. |
| `76cfa5388`, `d4f9f49c7` | In `show.ts`, `places.ts` and stage `08.ts` the spare gets a fresh route, count and boarding cues. In `index.ts` and the stage the last exchange needs the seated reader. If she missed the bus the prompter turns the page silently. The driver can still leave. |

**Developer tested.** All 14 cases in [command-repair.test.ts](../../tests/missions/command-repair.test.ts) passed on `d4f9f49c7`, including the normal ending. The first rerun exposed one additional delay from the old bus route and an incorrect test expectation. Players who stayed upright had no knockdown field. The test originally expected zero. Local log in `reports/m08-repair/repair-tests.log`. On `76cfa5388` two batches passed 15 existing checks from command, departure, trap, count, dock, house and stage meet. Types passed. No full suite or network run.

**Failed — shared navigation after restore.** Reproduced the lead's `2df060584` storm failure on `744603e34` with the setup from `command.test.ts`, seed 3, one player at stage (5.5, 3). The only moving piece is the ship. At tick 13 it starts overhead and takes 3.6 s to descend, then rolls for over a minute. During play `src/sim/heave.ts:107` refreshes the map at tick 14 and next at the end of the keys. On a tick 240 restore `src/sim/acts.ts:361–388` samples the lowered ship instead, leaving the map partly rebuilt. The extra in slot 100 gets a different step in the shared soldier update on tick 241, before the mission runs. Square 5998 lost links 6140 and 5997. Its flank route leads to 5858 instead of 5997. At tick 390 the player and cast match but `sim/breaksUp` is 7 vs 5 and `sim/flank` is 2 vs absent.

**Isolation.** Sampling the map at tick 14 during restore recovered the original step and the final comparison but diverged briefly at tick 314. Finishing `land.settle()` at the same sample before resuming matched all 150 ticks of the existing test's comparison. Only the diagnostic changed the sample. Local probes and logs in `reports/m08-repair/{storm,first,ship,replay,settled}.{mjs,log}`. The shared navigation owner needs consistent refresh times and pending work on both paths. No changes to `acts.ts` or the ship.

**Picture outstanding.** The silent `tools/play` session for `page` closed while queued for a screenshot. No frame was captured. The stage tests check light output, actor positions and hand targets. They cannot establish what the picture looks like. No sessions or jobs left. The owner's 16:57 instruction in `63143bc11` replaces the earlier no-push rule.

**Open.** The shared Continue owner has the act-only entries into `play` (stage entrance and disguise) and `page` (passenger state). No shared simulation changes. The current grip suffices for wardrobe. If the work order changes, the simulation must expose the contributing player's id at prop completion.

**Next.** Independently play through the duel, fire, wreck and escape with a split party. The tests stage positions, damage and clocks. They cannot establish the experience of playing through, or audible timing.
