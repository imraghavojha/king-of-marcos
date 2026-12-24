state: working
step: mission 12, the big moment "The fire climbs": it can be played through, and nobody misses it in 21 games; the long measurement is running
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
See the last lines of this file for the long measurement.
- `tests/missions/fire-12.test.ts` 10 of 10, `quiet-floor.test.ts` 13 of 13, `life-12.test.ts` 27 of 27, `every-4.test.ts` for mission 12 3 of 3, tsc clean.
## Pictures, please
One film decides more than pictures: act `fire` from the start to the first seconds of `door`, one player. What I cannot judge here: whether it is light enough on 7 and dark enough on 5, whether the banner reads as cloth, whether the flames in the well hide the edge.
If pictures: `fire/far` + 2.5 s, `fire/slide` + 1 s, `fire/cane` + 3 s, `fire/bell` + 2 s, and the Quad in `names`.
## Needs from others
- **ears.ts:** the horn (`boy`) should not come once `fire` is marked. I set the mark `boy` myself; a line `if (counters.fire !== undefined) return;` in front of it would say it more honestly.
- **door.ts:** after the fire `DOWN` begins at its fifth point, on floor 4. I set `counters.down` for it, and `wayOut` sees to it that whoever has fallen further down is not sent back up. Both could live in `wayDown`.
- **The house:** the open stair between 4 and the cellar is hard to climb with or without the fire: of 4 tries from 2 up to 4, 1 arrived within 40 s, and nobody of 4 got from the cellar to the side door in that time. The corner stair took 17 to 25 s in 8 of 8. So the way out leads there.
- **blind.ts:** nothing. The fire uses the boss `archivist`, the groups `novice/0`, `novice/1`, and no counter of blind.ts. If the archivist patch renames the groups, `chain` in fire.ts is the one line to change.
- **Sound (`src/client/audio/told.ts`):** all `fire/...` signals are silent so far. The three that matter: `fire/nods` (a pen stops), `fire/taps` (the stick, twice a second, at the piece `cane`), `fire/bell`.
