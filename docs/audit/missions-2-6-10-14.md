# Audit: missions 2, 6, 10 and 14

Faults whose cause is in a shared system. They are not patched in these missions. "Seen" says how: *played* (`tools/play`, with the picture), *film*, *counted* (`npm run lab -- contact`, one player, seed 1), *replayed* (the counted game again, tick by tick, with the numbers beside it).

## Faults in shared systems

| # | System | Mission, act, place, tick | What happens | What should happen | Seen, and what is known |
|---|---|---|---|---|---|
| 1 | Physics, ground (`World.groundHeight`, `ground.heightAt`) | 14, `site`, [-654.4, -5.5, 244.8], ticks 3268 to 3368 | Beside the north wall of the hall he drops 11 cm onto a second, lower sheet of the ground, and from there walks 32 cm deep in the real one. The question for the floor asks only up to a little over his feet, so the ground that rises over that height is taken for something overhead | One surface. Ground that rises beside him is a slope or a step, never a ceiling | Counted, replayed |
| 2 | Physics, player on stands | 10, `houses`, [-176.3, -25.4, 697.4], tick 3879 | Between the low wall and the lowest seats of the stand he is with his middle under the edge of the second row, 0.40 m, for 2.3 s | He is held off by the face of the row | Counted by the lead. The rows are `floor` panels 17630 and 17632, 0.34 m from one to the next |
| 3 | Physics, courses (`driver.ts`, `rolls`) | 2, the flyover's ramp | At the very edge of a piece `course.top` finds nothing, and the piece turns into a wall for a car that is already half on it | The seam between two pieces is no wall | Found in part 1. The mission lets its two slabs overlap by 15 cm; without that the cars stop there |
| 4 | Ways (`src/sim/land.ts`) | 10, the low wall round the square, 20 places | Ways led over a wall of 48 cm that nobody can step over, and whoever took one stood before it for ever: six of the twelve men in the dark never came | Ways go round it | **Repaired** at the source, commit `7c8a2b9a5`, one line. Please look at it |
| 5 | Ways | 6, the boarded ramp in the yard | The map of ways does not know rails (`furnishing`), and leads people into one | Ways go round a rail | Replayed. The mission leads its own people round by a point of the way |
| 6 | Walking of soldiers | 10, the same wall | Players vault it, soldiers cannot. A man who chases somebody over it takes the way round, up to 40 m | They get over what is under a metre high | Measured |
| 7 | Errands (`errands.ts`) | 2, `ines` | Whoever is sent past a parked car walks against its side and stays there | They go round it | `tests/missions/ines-02.test.ts`, "whoever is sent past a parked car goes round it" fails for this and nothing else |
| 8 | Engineers (`src/sim/groups/engineers.ts:104`) | 14, `gun`, ticks 13522 and 13712, 46 m and 40 m away | After the hammering a whole mantlet stands there from one step to the next | It is raised: lies flat, and is put up | Counted by the lead, cause read in the code |
| 9 | Camera | 2, `stall`, on the barricade under the bridge | For a moment the lens is inside a girder | The lens stays out of it | Film |
| 10 | Walking of soldiers (climbing) | 2, `out`, the side rail of the trestle [2606 to 2611, -17.6, -424], ticks 446 to 520 of the act played from its start | Whoever is after a player under the bridge climbs the hip-high rail and steps off it, thirteen metres down. Others stay on the 14 cm outside the rail and stand halfway in it for 20 s. In 6, `out`, one climbed onto the beam across the south door [600, -35, 150.9] and stood on it, 22 cm wide, for the eight seconds until the act began again | Before somebody climbs over, he looks whether there is a floor behind it, and nobody stays on top of something that thin (`thinTop` in `army.ts` asks only where he means to land) | Counted, replayed tick by tick; the beam played |
| 11 | Leaving (`src/sim/entrance.ts`, `sim/leaves`) | 6, `dark`, [568.5, -36.1, 82.6], tick 14190, 17.5 m | One of those who go out by the tunnel is gone from one step to the next while the player looks there | He goes on until nobody sees him | Counted, one man in a whole game |
| 12 | Recovery (`src/sim/recovery.ts`) | 6, `roof` and `star`, `sim/away` at [582, -36.1, 81] | Whoever is going away gets stuck in the rows that push in, or in the fallen board, up to two minutes, and is put 3.6 m further on: 122 times. Never in sight of the player | They find the way round, or leave | Counted |
| 13 | Camera, pictures of a big moment | 10, `star`, on the mast, 0:31 to 0:33 and 0:40 of the film | The player is at the lower edge of the picture or out of it for up to a second (in sight 82% of the step) | He stays in the picture | Film |
| 14 | Interactions, prompt (`src/client/ui/index.ts`, `WORDS.help`; `src/sim/players.ts:325`) | 6, `out`, alone and downed | The key says "Help". It has to be held for two seconds, and nothing says so: no "Hold", no bar that fills. Held for 1.8 s nothing happens, and he dies | "Hold: get up", with the bar that other work has | Played |

## The ten fundamentals

Ⓟ seen to work in play · Ⓕ seen to fail (number of the fault above) · – not checked in play.

| | 2 Toll Road | 6 Home Court | 10 Epiphany | 14 Office Hours |
|---|---|---|---|---|
| 1 Physics | | | | |
| 2 Movement | | | | |
| 3 Driving | | | | |
| 4 Animation | | | | |
| 5 Camera | | | | |
| 6 Aiming | | | | |
| 7 Selection | | | | |
| 8 Interactions | | | | |
| 9 Cutscenes | | | | |
| 10 Progression | | | | |
