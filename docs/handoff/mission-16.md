# Mission 16, "First Day": the wall, the breach and the end

Written 25 December, for a cloud session with an empty memory that has only the repository.

## 1. Who and what
You own mission 16 alone, the end of the campaign. You do the work yourself, no subagents. Branch `cloud/mission-16`, only that one, never force, no pull request.
- Yours: `content/missions/16-first-day/`, `src/client/stage/missions/16-first-day.ts`, `src/client/stage/host-lamps.ts`, `src/client/stage/siege/last.ts`, `tests/missions/{first-day,breach,life-16}.test.ts`, section 16 of `content/missions/SIGNALS.md`, row '16' of `src/client/audio/told.ts`, `src/client/audio/picture.ts`, `tools/lab/zz-wall.*` (scratch).
- Others': the rest of `siege/`, `src/client/stage/film/scenes/` ("Film moments, part 3": write first), all of `src/sim`, server, transport. Ask in STATUS.md under "Needs from others".
- `felt` in the moments test is off the table. `unmoved: ['hill']` in index.ts must stay.

## 2. Finished
In cloud/next: the breach with its repairs, the friends on the heap, the gate of `quad`, the climb, the king, sound, `wall`.
The hill, the ground records, the cold light and the first part of the lens are in cloud/next too (7f0539d6). Waiting: 8d4d8aeb, a way for the lens in `hand` and `meet`; details in STATUS.md.
What holds in each act, and why, is in `content/missions/16-first-day/NOTES.md`.

## 3. What comes next, in this order
1. **Answers that arrive as messages:** the third seed of the lens check, notes on the pictures and on the new breach film. Act on them first. The first trial of the build is around noon Central on 25 December; what is finished and tested by 10:00 Central (16:00 UTC) goes in.
   - `wall` met all its bars: alone near 67 %, 2.8 downs in ten minutes; with four 63 % and 2.9. The balance is one change for all missions, built by the Soldiers: "Change nothing for it yourself." No change to `WAVES`, `FAR` or `SHOOTS` in fray.ts.
   - The film of the breach decides about note 3. Still too warm: `far/torch0` in the stage file from 1500 cd to 1000 or less, one number. Change nothing about it before.
   - Seed 3 alone had 15 s of quiet, because he ran 35 m back into the camp. Not repaired.
2. **Sight, seed 2 only:** `turns` by "runs back" 38 %, `light` by "shoots elsewhere" 4 %. Both looked at, reasons in STATUS.md; the length of the moment must not change. Numbers from before 7dffbea6 are from another lab player: do not compare.
3. **The last picture** (`src/client/stage/film/scenes/first-day.ts`): asked in STATUS.md, wait for "Film moments, part 3". "The last scene in the classroom stays as it is" is the lead's word about what happens and is said there.
4. **Note 6 on the breach film**, only if the lead orders it: "large clean blocks of one grey, too much alike; the round logs have flat pale ends". The blocks are probably the `heap` pieces with `look: 'wood'` in breach.ts, the logs are `heap/log` in the stage file.

## 4. Orders of the lead that still hold
- "at this point i want perfection in what is already planned without adding more major contents": finish and polish, nothing new of any size.
- No series of games: one or two tries of your own change. Counts go to the testers through STATUS.md (commit, mission, act, players, seeds, bar). No pictures here: ask, few and exact (mission, act, second, camera).
- A finished step is one commit that can go in by itself, named under "Take over" with files and proof.
- Breach: "Each step a checkpoint, dying costs five seconds. Everybody of the crew has something to do at the same time. Bar: in `npm run lab -- moments 16` six of the seven kinds of player see every step; the first hit and the finish are missed by nobody."
- Big moments, all missions: "during a big moment nothing stays in the picture within 1.5 m of the lens, and the thing that falls is in the picture." Under 5 % of each step. The camera belongs to Locomotion.
- `wall`: "somebody within reach at least 60 % of the time, no quiet stretch above ten seconds, one breath in the middle, four places at once, friends who call him. At most two strike at one player at once, 40 to 80 health a minute lost alone, 1 to 3 downs in ten minutes, with four 2 to 4."
- King: "This is the end of a whole campaign, weapons down. ... A deed, not a menu; ninety seconds. The people you saved are here and say something if you saved them, each at most one sentence, dry, never a joke that explains itself."
- "After each of the four steps, short, plain English: what a player now goes through, the numbers before and after, what is not proven. Do not claim that something is fun."
- "The simulation is deterministic (30 Hz, src/sim, src/shared), no Math.random, no Date; exact replays must stay exact. Words on the screen: few, varied, never confusing."
- `*.glb`, `data/`, `assets/built/` never in a commit. "Before you delete something you did not make, look at what is in it." "Never publish or upload anything in refs/. No sound out loud, no money, no new accounts."

