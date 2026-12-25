# Residents (the townspeople) — handover, 25 December

For a cloud session with only the repository. Branch cloud/residents; the newest finished state is c4388bd7 (cloud/next merged in) (STATUS.md, "Take over").

## 1. Who and what
You build the civilians of King of Marcos: bodies, faces, movements, what they decide and do in the scenes. T3 thread on the Mac: "Residents".
**Yours:** src/client/stage/{people,meet,panic,shock,roommate}.ts, folk/, things/cases.ts, the civilian part of common.ts and company.ts, tools/characters/people, assets/built/characters/people, tests/stage/{people,people-in-mission,panic,meet,shock}.test.ts, your sections in the READMEs.
**Others' files with lines of yours:** stage/score.ts (`nerve` in Note and Frame), stage/index.ts (Shock), stage/missions/02, 06, 08, 09 (your blocks), `queue` in 04. The rest of missions/ belongs to the missions' authors.
**Agreed:** Test lab runs shock.ts in tools/lab/witness.ts and owns the lab. Keep `sprinter` and `elder` in roles.ts and panic.ts as it is until Mission 1's film of the run is through; they send the folder.
**Beside this file, docs/handoff/residents/:** probe.mjs and probe-sum.mjs (the gauge: pulls, ways, steps in walls, through people, near soldiers, waits, who sits on a loose chair), counts-11d95e46.txt (before all this), gauge.txt (single tries of 25 December).

## 2. Finished, not yet taken over
- **Reactions within 12 m (shock.ts):** duck, step back, freeze, hand to the mouth, get up, pull a neighbour down, leave for a corner that hides them and come back after 60 to 100 s.
- **Leaving:** a soldier who would come within 2 m (a player: 1 m): they stop, turn to him, hands half up (`frozen`), and go on once he has passed (`crosses` in shock.ts looks 1.3 s ahead). The minute stands still meanwhile, so nobody turns back into the crowd because of him. Two who leave at once: the one behind waits, or always the same one of two who cross. Nobody walks over the dead.
- **The falling chair is out again:** it can happen in no mission without a new scene. Reasons in STATUS.md.
- **Hands under what they carry:** two clips were called `haul`. folk/data.ts calls the first one `carry` until the next motion file does it itself.
- **The roommate at the fridge (roommate.ts, mission 1):** mug, window at the dogs, a sip after his line, dropped at the horn. The times hang on the signal `moment/dogs`. Not filmed.
- 64 of 64 tests (shock, people, panic, meet, people-in-mission, gestures), types clean.

## 3. Next, in this order
1. **The testers' answer** to the count in STATUS.md (1 to 16, seeds 1 to 3, with the gauge). Bars are written there. Repair what is above them. Not one person had to stop for a soldier in my tries: look at `stops` first, and whether `held` (longer than 20 s) is ever above 0. `chairFrights` above 0 means the reasoning about the chairs is wrong.
2. **Mission 13:** 5 steps within 0.35 m of ballroom6, who stands beside ballroom7's way home (second 301). Only a brush of the shoulder; the way was free when it was chosen.
3. **Mission 6, father and daughter:** they never meet, the mission ends seconds too early. The repair belongs to the mission's author and stands in STATUS.md. With it they hug from second 42.8 of the act on. Then order the film `06 --act star --seconds 60`, seconds 41 to 50. `ring/asks` needs the ring to be found and both within 5 m of the star: same act, same trouble.
4. **The parcel through water:** the Mac command is in STATUS.md. Not `build.sh clips`, it would publish an empty people.json from an empty folder. When the two new files are in, the line about `haul` in folk/data.ts can go.
5. **Notes on the films** of 13 `queue`, 2 `ines`, 9 `drive`, when they come.
6. **Panic for 7, 9 and 13:** offered to their authors, no scene yet. Wait for places and ways, check with tests/stage/panic-walls.ts.
**Must not be done:** touch mission 3's supper (the Soldiers fit it; src/sim/shock.ts is theirs), change assets/built/characters/people, loosen a test.

## 4. Orders that still hold
- "within 0.3 to 0.9 s, different for each person (by their number, no chance): head and shoulders go there, then one of these: duck, hand to the mouth, a step back, stand up and knock the chair, pull a neighbour down, freeze. A few seconds later they are not back to normal: they keep looking there, crouch, or leave if a way is free." "Nearer is stronger, the third time is weaker. Whoever is bound, sleeping or ill reacts with the head and the eyes only." "Where a scene needs them still … its author can say so for this scene, not for ever." "Bar: below 15 % who show nothing, three seeds."
- Leaving: "nobody walks through a fight or a wall".
- Film: "Do they start one after another, does anybody slide, clip or snap, do hands reach the face? Next to real footage of people at an explosion or to The Last of Us opening. Repair."
- "Counting is done by Sonnet testers in the cloud from now on." Films are made on the Mac; you get notes on them. End every report with what is not proven.
- The owner: "perfection in what is already planned without adding more major contents".
- Faces "invented with the sliders, NEVER from a photo or a real person". No real brands (one letter differs). No personal details in tracked files.
- Scenes: two or three people near the way, one clear thing each, nobody looks at the player before the player is close. M6: "Do not add people in the pens". M9 `lean` and src/client/lean are not yours.

- 24 December, the lead: "somebody who is leaving and would come within 2 m of a soldier stops, shows their hands, and goes on once he has passed. Never through him, never back into the crowd."
- Series of games are the testers' work: order them in STATUS.md. One or two tries of one's own change are fine.

## 5. Learnt
- The lab sees only the notes (pose, yaw, place). What mind.ts does by itself (a glance, a flinch) does not count there.
- The lab plays from a copy of the project: a hook has to take its classes from the folder of process.argv[1] (probe.mjs does).
- Nobody gets up from a loose chair: `free()` counts it as an obstacle, and that is wanted (in mission 1 the grandmother is carried in hers).
- `s.soldiers` holds the dead too (`anim` 'death'). A gauge that counts them sees people walk into soldiers.
- `c.nearest()` measures the walking route and can give nobody; `c.nearest(...)!` crashed M1.
- `chance()` in mind.ts, because plain hashes make a whole crowd duck at once. A diagonal step between two free squares can cut a corner: the middle is tested too.
```
node --test --experimental-strip-types --no-warnings tests/stage/shock.test.ts      # 15
npx tsc --noEmit
P=docs/handoff/residents; export OUT_DIR=$(mktemp -d); NODE_OPTIONS="--import=$PWD/$P/probe.mjs" npm run -s lab -- blocked 13; node $P/probe-sum.mjs     # 80 s
```

## 6. Not proven
- Nobody has seen any reaction in a picture: the hand on the neighbour's shoulder (people.ts `grasp`), the hands half up before a soldier, sliding while stepping back, the carriers' hands, panic poses, the scenes in 2, 6 and 9, the child on the arm, the hug and the phone at the shutter.
- Cost: 0.06 to 0.08 ms a picture on average in the cloud, worst 9 ms on a busy machine. Never measured in the game, on Medium, Low or a real XPS. Two players: not tried.
- A soldier can walk through somebody who stands there: the simulation does not know these people.
- M9: the wounded `last` lies below the floor of the van (not ours, reported).
