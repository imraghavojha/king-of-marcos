state: done
step: the ground of the town is built from commit 477df205 and packed as ground-477df205.tar.zst

## Take over
- **`ground-477df205.tar.zst`**, in the outputs of this session, not in git: 25,841,006 bytes, sha256 `6ede64b5168d5a7e3b108880d1e2290e7a2f20da325084ad8a9390e119c62aa5`. The ten files lie in it without a folder: banks.json, blades.json, build.log, edges.bin, height.bin, lows.bin, paint.bin, polish.bin, props.bin, tone.bin.
- **Install it with `tools/city/ground/publish.py` (`GROUND_OUT=<folder>`), do not just copy it.** The build knows nothing of the pits cut for hero buildings. Against the `height.bin` of the core pack 2,608 height cells in 8 patches are higher, by up to 11.84 m (the largest around x -799, z 272), and none is lower. A plain copy would fill those pits. `publish.py` keeps the heights in use.
- New: `critique/11.md` (Last Mile, build b6c51938, wagons on foot). Nothing in mission 11 was changed.
- Nothing of the fire yet: the patch below belongs into the author's file `content/missions/12-quiet-floor/fire.ts`. It stands here word for word.

## Tested
**The ground, commit 477df205.** The build took **105 s**, one process with one thread, exit code 0. The first run, so nothing came from its cache. Python 3.13.18 in an environment of its own with exactly the six versions ordered (GEOS 3.14.1, GDAL 3.12.2). `naip.npy`: 212,160,128 bytes, sha256 `bde2b0ccf335a914…`, as ordered.
- `Paving on slopes turned into banks: 714 places, 37126 square metres; walks, stairs and drives that stay: 500`
- `bytes 46249224 solids 242913 markings 235370 props 4540` (last line)
- `height.bin` has 46.2 MB, not about 51. It is whole: its header gives the same length, the game's own reader (`src/shared/height.ts`) opens it, and the one in the core pack has 46.0 MB with the same grid.
- Against the core pack: blades, lows, polish and tone are the same byte for byte; edges, height, paint and props differ. 11,392 of 4,778,251 surface cells are different.
- The archive unpacks to the same files. No picture was taken, nobody has looked at the ground, and nothing was put into `assets/built`.

**The pair on build b6c51938, seeds 1 to 6.** It is neither a step of the fire nor, in these games, the author's marks: c2aebeab is not on origin, so I could not play those marks, and here the same thing happens without them. (The build that came in meanwhile, 007efdee, has the same `content/missions/12-quiet-floor`.)

| seed | as it is | act `fire` | with the patch | act `fire` |
|---|---|---|---|---|
| 1 | **left at `fire`**, 495 s, (-395, 9, 19) | never ends | complete, 396 s | 210 s |
| 2 | complete, 631 s | 561 s | complete, 312 s | 103 s |
| 3 | **left at `fire`**, 435 s, (-398, 6, 15), corner stair | never ends | complete, 186 s | 107 s |
| 4 | complete, 625 s | 554 s | complete, 297 s | 125 s |
| 5 | complete, 510 s | 342 s | complete, 424 s | 220 s |
| 6 | complete, 545 s | 377 s | complete, 279 s | 101 s |

