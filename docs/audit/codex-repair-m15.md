# Open Gym · logic repair handoff

See [the audit findings and reproduction steps](../evidence/codex/logic-m15-16.md). Mission 16 belongs to its own repairer. The audit files already on the lead branch are copied verbatim at `c4ffb8f98`. When integrating by cherry-pick, start at `d42183966`, the [Last Mile crossing follow-up](codex-repair-m11.md).

The first 11 new [simulation checks](../../tests/missions/open-gym-cases.test.ts) failed before repairs (`reports/m15-red.log`). The auditor’s roof probe repeated the failures at the actual mast, cloth and held door (`reports/m15-roof.log`). The two blocked stair positions also failed with the occupied set (`reports/m15-posts.log`).

Developer tested. At `fdf0c99a4` all 11 checks passed (`reports/m15-green.log`). At `8376dec3c` the city and hall probes showed no blocked posts or obsolete jobs, zero damage for shots away and a fallen mast after cutting (`reports/m15-stage-after.log`, `reports/m15-roof-after.log`). The roof probe checks the rope immediately after the slabs fall. A twelfth regression invokes the next officers check too. The original hook kept the offer (`reports/m15-roof-red.log`), the repair retired it, and all 12 passed (`reports/m15-final.log`).

- `3f0e1add7` follows the actual cloth support in works.ts. The halyard, a bullet and loss of the roof share one exit.
- `e68b09a5f` brings a downed friend to the ridge without changing their injury or bleed timer.
- `66c5d8f61` counts impacts on the moving roof door. A shot away from it no longer damages it.
- `3083c855e` checks living grooms before the plea, advice and warning.
- `33c15b6e5` tests the same floor for taking the bridle and frustrating a whistle in field.ts and the shared src/sim/bosses/rider.ts.
- `ebaf61592` checks where a shot, blast, moving piece or vehicle made the noise.
- `263a8b9a1` returns control at 1.85 s, before the herd starts. The two-second pause and damage stay intact. This corrects the earlier claim in NOTES.md that a 4.5 s release was safe.
- `f3c091179` moves the posts 0.7 m west and 0.8 m north. Keg positions stay the same on the stage and in collision.
- `5ba478f2a` closes saddles with the trestle and other stable jobs, gates and alarm with the ride, even on a skip.
- `fdf0c99a4` closes the horn offer when the riders draw up. Taking the horn beforehand still reduces a four-player line from 16 to 11.

The old dialogue test expected both groom lines on a plain with zero grooms. Seed 5 had no groom at load or tick 12 there, and three on both ticks in the built gym (`reports/m15-grooms.log`). The fixture now supplies a living speaker and retains all sequence and timing assertions. All eight selected existing mission tests passed, including the sequence, live gunfire, ground-level bridle, banner exit and four-player ride home (`reports/m15-gym-final.log`).

The built city repeated the tick 111 hit, abandoned jobs, 16 riders after a late horn, both blocked posts and both act-only starts (`reports/m15-stage.log`). The shared Continue owner has the duel and officers starts. The first silent capture stayed in the weight room and reported two Vite 504 errors. At `addc73782` the second invoked the stampede film on the court during `ready` and returned to the player by 2.27 s without browser errors (`reports/m15-court.mp4`, `reports/m15-court.log`). A horse fills much of the first view. This was a camera check, with the herd still in its stalls. Dodging a live charge remains untested. The next check is the ordinary run through the building and both stair fights in the integrated build. No independent play, audio judgment or full run here.
