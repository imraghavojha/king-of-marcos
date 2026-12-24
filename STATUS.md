state: ready
step: under water, second round. Ready: 1 the picture, 4 the army, 5 the pens, the name. Now: 2 what one feels, 3 the body

## Take over

- **`under` instead of `dive`, everywhere.** `src/shared/under.ts`, `src/sim/under.ts`, `tools/lab/under.ts`, `src/sim/UNDER.md`, `src/sim/under-hooks/`, the tests, and in a mission `under: Area[]`. The stance too: somebody under water crouches. The patches in `under-hooks/` are against `build` at c18095e3 and take the old name out; its README says in which order.
- **Whom something else holds** is not swimming, as you say. If it is a wave, `p.under` stays as long as there is water above him, so that he is drawn right and nobody ashore sees him. Hanging, held, lifted, carried: not under.
- **Both sides alike**: `p.under` and `p.air` have rows in the codec (`codec.patch`, version 9). Breath goes by the steps of his own machine: three in one tick cost three, none cost none.
- **The pens of the rider**: `src/sim/bosses/hooks/15-pens.patch`. All four were missing in mission 15. The fourth stands at `[-1218, 26]` and **not** at `[-1222, 34]`: that was my mistake, the ride goes through it.

- **4, the army has lost him**: `src/sim/lost.ts`, `tests/sim/lost.test.ts`. What they do is in UNDER.md. They need two lines in `src/sim/index.ts` (`sim.patch`).

- **1, the picture**: `src/client/render/under.ts`, `tests/render/under.test.ts`, a section in the renderer's README, `render.patch` (16 lines in `render/index.ts`). Green distance, columns of light, the net of light on the bed, the hole of sky with the mirror around it, lamps in the surface, bubbles, specks, white foam on the way in, a wet lens on the way out, the pool in a bell, and torches as lights for the soldiers who search.

## Tested

- **Nobody has seen the picture yet.** What is known: all its shaders pass Chrome's own compiler, on a chip that only checks and draws nothing (Low with mission 5, High with mission 7), 60 frames without an error; a shader broken on purpose was reported.
- Without `under`: 55 of 55 shaders byte for byte those of `build`, and as many passes per frame.
- **The 1 ms is not measured.** There is no graphics chip here. The bench shows `Water rays` and `Under water` by name.
- No soldier knows where he is: two games, the same until he is down, then he swims 25 m east in one and west in the other. Every soldier does the same to the last digit for 30 s.
- Ten places on the real banks of missions 5 and 7, with men put there: they search in all ten, nobody stands in the water, 0.2 to 0.5 ms a tick, six stones each time.

- 30 runs of 40 s without `under`, all missions, against `build` at c18095e3: 30 of 30 the same to the last digit.
- `tests/sim/under.test.ts` 26, `tests/net/under.test.ts` 2, all pass. The patches alone and together on a clean copy.

## Pictures, please

Three films, mission 5 with `under` over the lake, on the small laptop, with the time of the passes `Water rays` and `Under water`:

1. **Noon, clear, one take of 20 s.** He swims at the surface, goes under, swims 10 m along the bed, looks straight up for three seconds, comes up. Decides: does the green swallow shape without hiding the way; are the columns and the net of light too strong; is there one round hole of sky; is the waterline over the lens a moment or a flicker.

## Needs from others

## Open
