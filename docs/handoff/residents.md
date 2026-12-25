# Residents (the townspeople) — handover, 25 December

For a cloud session with only the repository. Branch cloud/residents; the newest finished state is 9a49b30c (cloud/next f5a71067 merged in) (STATUS.md, "Take over").

## 1. Who and what
You build the civilians of King of Marcos: bodies, faces, movements, what they decide and do in the scenes. T3 thread on the Mac: "Residents".
**Yours:** src/client/stage/{people,meet,panic,shock,roommate}.ts, folk/, things/cases.ts, the civilian part of common.ts and company.ts, tools/characters/people, assets/built/characters/people, tests/stage/{people,people-in-mission,panic,meet,shock}.test.ts, your sections in the READMEs.
**Others' files with lines of yours:** stage/score.ts (`nerve` in Note and Frame), stage/index.ts (Shock), stage/missions/02, 06, 08, 09 (your blocks), `queue` in 04. The rest of missions/ belongs to the missions' authors.
**Agreed:** Test lab runs shock.ts in tools/lab/witness.ts and owns the lab. Keep `sprinter` and `elder` in roles.ts and panic.ts as it is until Mission 1's film of the run is through; they send the folder.
**Beside this file, docs/handoff/residents/:** probe.mjs and probe-sum.mjs (the gauge: pulls, ways, steps in walls, through people, near soldiers, waits, who sits on a loose chair), counts-11d95e46.txt (before all this), gauge.txt (single tries of 25 December).

## 2. Finished, not yet taken over (details in STATUS.md)
- **d4d79cfd, for the noon trial:** mission 2's pushers have their hands on the car and duck behind it; mission 7's angler keeps his rod (`nerve: 'eyes'`).
- **ffa0b004, the main order (critic two, mission 1):** the fear layer. body.ts `shrink` (shoulders, neck, back) and soft knees; mind.ts `scare`, `cover` (arms over the head), `after` (who stares after the duck), the look back in `eyes`, the faces; material.ts skin and eyes; `f.dread` in score.ts, set by mission 1 only.
- **9a49b30c:** whoever comes back walks round somebody beside the way (`passes` in shock.ts).
- In cloud/next already: reactions within 12 m, leaving, stopping for a soldier, `carry`, the roommate.

## 3. Next, in this order
1. **The film of mission 1, act `run`** (seconds in STATUS.md). What to turn: shoulders 0.36 and neck 0.2 in `shrink`; how often arms go up: 0.42, 0.74 and 0.6 in `cover`; who stares: `AFTER`; mouths and eyes: the block after `const m = wish.mood`; pores 2.7 / 1.9 / 1.2, dullness 0.08 and the white of the eye in material.ts.
2. **The testers' count** of 1, 2, 7, 13, 14, 16. Repair what is above the bars.
3. **Mission 6, father and daughter:** with the session missions-6-8. Film it when they meet.
4. **The parcel through water:** stays as it is for now. The Mac command is in STATUS.md; never `build.sh clips`. When the new files are in, the line about `haul` in folk/data.ts can go.
5. **Notes on the films** of 13 `queue`, 2 `ines`, 9 `drive`, when they come.
6. **Panic for 7, 9 and 13:** offered to their authors, no scene yet.
**Must not be done:** touch mission 3's supper (the Soldiers fit it; src/sim/shock.ts is theirs), change assets/built/characters/people, loosen a test.

## 4. Orders that still hold
- "within 0.3 to 0.9 s, different for each person (by their number, no chance): head and shoulders go there, then one of these: duck, hand to the mouth, a step back, stand up and knock the chair, pull a neighbour down, freeze. A few seconds later they are not back to normal: they keep looking there, crouch, or leave if a way is free." "Nearer is stronger, the third time is weaker. Whoever is bound, sleeping or ill reacts with the head and the eyes only." "Where a scene needs them still … its author can say so for this scene, not for ever." "Bar: below 15 % who show nothing, three seeds."
- Leaving: "nobody walks through a fight or a wall".
- Film: "Do they start one after another, does anybody slide, clip or snap, do hands reach the face? Next to real footage of people at an explosion or to The Last of Us opening. Repair."
- "Counting is done by Sonnet testers in the cloud from now on." Films are made on the Mac; you get notes on them. End every report with what is not proven.
- The owner: "perfection in what is already planned without adding more major contents".
- Faces "invented with the sliders, NEVER from a photo or a real person". No real brands (one letter differs). No personal details in tracked files.
- Scenes: two or three people near the way, one clear thing each, nobody looks at the player before the player is close. M6: "Do not add people in the pens". M9 `lean` and src/client/lean are not yours.

- Critic two, mission 1: "Bodies in fear. Neighbours: less eye white, smaller mouths, rougher skin, shoulders up." At most every fifth stands and stares. To stay: "The second fall with people running at the lens. One neighbour pulling another up. Fists on the shutter."
- 24 December, the lead: "somebody who is leaving and would come within 2 m of a soldier stops, shows their hands, and goes on once he has passed. Never through him, never back into the crowd."
- Series of games are the testers' work: order them in STATUS.md. One or two tries of one's own change are fine.

## 5. Learnt
- Poses can be judged here without a picture: `Mind` and `Body` run in node with the built motion file; docs/handoff/residents/stick.mjs writes the joints and stick.py draws them as lines.
- A shoulder that goes up takes the arm with it: `shrink` turns the upper arm back, except when the hands are on the head.
- The lab sees only the notes (pose, yaw, place). What mind.ts does by itself (a glance, a flinch) does not count there.
- The lab plays from a copy of the project: a hook has to take its classes from the folder of process.argv[1] (probe.mjs does).
- Nobody gets up from a loose chair: `free()` counts it as an obstacle, and that is wanted (in mission 1 the grandmother is carried in hers).
- `s.soldiers` holds the dead too (`anim` 'death'). A gauge that counts them sees people walk into soldiers.
- `c.nearest()` measures the walking route and can give nobody; `c.nearest(...)!` crashed M1.
- `chance()` in mind.ts, because plain hashes make a whole crowd duck at once. A diagonal step between two free squares can cut a corner: the middle is tested too.
```
node --test --experimental-strip-types --no-warnings tests/stage/shock.test.ts      # 17
npx tsc --noEmit
P=docs/handoff/residents; export OUT_DIR=$(mktemp -d); NODE_OPTIONS="--import=$PWD/$P/probe.mjs" npm run -s lab -- blocked 13; node $P/probe-sum.mjs     # 80 s
```

## 6. Not proven
- **Nobody has seen the fear, the skin or the eyes in a picture,** nor any reaction from before: the hand on the shoulder, the hands half up, the carriers, the scenes in 2, 6 and 9.
- Cost: 0.06 to 0.08 ms a picture on average in the cloud, worst 9 ms on a busy machine. Never measured in the game, on Medium, Low or a real XPS. Two players: not tried.
- A soldier can walk through somebody who stands there: the simulation does not know these people.
- M9: the wounded `last` lies below the floor of the van (not ours, reported).
