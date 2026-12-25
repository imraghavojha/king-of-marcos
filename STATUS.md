state: handoff
step: patch, soldier rule, chair and the order of the count are done; docs/handoff/residents.md is new. Next: the testers' answer, then the notes on the films
## Take over
**5d6373b9** (on top of tonight's build). Take these files as they are there, they belong together:
`src/client/stage/shock.ts`, `src/client/stage/people.ts`, `src/client/stage/folk/mind.ts`, `src/client/stage/folk/data.ts`, `src/client/stage/README.md`, `tests/stage/shock.test.ts`, `tests/stage/people.test.ts`, `tools/characters/people/clips.py`, `tools/characters/people/changed.mjs`, `tools/characters/people/README.md`, `docs/handoff/residents/`
- **Whoever carries something has both hands under it again** (a bug in the players' build). The motion file has two clips called `haul`, and pulling somebody up had replaced carrying: hands 0.05 m in front of the body, now more than 0.18 m, standing and walking. Meant for everybody in pose `carry`: 2 (Harold, the steward), 1 (the two who carry the grandmother), 4, 7, 11, 16 (the stretcher).
- Two who leave at the same moment wait for each other. In the test 298 of 13891 steps led through somebody, now 0.
- Whoever goes down first pulls the neighbour down with them. Whoever has a free way to a corner that hides them goes there and comes back after a good minute.
- **A soldier on the way (order of 24 December, 18:20):** they stop before he is within 2 m, turn to him with both hands half up, look at him, and go on once he has passed. The minute behind the corner waits for them, so they never turn back into the crowd because of him. Players count too, at 1 m. If he stays there, they stay too.
- They no longer walk over the dead or crouch among them (seen in mission 16 by the gauge).
- **No chair falls, and that part is out again.** By the scripts of all sixteen missions the people on a loose chair are: in 14 the two in the waiting room and the professor (their scene sends them off at the first shot within 30 m, before a death can reach them, and tips the chairs itself), in 7 the angler, in 1 the grandmother who is carried in hers because she cannot walk. Mission 13's bus of chairs and 16's lesson are soldiers. Everybody else sits on benches, in cars or on the floor. It would need a new scene. Getting up from a bench or a seat without a loose chair has stayed.
## Tested
- shock, people, panic, meet, people-in-mission and gestures tests: 64 of 64. The three new rules (soldier, two at once, carrying) each fail with the old code.
- `npx tsc --noEmit`: clean.
- One try of 13 with three seeds at 5d6373b9: people who show nothing 1 % of 245; 6 left, 6 back, 0 near a soldier, 0 in a wall, 0 jumps, **5 steps within 0.35 m of somebody who stands beside the way**. One game of 16 at 02c17248: 0 % of 125, 6 left, all bars 0. Before the dead were kept clear of, somebody there stood on one for 228 steps.
- **Nobody had to stop for a soldier in any of these games.** The stopping is proven in the test only.
## For the testers
Commit **5d6373b9**, missions **1 to 16**, all acts, one player, **seeds 1 to 3**. One command gives both numbers. For each mission NN:
```
export OUT_DIR=$(mktemp -d); NODE_OPTIONS="--import=$PWD/docs/handoff/residents/probe.mjs" npm run -s lab -- blocked NN --seeds 3 | grep 'within 12 m of a death'; node docs/handoff/residents/probe-sum.mjs
```
Wanted back: that line (the share of `people`) for all sixteen, and everything `probe-sum` prints, for 3, 6, 8, 9, 10, 13 and 14 whole, for the others the `PROBE` line and the lines with `!` and `chair`.
Bars: `people` who show nothing **below 15 %** in every mission. In `PROBE`: `wall` 0, `jumps` 0, `soldiers` 0, `near` 0, `held` 0 (nobody waits longer than 20 s for a soldier), `people` 0 (known: 5 in 13), `hidden` equal to `leaves` or one less for each game that ended meanwhile, `worst` is only a hint on a shared machine. `chairFrights` above 0 would mean I am wrong about the chairs: send its lines.
## Pictures, please
None yet beyond the films of 13 `queue`, 2 `ines` and 9 `drive` that the lead orders. In them: does the hand reach the neighbour's shoulder, does anybody slide while stepping back.
## Needs from others
- **On the Mac, once: the parcel through water.** The source is right (`tools/characters/people/clips.py`, line 131, -0.227), the published motion is older. It needs no Blender, only Python and the captures (`CMU_BVH`, `CMU_FAST`, `STYLE_BVH`) and `data/army/joints.json`. **Not `build.sh clips`**: with an empty work folder its `publish.sh` would write a people.json with nobody in it. From the project's root:
  ```
  out=$(mktemp -d); python3 tools/characters/people/water_check.py && python3 tools/characters/people/clips.py "$out" && node tools/characters/people/changed.mjs assets/built/characters/people "$out" parcel carry && cp "$out"/motion.bin "$out"/motion.json assets/built/characters/people/
  ```
  `changed.mjs` lets only `parcel` and `carry` differ (`carry` is new: it was the first of the two called `haul`) and stops before the copy otherwise; then please send me its line. To be published: `assets/built/characters/people/motion.bin` and `motion.json`, nothing else (now dd49af2c and d62a407c).
- **Mission 6's author (command-performance): the father never meets his daughter.** The act `star` ends as soon as every player is within 7 m of the star, in my game after 32 seconds. She was still 11 m from him then, and `father/meets` needs 5 m. `ring/asks` did not come either, but nobody had found the ring in that game, so that says nothing. Please let `done` in `content/missions/06-home-court/index.ts` (act `star`) wait a little for them, for example
  `(there.length === c.players.length && (since(c, 'father/meets') > 5 || since(c, 'there') > 12)) || since(c, 'there') > 25` in place of `(there.length === c.players.length || since(c, 'there') > 25)`.
  Not tried by me. After that one film decides: `npm run lab -- film 06 --act star --seconds 60`, looking at the star (646, -36, 78).
## Open
- Not seen in any picture: every reaction, the hands half up before a soldier, the hand on the neighbour's shoulder.
- A soldier can still walk through somebody who stands there: the simulation does not know these people.
- Mission 13: somebody who stands 0.35 m beside a way home is brushed by the shoulder.
- Cost: 0.06 to 0.08 ms a picture on average here with four games side by side; never measured in the game.
