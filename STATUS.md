state: ready
step: under water, second round. all five points ready and pushed; the picture and the feeling wait for three films

## Take over

- **`under` instead of `dive`, everywhere.** `src/shared/under.ts`, `src/sim/under.ts`, `tools/lab/under.ts`, `src/sim/UNDER.md`, `src/sim/under-hooks/`, the tests, and in a mission `under: Area[]`. The stance too: somebody under water crouches. The patches in `under-hooks/` are against `build` at c18095e3 and take the old name out; its README says in which order.
- **Whom something else holds** is not swimming, as you say. If it is a wave, `p.under` stays as long as there is water above him, so that he is drawn right and nobody ashore sees him. Hanging, held, lifted, carried: not under.
- **Both sides alike**: `p.under` and `p.air` have rows in the codec (`codec.patch`, version 9). Breath goes by the steps of his own machine: three in one tick cost three, none cost none.
- **The pens of the rider**: `src/sim/bosses/hooks/15-pens.patch`. All four were missing in mission 15. The fourth stands at `[-1218, 26]` and **not** at `[-1222, 34]`: that was my mistake, the ride goes through it.
- **4, the army has lost him**: `src/sim/lost.ts`, `tests/sim/lost.test.ts`. What they do is in UNDER.md. They need two lines in `src/sim/index.ts` (`sim.patch`).
- **1, the picture**: `src/client/render/under.ts`, `tests/render/under.test.ts`, a section in the renderer's README, `render.patch` (16 lines in `render/index.ts`). Green distance, columns of light, the net of light on the bed, the hole of sky with the mirror around it, lamps in the surface, bubbles, specks, white foam on the way in, a wet lens on the way out, the pool in a bell, and torches as lights for the soldiers who search.
- **2, what one feels**: `src/client/render/heart.ts`. No bar: the edge of the picture closes in on the beat of the heart from 55 % of the air on, colours go, the arms hurry (in the animator's patch). A small sign, five bubbles, for those whose system asks for less motion or more contrast, or who switch it on. For sound: `src/sim/under-hooks/SOUND.md`.
- **3, the body**: `src/sim/under-hooks/wish-animator.patch`, for "Locomotion". Measured on the real rig: he hung at 45 degrees with his hips at 1.07 m, over a space that is 0.89 m high. Now head, hips and feet lie at 0.40, 0.45 and 0.44 m when he swims level, and along his way when he goes up or down. At the surface not a digit changes.

## Tested

- **Nobody has seen the picture yet.** What is known: all its shaders pass Chrome's own compiler, on a chip that only checks and draws nothing (Low with mission 5, High with mission 7), 60 frames without an error; a shader broken on purpose was reported.
- Without `under`: 55 of 55 shaders byte for byte those of `build`, and as many passes per frame.
- **The 1 ms is not measured.** There is no graphics chip here. The bench shows `Water rays` and `Under water` by name.
- No soldier knows where he is: two games, the same until he is down, then he swims to one end of the pool in the first and to the other in the second, more than 15 m apart. Every soldier does the same to the last digit for 30 s.
- Ten places on the real banks of missions 5 and 7, with men put there: they search in all ten, nobody stands in the water, 0.2 to 0.5 ms a tick, six stones each time.
- 30 runs of 40 s without `under`, all missions, against `build` at c18095e3: 30 of 30 the same to the last digit.
- `tests/sim/under.test.ts` 26, `tests/sim/lost.test.ts` 5, `tests/net/under.test.ts` 2, `tests/render/under.test.ts` 5, all pass. The patches alone and together on a clean copy.

## Pictures, please

Three films. All with the patches in, `wish-animator` too, on the small laptop, with the time of the passes `Water rays` and `Under water` from the bench beside them (together at most 1 ms; that number is a guess of mine until then).

1. **Noon, clear, mission 5 in the lake, one take of 20 s.** He swims at the surface, goes under, swims 10 m along the bed, looks straight up for three seconds, comes up. Decides the water: does the green swallow shape without hiding the way; are the columns and the net of light too strong; is there one round hole of sky; is the waterline over the lens a moment or a flicker; does he lie in the water or hang in it.
2. **Night, the same place, eight soldiers on the bank, 60 s, he stays down with `breath: 90`.** The lens looks up at the bank, for the last 15 s from the bank at the soldiers. Decides the search: does one see from below that they are looking, by the torches in the surface and the stones; do they look like men who have lost somebody.
3. **The last 8 seconds of air, from 60 % to the breath at the surface, with sound off.** Once as it is, once with "reduce motion". Decides the breath: does somebody who was told nothing know that he has to go up, and when; is the edge too much.

If only one can be made: the first.

## Needs from others

- **Owners of the hooks**: the patches in `src/sim/under-hooks/`. `movement`, `sim`, `mission`, `client`, `lab` go in at once; `render` and `codec` with them or later.
- **Locomotion**: `wish-animator.patch`. Without it film 1 shows a man who hangs 60 cm too high.
- **Sound**: `SOUND.md`. One thing is a fault and comes first: with the stance `crouch` sound plays footsteps under water.
- **Soldiers' figures**: whoever is in `snapshot.torches` gives light, and has nothing in his hand yet. A torch, please, 2 m over his feet. The stone they throw is `under/stone` with the place where it hits; the arm that throws it is their usual throw.
- **Menu**: `wish-menu.patch`, a switch for the small sign.
- **Owner of `heave.ts`**: `wish-heave.patch`. **Owner of `movement.ts`**: `wish-zero.patch`, five tests of `build` are red without it.
- **Mission 5 (lake-court)**: `dive` in the mission is now `under`. Without a pocket a way under water should be 15 m at most.

## Open

- The picture and the 1 ms are unseen and unmeasured.
- A hull that is not in the picture is not in the hole of sky either: only what is on the screen can be found there.
- The ground of the city holds at most 4.03 m of water. Deeper needs a course or a structure.
