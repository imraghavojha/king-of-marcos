# Walking and running: what was measured, and what was built from it

Belongs to [LOCOMOTION.md](LOCOMOTION.md). Written 24 December. *Read off* means a number that stands in the footage itself, *counted* means pictures counted at 60 a second, *seen* means judged by eye. The footage is for private study only and lies in `refs/video/locomotion` (never tracked).

## The four games

| | What | How known | Where |
|---|---|---|---|
| GTA V, sprint | 22 to 23 km/h (6.3 m/s) for one man, 25 to 26 (7.1 m/s) for another, in even running | read off, speed shown over the head | `gta5-moves` 192 to 198 s |
| GTA V, one man running | the speed swings between 17 and 25 km/h about every 0.7 s, slowly down and suddenly up again. Whether that is ordinary running or one of the oddities that video is about is not known | read off | `gta5-moves` 175.5 s |
| GTA V, stop from a sprint | 23, 16, 10, 9, 7, 5, 2, 1, 0 km/h, an eighth of a second apart: hard first, soft at the end, about 1 s in all | read off | same, 180 s |
| GTA V, walk | 1.6 steps a second, lazy, arms hang | counted | `gta5-walk` 64 s |
| Red Dead 2, run at night | 3.53 steps a second, the same at three places | counted | `rdr2-run` 5, 20, 40 s |
| Red Dead 2, walk | about 1.8 steps a second (weak signal) | counted | `rdr2-map` 20 s |
| The Last of Us 2, from standing into a run the other way | half a turn in 0.5 to 0.6 s: head first, then the arm swings through, then the hips | counted at 15 a second | `tlou2-reel` 145 s |
| The Last of Us 2, run to stand | about 0.75 s | counted at 4 a second, rough | `tlou2-reel` 139 s |
| The Last of Us 2, how it is made | motion matching, "about 110 animations in the set, just for run" | read off the makers' own reel | `tlou2-reel` 138 s |
| All of them | the body turns to where it goes unless he aims; standing, it does not follow the camera; long guns are on the back or low in one hand, the other arm swings | seen | |

**Not measured yet:** Uncharted 4 (the pieces fetched so far show climbing and fighting), stairs, slopes, walls, side steps with a rifle, lean in degrees, movement of the camera. The Last of Us and Uncharted speeds in metres per second: there is no known length in the pictures.

## The speeds that came out

One table, `src/shared/gait.ts` (`PACE`, `PUSH`). Only with `?gait=2`, alone, until soldiers and missions go in with it.

| | Before | Now | From |
|---|---|---|---|
| W, quiet scene | 1.5 m/s | 1.6 | GTA's rhythm, the recordings (1.6 to 1.7) |
| W, danger | 4.8 | 3.5 | starting value; no reference measured |
| Shift | 7.65 | 6.0 | GTA V 6.3 to 7.1 without a pack |
| Aiming, crouched | 3.1, 2.65 | 1.55, 1.5 | starting value |
| To a jog, to a sprint | 0.1 s | about 0.5 s, 1.2 s | starting value |
| Stop from a jog, from a sprint | 0.1 s | about 0.45 s, 0.7 s | shape of GTA's stop, but shorter: 1 s felt long on paper, nobody has played it |
| Up stairs, down | no change | 68%, 80% | starting value |

A blow marks him (`strike()` in movement.ts) and carries him about a tenth of a second of its speed.

## Recorded motion: decided

**Recorded takes with a search (motion matching), for walking, running, starting, stopping, turning.** The formulas and stretched cycles stay for standing, side steps, crouching and aiming to the side.

| Source | Licence, checked at the source on 24 December | Used |
|---|---|---|
| Open Motion Project, ACCAD, The Ohio State University, "Male 2" | CC BY 3.0, stated on accad.osu.edu/research/motion-lab/mocap-system-and-data | 25 takes of one man: starts, stops, turns of 45, 90, 135 and 180 degrees, walking and running up to 4 m/s |
| Carnegie Mellon University database, subject 127 | free for all uses, the captures themselves may not be resold | 14 takes: runs up to 5 m/s, quick stops, run-stop-run |
| 100STYLE, Ian Mason and others | CC BY 4.0, zenodo.org/records/8127870 | downloaded, not used yet: side steps, backwards, tired, hurt |
| Motion-Matching by orangeduck | code MIT, data non-commercial and no derivatives | the idea only; none of its code and none of its data |
| LAFAN1, Mixamo | not allowed for us | not touched |

