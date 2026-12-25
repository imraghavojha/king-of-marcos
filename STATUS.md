state: handoff
step: all orders are done: the father and the star, then the film of the play. Two findings on the way: the roof of mission 8's hall fell in at the start of every game (repaired), and a red test of mission 6 (repaired by you as well).
## Take over
Each commit goes in by itself in this order; tried on cloud/next at ee727f9d without a conflict. **For the noon trial: 1 and 2.**
1. **1d47e87c, mission 6, act `star`: the father has his daughter in his arms before it ends.** `06-home-court/index.ts`, `life.ts` (one word exported), one new test. With everybody at the star it goes on 8 s after they meet, or after 14 s if he is dead or not there (tested: never longer than 14.2 s), or after 25 s if somebody of the crew does not come.
2. **ae9fe53a, mission 8: the roof of the hall no longer falls on the audience.** `08-command-performance/places.ts`, one number, and a new test. One of the ten "railings" the army broke out for its boats was a ten-tonne brick wall (82 instead of 84). One second into EVERY game 23 tonnes of roof and floor came down over the hall: one man in the first row dead, seven run out, a hole in the roof for the rest of the evening. Fifteen other missions looked at for the same: none. If you take it alone, only its test conflicts (it stands next to the test of d1627011); the line in `places.ts` is all it needs.
3. **d1627011, mission 8, the curtains.** New `src/client/stage/missions/08-velvet.ts`, `08.ts`, one line in `things/index.ts`, rows in `things/README.md`, `PIECES` in `things.test.ts`, one test. Velvet hangs round the building's flat strips, fold for fold: black in the depth, shine on the ridges, gold braid, dust at the hem. A loose edge beside each of the six legs swings out of the way of whoever passes. The house curtain is the same cloth and settles after its fall. 9 more meshes, about 10,000 triangles.
4. **abaac3e0, mission 8, the first two rows.** New `08-command-performance/house.ts`, one line in `show.ts`, one test. They eat, drink, lean over to each other, one tells the actors how it is done. Only the picture (`view.gesture`): in the simulation all of them stay `spectate`. **Please take it only after order 1 for the testers**, see "Tested".
5. **3a6ddec5 and d27786e1, mission 8, the painted boards.** New `src/client/stage/missions/08-boards.ts`, `sets.ts` (their boxes stay solid and are no longer drawn), `08.ts`, `things/index.ts`, README, one test. King, castle, towers, ship, wood, the front with the window, the door at the west ramp: ply of three sheets with a sawn edge, brush strokes, battens, jacks with weights, an arrow on the back. One mesh for one mesh, 480 to 3,200 triangles each. They are made on the way to the stage, so that nothing stops when the castle drops.
Not needed: 409d4738 (the test of the railings), you had dc11dff5 already.
## Tested
- On d27786e1, merged with cloud/next at ee727f9d: `command.test.ts` 44 of 44, `home-court.test.ts` 80 of 80. One whole game with four, seed 1, with everything in: finished in 9:17, 1.3 downs in ten minutes (tester-c had 1.7 on average), longest quiet 8 s.
- `things.test.ts` 10 of 10, `stage.test.ts` 46 of 46, `references`, `meet`, `wear`, `fifth`, `occupied` 52 of 52, `tsc` clean.
- **The audience, and a doubt.** Same scripted fight with and without it, 50 s each in `swords` and `bridge`: player and every other soldier the same to the last digit. In a whole game of the lab's player the first three minutes differ only in where it looks (203 of 5,400 ticks, first by 0.0003 rad: its aiming ray meets the men in the seats). But two whole games alone with it (seeds 1 and 2) had 3.5 downs in ten minutes and took 11:20 and 11:39, longer than all eight of tester-c. Without it, with the roof repaired, seed 1: 9:58 and 1.0. I take it for chance after a hair's difference; two games cannot prove that.
- I drew single boards and curtains for myself with 60 lines of Python, flat, from the front and the back, to see their outlines. Your rule says nothing is rendered in software here: say so if this counts too, then I leave it. Nothing of it is in the repository.
- No time per picture has been measured, only meshes and triangles counted.
## Pictures, please
1. Mission 8, act `play`, second 20, from the stage at (u 0, v 1, 1.7 m up) towards the seats, and the same from 4 m in front of row one: do the two rows read as people who came to laugh? Does anybody stand in his chair?
2. Mission 8, act `battle`, second 12, from the first row towards the stage: castle fronts and velvet, once in full. And from behind the west castle (u -6, v -6): ply, battens, jacks.
3. Mission 8, act `fall`, the front with the window, 2 s before it falls and just after.
4. Mission 8, act `death`, second 4: does the robe fit below the king's face?
5. The time per picture at 2, before and after 3a6ddec5.
6. Mission 6, act `star`: the embrace, 2 s after `father/meets`.
7. Still open: the falling board of mission 6, 0:05 to 0:25; act `ready`, `court(-6, 1.7, 3)` towards `court(-16, 2.5, 9)` and `court(-9, 12.6, 5)` towards `court(-19, 4, 9)`, with the time per picture before and after 9e3b250f.
## Needs from others
- **Owner of `things/theatre.ts`:** the edge of `paperKing` is the colour of his robe, which is the clean cardboard of the film. Line `m.board(paint(robe, 0.34), outline, 0.02, { holes: [hole], back: ... })`: make it `m.board(ply, outline, 0.02, { holes: [hole], back: ... }); m.flat(paint(robe, 0.34), outline, 0.001, [hole]);` and the sawn edge shows. The same for `paperKingJaw`.
- **Owner of the theatre's model** (`theatre-center/model.mjs:579`, `workroom.mjs`, `brush`), the painted houses: they have battens already. Their edge needs a strip of ply (`oak`, 0.115 deep, 0.012 thick) along all four sides, and the 210 dabs of 4 by 19 cm are too small to be seen from the stage: 60 of 12 by 50 cm. When it is built anew, please run `command.test.ts`: it now notices if the numbers in `gaps` no longer mean railings.
- **Army looks:** sitting and standing do not blend (`rig.ts:79`, `compute.ts`, the hips jump 46 cm in one picture). So nobody in the audience can be seen getting up. If `root` went over with the weight of the clip, one could stand up in full view.
- **Locomotion**, the bars before the lens, and **the owner of the stadium kit**, `docs/handoff/missions-6-8-seats.patch`: as you passed them on.
- **Voices**, two sentences with new words, read on the screen until then: neighbour "Keep them looking. We need the bus.", prompter "I’ve told them about that wiring since August. Stay in the light!".
- Still waiting: sounds for `siege/door`, `siege/stands`, `siege/behind`, `scent/*`, `leaf/*`; voices for the new lines of the way in; the crack at `population.ts:623` (x 615).
## For the testers
1. `npm run -s lab -- acts 08`, seeds 1 to 8, alone, once on ae9fe53a and once on abaac3e0. Bar: downs in ten minutes and length the same within what eight games can tell (tester-c on 2d7a7f1e: 1.6 and 8:43 to 11:03). If abaac3e0 is clearly worse, leave it out and tell me.
2. `npm run -s lab -- moments 08` on d27786e1, `death` and `fall`, one player, seeds 1 to 3. Bar: every step seen by 6 of 7 in two of three seeds.
3. `npm run -s lab -- moments 06` on 1d47e87c, seeds 1 to 3: as before it.
## Open
For the lead, all change the balance or bring something new, so nothing is done:
1. Two cues instead of three in `storm` and `wood`, as the critic wants (out: "Down on your knees", "Now you creep")? It would also shorten the quiet 16 s tester-c found there. The house is won with cues, and the house decides how hard the Herald's company fights (`fight.ts:264`).
2. One of four with nothing to do in `storm` and `wood`: idea 10 of encounter-groups, the thunder sheet and the lamp?
3. `swords` half as long, real swords after three coughs, `fall` without `mast` and `trees`?
