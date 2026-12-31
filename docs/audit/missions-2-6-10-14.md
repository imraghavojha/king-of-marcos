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
| 15 | Physics, falling | 2, `out`, [2611.1, -32.1, -429], tick 23705 | A man at arms who lies on the fallen span is 5.27 m away from one tick to the next | He slides or falls | Counted before the rule for falling of 31 December (`c90f76f22`). Needs a new count |
| 16 | Physics, player | 2, `gate`, [2550.4, -31.15, -411.1], tick 13193 | The player is 1.17 m further on in one tick | No jump | Counted before the same change. Cause not looked for |
| 17 | Walking of people (`errands.ts`, `bodies.ts`) | 10, `market`, [-224.276, -26.54, 728.33], about 80 to 200 ticks after somebody draws a weapon beside her | A woman whose scene has led her against the low wall is then sent round it with an errand to [-232, -26.6, 731]. She does not move for 25 s, though the first corner of her way is 0.8 m off and away from the wall | She turns round and goes | Replayed on `3b0f401f0`; `market 3` in `tests/missions/epiphany.test.ts` fails there for this. **Cause not known.** In a simpler set-up (errand given after she had come free of the wall) she goes, and `Body.out` stays empty. Not tested: whether `late` and `side`, left from pushing at the wall, turn the new wish back into it. The mission now leads her round the wall, so it does not show there any more |

Owner of each: 1, 2, 3, 15, 16 physics. 4, 5, 6, 7, 10, 11, 12, 17 walking of soldiers and people (`src/sim/land.ts`, `army.ts`, `errands.ts`, `entrance.ts`, `recovery.ts`), which the table in `docs/FUNDAMENTALS.md` gives to nobody. 8 also has no owner there (`src/sim/groups`). 9, 13 camera. 14 interactions.

## Hand-over of 31 December, by the ten systems

States are those of the owner's order. *Developer tested* is what I played myself in the real game, in the acts that are named, and nowhere else. A test, a count or a bot is named as such and does not count as played. Nobody independent has looked at any of it. All play was before the merge of `223dcda05`, on `2380bcfd8` or a little earlier, so it **needs revalidation** wherever that merge or the coming cars touch it.

Acts: 2 line, strip, ines, batteries, fare, gate, stall, out, motel. 6 yard, doors, keys, pens, out, missing, ready, board, dark, zero, roof, star. 10 market, place, shot, houses, list, two, one, wire, drag, power, star, court, names. 14 site, forge, store, gun, learned, last.

| | 2 Toll Road | 6 Home Court | 10 Epiphany | 14 Office Hours |
|---|---|---|---|---|
| 1 Physics | Failed (3, 10, 15, 16). Developer tested: `line` | Failed (5, 11, 12). Developer tested: walls, stands, fence and leaf in `yard`, `out` | Failed (2, 6). Not played | Failed (1). Not played |
| 2 Movement | Not tested on foot | Developer tested: run, turn, jump, crouch, climb over the stands, in `yard`, `out` | Not tested | Not tested |
| 3 Driving | Developer tested: `line` and the first metres of `strip`, with the **old** cars. Needs revalidation | Not applicable: the mission has no vehicle and no horse | Not tested (two horses, `index.ts:137`) | Not applicable: the mission has no vehicle and no horse |
| 4 Animation | Not tested, but for the hands on the wheel in the first film | Developer tested: only the player, from behind, in `yard`, `out` | Not tested | Not tested |
| 5 Camera | Failed (9). Developer tested: driving and reversing in `line` | Developer tested: outside, in `yard`, `out`. Not tested in the narrow passages | Failed (13), film | Not tested |
| 6 Aiming | Not tested | Developer tested: aim and shots in `out`, no marks at 2, 8 and 30 m | Not tested | Not tested |
| 7 Selection | Not tested | Developer tested: keys 1 and 2, reload, standing still. Not in a run, a reload or an aim | Not tested | Not tested |
| 8 Interactions | Failed (7) | Failed (14). Developer tested: the horn, "Wave them over" | Not tested | Failed (8) |
| 9 Cutscenes | Developer tested: the first film, and skipping it | Developer tested: the first film, and skipping it | The first film and the fall of the mast: looked at as film, not in play | The big moment: looked at as film, not in play |
| 10 Progression | Developer tested: `line` to `strip` | Developer tested: `yard` to `doors`, and death in `out`. A bot finishes it (21,683 ticks) | Not tested | Not played. A bot finishes it (20,521 ticks) |

### Never played by anybody here
- **2:** strip after its first seconds, ines, batteries, fare, gate, stall, out, motel. The bot was stopped by its limit of computing time in `motel`, so no run has reached the end on this code.
- **6:** keys, pens, missing, ready, board, dark, zero, roof, star. Of the beam across the south door only that it holds him, not how it is lifted off.
- **10:** every act. The bot game was stopped early, so no run has reached the end on this code.
- **14:** every act.
- **All four:** two or more players, saving and loading in play, somebody who does not know the way, sound, how fast the keys answer.
