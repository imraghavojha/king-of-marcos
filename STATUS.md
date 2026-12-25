state: working
step: mission 8, the step `sparks` for somebody who shoots elsewhere (section 4, point 2)
## Take over
(This branch starts from cloud/next at 45e9b013. Each commit can go in by itself, in this order.)
1. **bad8d332, mission 6, the bars across the lens.** `content/missions/06-home-court/board.ts`, one test in `tests/missions/home-court.test.ts`. Bridge, landings and board are drawn with a knee rail and a hand rail. What is above 1.2 m is still solid, block for block, but no longer drawn. Counted with the real camera at 23 places, before / after: bars nearer than 6 m in the picture 8 to 22 / 4 to 13; across him between head and hips on the bridge 1 to 2 / 0, and 1 if he looks dead level; nearer than 1.5 m to the lens up to 3 / up to 1.
2. **9e3b250f, mission 6, the stands.** New `src/client/stage/missions/06-camp.ts`, `06.ts`, one line in `things/index.ts`, rows in `things/README.md`, `PIECES` in `tests/stage/things.test.ts`, one test in `home-court.test.ts`. Blankets, straw, torn-off seats, pails, sacks and a cloth on the rail round the four aisles, thinner further up, nothing far away. On the rows that go in and out they go along. Cost: 8 meshes and 7,168 triangles more, and the 80 single railings (15,360 triangles) are now one mesh of 3,904. Together 9 draw calls instead of 80.
## Tested
- `home-court.test.ts`: all 77 older tests passed on commit 1; the new one of each commit passes. After commit 2 only the two new ones were run again, commit 2 changes nothing the simulation reads.
- `things.test.ts` 10 of 10, `stage.test.ts` 46 of 46, `people-in-mission.test.ts` 1 of 1, `tsc` clean.
- No time per picture has been measured, only calls and triangles counted.
## Pictures, please
1. Mission 6, act `board`, the film of the falling board again, 0:05 to 0:25 ("brake", "snaps"): are the bars out of his way?
2. Mission 6, act `ready`, daylight, camera in hall metres (`court(x, y, z)`) at (-6, 1.7, 3), looking at (-16, 2.5, 9), and from the bridge at (-9, 12.6, 5), looking at (-19, 4, 9): does it read as a camp, or as things strewn about?
3. The time per picture at the second of these places, before and after 9e3b250f.
## Needs from others
- **Locomotion, `src/client/core/camera.ts`.** On the bridge of mission 6 the walkway is 1.6 m wide and the lens hangs 2 to 3 m behind him, so outside the rail. It gets there because rays with `eye` skip every bar thinner than 7 cm (`thin` in `src/shared/course.ts:281`). It should stay outside, further in there is no room, but: (a) in `dodge()`, if a ray WITHOUT `eye` from his chest (1.2 m) to the lens meets such a bar and the ray with `eye` does not, count it like a low wall: raise the lens by up to 0.35 m until the bar passes under his hips. That is the one case left, somebody who looks dead level. (b) Bars nearer than 1.5 m to the lens should dissolve. They are drawn in `heave.ts`, one mesh per piece, all with the town's material: blocks with `look: 'pipe'` or `'guard'` need a mark per vertex, and the shader drops them by the screen pattern the players use (`thin_` in `characters/players/material.ts:35`), from 1.5 m (all there) to 0.7 m (gone).
- **Whoever owns the stadium kit and the hall** (`tools/city/heroes/stadium/kit.mjs`, `strahan/model.mjs`): the lead wants the 5,000 seats no longer all at one angle. Ready as `docs/handoff/missions-6-8-seats.patch` (`git apply` it, then build the hall's model again). One seat in nine is gone, one in eight folded down on itself, every other back leans a little differently, one in four is dirtier. Proven in a private copy: the same 535 panels with the same names, sizes, places and extras, `venue.json` the same byte for byte, 1,600 triangles fewer (132,584 instead of 134,184), four more colours, twice the same file. Without `used` the kit draws as before, so the stadium does not change. Not seen by anybody.
- Still waiting from before: sounds for `siege/door`, `siege/stands`, `siege/behind`, `scent/*`, `leaf/*`; voices for the new lines of the way in; the crack at `population.ts:623` (x 615).
## For the testers
Nothing yet.
## Open
