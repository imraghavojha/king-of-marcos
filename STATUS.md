state: handoff
step: missions 2 and 7 repaired, the bodies in fear done in code, mission 13's brushed shoulder gone; nothing of it seen in a picture yet
## Take over
In this order; cloud/next (f5a71067) is merged below them. The first can go in by itself, the others follow on it.
### 1. For the noon trial
**d4d79cfd, for the noon trial: missions 2 and 7.** One commit that can go in by itself. cloud/next (f5a71067) is merged below it.
- Files: `src/client/stage/shock.ts`, `src/client/stage/folk/mind.ts`, `src/client/stage/missions/02.ts` (two lines), `src/client/stage/missions/07.ts` (two lines), `tests/stage/shock.test.ts`, `docs/handoff/residents/probe.mjs`.
- Mission 2, act `stall`: Walt and the four others who push the dead car walked behind it with their arms hanging, and a bang moved their eyes only. Now their hands are on the car while it rolls (the two at the sides are turned to the door posts), and at a bang or a death they go down behind it with the arms over the head for 1.2 to 2 seconds, walking on, and then push again. **People who show nothing: 0 % of 56, before 21 %** (one try, seeds 1 to 3, all of mission 2).
- Mission 7: the angler ducked on his chair with both arms over his head while his rod stayed in the air. He holds it with both hands, so he moves head and eyes only, like everybody whose hands are full. The chair never fell. The gauge no longer counts such a fright as `chairFrights`.
- Proof: shock 16 of 16 (one new test), people, people-in-mission and witness 34 of 34, types clean. The pose is checked from the joints; nobody has seen it in a picture.
### 2. ffa0b004: people in fear (the main order). Not needed at noon, better after the film
- Files: `src/client/stage/folk/body.ts`, `folk/mind.ts`, `folk/material.ts`, `src/client/stage/people.ts`, `score.ts` (one field, `dread`), `shock.ts`, `missions/01.ts` (two lines), `README.md`, `tests/stage/people.test.ts`, `tests/stage/people-shader.test.ts` (new).
- **Bodies:** shoulders up 3 to 5 cm, neck short, upper back round, elbows in. Whoever stands there after the duck stays bent with soft knees. While they run, about seven in ten put one or both arms over the head for a few steps, all of them after a bang; everybody looks back every few seconds. The heads used to be pulled forwards again by whatever burned ahead: that is gone.
- **Staring:** after the duck two in three stood with their hands half up and stared, for as long as it lasted. Now at most every fifth; the others hold their arms over the head, hold on to themselves or have a hand before the mouth. The same in `shock.ts`.
- **Before the first crack** they ran like joggers with calm faces for 22 seconds after the horn. `f.dread` in mission 1 says that nobody is calm.
- **Faces,** measured on six built heads: eye white 29 % less than before and less than on a calm face, the open mouth 24 to 43 % of what it was, opening with the breath; whoever calls opens it word by word (smaller than before, not measured). The white itself is darker, and lies in the shadow of the lid.
- **Skin:** the relief of the young faces was a quarter as deep as that of the old ones. Deeper now for young and middle-aged, the players' fine pores on top, duller.
- One recorded run of the act (seed 1), drawn with the old and the new bodies, everybody within 45 m of the player:

  | | arms over the head | look back | mouth |
  |---|---|---|---|
  | they run, the car park | 0 % to 28 % | 19 % to 27 % | 502 to 216 mm² |
  | they run, the house comes down | 0 % to 24 % | 22 % to 30 % | 502 to 209 mm² |

  Of those who stand after the first crack 27 % stared, now 21 %; that holds the one who is rooted on purpose.
- Unchanged: the second fall and those who run at the lens, one pulling another up, the fists on the shutter: who does what, when and where is the same. The raised shoulders move the fists by a few centimetres; the film has to show that they still hit.
- **Holds in every mission with civilians,** because it is the same code: bodies, faces, eyes and skin everywhere; running in fear where somebody runs near soldiers or a bang; the poses after a fright wherever shock.ts works (1 to 10, 12 to 14, 16); the crowd of 14, which uses `flee` and `startle`. Not in 11 and 15: nobody there is near such a moment. Only mission 1 sets `dread`.
- Proof: people 26, shock 16, witness 9, the shaders of the people build as text (new), stage, panic, meet, roommate, gestures, people-in-mission: all pass. Types clean.
### 3. 9a49b30c: round somebody beside the way (mission 13)
- Files: `src/client/stage/shock.ts`, `tests/stage/shock.test.ts`. Steps within 0.35 m of a neighbour in mission 13: 5, now 0; walls and jumps 0 (one try, seeds 1 to 3). After that try the way back at a corner of a house was made softer; the tests cover it, the mission was not played again. The new test fails with the old code (0.33 m).

