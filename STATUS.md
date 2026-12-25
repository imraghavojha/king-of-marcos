state: ready
step: the reactions' second half is finished (02c17248); now: two who leave at the same time brush past each other, and the second in which the two in mission 6 meet
## Take over
**02c17248** (on top of tonight's build; the commits fd14d530, 16f711c9 and 02c17248 belong together, take the files as they are at 02c17248):
`src/client/stage/shock.ts`, `src/client/stage/people.ts`, `src/client/stage/folk/mind.ts`, `src/client/stage/README.md`, `tests/stage/shock.test.ts`, `docs/handoff/residents/`
- Whoever goes down first pulls the neighbour down with them. Whoever has a free way to a corner that hides them goes there and comes back after a good minute.
- **A soldier on the way (order of 24 December, 18:20):** they stop before he is within 2 m, turn to him with both hands half up, look at him, and go on once he has passed. The minute behind the corner waits for them, so they never turn back into the crowd because of him. Players count too, at 1 m. If he stays there, they stay too.
- They no longer walk over the dead or crouch among them (seen in mission 16 by the gauge).
- **No chair falls, and that part is out again.** By the scripts of all sixteen missions the people on a loose chair are: in 14 the two in the waiting room and the professor (their scene sends them off at the first shot within 30 m, before a death can reach them, and tips the chairs itself), in 7 the angler, in 1 the grandmother who is carried in hers because she cannot walk. Mission 13's bus of chairs and 16's lesson are soldiers. Everybody else sits on benches, in cars or on the floor. It would need a new scene. Getting up from a bench or a seat without a loose chair has stayed.
## Tested
- `node --test ... tests/stage/{shock,people,panic,meet}.test.ts`: 51 of 51, 14 of them shock.ts. The new one lets a soldier cross the way at ten different moments; with the rule switched off it fails ("walks up to him: 1.64 m").
- `npx tsc --noEmit`: clean.
- One game of 16 with the gauge: 6 left, 6 got there, 5 came back, 0 steps nearer than 1.5 m to a living soldier, 0 in a wall, 0 jumps; people who show nothing 0 % of 125. Before the dead were kept clear of: 228 steps on top of one.
- Three games of 13 at 16f711c9: 6 left, 6 back, 0 near a soldier, 0 in a wall, **7 steps through another person** (two who leave at once; next step). People who show nothing were not read off there.
- **Nobody had to stop for a soldier in any of these games.** The stopping is proven in the test only.
## For the testers
Commit **02c17248**, missions **1 to 16**, all acts, one player, **seeds 1 to 3**. One command gives both numbers. For each mission NN:
```
export OUT_DIR=$(mktemp -d); NODE_OPTIONS="--import=$PWD/docs/handoff/residents/probe.mjs" npm run -s lab -- blocked NN --seeds 3 | grep 'within 12 m of a death'; node docs/handoff/residents/probe-sum.mjs
```
Wanted back: that line (the share of `people`) for all sixteen, and everything `probe-sum` prints, for 3, 6, 8, 9, 10, 13 and 14 whole, for the others the `PROBE` line and the lines with `!` and `chair`.
Bars: `people` who show nothing **below 15 %** in every mission. In `PROBE`: `wall` 0, `jumps` 0, `soldiers` 0, `near` 0, `held` 0 (nobody waits longer than 20 s for a soldier), `people` 0 (known: a few in 13), `hidden` equal to `leaves` or one less for each game that ended meanwhile, `worst` is only a hint on a shared machine. `chairFrights` above 0 would mean I am wrong about the chairs: send its lines.
## Pictures, please
None yet beyond the films of 13 `queue`, 2 `ines` and 9 `drive` that the lead orders. In them: does the hand reach the neighbour's shoulder, does anybody slide while stepping back.
## Needs from others
- **On the Mac, once: the parcel through water.** The source is right (`tools/characters/people/clips.py`, line 131, -0.227), the published motion is older. It needs no Blender, only Python and the captures (`CMU_BVH`, `CMU_FAST`, `STYLE_BVH`) and `data/army/joints.json`. **Not `build.sh clips`**: with an empty work folder its `publish.sh` would write a people.json with nobody in it. From the project's root:
  ```
  out=$(mktemp -d); python3 tools/characters/people/water_check.py && python3 tools/characters/people/clips.py "$out" && node tools/characters/people/changed.mjs assets/built/characters/people "$out" parcel && cp "$out"/motion.bin "$out"/motion.json assets/built/characters/people/
  ```
  `changed.mjs` lets only `parcel` differ and stops before the copy otherwise; then please send me its line. To be published: `assets/built/characters/people/motion.bin` and `motion.json`, nothing else (now dd49af2c and d62a407c).
## Open
- Not seen in any picture: every reaction, the hands half up before a soldier, the hand on the neighbour's shoulder.
- A soldier can still walk through somebody who stands there: the simulation does not know these people.
- Cost: 0.06 to 0.08 ms a picture on average here with four games side by side; never measured in the game.
