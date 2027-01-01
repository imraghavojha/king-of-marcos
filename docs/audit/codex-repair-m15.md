# Open Gym · logic repair handoff

See [the numbered mission headings and reproduction steps](../evidence/codex/logic-m15-16.md). Mission 16 belongs to its own repairer. The audit files already on the lead branch are copied verbatim at `c4ffb8f98`. When integrating by cherry-pick, start at `d42183966`, the [Last Mile crossing follow-up](codex-repair-m11.md).

All 11 new [simulation checks](../../tests/missions/open-gym-cases.test.ts) failed before repairs (`reports/m15-red.log`). The independent roof probe repeated the failures at the actual mast, cloth and held door (`reports/m15-roof.log`). The two blocked stair positions also failed with the occupied set (`reports/m15-posts.log`).

Changes awaiting the combined rerun
- `3f0e1add7` follows the actual cloth support in works.ts. The halyard, a bullet and loss of the roof share one exit.
- `e68b09a5f` brings a downed friend to the ridge without changing their injury or bleed timer.
- `66c5d8f61` counts impacts on the moving roof door. A shot away from it no longer damages it.
- `3083c855e` checks living grooms before the plea, advice and warning.
- `33c15b6e5` tests the same floor for taking the bridle and frustrating a whistle in field.ts and the shared src/sim/bosses/rider.ts.
- `ebaf61592` The herd checks where a shot, blast, moving piece or vehicle made the noise.

- `263a8b9a1` The two stampede views now release control at 1.85 s, before the herd starts. The two-second pause and damage stay intact.

- `f3c091179` The guard posts move 0.7 m west and 0.8 m north. Keg coordinates are now independent and unchanged in both the picture and set.

The built city repeated the tick 111 hit, dead offers, 16 riders after a late horn, both blocked posts and both act-only starts (`reports/m15-stage.log`). At `5ba478f2a`, saddles close with the trestle, and the ride closes the remaining stable jobs, gates and alarm even on a skip. The horn offer ends as the riders draw up. Focused checks remain. The act-only Continue cases belong to the shared save owner. No independent play or full run here.
