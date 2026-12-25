# fare: mission 02, commit 51d5f44c2, no changed files
Pack cloud-inputs-1224-2228 (newest in tools/cloud/inputs.json), buildings index 95284147. Alone seeds 1-6, with four seeds 1-4. Each game was played whole from the start (so `batteries` runs before `fare` as in a real game). The put-at-goal seconds of my trace equal those of `npm run -s lab -- acts 02 … --act fare`.

**Would a human be stuck? No in every case here, only the lab's player:** in `fare` it already stands at the goal while the clerk's scene runs on its own clock, in `batteries` the act ended 2 s after the move, and the one 55 s standstill is it pressing into fixed scenery that can be walked round (judged from the geometry, no human played it).

| Count | Result |
|---|---|
| put at the goal in `fare` | 3 of 10 games: alone seeds 1 and 2 (of 6), four seed 1 (of 4). On 825dee30: alone 2 and 3, four 1 |
| put at the goal in `batteries` | 1 of 10 games: four seed 3 |
| still for more than 30 s | in `fare` none; in `batteries` one (four seed 3, 55 s) |

Players are P1-P4 (lab's 0-3). A place is x, y, z. "Put" moves everybody at once, so four players give four lines.

| Game | Second | Act, what | Player | Stands | Goal | What lies between |
|---|---|---|---|---|---|---|
| alone 1 | 7:18 | fare, put | P1 | 2404.1,-29.0,-389.2 | 2408.6,-29.1,-389.4 | nothing: 4.5 m, clear straight walk, no car, no foe within 40 m, guns lowered |
| alone 2 | 7:04 | fare, put | P1 | 2408.6,-29.1,-389.7 | 2408.6,-29.1,-389.4 | nothing: already there (0.3 m) |
| four 1 | 7:45 | fare, put | P1 | 2405.7,-29.0,-389.5 | 2408.6,-29.1,-389.4 | nothing: at the goal (2.9 m) |
| four 1 | 7:45 | fare, put | P2 | 2406.7,-29.0,-389.8 | 2408.6,-29.1,-389.4 | nothing: at the goal (1.9 m) |
| four 1 | 7:45 | fare, put | P3 | 2403.1,-29.0,-389.5 | 2408.6,-29.1,-389.4 | nothing: 5.5 m, clear straight walk |
| four 1 | 7:45 | fare, put | P4 | 2410.3,-29.3,-390.9 | 2408.6,-29.1,-389.4 | nothing: at the goal (2.2 m) |
| four 3 | 5:46-6:41 | batteries, still 55 s | P2 | 2385.3,-28.1,-371.0 | 2401.2,-28.8,-347.9 | fixed town scenery (a wall or building, not a car), solid from knee to above head 2.6 m toward the goal; 28 m. A body gets there by a 37 m way round. It shoots now and then and jumps on the spot |
| four 3 | 7:27 | batteries, put | P1 | 2416.3,-29.7,-393.8 | 2405.9,-28.1,-385.7 | 13 m, nothing in the line of sight; not a straight walk, a way round of 13 m |
| four 3 | 7:27 | batteries, put | P2 | 2373.0,-29.1,-396.3 | 2405.9,-28.1,-385.7 | 35 m, clear straight walk, a sedan beside the line near the goal |
| four 3 | 7:27 | batteries, put | P3 | 2405.5,-28.9,-386.9 | 2405.9,-28.1,-385.7 | nothing: 1.3 m, it is working at the goal |
| four 3 | 7:27 | batteries, put | P4 | 2413.5,-29.1,-382.9 | 2405.9,-28.1,-385.7 | 8 m, clear straight walk, a suburban beside the line; it is being offered the wheel |

## Why the lab moves it in `fare`
It moves the players when nobody has come 3 m nearer to a new goal for 120 s. In `fare` the goal is the counting spot, where they arrive in the first seconds, so a scene longer than 120 s counts as "stuck". The three moves came 123, 124 and 121 s after `fare` began, and the act ended by itself 14, 5 and 16 s later (7:32, 7:09, 8:01). In all three the paper had already been taken and the clerk was saying his last lines or about to. In these games the clerk had also used up all the waiting he has for players who walk about (420 ticks, 14 s, for the whole row together; `fare.ts`), which makes the scene longer. A player who stands in the row does not cost that time.

## Left out
- Standing still means staying within 1.5 m for more than 30 s, alive, looked for in `batteries` and `fare` only.
- "Between" was read from the game at that second: a ray to the goal, a straight walk, cars and men near the line. For the 55 s case also a search over 0.25 m steps with a body of radius 0.33 m.
- Ten games. How often this happens could be half to twice what is counted here.
