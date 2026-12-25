# Residents (the townspeople) — handover, 24 December, 18:15

For a cloud session with only the repository. Start from commit 11d95e46 (branch cloud/next, tonight's version) or whatever has replaced it.

## 1. Who and what
You build the civilians of King of Marcos: bodies, faces, movements, what they decide and do in the scenes. T3 thread on the Mac: "Residents".
**Yours:** src/client/stage/{people,meet,panic,shock}.ts, folk/, things/cases.ts, the civilian part of common.ts and company.ts, tools/characters/people, assets/built/characters/people, tests/stage/{people,people-in-mission,panic,meet,shock}.test.ts, your sections in the READMEs.
**Others' files with lines of yours:** stage/score.ts (`nerve` in Note and Frame), stage/index.ts (Shock), stage/missions/02, 06, 08, 09 (your blocks), `queue` in 04. The rest of missions/ belongs to the missions' authors.
**Agreed:** Test lab runs shock.ts in tools/lab/witness.ts and owns the lab. Keep `sprinter` and `elder` in roles.ts and panic.ts as it is until Mission 1's film of the run is through; they send the folder.
**Beside this file, docs/handoff/residents/:** next.patch, probe.mjs and probe-sum.mjs (the gauge), counts-11d95e46.txt, gauge.txt. Nothing of mine is left uncommitted except this folder and this file.

## 2. Finished
- **Reactions within 12 m (shock.ts, sha1 1f81d43d): in 11d95e46.** The coordinator has my "finished"; it goes into `build` after the freeze. People who show nothing, 3 seeds: M1 5 %, M2 0, M3 2, M4 0 of 4, M5 1 of 5 (allowed), M6 0, M7 0, M8 5, M9 1, M10 0, M12 0, M13 0, M14 0, M16 0; nobody near enough in M11, M15. Before: 60 to 95 % in most. "Head and eyes only" is counted apart: 49 in M1.
- Tests on it: the coordinator had 51 of 51 there (shock, people, witness, bystanders), types clean. tests/stage: 132 pass, 1 fail, a time limit in panic.test (40.8 ms, limit 40) on a loaded machine; six repeats on a quiet one 9 to 17 ms.
- Panic (eight ways of running, falls, being pulled up), faces (brows, lashes, the child's own sheet): in the same commit.

## 3. Half done, in this order
1. **next.patch: pulling a neighbour down, a chair that falls, leaving by a free way.** Changes shock.ts, people.ts, folk/mind.ts, shock.test.ts. Applies cleanly to 11d95e46. 14 of 14 tests, types clean. The lead: "the new patch (pull, chair, leaving) waits for tomorrow."
   Very next step: `git apply docs/handoff/residents/next.patch`, run section 5's test and tsc, commit on your branch, order the count of all missions from the testers.
   Measured with the gauge (gauge.txt): M13: 7 pulled down, 6 left and all 6 came back, 4798 steps of theirs checked, 0 in a wall, 0 through a person, 0 jumps; 5 steps within 0.6 m of a soldier (deck3, second 261: a soldier came by after the way was chosen; decide whether they should stop or turn back). M6: none of the three happened (they are locked in, 11 looked for a way). People who show nothing with the patch: M3 2 %, M6 0, M8 5, M13 0 to 1, M16 0. M1 not counted (its own crash, since repaired by its author).
   **No chair fell in M6 or M13.** It has only happened in the test. It needs a loose `chair` note within 0.45 m of somebody in pose 'sit' and 0.75 m of room behind it. Candidates by the code, not tried: M9, M10, M14. If it never happens, find out which condition stops it.
   Why they leave seldom: only from pose kind 'stands', not `person:` (the simulation knows where they are), not whoever waves or calls, 60 % of the rest, and only if a corner hides them within about 15 m.
2. **Notes on the film of 13** (section 6). Then repair.
3. **Panic for 7, 9 and 13:** offered to their authors, no scene yet. Wait for places and ways, check them with tests/stage/panic-walls.ts.
4. **The two who find each other in 6** (`father/meets`, `ring/asks`, in front of the doors) are in no film yet. Find the second in which it happens and order a film of that spot.
5. **The parcel through water:** tools/characters/people/clips.py line 131, -0.227, is repaired in the source, not in the published motion. That needs Blender, so it has to be built and published on the Mac: order it, then give the coordinator the new sha.
**Must not be done:** put next.patch into tonight's build; change assets/built/characters/people tonight; loosen a test.

## 4. Orders that still hold
- "within 0.3 to 0.9 s, different for each person (by their number, no chance): head and shoulders go there, then one of these: duck, hand to the mouth, a step back, stand up and knock the chair, pull a neighbour down, freeze. A few seconds later they are not back to normal: they keep looking there, crouch, or leave if a way is free." "Nearer is stronger, the third time is weaker. Whoever is bound, sleeping or ill reacts with the head and the eyes only." "Where a scene needs them still … its author can say so for this scene, not for ever." "Bar: below 15 % who show nothing, three seeds."
- Leaving: "nobody walks through a fight or a wall".
- Film: "Do they start one after another, does anybody slide, clip or snap, do hands reach the face? Next to real footage of people at an explosion or to The Last of Us opening. Repair."
- "Counting is done by Sonnet testers in the cloud from now on." Films are made on the Mac; you get notes on them. End every report with what is not proven.
- The owner: "perfection in what is already planned without adding more major contents".
- Faces "invented with the sliders, NEVER from a photo or a real person". No real brands (one letter differs). No personal details in tracked files.
- Scenes: two or three people near the way, one clear thing each, nobody looks at the player before the player is close. M6: "Do not add people in the pens". M9 `lean` and src/client/lean are not yours.

## 5. Learnt
- The lab sees only the notes (pose, yaw, place). What mind.ts does by itself (a glance, a flinch) does not count there.
- The lab plays from a copy of the project: a hook has to take its classes from the folder of process.argv[1] (probe.mjs does).
- `free()` counted their own chair as an obstacle, so in 11d95e46 nobody gets up from a loose chair. next.patch repairs it.
- `c.nearest()` measures the walking route and can give nobody; `c.nearest(...)!` crashed M1.
- `chance()` in mind.ts, because plain hashes make a whole crowd duck at once. A diagonal step between two free squares can cut a corner: the middle is tested too.
```
node --test --experimental-strip-types --no-warnings tests/stage/shock.test.ts      # 14 with the patch, 10 without
npx tsc --noEmit
npm run -s lab -- blocked 13                                                        # people who show nothing
P=docs/handoff/residents; export OUT_DIR=$(mktemp -d); NODE_OPTIONS="--import=$PWD/$P/probe.mjs" npm run -s lab -- blocked 13; node $P/probe-sum.mjs
```

## 6. Running or waiting
Nothing runs. The film of 13 was stopped by the lead's order before anything was filmed. After tonight's build the lead orders it on the Mac, from the project's root:
`npm run lab -- film 13 --act queue --seconds 45`     (result: reports/films/13-bus-loop/<date>/, the log's last line names it)
Then the same way; there is no usable film of either yet: `film 02 --act ines --seconds 60`, `film 09 --act drive --seconds 25`.

New light since 24 December, 18:54 (from The look, for the build after tonight's): weaker fire light and colder sky light in M1's yard, a dark pool under people's shoes, grey dust. Judge skin and clothes only in pictures taken after it.

## 7. Not proven
- Nobody has seen any reaction in a picture, old or new. Above all: does the hand reach the neighbour's shoulder (people.ts `grasp`), does the chair lie right, does anybody slide while stepping back.
- Cost: 0.04 ms a picture on average in the cloud, worst 8 ms on a shared machine (not separated from its load). Never measured in the game, on Medium, Low or a real XPS. Two players: not tried.
- The gauge ran in M6 and M13 only. The falling chair makes no sound.
- Not seen in a picture: panic poses, the scenes in 2, 6 and 9, the child on the arm, the hug and the phone at the shutter.
- M9: the wounded `last` lies below the floor of the van (not ours, reported).

**From the lead, 18:20, decides the open point about soldiers:** somebody who is leaving and would come within 2 m of a soldier stops, shows their hands, and goes on once he has passed. Never through him, never back into the crowd.
