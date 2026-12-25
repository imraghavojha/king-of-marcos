state: handoff
step: the last order is done: the test of the broken stair in 14 is a share of sixteen games now

## Take over, new
f10e0db7 **`tests/lab/players.test.ts`, "the stair breaks above him": sixteen seeds instead of one.** One file, tried: goes onto cloud/next 848d9849a by itself.
   Red if he misses the goal in more than 4 of 16, or falls in all 16. From Locomotion's 224 games (15 missed, 143 with a fall) chance alone does that in 0.4 % of the runs; with the figures of the worse lens (10 and 73 of 112) in 1.2 %.
   **What it cannot do:** at a true share of just 75 % it is red in 37 % of the runs only, at 60 % in 83 %, at 50 % in 96 %. To catch 75 % in nine of ten runs takes 45 games, nearly three minutes.
   Now: seeds 1 to 16 miss once (11), with a fall in 7. The file takes 62 s here, and it is red if his time is cut to 60 s (tried).
Items A to F below are in cloud/next 848d9849a. Orders 1, 2 and 5 are with the testers; 3 and 4 wait for the Test lab.

## Answers
- **13, alone seed 6, 6:12 to 6:36 at the torn edge:** cause A again. The bus stood behind the brick house already, so the mark lay on it and not on the stair. With A he goes straight down, and the game ends at 8:28 with nobody helped. Four seed 1, 3:55 at (-580, 14, -82): nobody stands there with A.
- **14 `store`: 3 of 3 is right for a person.** In a replay of your three games the stranger stands under the window 70, 72 and 69 s after the act begins. He is "lost" because he never shoots at a thing, and he walks back along the lamps. The goal says "Shoot the window", and the student says it too. No lamp changed. For the count: lost within 12 m of that window is found.
- **14 `gun`: the lab was right and I was wrong.** My tool begins the act inside the hall. A person shoots from the street, and there the lamps went out with the window. Repaired by light, E below.
- **The lead's rule (light, a voice, a friend, no marker):** A to F add no marker and make none bigger.

## Take over
**Merge the branch.** It holds cloud/next 58c8c4ba, and in `content/`, `src/` and `tests/` nothing of mine differs from it but these six commits (tried again on 28c721a3: no conflict). Nothing in the engine is touched.
Picked one by one onto cloud/next, B goes in without a conflict; A, C and D conflict in NOTES.md, `west.test.ts` or both (never in the code), because the hurt man went in meanwhile. A to F do not need each other to work; F goes on top of C and D. To leave one out after the merge: `git revert`; for C and B without a conflict, for A and D in those two text places only.

A. 3e054b66 **13: nobody takes the bus away before it leaves.** `bridge.ts`, NOTES, `west.test.ts`.
   Where: alone seeds 6 and 8, four seed 1; `out` 8:41, 9:09, 8:46. **A trap for a person too.** When everybody is fetched (`queue`) the mark is the bus. He got in, drove off and left it behind the brick house at (-578, 14, -86). In `out` the mark, 50 m ahead on the way, then led straight through that house, and the bus went to and fro against its wall.
   Now the driver keeps his seat in `queue` too, as he did in `tower`, with a line that exists.
B. 42ba0d36 **14 `in`: whoever hops off the load a second before the door goes through it all the same.** `crane.ts`, `office.test.ts`. No repair of a standstill, the second point of the order.
   "Runs back", seed 2, hopped off 1.2 s before the door; the rescue took 0.8 s and gave up 0.5 s before the door. In sight for seeds 1 to 3 now: `in` 63 / 51 / 70 % (seed 2 before: 26 % in the count, 0 % in my replay), `quiet` 63 / 82 / 100 %.
C. 9369b121 **13 `out`: the empty bus never drives away from whoever runs after it.** `crowd.ts`, NOTES, `west.test.ts`.
   Where: alone seeds 1 and 3; `out` 9:18, 10:10. **A trap for a person too.** Held up at the loop for more than 25 s, he ran after the bus with the mark on it, 26 to 40 m behind, for two minutes.
   Now it rolls only if somebody is ahead of it and nobody within 60 m behind. **An old test was changed**: its walker was beside and partly behind the bus; he walks 28 m ahead of it on the way now.
D. 06ad220c **13 `out`: whoever is still on the garage after 50 s has its stair to himself.** `crowd.ts`, NOTES, `west.test.ts`.
   Where: four seed 3; `out` 9:24. **A trap for a person too.** 15 to 19 men, riders among them, stood on the flights at (-608, 19, -4), and nobody got past for two minutes. Now they run after 50 s, and the chase goes on when the last of the crew is down.

