# Ways: shut doors, and the mark

For whoever looks after `src/sim/land.ts`, `errands.ts` and `way.ts`. Developer tested, nobody independent has looked at it. Counted with [tools/lab/ways.ts](../../tools/lab/ways.ts), one seed each.

## What was broken
| | How one sees it | Cause |
|---|---|---|
| 1 | Whoever of the story is sent through a shut door runs on the spot before it and sinks through; the mark points at the goal behind a locked door | The map asked the columns of the town, and those know no piece of a course: no hinged door, no gate, no fallen board. Nor did anybody tell it when one opened |
| 2 | One mark for all: whoever was left behind in 1 was shown the road and not the car | One way was worked out for the whole team |
| 3 | Beside stairs and walls the mark jumps to and fro, and he runs to and fro with it (6, [631.5, -36.1, 88.5]) | A field is filled from the goal, and everybody walks along it the other way. In 6, 8,450 of 196,626 steps exist in one direction only. Soldiers took them too |
| 4 | He runs against the end of a wall for good (6, [583.5, -36.1, 89.8], [580.1, -36.1, 89.2]) | A step between two squares was tried with 0.13 m, a man is 0.3. And the mark was worked out from the middle of his square, not from where he stands |
| 5 | The mark stands behind a wall (6, [599.4, -36.1, 66.9]) | "Far off in the open the place itself is shown" held under a roof too, as long as no wall stood within nine metres |
| 6 | The far goal and the next corner take turns with every step (8, [86.3, -35.1, 267.7]: 14 starts) | The far goal was shown as soon as the next metres were free |
| 7 | He is led to the one spot of a plank where he cannot get up (5, [875.5, -38.7, -534.4]) | Soldiers climb 47 cm, a player 41 without a jump |
| 8 | He steps to and fro in the yard of 10 ([-203, -24.3, 674]) and below the court ([-176, -25.4, 696]) | Came with the net of 25 cm: halfway round, the squares called him back |

## What was done
- **The map knows shut doors** (`gates` in `land.ts`). A step that only a movable piece bars is kept apart. It is no way, but the map knows where it would lead, and asks again when the piece swings, breaks or is moved (`openPiece` in `heave.ts`, `remap` in `acts.ts` after a checkpoint). Doors that never open (`shut` in the course) are walls.
- **Shut is shut for everybody.** Soldiers go on breaking doors and windows of houses as before (`ways.ts`, `breakIn`); they do not open doors of a course.
- **Whoever is sent and finds no way** goes to the door that bars it, or as near as he gets, and waits. He asks again when the map has changed (`errands.ts`, `short`). Nobody goes through anything.
- **The mark** leads each player by himself, round the door if there is a way, else to the door, else to the nearest place. A mission may give each player a place of his own (`Act.mark`; used in 1, `drive`: to the sedan).
- **The mark tries its next three metres with the player's own body**: his width, his height, the step he can take, from where he really stands. If nothing wide fits, it looks on a net of 25 cm, and stays on it until his next five steps lie straight before him. Whoever is led by a corner sees the far goal again only when the whole line is free, up to 60 m.
- **A step of the map is tried with 0.3 m**, in its middle, up to 30 cm beside it, or in a bend (without the bend the gap past the cloth in the cellar of 9 was shut, and with it a whole stair), as decided in [REUSE](../REUSE.md).

## Count: whoever does nothing but run at the mark
Every act begins, and from sixteen places he sprints at the mark. No jump, no step aside. Nobody else is about, because the world stands still in this count. *Stands*: no nearer for four seconds. *Late*: still on his way after 90 s.

<!-- table -->

A start that does not arrive is not always the mark's fault: some places lie across water or a climb (5 `reeds`, 7 `horse`), and there the map ends.

## Count: people of the story
Whole games by the bot, one player, seed 1. *Sent through*: orders whose way leads through something solid at that moment. *Waits*: ticks in which somebody on his way was held up for more than a second.

<!-- people -->

