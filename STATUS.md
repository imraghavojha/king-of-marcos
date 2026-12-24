state: ready
step: mission 12, the big moment "The fire climbs": played through and measured
## Take over
Mission 12, a new act `fire` between `dark` and `door`. How it works: `content/missions/12-quiet-floor/NOTES.md`, "The fire". Its signals: `content/missions/SIGNALS.md`, section 12, "The fire".

New files, all mine: `12-quiet-floor/fire.ts`, `12-quiet-floor/well.ts` (what falls, lines, places), `src/client/stage/missions/12-fire.ts`, `tests/missions/fire-12.test.ts`.

Hook lines in `12-quiet-floor/index.ts`:
- `import { act as fire, ashes, peopled, wayOut } from './fire.ts'` and `import { fireAreas, fireCourse } from './well.ts'`
- `areas: { ...areas, ...fireAreas }` and `course: fireCourse`
- `fire(house),` between `dark` and `door`
- in `door`: `beacon: wayOut`, `breath: 20`, `beats: [peopled(house), alive((c) => ears(hushed(c)), door, ashes)]` in place of `[house, gallery]`
- in `names`: `peopled(house), alive(ashes)` as the first beats

Hook lines in `src/client/stage/missions/12.ts`: the import, `fire(f)` after `life(...)`, `dark()` is also true after `fire/line`, `bell()` returns after `fire/bell`.
## Tested
All on build 86330cbf, the code of this branch.
- `lab -- moments 12 --draw`, seeds 1, 2, 3: all seven players saw it each time, 21 of 21. "runs back" and "shoots elsewhere" refuse one step in some games, which the rule allows.
- `lab -- 12 --who quiet --seeds 6 --budget 480`: 5 of 6 finished, control 1 of 1, no broken rule. 7:43, 5:55, 9:37, 7:52, 6:50 for seeds 1, 2, 3, 5, 6. Before the fire: 7:41, 6:14, 6:03, 7:18, 6:31. Seed 4 stays in `dark` for 25 minutes, with and without the fire. The act `fire` takes the quiet player 78 to 84 s.
- `lab -- curve 12`: seed 1 12:05, helped on 5 times (before 13:41, 7 times). Seed 2 7:09, helped on once (before 6:18). It still finds one long stretch of the same from 0:34 in `quiet`, in both games. That is before the fire.
- `fire-12.test.ts` 10 of 10, `quiet-floor.test.ts` 13 of 13, `life-12.test.ts` 27 of 27, `every-4.test.ts` for mission 12 3 of 3, tsc clean.
- `tests/stage/stage.test.ts`: 5 fail, and the same 5 fail without my work. One of them is mission 12: `benchLamp` is drawn twice in `names`.
- The coming speeds (jog 3.5, sprint 6, crouch 1.5), set by hand in a copy because nothing reads `gait.on` yet: moments, seeds 1 and 2, 14 of 14, and `fire-12.test.ts` with that code but for the last change to when the flames singe. Somebody who only ever walks at 1.6 gets through as well, alone and as one of four.
- Not measured: a real picture, sound, a real person playing it.
## Pictures, please
One film decides more than pictures: act `fire` from the start to the first seconds of `door`, one player. What I cannot judge here: whether it is light enough on 7 and dark enough on 5, whether the banner reads as cloth, whether the flames in the well hide the edge.
If pictures: `fire/far` + 2.5 s, `fire/slide` + 1 s, `fire/cane` + 3 s, `fire/bell` + 2 s, and the Quad in `names`.
## Needs from others
- **ears.ts:** the horn (`boy`) should not come once `fire` is marked. I set the mark `boy` myself; a line `if (counters.fire !== undefined) return;` in front of it would say it more honestly.
- **door.ts:** after the fire `DOWN` begins at its fifth point, on floor 4. I set `counters.down` for it, and `wayOut` sees to it that whoever has fallen further down is not sent back up. Both could live in `wayDown`.
- **The house:** the open stair between 4 and the cellar is hard to climb with or without the fire: of 4 tries from 2 up to 4, 1 arrived within 40 s, and nobody of 4 got from the cellar to the side door in that time. The corner stair took 17 to 25 s in 8 of 8. So the way out leads there.
- **blind.ts:** nothing. The fire uses the boss `archivist`, the groups `novice/0`, `novice/1`, and no counter of blind.ts. If the archivist patch renames the groups, `chain` in fire.ts is the one line to change.
- **Sound (`src/client/audio/told.ts`):** all `fire/...` signals are silent so far. The three that matter: `fire/nods` (a pen stops), `fire/taps` (the stick, twice a second, at the piece `cane`), `fire/bell`.
## Open
Nothing that I could do without pictures.