E. fe70be68 **14 `gun`: whoever has shot the window from the street sees a light that leads him in.** `places.ts`, `src/client/stage/missions/14.ts`, `life-14.test.ts`.
   Two poles outside and one in the doorway; the two outside go dark when the last of the crew is in, or they drew him out again (tried). The rest of the way is as bright as before.
   Proof (`zz-gunstart.ts`: he shoots the window himself, then the stranger's senses): nine starts from four spots in the street, 7 of 9 at the hoist before, 9 of 9 now, in 71 to 177 s.
F. 2d622797 **13 `out`: whoever is left on the garage without a bus sees light down its stair.** `src/client/stage/missions/13.ts`, `places.ts`, `crowd.ts` (one line moved), NOTES, `life-13.test.ts`.
   Found while looking at the torn edge: when a friend has driven off, the mark goes with the bus, and the stair was dark. Now lamps over the roof and nine oil lamps in the corners of the stair, dark behind the last of the crew; the lamps between the cars are dimmer meanwhile.
   Proof (`zz-left.ts`, a stranger on the torn roof, bus gone, seeds 1 to 3): before, two went over the wall (19 m/s), now all three take the stair and are below 19 m after 25 to 40 s. **Not perfect:** on the lowest storey he still strays between the cars, and one was not on the road after 180 s. With the bus there all three are at its wheel, on foot.

**Proof, whole games of 13**, `person`:
- Before (65fd6b6b): helped in all six of them. With the repairs on top: alone seeds 1, 3, 6, 8 and four seeds 1, 3 all finish (473 to 556 s) and nobody is put at the goal. Four of these alone and four seed 1 had an earlier form of C ("anybody behind").
- On the merged branch, final form: alone seed 3 (477 s) and seed 6 (508 s) finish, nobody helped, no downs.
- With E and F on top: alone seed 6 (508 s) and four seed 1 (478 s) finish, nobody helped, no downs.
- The new tests of A to E fail on the code before them; F's was not tried on it, its lamps did not exist.
Not played again: alone seed 2 `out` 11:27 and four seed 1 `counted` 14:15, both counted on the older c1bee71e.

**14, the other places: only the lab's player does not see it, or it is a fight. Nothing changed in the mission**, see "Needs from others", 3 and 4, and "For the lead".

## Tested
On the merged branch: all pass: west 26, home-13 5, office 11, life-13 30, turn-13 25, c-signals 16, life-14 38, stair-14, voice-14, office-bench and screen-14 33. Types clean.
**way-14: 15 pass, 1 fails** ("along before the muzzle"), as before my first change of last night. 15 is unchanged, its tests were not run again. Not run: the acts suite, the net tests.

## For the testers
All on the last commit of this branch.
1. **13, `npm run lab -- acts`**, alone 8 seeds, four 4 seeds. Bars: nobody put at the goal in `out` or `counted`; longest quiet in `out` 15 s; all finish.
2. **14, `npm run lab -- moments`**, 3 seeds. Bar: `in` seen by 7 of 7 in every seed. I know that "runs back" still misses `street` in seed 3 (50 %).
3. 14, `npm run lab -- acts`, alone 3 seeds, **only after the Test lab has done 3 and 4 below**. Bar: nobody put at the goal in `store`, and in `gun` and `last` only if he has no ammunition.
4. Strangers, 14, `npm run -s lab -- 14 --who stranger --seeds 3 --budget 1500`: `gun` alone in 3 of 3. `store` counts as found if he comes within 12 m of (-713, 12, 156).
5. 15, whole games with the disobedient players, alone, 5 seeds. Bar: `ride` and `duel` played in 5 of 5, all finish. Tell me the minutes of whoever goes up the hill first.
The count of the hurt man is in: `across` alone, 8 seeds, no downs with him, 2 without. Thank you.

## Pictures, please
0. 13 `tower`, film from the first look over the wall to the fall, alone and played like a person who runs forwards: does he see his neighbours, is the hurt man understood, what hides him in `tips`?
1. 13 `rain`, second 5, from (-466, 6, 52) to (-487, 8, 35): can one see the lamps on the steps?
2. 13 `rain`, from (-553, 11.2, 0) to (-568, 11, -1): the lamp in the west doors. Too bright?
3. 13 `tower`, second 10, from (-594, 15, -49) to (-603, 17, -10): the dark bus and queue, the lit garage. Too dark for the queue?
4. 14 `store`, second 5, from (-651, -3.5, 221) to (-636, -3.5, 208): do the poles stand free in the passage?
5. 15 `officers`, second 15, from (-1312, 21.3, 160) to (-1303, 21.7, 191): the first fire and its men. Does the fire stand on the grass?

6. 14 `gun`, second 3, from (-701, 8.8, 155.5) to (-713, 10, 151): the poles in the street and in the door while the store burns. Too much light?
7. 13 `out`, second 3, from (-611.7, 24.9, -44.7) to (-612.8, 26, -9), and on the stair from (-609.5, 21.3, -7) to (-605.5, 19.6, -2.4): do the lamps stand on the floor, and is the stair the bright thing?

## Needs from others
0a. **Locomotion, camera in 13 `tips`** (from signal `bridge/tips` until step `falls`, 5 to 20 s). He can only run one way, along the bridge to the garage, so a lens behind him has the tower behind it. Measured on 9da802c6: the tower itself is in 73 to 75 % of the pictures of `tips` for a person who runs and lets the mouse go, 35 to 64 % for one with a hand on the mouse. What is left is the time he runs with it behind him. **Still wanted, no longer urgent.**
   Wanted: the lens stands on the deck at about (-609.5, 27.2, -40.0), left of the bridge's end, and looks at `aboard(0, 14, -3)`: he runs towards it, three quarters from the front, the tower goes over behind him. "Forward" has to stay the direction he was running in, or he turns round and runs back into the tower; that is why I did not simply move the step's box. Nothing within 1.5 m of that place.
   The same for `taut`: he stands between the posts, the lens (3.3 m behind) outside the rear ones. Something within 1.5 m is in the picture 3 to 17 % of `taut` and 0 to 7 % of `tips` (bar 5 %), nearly always the tower's own wood.
0b. **Gladiator**: the chain with the eye (`siege/index.ts`, `gear`) and the two chains of the bridge (`recipe.ts`, line 144) pass within 1.5 m of the lens in `taut` and `tips`. Hide a chain while the lens is that near, or let it end higher.
0c. **Test lab**: done, your check in `lab moments` does it. One thing it cannot tell: whether the tower itself is in the picture or only the box of the step; `zz-lens.ts` counts that.
1. **Test lab, `tools/lab/stranger.ts`**: (a) he counts a lamp as reached when he is within 2.6 m seen from above, on whatever storey. In a stairwell he "reaches" lamps he stands under and turns back. With a check of the height (0.6 m, tried here, not committed) he got 12 m up in 14 `site` in 2 of 3 seeds. (b) His first look comes at tick 15, but he chooses at tick 1 with an empty list, so he always starts with up to 14 s in any direction.
2. **Level engine**: a way for a mission to say that a vehicle cannot be boarded. In 13 `tower` the screen offers "Drive" at the bus, and the driver throws everybody out.
3. **Test lab, `tools/lab/person.ts`: he never shoots at a thing.** 14 `store` 5:42 and its follow-on `gun` 6:42 (seed 1; on this branch seed 2 too). The goal is "Shoot the window", the mark (-713.2, 11.7, 155.6). He stands under it at (-711, 9.1, 158) and aims only at soldiers. A pane was in sight and could be hit in 83 of 198 s, 69 of 117, 55 of 57, with four 119 of 130.
   Wanted: if the goal is a thing to shoot (14 `store`, the drums), he aims at the mark and fires. He also empties his gun while he waits there, which spoils the next act.
4. **Test lab, `person.ts`: a gun that was thrown away counts as loaded.** 14 `gun` 7:50 and `last` 16:02 (seed 2). Who goes down loses the gun, `kit.clips[slot]` is -1 then (`src/sim/combat.ts:55`), and `clips + spare > 0` still says "armed". He asks for that slot for ever and backs away with an empty pistol, 40 m from the hoist.
   Tried here, not committed: `armed` also needs `kit.clips[k] >= 0`, and the list of guns counts such a slot as 0. Seed 2 then plays to the end without that help.
   The same for the stranger (`stranger.ts`): at the window of 14 `store` he has nothing to do and walks away.

## For the lead
Balance, so I changed nothing:
- 14 `gun` 8:03, seed 3: he comes out of `store` with 8 rounds and stands at (-716.5, 10, 122.5) with none, a shield wall on the steps before him. The ammunition of the act lies only behind it. Shall one box lie at the beginning, about (-717, 10.2, 140)?
- 14 `gun` 10:05, seed 3 with four: a lost fight at (-691, 11, 105), up to 64 men awake within 40 m, all four down.

## Open
- 13 `out`, a crew: the mark runs ahead of the bus as soon as one sits in it. The others run after the mark or are left behind (four, seeds 1 and 3). They finish, but it is not good. In four seed 1 on the last commit one drives off alone and three run after him, about 150 m behind.
- 13 `out`: who drives the bus behind the brick house himself still has the mark behind its wall. The way out is the way he came.
- Strangers, counted by tester-o: 13 `tower` and `out` 0 of 3, 14 `site` 0 of 3. They wait for "Needs from others", 1.
- 13: the horn of the bus is a sound only; the lab's stranger cannot hear it, a person can.
- 15 `ready`: the stranger tool does not find the horn, 5 m up on the climbing wall (1 of 3 found, by noise). Same limit of the tool as above, so I changed nothing. `stable` 3 of 3.
- 15 `officers`: the test player sometimes walks to the far end of the gallery and stands there 15 to 30 s. Not looked at.
- Lamps in 13 `tower` and the poles in 14 and the moved fire in 15 have not been seen by anybody yet.