How it works: `tools/characters/players/moves.py` puts each take on our bones, holds carrying feet still and writes `moves.bin` (about 1 MB). `motion/moves.ts` asks every tenth of a second which recorded picture is nearest to the feet he has now and the way he is about to go, and lets the difference die away. `strides.ts` puts the shoes on the real ground and holds them. `carriage.ts` adds what the takes lack: lean and hip height by pace, the trunk that swings on in a stop. `walk.ts` turns the body and thinks the simulation ahead.

## The procedural walker (three-procedural-locomotion, MIT)

Tried on our bones and our course (`film.mjs --gait 3`, film `procedural-1`). Good: clean walk, one parameter set, very cheap. Against it for the player: after letting go at a sprint it still did 3.1 m/s on average over the next 1.8 s, it moves itself and so cannot follow the simulation that host and player must share, its run ends at 5 m/s, and its start is slow. It got stuck on our stairs, **which may be my connection and not the project**. Not looked at yet: its hands in passing and its foot roll, which could sit on top of recorded motion.

## The course and the tools

| | |
|---|---|
| `tools/characters/locomotion/course.ts` | The fixed course: 41 legs, about 79 s before and 89 s now. Keys and mouse only |
| `film.mjs`, `scene.ts` | Films it with the game's own camera. `--gait 1` before, `2` now, `3` the procedural trial. `--query tier=high` for judging |
| `measure.ts` | The same course without a browser: slide, steps, hips, jolts. `--trace --from 26 --until 27` |

Largest jolt and slide of a foot over the whole course come from `measure.ts`; run it for both gaits instead of trusting an old table.

## State on 24 December, 13:15, and what is next

Runs only with `?gait=2`, alone. Agreed with the lead: a trial group in the evening, everybody when these five are done.

| | Who | State |
|---|---|---|
| Played in real missions (1, 4, 13) | Locomotion | **not done.** The film tool `mission.mjs` got no picture yet; at a machine load of 200 to 300 it is not known whether that is the load or the walk |
| Switch as a constant, wire format | Level engine | being made |
| Soldiers' half | cloud, moving-bodies | ready by their account, 299 of 299 lab games |
| `moves.bin`, `moves.json` in the core pack | coordinator | paths given; without them the game shows the older clips and says so |
| `npm run check` on everything together | whoever assembles | not run |

Done since the first films: a gun low in one hand and a free arm that swings (`relax()` in animator.ts), an arm that pumps in the sprint, braking hard first and soft at the end, a lens a little nearer that follows a moment late, sliding along turned walls (stood still for 69 of 99 steps, now none), blows that make him stagger, feet that go onto the middle of a tread.

Seams with others: `animator.adopt(pose)` and `animator.going` for physical/, `animator.carried` for what swings on him ("Players again"; when their springs are live, `dangle()` goes except for the folds), `GunMotion.body` and `load` for combat/, `footfall()` in audio/steps.ts, `strike()` in movement.ts for everybody who hits a player.

## What still looks wrong

1. Stairs: feet stand on the treads now by the measure (worst slide 13 cm before, 3 now). **Not seen in a film yet.** Speed on stairs is a guess.
2. Side steps, backwards and aiming still use a walk that is turned round. Legs cross. Needs recorded side steps: 100STYLE has them.
3. Crouched walking is the old clip.
4. Turning on the spot is steps by formula.
5. The start after a turn back leans too far to the side.
6. The pack moves almost as one piece with the back.
7. Hands on walls and rails, a shoulder in the crowd, mud, posture by health and tiredness, a key for walking, walking outside of quiet scenes when nothing is wrong: not begun. `Button.walk` and `motion.tired` have their place on the wire already.
8. Sprint: 3.1 to 3.3 steps a second by the measure against 3.5 in Red Dead.
9. No reference yet for: stops and turns in Red Dead, stairs anywhere but Uncharted 4, anything in GTA IV.
10. How it feels to play: nobody has played it.
