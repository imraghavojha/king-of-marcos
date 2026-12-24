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
Merged with build 3b8250b (b8bc33e0 is in it). All on lab build 0ef479a7, the code of this branch.
- `lab -- moments 12 --draw`, seeds 1, 2, 3: all seven players saw it each time, 21 of 21. "runs back" and "shoots elsewhere" refuse one step in some games, which the rule allows.
- `lab -- 12 --who quiet --seeds 6 --budget 480`: 6 of 6 finished, control 1 of 1, no broken rule. 9:50, 5:57, 6:11, 10:52, 12:58, 14:55 for seeds 1 to 6. Seed 4, which stayed in `dark` for 25 minutes before the merge, gets through now. Seeds 5 and 6 take twice as long as before the merge: they wait 54 and 64 times, before the fire.
- `lab -- 12 --seeds 3 --budget 330`, all kinds of players: 29 of 29 finished, no broken rule. No time for 16 more.
- `lab -- curve 12`: seed 1 9:21, helped on 4 times; seed 2 7:28, helped on 2 times. It still finds one long stretch of the same from 0:34 in `quiet`, 5:11 long, in both games. That is before the fire.
- `fire-12.test.ts` 12 of 12, `quiet-floor.test.ts` 16 of 16, `life-12.test.ts` 27 of 27, `every-4.test.ts` for mission 12 3 of 3, `stage.test.ts` 44 of 44. tsc: one error, in `tests/needs/speed/ways.ts`, which came with the build.
- Deaths: he went down in `nods`, `line`, `smoke`, `cane`, `sheet`, `pages`, and twice in `door`, with and without a rung bell. Each time the step begins again, without alarm, and nobody is after him.
- The coming speeds (jog 3.5, sprint 6, crouch 1.5) were measured before the merge only: moments, seeds 1 and 2, 14 of 14. Set by hand in a copy, because nothing reads `gait.on` yet.
- Not measured: a real picture, sound, a real person playing it.

Two things were wrong in the fire and are mended:
- After a rung bell five to seven men went on hunting through its quiet first step, and were there again after a restart. `lull` ends that.
- Whoever took the list and walked off before the first step was never fetched back: the fire did not begin and the mission stood still. `gathers` ends that. One game of the lab found it.
## Pictures, please
One film decides more than pictures: act `fire` from the start to the first seconds of `door`, one player. What I cannot judge here: whether it is light enough on 7 and dark enough on 5, whether the banner reads as cloth, whether the flames in the well hide the edge.
If pictures: `fire/far` + 2.5 s, `fire/slide` + 1 s, `fire/cane` + 3 s, `fire/bell` + 2 s, and the Quad in `names`.
## Needs from others
**One line in `ears.ts`, in `again(c)`.** The engine sets `director.recovering` back to 0 when it saves the next checkpoint, and `counters.tries` keeps its 1. So whoever goes down once, reaches a checkpoint while a bell rings, and goes down again wakes up in the middle of the alarm: 1 is not more than 1. Seen in `dark` and in `door`. Without the first death it is quiet, as it should be. Instead of
```ts
  if (tries <= (counters.tries ?? 0)) return;
```
this:
```ts
  if (tries <= (counters.tries ?? 0) && !g.events.some((e) => e.type === 'mission' && e.phase === 'restore')) return;
```
Tried in a copy: quiet both times in both acts, and `quiet-floor.test.ts` 16 of 16.

**No other line in the author's files.** What stood here before about a horn in `ears.ts` was wrong: he is in `gallery` of `blind.ts`, which no longer runs in `door`. For `door.ts` I set `counters.down` and lead with `wayOut`, and that is enough.

- **blind.ts, if it is replaced:** the fire uses the boss `archivist`, the groups `novice/0` and `novice/1`, and no counter of blind.ts. If groups are renamed, `chain` in fire.ts is the one line to change.
- **The house:** the open stair between 4 and the cellar is hard to climb with or without the fire. The corner stair in the south is not, so the way out leads there.
- **Sound (`src/client/audio/told.ts`):** all `fire/...` signals are silent so far. The three that matter: `fire/nods` (a pen stops), `fire/taps` (the stick, twice a second, at the piece `cane`), `fire/bell`.
## Open
Nothing that I could do without pictures.