Everything handed over before (02c17248, 41562498, 5d6373b9, c4388bd7) is in cloud/next.
## Tested
What ran for each commit stands with it above. One try each of missions 1 (seed 1), 2, 7 and 13 (seeds 1 to 3). Not the whole test run.
## For the testers
Commit 9a49b30c, one player, seeds 1 to 3, the command of the last order (`blocked` with the gauge in docs/handoff/residents), all acts:
- Missions **1, 2, 7, 13, 14, 16**. Bars: `people` who show nothing below 15 %; `wall`, `jumps`, `soldiers`, `near`, `held`, `people` 0; `chairFrights` 0; `hidden` equal to `leaves`, or one less for each game that ended meanwhile. `mean` below 0.1 ms.
- The full test run once.
## Pictures, please
Seconds of the act; the crack waits for the player, so go by the event if they differ.
- **Mission 1, `npm run lab -- film 01 --act run --seconds 75`**, the player's own camera:
  1. seconds 24 to 31, the first crack at the wall, player at (3572, -306): who ducks, how they stand afterwards, does anybody but one stare.
  2. seconds 44 to 58, the car park, from (3586, -322) to (3588, -346): the crowd that runs. Shoulders, arms over the head, the look back. Second 47 the fall and the one who pulls them up.
  3. seconds 60 to 68, at the shutter (3586, -362), looking back at the house: the second fall, faces that run at the lens, fists on the shutter.
  4. two stills of a face within 2 m, one young, one about fifty, out of 2 or 3: eye white, mouth, pores. **If the skin looks dirty or grainy, say so: it is one number for each age in folk/material.ts.**
- Mission 2, `npm run lab -- film 02 --act stall --seconds 60`, seconds 26 to 45 without pushing, from behind the dead car: are the hands on it, does the duck look like one.
- Still open from before: mission 1 `--act home --seconds 40`, seconds 12 to 26, the roommate's mug; mission 6 `--act star --seconds 60`, seconds 41 to 50, after the change below.
## Needs from others
- **On the Mac, once: the parcel through water.** The source is right (`tools/characters/people/clips.py`, line 131, -0.227), the published motion is older. It needs no Blender, only Python and the captures (`CMU_BVH`, `CMU_FAST`, `STYLE_BVH`) and `data/army/joints.json`. **Not `build.sh clips`**: with an empty work folder its `publish.sh` would write a people.json with nobody in it. From the project's root:
  ```
  out=$(mktemp -d); python3 tools/characters/people/water_check.py && python3 tools/characters/people/clips.py "$out" && node tools/characters/people/changed.mjs assets/built/characters/people "$out" parcel carry && cp "$out"/motion.bin "$out"/motion.json assets/built/characters/people/
  ```
  `changed.mjs` lets only `parcel` and `carry` differ (`carry` is new: it was the first of the two called `haul`) and stops before the copy otherwise; then please send me its line. To be published: `assets/built/characters/people/motion.bin` and `motion.json`, nothing else (now dd49af2c and d62a407c).
- **Mission 6's author (command-performance): the father never meets his daughter.** The act `star` ends as soon as every player is within 7 m of the star, and she is still 11 m from her father then. In `content/missions/06-home-court/index.ts`, act `star`, `done`: in place of `(there.length === c.players.length || since(c, 'there') > 25)` please
  `((there.length === c.players.length && (since(c, 'father/meets') > 8 || since(c, 'there') > 14)) || since(c, 'there') > 25)`.
  Tried here, not committed, one game from the start of the act: they see each other at second 41.4, are in each other's arms from 42.8, the act ends at 49.4. Without it, in one whole game, the mission was over before they met.
- **Nothing new has to be built on the Mac for the fear:** all of it is code on top of the published clips. If the film shows that arms over the head look stiff at a sprint, a clip of its own would be the next step; that needs the CMU captures and is not ordered here.
## Open
- **Nobody has seen any of this in a picture.** The poses were checked from the joints, the faces from the built heads, the shaders only as text. How the skin looks in light is a guess.
- A soldier can still walk through somebody who stands there: the simulation does not know these people.
- Cost: 0.08 ms a picture for shock.ts here in mission 13; never measured in the game, on Medium, Low or a real XPS.
- Two players: not tried.
