state: working
step: cloud/next (f5a71067) merged; first the two bars above the count (missions 2 and 7), as a commit of their own for the noon trial; then the bodies in fear of mission 1's run
## Take over
**d4d79cfd, for the noon trial: missions 2 and 7.** One commit that can go in by itself. cloud/next (f5a71067) is merged below it.
- Files: `src/client/stage/shock.ts`, `src/client/stage/folk/mind.ts`, `src/client/stage/missions/02.ts` (two lines), `src/client/stage/missions/07.ts` (two lines), `tests/stage/shock.test.ts`, `docs/handoff/residents/probe.mjs`.
- Mission 2, act `stall`: Walt and the four others who push the dead car walked behind it with their arms hanging, and a bang moved their eyes only. Now their hands are on the car while it rolls (the two at the sides are turned to the door posts), and at a bang or a death they go down behind it with the arms over the head for 1.2 to 2 seconds, walking on, and then push again. **People who show nothing: 0 % of 56, before 21 %** (one try, seeds 1 to 3, all of mission 2).
- Mission 7: the angler ducked on his chair with both arms over his head while his rod stayed in the air. He holds it with both hands, so he moves head and eyes only, like everybody whose hands are full. The chair never fell. The gauge no longer counts such a fright as `chairFrights`.
- Proof: shock 16 of 16 (one new test), people, people-in-mission and witness 34 of 34, types clean. The pose is checked from the joints; nobody has seen it in a picture.

