state: ready
step: gestures, all three points. Nobody has seen any of it yet: there is no army pack here

## Missing from build
**My finished work of the last job is not in `build`.** `git diff 0ee7808 origin/build` shows the whole folder `src/client/characters/motion/` as missing, 75 files: feet that stand, balance, weight, getting up, hands, horse, their tests, and three patches. The patches are not applied in another form either: no `Tread`, `Feet` or `legsPlanted` anywhere. Still so at f295c93c.
- It is safe: commit `0ee7808`, in the history of this branch. This branch does not carry the files.
- **Merging this branch will not bring them, because git then counts them as removed.** To take them, without the two files that wait for the owner:
  `git checkout 0ee7808 -- src/client/characters/motion && git rm -qf src/client/characters/motion/bench/shader.mjs src/client/characters/motion/bench/twin.ts`
- Its three patches were made against 2f74582 and no longer apply to today's `build`: `animator.ts`, `march.ts` and `index.ts` have moved on. They have to be made again. Not done, it is not this job.

## Take over
1. **A mission tells a real soldier what to do with his hands.** `src/sim/gesture.ts`: a list of cues by place, group or signal, or by hand for scenes that lead their people themselves. It is in the snapshot and in every save. Whoever is startled gets up first: 0.3 s from his feet to 1.7 s from lying, 0.47 s more with full hands, and the sleeper believes it 1.5 to 2.5 s later than the others.
2. **26 new movements** in `tools/characters/army/gestures.py`: swim, float, lie hurt, carry a tray, a shield, a parcel or somebody on the shoulder, sweep, saw with two, hammer, sit on an edge (two), drink, tie laces, hold up something small, step back in fright, chalk on a door, and seven ways of getting up. Made by hand, CC0. The things they hold are drawn in `src/client/stage/gestures.ts` and stay on the ground where they are put.
3. **The old man with a bowl walks.** `carries(ctx, 'old', 'bowl')`. He was drawn walking already when he is slower than 1.9 m/s; what was missing is the bowl, the arms for it and a slower pace.

How to use all of it: `tools/characters/army/GESTURES.md`.

**Lines in files of others**, on this branch and as patches in `tools/characters/army/hooks/`. Both apply to `build` at f295c93c:
- `army.patch`: `index.ts`, `march.ts`, `data.ts` in `src/client/characters/army`, 35 changed lines
- `people.patch`: `src/client/stage/people.ts`, 5 lines. `blocking.ts` needed none.
- One line each in `motion.py` and `extend.py`, and one new clip `bowl` in `tools/characters/people/clips.py`.

**The army pack has to be baked anew on the Mac**, or a soldier with a new gesture just stands there:
`cd tools/characters/army && python extend.py gestures <folder with motion.bin and motion.json> <output>`, then `pack.mjs` and `publish.sh` as usual. It adds 26 clips, 1547 frames, about 0.4 MB before packing. No captures needed. For the bowl: `tools/characters/people/build.sh clips`. Without that he carries it on a board, with arms he already has.

## Tested
- `tools/cloud/setup.sh --army` ended **NOT READY**, because of 11 tests in `tests/sim` that fail on `build` without my work: town, boss-yards, course, nerve, manner (2), courage, acts, specialists, fifth, mission-tools.
- `tests/sim`: 653 pass, 11 fail, 0 skipped. The 11 are the same ones as before my work.
- `src/client`, `tests/client`, `tests/net/codec`: 82 pass, 0 fail, 11 skipped for want of packs. **One of the skipped is mine: that the finished army pack has every movement. Run `src/client/stage/gestures.test.ts` on the Mac after baking.**
- My own: 18 in `tests/sim/gesture.test.ts` (place, signal, signal again, group, startled, asleep, full hands, save and restore in the middle, late joiner, saw, shoulder, tray, hurt, step back, scene that leads its people, bowl) and 8 in `src/client/stage/gestures.test.ts`, one of them the skipped one.
- **On the real scenes**, in private copies of the branches: mission 3 (`dine-in` at 5e413c4b) 70 of 70 tests with and without the patch, mission 10 (`epiphany` at 905f585b) 67 of 67 with and without. After a last shift of the clerk by up to 18 cm only its 12 tests of `life` were run again. In mission 3 the priest writes, two chat, the net is mended, nobody is moved by a millimetre while he gets up, and the old man goes with his bowl at 0.95 m/s, the pace of the scene.
- `gestures_check.py`: all within bounds. Hands within 2 cm of what they hold, no foot slides more than 5 mm a frame where it stands (getting up from an edge is exempt: 2.5 cm), the saw keeps its 1.26 m at 46 strokes a minute, six hammer blows within 3 cm of the nail, the mug 5 cm from the mouth, the mouth 3 to 23 cm above the water.
- Cost: without a gesture in the mission there is no array, and one look at a missing field per man; a test holds that nothing else runs. **Not measured in milliseconds.**
- `tests/stage`: 6 fail here, the same 6 as on `build` without my work, most for want of the people pack. No shader has been touched, and none has been compiled or checked.
- `npx tsc --noEmit`: clean.

## Pictures, please
After baking the pack. Films of 6 to 10 s from the side and from the front, one man each, unless something else is said:
1. `write`, `mend`, `sleep` as a mission sets them, and a shot beside them: getting up, the sleeper last, and the board on the ground
2. `saw` with two, from the side: does the blade stay in four hands?
3. `sweep`, `hammer`, `drink`: hands on the things, weight in the blows
4. `tray`, `shield`, `parcel`, standing and walking; `shoulder` with somebody on it
5. `swim`, `float` in the Hudson: height of the face over the water
6. `ledge` on a quay wall, `laces`, `tend`, `hurt`, `back` in front of a player who appears
7. mission 10 with its patch: the priest and the clerk at the five doors
8. mission 3 with its patch: the old man on his way to the car, once with the old people pack, once with the clip `bowl`

## Needs from others
- **Mission 3** (dine-in): `hooks/03-dine-in.patch`, tried on your branch. Letter, nets, bowl. The washing of the bowls has no movement of its own yet. He who holds the shield over the paper still uses `carry`, because my `shield` carries it before the chest.
- **Mission 10** (epiphany): `hooks/10-epiphany.patch`, tried on your branch. Sleeper, priest, clerk. I put the clerk to the left of every door, because at doors 2 to 5 there is no wall to the right. **At the fourth door there is nothing behind the priest's sign within 2 m** (0.1 m right of the mark), before my patch too. My signs are 1.47 m above the ground, your marks 1.4 to 1.72 m. For the man with the candles: `pray`, the same way.
- **Missions 5 and 6** (lake-court): `laces` for the jailer, `tend` for whoever holds up something small, `parcel` for a soldier. Not tried. The father with the parcel is a person of the town, and those have only the bowl.
- **Mission 7** (high-water): `swim`, `float` and `hurt` are for soldiers. The one in the life jacket and the two from town are people, and their clips are not made.
- `src/client/stage/common.ts`: nothing needed any more for walking.

## Open
- Whether it looks good. Numbers say that hands are on things and feet on the ground, not that it is alive.
- Lifting somebody onto the shoulder has no movement. Begin `shoulder` before anybody looks.
- A net in the hands of whoever mends it is not drawn. Lay one there.
- Swimmers do not get anywhere by themselves: the mission moves them.
