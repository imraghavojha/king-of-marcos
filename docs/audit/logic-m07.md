# High Water repair handoff

[Reproduction steps and dispositions](../evidence/codex/logic-m07-08.md) cover the 14 mission 07 findings. The seed 3 probe and new tests stage positions, clocks, damage and work. They do not establish whether an unaided player can reach the same places.

## Ready for integration

* `9a45bc0a3` fixes the last pin in `moment.ts`. Waiting 24 or 91 seconds in the mud no longer substitutes for a pull. The unattended repair in `dam.ts` uses the same stock as the crew. `pins.ts` and `index.ts` keep the next target for the party and use the existing wedge hint after a wreck.
* `f31d0a991` keeps the original lake group slots and guard spacing in `lake.ts` and `marooned.ts`. Rescue prompts, seats, the bolt and lines depend on survivors. The second trip uses the existing lake objective and hint if the mare was taken first.
* `fef096736` and `20dd6c332` belong together. In `lake.ts`, `drift.ts` and stage mission `07.ts` a second bus takes the chase if the gate bus was wrecked. Passengers still on the roof at the jam stay there. The glass boat keeps its deliberate health floor.

## Developer tests

The new cases failed before repair. At `20dd6c332` all 14 in [water-decisions](../../tests/missions/water-decisions.test.ts) and [water-survivors](../../tests/missions/water-survivors.test.ts) passed. The four [brace tests](../../tests/missions/water-brace.test.ts) also passed on the same game code. Type check passed. The first rope fixture jumped the clock just after the throw, so the following tick recorded the throw late. Running that second normally gives both hooks time to reach the bus with the same 6.2 m limit.

## Open

* The shared act-only Continue repair owns the blocked `after` and the duplicate rescues in `horse` and `drift`. A direct `after` remained on the lawn after 20.03 s. A real cross-build save was not tried.
* The interactions owner needs to deliver the successful single-press `touch` event with player and prop. Then use it in `life.ts` for the jacket and repeat the two-player test in the findings. Proximity cannot identify the user.
* No shared simulation files changed. No full game, network clients or sound check. The silent play check was still seventh in the GPU queue approaching the 20-minute job limit. It was withdrawn before a page opened. Next, start at `water` beside `prop:pin:1.5:0`, wait 39 seconds, then hold Use for 3 seconds. Check the prompt and the release on screen. Repeat the three open cases once the shared work lands.
