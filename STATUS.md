state: handoff
step: mission 8, `bridge` with the audience: it is chance, the audience goes in as 9cd3ab57. Mission 7 is done and in cloud/next (58c8c4ba).
## Take over
**For the noon trial of 25 December: 9cd3ab57, mission 8, the first two rows of the audience.** New `08-command-performance/house.ts`, one line in `show.ts`, one test. They eat, drink, lean over to each other, one tells the actors how it is done. **It takes the place of abaac3e0**, which no longer goes in without a conflict (test file); same code, only a comment is different. On cloud/next at 6c4e427f, by itself: no conflict, `command.test.ts` 44 of 44, `tsc` clean.
c9eb6696 and f1b5a296 (mission 7) you have. All else of missions 6 and 8 is in cloud/next.
## Mission 8: why `bridge` took so long with the audience
**Chance. Nothing to repair.** Seeds 1 and 8 alone, on ae9fe53a and abaac3e0; my games give the tester's numbers (143 s against 40, 105 against 36).
- **The commit said something wrong:** "only the picture" is not true. They do sit there as `spectate`, but up to four stand 42 cm in front of their chairs and some turn, and where a man stands and looks is real. The comment says so now.
- **First difference, seed 1:** 0:21, `wardrobe`: his line of aim meets a man who stands further forward, the view differs by 0.0003 rad. It stays without effect until 3:27, `battle`: a shotgun goes off 0.8 degrees higher, others are hit, and from then on the shared die is out of step.
- **First difference, seed 8:** 0:39, `wardrobe`: a man of the studio walks into one who stands and is pushed 20 cm aside. (The morale of one spectator differs from 0:13, without effect.)
- **What holds him up:** the post, a crossbow and a pavise. It hears a shot up to 60 m away, may leave ten seconds after the act begins, and then stands in the stage door (152, 288) and no longer at the far end of the causeway (155, 320). He fights the shield in the doorway, goes down once in seed 1, goes back for bandages, comes again. In the quick games he is through before, or shot where the post did not hear it. It is called when he shoots behind the stage, and he does if people from the street are still in the house. In both slow games there were more of them (11 and 6 against 5 and 0), after a restart in `swords` that sends everybody back to his fire.
- **Why it is not the audience:** in `bridge` it does nothing any more, all are on their way out or gone. And the test: the same audience, the shared die thrown once more at 3:27: `bridge` 29 s in seed 1 and 25 s in seed 8. Without the audience and with the same throw: 50 and 36 s.
- **What is not proven:** that it is as rare with them as without. 4 of 8 against 0 of 8 can be chance (about 1 in 13). Without the audience, on older commits, I found one of 28 games alone over 60 s (107 s, seed 4), and with four 108 and 131 s. So one more count, order 1 below, for the evening build and no reason to wait.
- **The lead's rule** (light, a voice or a friend, no marker): nobody stands there without knowing where to go, he is fighting for a door. Nothing added.
## Mission 7: why he stands, place by place
(a) a trap for a person too, repaired. (b) a person sees the way, the lab's player does not: nothing changed. (c) he waits for what never comes, repaired.
| Place | Where he stands, what he waits for | |
|---|---|---|
| `lake` 7:38 (74 s), 9:07 and `horse` 10:07, seed 3, four | In the full boat at (507.2, 122.7), nose against the garden wall, arrow at (490.5, 160) behind it | (a), c9eb6696 |
| `drift` 12:17, seed 2, four | It is all of `horse`, from 9:14: three players 5.0 m from the empty boat at the slip (460.6, 210.5), no arrow and no seat offered | (c), f1b5a296 |
| `dam` 6:24, seed 3, alone (c1bee71e and 0a474031) | In the pool behind the dam (459.4, 43.5), mark at wedge 0 (457.8, 45.6), 8 health. Two bandages lie on the road bridge 3.0 m above him; the lab takes them for reachable at less than 3 m, so with every 5 cm of slope his aim flips between bandage and wedge. On foot out to the west 3 s, onto the crown 2 s, also with 8 health (measured) | (b) |
| `water` 8:28, seed 1, alone, a06459f2 | In the bed at (475.9, 97.7), against the bus he parked there himself, on the way back from the drum; mark at (465.2, 85.7) behind it. I took his legs over in the same game: past the nose of the bus it is a dead end (bank), back around the wagon he is at the mark after 12.3 s with 54 health. "Drive" is offered too. The lab's way goes through the bus | (b) |
| `dam` 4:33 seed 5, `dam` 6:12 seed 7, `drum` 10:54 seed 7, alone, a06459f2 | He does not stand. He fights and flees for two minutes in the bed, with little health, and gets no nearer to the mark | balance, for the lead |
The lead's rule of 25 December (light, a voice or a friend, never a new or bigger marker) held against both repairs: c9eb6696 only sends the arrow that was there round the wall. **f1b5a296 leaves the arrow that was there on for the last 2.6 m to the boat.** It is neither new nor bigger, but it is the arrow that shows the way there. If the lead wants a friend instead: the gardener calls from the slip, which needs one new sentence.
Not looked into: with both repairs, seed 3 with four, one player stays 64 s in `lake` near (475, 162) from 5:44, "work" offered, while the others fetch people by boat. He was not helped. And whether tester-g's quiet in `water` (101 s, seed 8, 4:31 on 0a474031; 67 s, seed 3, 8:16 on a06459f2) is the bus again.
## Tested
- This branch merged with cloud/next at a659dfcd: `water`, `water-lake`, `water-tide`, `water-drift`, `water-life`, `water-shallows`, `still-water` 213 of 213, `tsc` clean.
- Each repair on cloud/next at a659dfcd: 1 alone `water-lake` 21 of 21 and `water-drift` 14 of 14; 2 alone 20 of 20 and 14 of 14; 1 then 2 `water-lake` 22 of 22. All three new tests are red with the old code.
- Not run: `moments 07`, the whole test run. a06459f2 is not in this branch: the repairs have not been played together with it.
- This branch merged with cloud/next at 6c4e427f: `command.test.ts` 44 of 44, `water-lake.test.ts` 22 of 22, `tsc` clean.
## Pictures, please
1. Mission 8, act `play`, second 20, from the stage at (u 0, v 1, 1.7 m up) towards the seats, and the same from 4 m in front of row one: do the two rows read as people who came to laugh? Does anybody stand in his chair?
2. Mission 8, act `battle`, second 12, from the first row towards the stage: castle fronts and velvet, once in full. And from behind the west castle (u -6, v -6): ply, battens, jacks.
3. Mission 8, act `fall`, the front with the window, 2 s before it falls and just after.
4. Mission 8, act `death`, second 4: does the robe fit below the king's face?
5. The time per picture at 2, before and after 3a6ddec5.
6. Mission 6, act `star`: the embrace, 2 s after `father/meets`.
7. Still open: the falling board of mission 6, 0:05 to 0:25, now with `snaps` seen from the lid (stand at (0, 0.3) of the board and leave the mouse alone); act `ready`, `court(-6, 1.7, 3)` towards `court(-16, 2.5, 9)` and `court(-9, 12.6, 5)` towards `court(-19, 4, 9)`, with the time per picture before and after 9e3b250f.
## Needs from others
- **Test lab, `tools/lab/players.ts`, two things that put him at the goal in mission 7 although the way is open:** (1) `find` for bandages and food tests `Math.abs(dy) < 3` anew each tick: keep a chosen thing until it is reached or he gives it up, or take it only if a way leads there. (2) `route` does not know vehicles: a parked one should block it (`withinVehicle(v, x, z, 0.35)`), or he should turn round after some seconds against one. Places in the table above.
- **Owner of `things/theatre.ts`:** the edge of `paperKing` is the colour of his robe, which is the clean cardboard of the film. Line `m.board(paint(robe, 0.34), outline, 0.02, { holes: [hole], back: ... })`: make it `m.board(ply, outline, 0.02, { holes: [hole], back: ... }); m.flat(paint(robe, 0.34), outline, 0.001, [hole]);` and the sawn edge shows. The same for `paperKingJaw`.
- **Owner of the theatre's model** (`theatre-center/model.mjs:579`, `workroom.mjs`, `brush`), the painted houses: they have battens already. Their edge needs a strip of ply (`oak`, 0.115 deep, 0.012 thick) along all four sides, and the 210 dabs of 4 by 19 cm are too small to be seen from the stage: 60 of 12 by 50 cm. When it is built anew, please run `command.test.ts`: it now notices if the numbers in `gaps` no longer mean railings.
- **Army looks:** sitting and standing do not blend (`rig.ts:79`, `compute.ts`, the hips jump 46 cm in one picture). So nobody in the audience can be seen getting up. If `root` went over with the weight of the clip, one could stand up in full view.
- **Locomotion, `follow()` in `src/client/core/camera.ts`:** what matters may lie under somebody's own feet, whenever he stands on the thing that falls. Then the view goes down to -1.15 and the lens up to 3.5 m above him, into whatever hangs there. If the place is less than about 1.5 m away on the flat and below his head, it should not tilt further than about -0.7. In mission 6 it is repaired without that; this is for the next one.
- **Locomotion**, the bars before the lens, and **the owner of the stadium kit**, `docs/handoff/missions-6-8-seats.patch`: as you passed them on.
- **Voices**, two sentences with new words, read on the screen until then: neighbour "Keep them looking. We need the bus.", prompter "I’ve told them about that wiring since August. Stay in the light!".
- Still waiting: sounds for `siege/door`, `siege/stands`, `siege/behind`, `scent/*`, `leaf/*`; voices for the new lines of the way in; the crack at `population.ts:623` (x 615).
## For the testers
0. **First:** `npm run -s lab -- acts 07 --seeds 1,2,3 --crews 1,4` on cloud/next at 58c8c4ba or later. Bar: put at the goal 0 times in `lake`, `horse` and `drift`; no quiet over 60 s there. `dam` seed 3 alone (6:24) stays until the lab is changed. Then `npm run -s lab -- moments 07`, seeds 1 to 3: the same as before.
1. For the evening: `npm run -s lab -- acts 08 --seeds 9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24 --crews 1`, once on cloud/next before 9cd3ab57 and once with it. Bar: with it `bridge` over 60 s in at most 5 of 16 games; downs and length the same.
2. `npm run -s lab -- moments 08` on d27786e1, `death` and `fall`, one player, seeds 1 to 3. Bar: every step seen by 6 of 7 in two of three seeds.
3. `npm run -s lab -- moments 06 --draw --seeds 3` on the newest commit of this branch. Bar: `snaps` under 5 % in the way in two of three seeds (I had 0.2 / 0 / 0 %), the other steps as in the table of lens-check, seen as before.
## Open
For the lead, all change the balance or bring something new, so nothing is done:
1. Two cues instead of three in `storm` and `wood`, as the critic wants (out: "Down on your knees", "Now you creep")? It would also shorten the quiet 16 s tester-c found there. The house is won with cues, and the house decides how hard the Herald's company fights (`fight.ts:264`).
2. One of four with nothing to do in `storm` and `wood`: idea 10 of encounter-groups, the thunder sheet and the lamp?
3. `swords` half as long, real swords after three coughs, `fall` without `mast` and `trees`?
4. Mission 7 with a06459f2, alone: in `dam` and `drum` he is chased through the bed for two minutes and more (three of the four helps). Is that wanted? Nothing changed.