## What it costs
| Mission 6 | before | now |
|---|---|---|
| Building the map | 450 to 780 ms | 750 to 1,100 ms |
| One question for the mark: median, 99 %, worst | 0.01, 0.33, 7.8 ms | 0.04, 1.3, 9.3 ms |

Measured on a busy Mac, in turns, three builds each. The width of the body is what costs.

## Why not somebody else's
Order of 31 December: existing solutions first. Recast and navcat were tried in the game the same day ([experiment D](reuse-navigation.md)), and that settles the map: a wall that breaks costs a navmesh 22 to 141 ms, ours 1.7 to 3.9. A door that opens is the same kind of change. **Taken from Recast** (zlib) is how it treats doors: a polygon keeps its place in the mesh and gets a flag, each search says which flags it may cross (`dtQueryFilter`, `setPolyFlags`), and a search that does not arrive gives the way to the nearest place it reached. Ours does the same with `gates`, a search with and one without them, and `toward`. Unity's NavMeshObstacle cuts a hole instead: then nobody knows that a door is there, and the mark cannot lead to it. Valve's pages refused to be read and Unreal's page on Smart Links came empty, so nothing is said about them.
What a navmesh would do better is the last metre: on slanted stairs our squares of one metre are too coarse. The net of 25 cm round the player makes up for it, for the mark only.

## Still broken, and whose
- **5, steps to the lake house, [853.2, -34.7, -540.1] (stage or walking, team of 1 5 9 13):** he stops about 60 cm below the porch, walking and sprinting, from two places straight at it, and it was so before. At a sprint a jump takes him up, at a walk not even that. So no start in `shore`, `coats` and `hall` arrives that comes from outside.
- **6, [636.5, -36.6, 41.5]:** a kerb of 46 cm. Soldiers take it, a player has to jump.
- **14, [-691.4, 14.0, 211.9]:** four starts end before a wall, because the map knows no way up from there. Not looked into.
- **14, [-781.1, 17.2, 105.4]:** the same with 42 cm. The map takes steps of 47 cm for everybody; the mark would need a map that knows the player's 41.
- **14, [-637.9, -5.7, 232.9]:** a trench half a metre wide between two slabs. The map takes its floor for a way and a player gets stuck in it: three starts of `site`. Mine, next time.
- **7, [461.3, -43.4, 46.9], `bed`:** seven starts. The goal is near and above, he is told to climb to it, two steps further to go round, and so to and fro. Whoever jumps gets up. Mine, next time.
- Soldiers still go along the squares and not with their own bodies. Two sides in one door: nobody gives way.
- Detours that missions carry because of the old map were left alone: `ROUND` in `06-home-court/lead.ts` and `10-epiphany/door.ts`, `detour` in `01-quiet-hours/guide.ts`. Each has to go with its own count.

## What proves it
`tests/sim/shut-doors.test.ts` (5) and `tests/missions/mark-06.test.ts` (2): all seven red before, green now. `tests/sim/way.test.ts`: 6 of 6. `tests/sim/land-railings.test.ts`: no way over a railing in 10. All on `b11f694e5`.
**Film, the real game, same start and same keys** (he turns to the mark twice a second and runs): `reports/ways/06-keys-cheek-before.mp4` (build `132f1ab08`: nine seconds at the plank wall under the stands, 19 to 21 m from the goal all the time) and `06-keys-cheek-after.mp4` (`eb38d6f84` and the map's faster look: round its end, from 33 m to 5). Not filmed: somebody of the story before a shut door, two players with different marks, 1 with the sedan.

**26 test files about ways, doors, guides and lanes, on `b7c77d77e`, and what was red there also on `132f1ab08`:** no test is red that was not red before. Red in both states: `epiphany-door` (1), `ines-02` (1), `under-walk-16` (1), `way-14` (4), `top-down-way` (2: the bales, the lift with four). Not repeated in full after the two repairs that followed (the bend in `land.ts`, the finer net in `way.ts`).
