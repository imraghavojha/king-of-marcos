state: handoff
step: the hold before the fall in `board` of mission 6 is finished, tested and merged with cloud/next. Handed over in docs/handoff/command-performance.md. No act is begun.

## Take over
**Mission 6, act `board`: the hold before the fall.** Merge commit 300cc1f9 (cloud/play-06 with origin/cloud/next fb54fb29 in it). Against cloud/next it changes only: `siege.ts` (new), `index.ts` (two lines), `NOTES.md`, `SIGNALS.md` (three lines), `src/client/stage/missions/06.ts` (the split plank, three lines), `tests/missions/home-court.test.ts`. `fall.ts`, `board.ts`, `army.ts`, `06-fall.ts` and `dark` are as in cloud/next.
Tested on that commit: mission 6 77 of 77, mission 8 38 of 38, the signals test 16 of 16, `tsc`. `lab -- moments 06` on seeds 1 to 3: `brake` 7/7/7 with it and without it; `shuts` misses the bar with it (7/6/6) and without it (6/6/7).
Up to the brake, cloud/next without and with it, 8 games alone and 4 with four: attacks 3.2 to 13.9 % alone and 2.3 to 4.6 % with four, health lost a minute 0 to 28 and 0 to 17, near 88 to 88 % and 77 to 70 %. All 12 whole games finish both ways. More numbers in the handoff.
`out` is in cloud/next already. My own `dark` has given way to the Level engine's.

## Noted, not begun
Mission 8, `death`: seen by king 5, first 3, second 3, fall 4, cut 5, rise 3, theirs 3 of seven, six are the bar (843a01ac, seed 1). Somebody awake is within 8 m, so he fights and does not look. Hold them back until `theirs` is over, or let them kneel and watch. One commit of its own. Then `sparks`.

## Pictures, please
- `board`: the loading door from the tunnel just after `siege/door` (the plank and the dust), and from the west steps down to the court at about 25 s.
- `out`: from the gate (600, 102) down the lane to the dog at (613, 110); the two leaves of the pool open and shut; the loaf on the table.

## Needs from others
- **Sound** (`src/client/audio`): `siege/door` (wood that splits, somebody pushing through), `siege/stands` (hooks on a rail, ropes), `siege/behind` (steps and voices). One has to hear from where. And for `out`: `scent/lifts`, `scent/hears`, `scent/gate`, `scent/runs`, `scent/claws`, `scent/eats`, `leaf/shut`, `leaf/opens`.
- **Voices** (`lines.ts`), all from the way in and the critic's five: neighbour `walk4`, `went`, `janitor` (new text); raghav `blowIt`, `where`, `two`, `when`; aadin `band`; dhruv `other`, `idleHorn`; mohit `north`, `front`.
- **Whoever has src/sim (`population.ts:623`)**: a patrol wakes when the floor under its next step is more than 1.5 m lower. The floor of the lane in mission 6 has a crack 1 mm wide at x 615.0 to 615.5, z 98 to 111 (`groundHeight(615.4058, 109.0849, -35.51)` gives -38.95, 0.1 m beside it -36.11), and more of them between x 603 and 614, z 122 to 132. A patrol crossing there gets up for no reason. One look at a second point 5 cm further on would do. I have gone round it.
- **Set pieces:** `shuts` in the fall of mission 6 is seen by 6, 6 and 7 of seven on cloud/next without my work: "looks away" has it in sight for 50 % of its 5.2 s, more than half is needed. And the half of `ram()` in `army.ts` that is for `board` is not used any more, only the noise in `ready` is.
- **Level engine:** men who belong to no squad (put there with `spawn`, without `wakes`) can get up again in the silence after the horn in `zero`, because `rest()` in `small.ts` only calms squads. Seen in a test with men put there by hand, not in a game. I had a repair in `small.ts` and `roof.ts` (0c019d56) and left it out of the merge.

## Open
- Mission 6, `star`: whoever cuts the cable on the roof goes on fighting if one of us splices it while the others are still at him. Seen in one game with four, before the merge.