## 5. Learnt
- **The roof.** `hatch()` in king.ts takes whole roof panels out: a hole of about 8 x 5 m around (-4, -10.6). The staging `RIDGE` in places.ts carries the way across it. `world.groundHeight(x, z, 24)` on a grid shows such holes at once.
- **The lab's player never holds a rope** (prop `rope` is `use` with `repeat`, he only taps what is new to him). What `king` lasts in the lab says nothing. Hold it in a script: `Button.use` at `areas.rope.center`, after `rope/out`.
- A game with four needs about 90 s of computing until `king`. A time limit below that looks like a standstill.
- `near()` compares the height too (2.5 m): tests at the stockade and on the ridge need the real city, so they are in breach.test.ts. Work on a prop never decays. The engine nudges every 45 s without progress; what the mission itself says must not be said a second time by that.
- `lab moments` of cloud/next also counts what stands before the lens, people of the stage included, each with name and place. Loose planks, dust and light it does not know: after a change of the breach somebody has to look.
- An engine's wreck has a box for the lens (`inEngine` in camera.ts) that turns with `v.yaw` of the dead tower. The lens too near without a wall behind it: look there first.
- The game turns the view to `matters.at` of the step. It must never end up behind him. `half` is only for the lab: he sees a thing in whose box he stands.
- The real camera runs without a picture: `new ChaseCamera()`, set `guide`, `army`, `others`, call `update` (see camera.test.ts). A dead man lies: do not count him as 1.8 m tall.
- Men that `ranks()` puts at y -55 kneel on the bare earth, below paving and inside houses. `seat()` in night.ts sets them right.
- In `breach` and `quad` the stage's `found[0]` is the SECOND tower; the first is the course piece `burning`. The engine's tower falls to its own right.
- `haul()` stands somebody up but gives no health. The end of a throw must lie a hand above the ground. On the stage `{ ground: true }` sets somebody on the floor.
- In told.ts `#` stands for digits only, a name needs `/*`. The place of a sound: `near('ladder#', ...)`.
- Before (4fc72800) nobody ever shot at the wall: a shooter counted as somebody who strikes, and there were always two nearer ones. `SHOOTS` in fray.ts counts him apart.
- Setting a test on an act does not play the one before: `breach()` in the test and `ruins(c)` mark lamps and towers themselves.

## 6. Commands
- `npx tsc --noEmit -p .`; `node tests/run.mjs tests/missions/breach.test.ts` (30 s), the same with first-day (25 s), life-16 (100 s), `tests/stage/stage.test.ts` (15 s): run side by side, all of it in a good minute.
- `ONLY=wall sh tools/lab/zz-wall.sh <crew> <seeds>`; one line for each game with `docs/handoff/mission-16/scripts/wallsum.py`; `HURT=wall` or `WHERE=1` before it prints every wound or every 8 s.
- `npm run -s lab -- moments 16 --habit "runs back" --seeds 2`: about 35 s a seed, two at a time; four at once ran out of memory. Your branch has an older lab: use the worktree below.
- `node --test --experimental-strip-types --no-warnings tools/audio/listen/signals.test.mjs`: five fail because of other missions; look only for lines with `'16 `.
- Does a commit go in by itself? `git worktree add --detach <dir> origin/cloud/next`, cherry-pick there, link `node_modules`, `data` and `assets/built` into it, run the tests, remove it again.

## 7. Not proven
Nobody has seen in a picture: the two work lamps on the houses and the cold light on the heap, the wreck in the field, the host on the hill, the friends crouching on the heap, the people behind it, the logs under the signal fire, the boards on the roof, the friends at the rope, four in the first row. Nobody has heard any sound of this mission. `wall` was never counted with two or three. Nobody knows whether real players hold the rope by themselves.
