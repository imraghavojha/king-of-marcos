# Command Performance repairs

The [simulation review](../evidence/codex/logic-m07-08.md) gives the places, timers and steps. Repeated its mission 08 probe on `a0c5f1510` with four players, seed 3. The new inspection test also reproduced the shove at an empty mark. All 13 original regression cases failed before the changes.

| Commits | What changed in mission 08 |
| --- | --- |
| `ed4455457` | In `fight.ts` the Herald finishes his bow and the castle can still rise, but only the duel controls the rig light. Stopping the entire fight would strand a lowered castle. In `big.ts` the third blade and the rise cue use the same stage bounds as the play. The 45 s timeout stays. |
| `c170dfb6b` | In `fight.ts` and `show.ts` the broken east panel rules out the lever, the swing uses the stage's signal from either release, and the curtain can fall with no live Herald. |
| `7705053d7` | In `scenes.ts` either pool accepts anyone in the right pose and a partial cue can expire without applause. In `life.ts` a dead or fleeing understudy cannot take applause. In `call.ts` the inspector finishes with a departing player and skips the shove. In `wardrobe.ts` a completed hold uses the grip and reach that counted on that tick. |
| `76cfa5388`, `d4f9f49c7` | In `show.ts`, `places.ts` and stage `08.ts` the spare gets a fresh route, count and boarding cues. In `index.ts` and the stage the last exchange needs the seated reader. If she missed the bus the prompter turns the page silently. The driver can still leave. |

**Developer tested.** All 14 cases in [command-repair.test.ts](../../tests/missions/command-repair.test.ts) passed on `d4f9f49c7`, including the normal ending. The first rerun exposed one additional delay from the old bus route and an incorrect test expectation. Players who stayed upright had no knockdown field. The test originally expected zero. Local log in `reports/m08-repair/repair-tests.log`. On `76cfa5388` two batches passed 15 existing checks from command, departure, trap, count, dock, house and stage meet. Types passed. No full suite or network run.

**In progress.** Reproduced the lead's `2df060584` storm failure on `744603e34` (seed 3). The first tick after the tick 240 save changes extra 100 in the shared soldier update, before the mission runs. Restoring the original flanking routes alone recovered that step. At 390 the people and player still match, but `sim/breaksUp` is 7 vs 5 and `sim/flank` is 2 vs absent. Local probes and logs in `reports/m08-repair/{storm,first}.{mjs,log}`. Checking the ship's navigation footprint. The one-page closing shot check awaits the GPU. The owner's 16:57 instruction in `63143bc11` replaces the earlier no-push rule.

**Open.** The shared Continue owner has the act-only entries into `play` (stage entrance and disguise) and `page` (passenger state). No shared simulation changes. The current grip suffices for wardrobe. If the work order changes, the simulation must expose the contributing player's id at prop completion.

**Next.** Independently play through the duel, fire, wreck and escape with a split party. The tests stage positions, damage and clocks. They cannot establish the experience of playing through, or audible timing.
