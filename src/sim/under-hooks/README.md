# What swimming under water still needs in files of others

Everything else is in `build` since b8bc33e0. These three are against that state and fit it alone and together: `git apply --3way src/sim/under-hooks/<name>` from the top of the project.

| Patch | File | What for | Without it |
|---|---|---|---|
| `wish-animator.patch` | `src/client/characters/players/animator.ts`, "Locomotion" | under water he lies along the way he goes, up and down too, hips in the middle of the space he takes up; the legs beat, faster the faster he goes; the arms hurry when less than 230 ticks of air are left; he looks ahead; the weapon stays on the back; a wave that has him under water moves him like a swimmer. At the surface nothing changes | he hangs at 45 degrees in the water, his hips 60 cm too high |
| `wish-heave.patch` | `src/sim/heave.ts`, one word | who is caught between two pieces is measured as tall as he is | he keeps 40 cm more from a piece that moves above him, and in a gap lower than 1.2 m under one that moves he is hurt though he would fit |
| `wish-menu.patch` | `src/client/ui/menu.ts`, two words | a switch for the small sign (`settings.breathSign`) | the sign appears only for those whose system asks for less motion or more contrast |

[SOUND.md](SOUND.md) is what sound was asked for.