**Why: the fire never begins.** The engine (`big.ts`, `bigTick`) begins a big moment when everybody is in its place, or when somebody has waited there for 7 s **in a row**, or, for one alone, looked at the place for 10 ticks or waited 12 s. Whenever the last one leaves the room, both counts go back to nothing. In these games one of the pair is hundreds of metres away. The other comes into the scriptorium, stays 5.9 to 6.6 s, and goes out of the door, because the goal on the screen says "Out". After that he only looks in, 0.7 to 1.7 s at a time. A few tenths of a second are missing, for minutes.
- One player alone runs into it as well: control, seeds 1 to 3, had `fire` at 480, 499 and 407 s. With the patch 365, 173 and 202 s, all complete.
- A good part of it is the bot (see "Needs from others"). But two real friends, one of whom is far away, can do exactly the same, and then nothing on the screen says why nothing happens.
- Quiet, seeds 1 to 3, with the patch: complete, 1124, 415 and 358 s. In seed 1 the lab also notes "soldiers stacked" for 3 s in the act `door`.
- With the patch: `fire-12` 9 of 10, `life-12` 27 of 27, `quiet-floor` 16 of 16, `quiet-hours` 4 of 5. Type check of the file clean. **The two red ones are red without the patch as well:** `fire-12` no. 4 (blind man killed), known, and **new in b6c51938: `quiet-hours` no. 5, "on the real level, the thief still gets to the overpass": "STUCK in armed", 476 s, 10 downs.** It was green in my last job, on 5a86579. That is mission 1, not 12. I repaired neither.

## Needs from others
**For the author of mission 12**, in `fire.ts`. Before `/** Every tick of the act. */`:
```ts
/**
 * The engine begins once somebody in the scriptorium has looked at the desk, and waits seven seconds in a row for whoever is missing. Both
 * counts begin again when the last one goes out of the door, and "Out" is what they are told to do. So the seconds on this floor are added
 * up. Whoever then leaves the room empty has turned round at the door, and the others are with him.
 */
function gathers(c: C) {
  const here = crew(c);
  if (c.big || !here.some((p) => inside(fireAreas.upstairs, ...p.position))) return;
  const n = (c.counters['fire/waits'] = (c.counters['fire/waits'] ?? 0) + 1);
  if (n < 210 || here.some((p) => inside(fireAreas.scribes, ...p.position))) return;
  c.counters['fire/waits'] = 0;
  // Whoever sits in a car is brought by the engine, which also takes him out of it.
  here.forEach((p, i) => { if (p.vehicle === null) haul(c, p, STANDS.list[i % 4], DESK); });
}
```
and in `fire(c)`, right before `const { counters } = c;`:
```ts
  gathers(c);
```
Please play the pair once more afterwards on the build with your marks: that is the one thing I could not do.

**For the author of mission 11**, from `critique/11.md`, sorted by what a player gains:
1. `run`: nobody who drives fast is ever caught by the riders, so Mrs. Ybarra is never taken. Riders a little faster than the car (tried with `GALLOP` 27.5), a warning, and the goal "Get her back".
2. `run`: whoever dies there wakes up at the wall, more than a kilometre further on, and the act is won. Everybody and her into the truck where it happened. `again` in `crew.ts` misses most restarts after the first.
3. `run`: she says one sentence in two minutes. Three new ones at signals that exist, and no "West, dear" from the thief's saddle.
4. `ride`: nobody is after her. Goal "Hold on". And 65 health at the beginning of `gold`.
5. `wagons`: the marker through the gardens, not up the street.
6. With four: whoever is left behind in `run` and `gold` is fetched.
7. Small: "Get beside them and jump" only in a car; the thieves stall after 30 s, not 12; the end waits for somebody who is on his feet.

**For whoever has the lab** (`tools/lab/players.ts`, `seeker`): `closest`, `closer`, `plan`, `tried`, `goal` and `idle` exist once for all players of a game. So as soon as one of the pair stands at the goal, the other counts as having got no nearer, and both follow the same other plan. And whoever has arrived leaves again after 5 to 6.6 s, just before the 7 s of the engine. One set for each player, and 8 s of patience at the goal, and "cannot finish" means the mission again and not the bot.

## Open
- `critique/11.md` rests on six games alone and two with four. In three of those alone I made the lab's player stay in the car, because he otherwise gets out where hardly any person would. The lab's player does not shoot from a car. The riders with `GALLOP` 27.5 and the restarts were tried in a copy that is gone again.
- No critique of 12: somebody else does that.
- Bots have played. They cannot show that it's fun.