Already in cloud/next, for the record:
**c4388bd7.** cloud/next (fcee624e) is merged into it, so these files can be taken as they are. cloud/next has 02c17248; these came after it:
1. **The roommate at the open fridge, mission 1** (commit c4388bd7): `src/client/stage/roommate.ts` (new), `src/client/stage/missions/01.ts` (one import, one call), `src/client/stage/people.ts`, `tests/stage/roommate.test.ts` (new). He has a mug in his hand. When the dogs bark he turns to the window, says his line half turned, drinks three seconds later, looks out again, turns back to the fridge, and so on: never more than 2.6 s without something. At the horn he drops the mug. His place and his words are untouched. He cannot shut the door: fridge and door are one fixed piece of the building.
2. **Two who leave at the same moment wait for each other** (5d6373b9): `src/client/stage/shock.ts`, `tests/stage/shock.test.ts`. In the test 298 of 13891 steps led through somebody, now 0.
3. **Whoever carries something has both hands under it again** (41562498, a bug in the players' build too): `src/client/stage/folk/mind.ts`, `src/client/stage/folk/data.ts`, `tests/stage/people.test.ts`, `tools/characters/people/clips.py`. Two clips were called `haul`, and pulling somebody up had replaced carrying.
4. `tools/characters/people/changed.mjs` and its line in the README there: **the parcel's command needs it**, see below.

Already in cloud/next with 02c17248, for the record:
- Whoever goes down first pulls the neighbour down with them. Whoever has a free way to a corner that hides them goes there and comes back after a good minute.
- **A soldier on the way (order of 24 December, 18:20):** they stop before he is within 2 m, turn to him with both hands half up, look at him, and go on once he has passed. The minute behind the corner waits for them, so they never turn back into the crowd because of him. Players count too, at 1 m. If he stays there, they stay too.
- They no longer walk over the dead or crouch among them (seen in mission 16 by the gauge).
- **No chair falls, and that part is out again.** By the scripts of all sixteen missions the people on a loose chair are: in 14 the two in the waiting room and the professor (their scene sends them off at the first shot within 30 m, before a death can reach them, and tips the chairs itself), in 7 the angler, in 1 the grandmother who is carried in hers because she cannot walk. Mission 13's bus of chairs and 16's lesson are soldiers. Everybody else sits on benches, in cars or on the floor. It would need a new scene. Getting up from a bench or a seat without a loose chair has stayed.
## Tested
- shock, people, panic, meet, people-in-mission and gestures tests: 64 of 64. The three new rules (soldier, two at once, carrying) each fail with the old code.
- `npx tsc --noEmit`: clean.
- One try of 13 with three seeds at 5d6373b9: people who show nothing 1 % of 245; 6 left, 6 back, 0 near a soldier, 0 in a wall, 0 jumps, **5 steps within 0.35 m of somebody who stands beside the way**. One game of 16 at 02c17248: 0 % of 125, 6 left, all bars 0. Before the dead were kept clear of, somebody there stood on one for 228 steps.
- **Nobody had to stop for a soldier in any of these games.** The stopping is proven in the test only.
- Roommate: 3 new tests (no jump, always something new; the mug falls from where he held it; the rim comes within 3 cm of the mouth and the wrist stays 9 to 18 cm from the mug). One real game of `home`: line at second 13.0, mug at the mouth from 16 to 18, at the window again from 22. Types clean.
## For the testers
Ordered by the lead on 02c17248, all sixteen missions, seeds 1 to 3. That commit is fine for it, nothing has to be played again. With 02c17248 `PROBE people` may be above 0 (two who leave at once; done since). Bars: `people` who show nothing below 15 %; `wall`, `jumps`, `soldiers`, `near`, `held` 0; `hidden` equal to `leaves` or one less for each game that ended meanwhile. `chairFrights` above 0 would mean I am wrong about the chairs: send its lines.
## Pictures, please
- Mission 1, `npm run lab -- film 01 --act home --seconds 40`, seconds 12 to 26, the roommate at (3523.4, -25.4, -292.4): does the mug sit in his hand, does it reach the mouth, does the turn to the window look like a man and not like a turntable.
- Mission 6 after the change below: `npm run lab -- film 06 --act star --seconds 60`, **seconds 41 to 50**, at (645, -36, 80).
## Needs from others
- **On the Mac, once: the parcel through water.** The source is right (`tools/characters/people/clips.py`, line 131, -0.227), the published motion is older. It needs no Blender, only Python and the captures (`CMU_BVH`, `CMU_FAST`, `STYLE_BVH`) and `data/army/joints.json`. **Not `build.sh clips`**: with an empty work folder its `publish.sh` would write a people.json with nobody in it. From the project's root:
  ```
  out=$(mktemp -d); python3 tools/characters/people/water_check.py && python3 tools/characters/people/clips.py "$out" && node tools/characters/people/changed.mjs assets/built/characters/people "$out" parcel carry && cp "$out"/motion.bin "$out"/motion.json assets/built/characters/people/
  ```
  `changed.mjs` lets only `parcel` and `carry` differ (`carry` is new: it was the first of the two called `haul`) and stops before the copy otherwise; then please send me its line. To be published: `assets/built/characters/people/motion.bin` and `motion.json`, nothing else (now dd49af2c and d62a407c).
- **Mission 6's author (command-performance): the father never meets his daughter.** The act `star` ends as soon as every player is within 7 m of the star, and she is still 11 m from her father then. In `content/missions/06-home-court/index.ts`, act `star`, `done`: in place of `(there.length === c.players.length || since(c, 'there') > 25)` please
  `((there.length === c.players.length && (since(c, 'father/meets') > 8 || since(c, 'there') > 14)) || since(c, 'there') > 25)`.
  Tried here, not committed, one game from the start of the act: they see each other at second 41.4, are in each other's arms from 42.8, the act ends at 49.4. Without it, in one whole game, the mission was over before they met.
## Open
- Not seen in any picture: every reaction, the hands half up before a soldier, the hand on the neighbour's shoulder.
- A soldier can still walk through somebody who stands there: the simulation does not know these people.
- Mission 13: somebody who stands 0.35 m beside a way home is brushed by the shoulder.
- Cost: 0.06 to 0.08 ms a picture on average here with four games side by side; never measured in the game.
