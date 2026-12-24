state: ready
step: under water, second round. Ready: 4 the army, 5 the pens, the name. Now: 1 the picture

## Take over

- **`under` instead of `dive`, everywhere.** `src/shared/under.ts`, `src/sim/under.ts`, `tools/lab/under.ts`, `src/sim/UNDER.md`, `src/sim/under-hooks/`, the tests, and in a mission `under: Area[]`. The stance too: somebody under water crouches. The patches in `under-hooks/` are against `build` at c18095e3 and take the old name out; its README says in which order.
- **Whom something else holds** is not swimming, as you say. If it is a wave, `p.under` stays as long as there is water above him, so that he is drawn right and nobody ashore sees him. Hanging, held, lifted, carried: not under.
- **Both sides alike**: `p.under` and `p.air` have rows in the codec (`codec.patch`, version 9). Breath goes by the steps of his own machine: three in one tick cost three, none cost none.
- **The pens of the rider**: `src/sim/bosses/hooks/15-pens.patch`. All four were missing in mission 15. The fourth stands at `[-1218, 26]` and **not** at `[-1222, 34]`: that was my mistake, the ride goes through it.

- **4, the army has lost him**: `src/sim/lost.ts`, `tests/sim/lost.test.ts`. What they do is in UNDER.md. They need two lines in `src/sim/index.ts` (`sim.patch`).

## Tested

- No soldier knows where he is: two games, the same until he is down, then he swims 25 m east in one and west in the other. Every soldier does the same to the last digit for 30 s.
- Ten places on the real banks of missions 5 and 7, with men put there: they search in all ten, nobody stands in the water, 0.2 to 0.5 ms a tick, six stones each time.

- 30 runs of 40 s without `under`, all missions, against `build` at c18095e3: 30 of 30 the same to the last digit.
- `tests/sim/under.test.ts` 26, `tests/net/under.test.ts` 2, all pass. The patches alone and together on a clean copy.

## Pictures, please

## Needs from others

## Open
