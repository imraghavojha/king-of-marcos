# Camera, aiming and selection

## The walking lens (`src/client/core/arm.ts`), 31 December

Developer tested. The [second review](../evidence/review-camera-2.md) keeps it and refuses 06.

### After the second review (`160a0fad9`)

**The count was blind.** It took a man who always stands upright, and left out the rule that removes him when the lens touches him. Every "without him" counted before (0.29 % in rooms, 0 s in fights) is worth nothing. The count now draws him with the game's own body and rules (`tools/characters/locomotion/drawn.ts`).

**What was broken.** A blow pushes his drawn body up to 0.4 m off the place where he stands for the game. `tells()` gave the lens his head and limbs measured from the drawn feet, the lens reckoned them from the other place: it made room for a head that was not there. It also knew nothing of how low his head is, and 13 cm between the lens and a hand or the pack took the whole man away.

**Changed.** The body tells the true place. Near him the lens goes down and aside with the drawn head. An arm or the pack dissolves by itself at the lens (`MELTS`); he goes only when the lens is in his head or chest. The width opens once and closes slowly after 0.8 s.

| Repaired count, same places | before | now |
|---|---|---|
| Fight `wall`: he is out of the picture, mean / worst of 12 | 7.0 / 16.3 % | 1.8 / 8.2 % |
| the same, `backed` | 5.2 / 28.9 % | 0.8 / 2.6 % |
| longest without him, `wall` / `backed` | 0.87 / 0.60 s | 0.27 / 0.07 s |
| jumps, `wall` / `backed` | 72 / 58 | 71 / 60 |
| Turning in rooms (03, 05, 09, 11, 14): without him | 8.96 % | 4.84 % |
| jumps there | 120 | 119 |
| walls near the lens there | **5.2 %** | 7.2 %, worse |

"Before" is `ca77453e1`. 12 missions turned in full and parts of 01, 06, 07 (the rest ran into the time limit): 2.66 % without him, longest 3.0 s in 05.

**On film** before this repair (`a3`, `a4`, build `160a0fad9`): fault 3 repaired, three blows and he stays drawn. Fault 5: the width goes out and back once.

**Fault 2, the crossing over his head** (`8e349060d`). *Seen:* weight room, he is pushed while the hand turns, and is out of the picture for up to 0.6 s. *Cause:* the lens chose its place from where he would stand unhurt, and set off for the better shoulder only when the wall was 25 cm behind it. With no depth left it had to climb over his head. At four of five such moments a lens elsewhere would have shown him (`reports/lens6/could.mjs` tries every place). *Changed in `arm.ts`:* the place is reckoned from his head as it is drawn, and little depth before the lens costs a place from 0.95 m on, so it goes past him while there is room. A brake on the way aside is gone.

| Same fights and rooms | before (`a8f8215ce`) | now |
|---|---|---|
| New scene `weights`, 12 fights: without him, mean / worst / longest | 2.97 / 6.6 % / 0.37 s | 1.74 / 5.3 % / 0.37 s |
| `wall` | 1.7 / 8.2 % / 0.27 s | 0.97 / 7.5 % / **0.33 s** |
| `backed` | 0.9 / 2.6 % / 0.07 s | 0.86 / 2.6 % / **0.20 s** |
| jumps `weights` / `wall` / `backed` | 60 / 81 / 64 | 63 / **95** / **81** |
| `gap`, `corridor`, `lockers`: without him | not counted | 0 |
| Turning in 03, 05, 09, 11, 14: without him / jumps | 4.97 % / 142 | 4.26 % / 135 |
| walls near the lens there | 6.85 % | **7.83 %**, worse |

On film (`reports/lens5/king-of-marcos-play/a5`, the reviewer's orders): weight room twice, his head outside for 1 tick of 368 (`a4`: 29 of 184 in one). `wall` 3: none of 334. The plates of the rack, which had no body then, hide him for about 0.3 s in the first weight room film and 0.1 s in the second. The concourse is not repaired: 0.37 s without his head, his face large (fault 5).

What is left in the fights: in fight 7 of `wall` his head is thrown back against a slanting wall, 20 cm before the lens and 60 beside it. No place shows him there or only the very edge does.

**Walls near the lens.** 3,466 pictures compared one by one, `ca77453e1` against now (four places, `turns.ts --trace`): 224 have a near wall that had none. In 81 of them he was out of the picture before: that is the trade. In the other 143 he was in it before too, so **it is not all the trade**: in 14 the lens stands 10 to 16 cm further from him and the picture is 14 to 24 degrees narrower, in 03 it stands within 5 cm of where it stood and the picture is 5 to 19 degrees wider. Why the wall comes in by that is not known. Open.

**Two stands of the aiming survey** (`aims.json`, 16 and 06) had got a body since the scenery has some, and the test stopped there. Moved by 0.2 and 0.4 m to the nearest free spot; all 200 are free now (`reports/lens6/stands.ts`). Somebody else should check that.

**His head on the crosshair, my own fault of the last handover** (`2033120f2`). `aims` had 25 pictures of 105,600 with his head on the cross at `9b4ceb370`. The merged state had 104, because `aims` was not run again then, and the repair above made it 178. *Cause:* after a blow the lens goes down with his head; aiming he lowers it to the gun himself, and the lens went down with that too. And the new price for little depth sent it across the cross to the other shoulder. Both are off while he aims.

| Aiming survey, 200 places, 105,600 pictures | `9b4ceb370` | merged `a8f8215ce` | `8e349060d` | now |
|---|---|---|---|---|
| over the cross (must be 0) | 25 | 104 | 178 | **22**, 20 of them in the cupboard of place 197 |
| inside the circle (limit 105) | 59 | 1,066 | 1,331 | **425**, still over the limit: 382 of them his hand, why is not found |
| to the other shoulder | 262 | 244 | 487 | 249 |

The last column and `a8f8215ce` were counted in 16 parts (`reports/lens6/aim.sh`), with the two moved stands. The twelve-fight numbers above did not change by it, 707 pictures of them aiming. Film `a6`: weight room and `wall` again, his head outside for 2 ticks of 765, the cross clear of him while he aims.

**Tests**, all of `src/client/core` and `tests/core`, `steps`, `aims`, `through`, once in the ordinary line on `2033120f2` (`reports/lens6/core-*.log`, `aims2.log`, `through2.log`). New in `arm.test.ts`: two, each red on `a8f8215ce`. No limit touched. Red:
- `scuffle.test.ts`: fight 7, 7.5 % where 5 are allowed, 0.30 s where 0.1.
- `aims.test.ts`: the table above.
- `through.test.ts`, 7 of 11, the same seven as on `a8f8215ce` with the reviewer's new demand. Too near with room behind him: 9 1.40 → 1.38 s, 12 2.42 → 2.07, `run20` 2.72 → 2.17, `run16` 5.75 → 5.55, arba 1.60 → 1.63. New in `run20`: the lens in him for 0.07 s; his head cut by the edge there 0.57 → 0 s.
- `inside.test.ts` for 12 and arba: red, see below.
- `steps.test.ts`, both: red in the movement list before this repair. They were not run on `a8f8215ce`.

**The big moments and the hand, my own fault of `e20e29613`.** *Seen:* whoever looked away from a scene saw 0 to 2 % of "warning", "fall", "look back" (`tests/lab/moments.test.ts`). *Cause:* once the hand had turned 0.2 rad away, that scene never asked again. *Not the cause:* the pace, all reds are the same with and without the old fixture. *Now:* the hand wins while it moves and for 0.6 s after; whoever aims, or shot within half a second, is left alone; then the view goes back softly, 97 degrees a second at most (up to 195 before `e20e29613`). Six of the eight are green. My own test in `arm.test.ts` demanded the lock and is rewritten to this rule: somebody else should check it. Film 9 `lean` (`reports/lens5/king-of-marcos-play/n1/0004.mp4`, `reports/lens6/nine.sh`): hand 150 degrees away, 0.6 s nothing, back in about 2 s, he sees the floor go; in the second turn nothing pulls against the hand.

**Two stay red and are for the camera reviewer to decide**, "ran past it, but not far" and "whoever looks away, runs back or shoots elsewhere". Their missions have no scene that asks for the view. They pass only with `?lens=ours`, which swings low and up to 130 degrees round by itself to whatever falls (`BlowLens`): the first review refused just that. The first demands the swing (42 % of the tower in sight, half is asked). The second demands that he who runs back misses the tower; with the walking lens he sees it with his own eyes, 54 %. Same question as `strikes.test.ts`.

`witness.test.ts`: the poses `felled` and `rises` (run over, `25d73f724`) were not known to the list. He lies and gets up, he cannot run: in `UNABLE` now (`tools/lab/witness.ts`).

Seen on the way, for physics: in 09 `lean` the game reports "Broken body: soldier 195, his physical body was lost and is made again: 1.7 m away from him".

**Fault 9, the slide in 09 `lean`** (`8c505939e`). *Seen:* 66 degrees of turning as the floor tears, 48 more in one tick as he stands again. *Cause:* "who runs in a house keeps his way in the picture" took a man thrown at 3.1 m/s for a runner; then the slide gave the picture to the old lens and back. *Now:* the walking lens stays through the air and the slide, and no scene turns the view in a stunt. Film `k1/0005` (`reports/lens5/king-of-marcos-play/`): 0 degrees of turning in the air and in the slide, his head outside the picture for 5 ticks as he is pressed against the window wall.

**Every other stunt** (`0b8d7ea8f`). Hanging, held, pulled up, climbing, squeezing, a leap, the ladder in 6, the dragging in 10 and 12 have the walking lens too. Only water that carries him off (7) keeps the old one: it looks down on him from over the waves, and he was never out of the picture. Counted with the real rules, each line and lip that is open, the hand at rest and turning once round (`without him` / `view turned past the hand`):

| | old lens | now |
|---|---|---|
| 7, hangs at the ramp, hand turning | 0 % / 365° | 0 % / 6° |
| 7, pulls himself up, hand turning | 0 % / 289°, a leap of 2.2 m | 1 %, 0.03 s / 3°, 0.56 m |
| 10, hangs and pulls himself up, hand turning | 0 % / 45° and 181° | 0 % / 2° |
| 2, hangs on and pulls himself over the slab, two of the four lines counted | not counted | 0 % / 11° |
| 3, squeezes past the seats | not counted | 0 % / 0° |
| 9, climbs the net, hand turning | 18 %, 1.20 s / 21° | 2.5 %, 0.17 s / 21° (the net swings) |
| 6, the rungs, at rest / turning | 21 %, 1.43 s / 11 %, 0.63 s | 1.3 %, 0.10 s / 3.0 %, 0.23 s |
| 10, dragged along, at rest / turning | 49 % / 27 % | 10 % / 13 %, longest 0.53 s: **open**. In part the count itself, which puts him on lines the game gives him only in scenes |
| 12, on the cloth, at rest / turning | 38 %, 1.97 s / 10 % | 13 %, 0.37 s / 3 %: **open**, the lens is pressed between him and the stairs |

Three causes were behind the first tries. The lens went round where the game has his head, and hanging or coming over an edge that is up to a metre from where it is drawn: now it goes with the drawn head, softly. That place went through the edge with him: now it waits where there is air. The post at his shoulder shortened the whole lens: now only the shoulder moves in. A friend who pulls him up stood above the picture: it opens for him, 72 degrees at most. Film `h2/0007`, 16 `breach`: the hand turns away and back while he is pulled up, the view follows it, both stay in the picture.

*Not seen on film:* the net in 9, the slab in 2, the rungs in 6, the cloth in 12, the bench in 3. *Never started in the count:* 4 (ladder), 11 (grips), 13 (the parapet still stood in it), `borne`.

**To be checked by somebody else, rewritten tests in `camera.test.ts`:** the tipped climb asked for head and hips in the middle 80 percent, which the old lens got by turning away from the hand and putting the cross elsewhere. Now: the cross in its middle, his head in the middle 80 percent, not aiming also his body in the picture. With the slab 0.4 m behind the lens that is close: 0.6 m from his head. The pull in 13 and 16 asked for a lens that waits below the lip; now it goes up with him.

For movement: in 16 the friend's hand closes on air beside his (`h2/0007-strip-2.jpg`).

**Faults 11 and 12, landing and falling.** *11, the drop in 4:* the repair of fault 2 had mended it already. Film `d1/0006`: he never leaves the picture, his head is lowest at 0.87 of the way to the edge (the reviewer saw it outside, 1.19). *12, shot down at the lockers of 6:* for the game he lies at once, his drawn body takes half a second. The lens dropped to lying height before him and looked at his belt. *Now* it goes down with his drawn head (`camera.ts`, `walk`). 33 places at walls in 3, 5, 6, 16, the first 1.5 s: 37 pictures without him before, 2 now. Film `k8/0005`, 16: he sinks to the floor in the picture. New test in `arm.test.ts`, red before (the lens 0.36 m under his head). **Open:** in the open locker itself he is still out for about 0.8 s (`k6/0005`, filmed before the last step of this repair). His body falls 0.6 m back into it, the lens has 0.35 m there. That needs the lockers' bodies (scenery helper). Tried: following his head sideways too, no better and it turned the view more.

**Fault 5, narrow places** (`6b6eb827d` and the commit after it). Three causes, all in `arm.ts` and `camera.ts`:
- *Aiming opened the picture.* The lens goes 18 cm further aside to aim, with 40 cm behind him too, and the picture had to open to have him in it. Now such a place costs more while he aims, it stands closer beside his head, and as he brings the gun up the picture comes nearer at once. Aiming it opens to 92 degrees at most.
- *The view tipped by itself, seen on film only* (`w1/0005`): beginning to aim in the gap of 16, hand still, it went 65 degrees down and 30 aside. The cross held on to the point under it, and that was the wall before his nose. Now it holds on to nothing nearer than 1.5 m and turns 7 degrees at most; on the key for the other shoulder as before.
- *With his back at a wall* his head hangs to within 12 to 20 cm of the lens and was just outside. The picture opens beyond 100 degrees, to 112 at most, and only until his head is just inside.

| Same places, sampled (`reports/lens6/wide.ts`, `face.ts`, `back.ts`) | before | now |
|---|---|---|
| begins to aim, 16: picture wider than at rest, of 48 looks | 9 | 0 |
| the same: the view turned by itself, most | 73° | 7° |
| turns round while aiming, 16: over 80 degrees wide, two samples | 37 / 55 % | 6 / 14 % |
| backs against something, hand still, 16 / 9 / 10 / 5: without him | 2.2 / 8.4 / 2.6 / 2.0 % | 1.1 / 5.0 / 1.3 / 1.2 % |
| turns round at rest, 38 places: without him / large and cut off at the edge | not counted | 0 to 0.4 % / 0 to 0.4 % |
| aiming survey: over the cross / in the circle / to the other shoulder / leaps | 22 / 425 / 249 / 9 | 22 / 431 / **327**, worse / 4 |

Films: `w3/0005` (aiming in the gap), `f16/0004` (the reviewer's turn there: his whole head throughout), `f07/0004` (concourse). **Still open:** in the concourse he backs into the wall and is gone for 7 ticks (the reviewer: 0.37 s), and then his face is large, a quarter of the picture, but whole. The lens has 22 cm there; nothing it can do makes that head smaller. The corner in 9 and this one: see below. Tried without gain: no change of shoulder once his back is at the wall.

**Fault 8, the shelves of 12.** `s13/0004`: in the picture in all 184, never half clear. Nothing was changed for it, earlier repairs did it.

**`inside.test.ts`: 2 is green again, 12 and arba are red, for the reviewer to decide.** It calls 5 % in size within two pictures a leap and allows six; the limits are as they were. What a player sees there (way of the lens per picture from `reports/lens6/step9.sh`, not a film):
- *12* (6 leaps, the largest 22 %): at the corners a wall comes behind the lens and it moves evenly nearer, at most 10 cm a picture; twice, at 32.2 and 33.9 s while he turns at 240 degrees a second, it also goes over to the other shoulder and the picture opens to 77 degrees.
- *Arba* (16 leaps, the largest 16 %; it stands 1.82 m off, 1.9 wanted): through each door and along the narrow corridor it goes from 1.7 to 0.9 m and out again, 4 to 10 cm a picture.

**The step of 27 cm in 9 (28.05 s) is repaired.** The lens comes in early for a wall he turns towards, but reckoned with 137 degrees a second at most. He turned at 240: it came too late and was pushed. Now it reckons with the speed he really turns at (`FLICK` in `arm.ts`); up to 137 degrees a second nothing changes. Largest way in one picture, before and after: 9 30 to 13 cm, 2 11 to 6, arba 13 to 10, 12 10 to 10. Turning at 240 degrees a second on the spot in 41 places (`face2.ts`): he is out of the picture or cut no longer than before. Test: `arm.test.ts`, "he turns round fast beside a wall" (16 cm before, 11 after, limit 13). **Left:** under the sky, 240 degrees a second with a wall 0.9 m beside him still moves it 21 cm in one picture (27 before). From three metres behind him there is not time enough to come in.

**Two tests.** `lens.test.ts` has a stand with the backs of its seats: as firm as they look none covers him, and only drawn they do. `strikes.test.ts` says now that `BlowLens` belongs to the old lens, and a new test there holds that the walking lens never asks it. It goes with the old lens.

**05, the flooded house: 3 s without him** (`706b0fc39`). *Seen* (`h5/0004`): diving, trousers for 2.7 s. *Cause:* under water he counts as crouching and is drawn upright, his head at 1.66 m; the lens looked at his hips. *Now* it stands beside the head one sees, below the surface, and goes through the surface when that head does, once. Eight turns at 637.3, -41, -381.2: without him 15.7 to 1.0 %, longest 2.00 to 0.20 s. Films `h6/0004`, `h6/0005`. Passing the surface it goes 0.6 to 0.7 m in one picture; on the surface itself it cannot stand. Test in `arm.test.ts`, red before.

**The key for the other shoulder, my own fault of `4ae17583f`, seen by nobody.** While he aimed it did nothing: 8 cm aside for one picture, and back. Walking it did nothing with a wall within a metre of the other side, in every corridor. Now it goes wherever the lens has room, 0.6 s aiming and 0.4 s walking, and stays there until it must leave; without room he stays. Film `q16/0004`, over and back while aiming. In the hall of 01 (`q01/0004`) a wall stands at his other shoulder: there it stays. Two tests, red before. **The way over while aiming** rose by 24 cm in one picture: eight of the ten leaps of `aims`. Now up first, and aside as far as that carries it.

**Fault 10, the seats of 4, and the weights of 6, with what now has bodies.** *4 `bowl`* (`s4/0004`, `s4/0005`): in the picture in all 184 and 316. The backs hide him up to the chest for about 0.4 s of the turn, never his head; going down beside the wall at the end his head is at the lower edge for about a second and a half. *6, the weights* (`wt6/0004`): the plates stop the lens; they hide his head for about 0.3 s, until it has come in. **New there:** struck among the machines he is gone for 14 ticks, and over ten seeds (`reports/lens6/turn6.ts`) for 4.8 % of the turn, longest 0.77 s. In 67 of those 85 pictures there is no place behind his drawn head: it hangs 0.5 to 0.7 m off his feet for one to two seconds, *in* the machine or right before it. That is the same as at the lockers, standing. For movement.

**Gone in a corner: 9** (145.3, -7.4, 70.4; 0.73 s) **and the concourse of 6** (0.33 s). Not repaired. In 9 somebody strikes him with 32 to 40 cm behind him, and his head is thrown to where the lens would stand: in 132 of 143 such pictures at three places of 9 no place behind his head is left. In the concourse he runs backwards into the wall and his head swings back as he stops; 26 of 49 at seven places of 6. Three tries, none shortened it (above).

**`tests/lab/person.test.ts`, the close blow:** the lens now stays at his right shoulder at the first place, so the test tried nothing there. New place 0.7 m beside it, the nearest of a search at which the lens does leave the shoulder, chosen before the blow was tried (`reports/lens6/places.ts`). Same demand on the blow, green. Somebody else should check it.

**Tried without gain:** less reckoning with room to come, more air round his head, faster following, slower trust in new room; crossing faster (only more jumps), a place further out than half a metre, staying beside his head until there is room (1.2 s without him), looking ahead along the turn, ignoring the look ahead when near. For the corners below: opening the picture before he is there (his head whole more often, but half again as many pictures wider than 80 degrees), the same only within 0.6 m, and not minding a short swing of his head.

**Next, in this order:** 1. Walls near the lens (7.8 %), after the review. 2. Dragged in 10 and the cloth in 12.

**For the camera reviewer, third look. What is worse, or was not seen:**

- *Changes of shoulder while aiming, 249 to 327* of 105,600 pictures. A place at which the picture would have to open costs more while he aims, so the other shoulder wins more often. How dear the way across the cross is decides both: cheaper, 408 changes; dearer, his head on the cross in 26 to 30 pictures instead of 22. Most at place 19 of `aims.json` (16, 13 times).
- *Leaps while aiming:* ten, now four: 02 at 2367.2, -352.4 and 2368.6, -349.6 (twice), 01 at 3533.7, -366.3. There a wall pushes it while it goes over.
- *`inside.test.ts`, red for 12 and arba:* above. Limits not touched.
- *9, 27 cm in one picture* at 28.05 s of that walk: repaired, above.
- *The two doors, filmed now.* Hall door of 01, your order (`dr1/0004`): in the picture in all 181, face large at the left edge for about 0.3 s. 09 `lean` (`dr9/0004` to `0006`): one picture without him in 753; just before that his head is large and cut off at the left edge.
- *Fights, longest without him, head and shoulders:* `wall` 0.27, 0.33, now 0.13 s (test allows 0.10, red). `backed` 0.07, 0.20, **now 0.27 s: newly red** (`scuffle-backed.test.ts`). Not from this round: with the camera of `18a769475` and of `706b0fc39` it is the same 0.27 s. The lockers have a body since the merge. It is fight 3 alone: his head hangs about 0.7 m behind his feet for half a second, close before the lockers, and is itself out of the picture for 0.53 s. Jumps now `wall` 79, `backed` 69; walls near the lens 7.8 %.
- *Red in the run before this handover* (`84fbd85c5`, logs `reports/lens6/hand-*.log`): `inside` 2, 12, arba; `wheel` "fast, it stands a metre"; the two fights; `aims` (22 on the cross, all at place 197); the two big moments. All others of `src/client/core` (169) and `tests/core` (73) green.
- *Since then, file by file in the quick lane* (logs `reports/lens6/q/`): `inside` 2 and `wheel` are green, 12 and arba red. Green: `arm`, `camera`, `lens`, `near`, `solid`, `vehicles/view`, `drive-orbit`, `reduced-orbit`, `keeps-him`, `low-room`, `handoff-view`, `inside` 9. `aims` as before (22 on the cross, 4 leaps). The whole folders, the fights and the two big moments were not run again.

**Before every handover:** `aims`, and all of `src/client/core` and `tests/core`, once in the ordinary line.

### The first round

It answers the [first review](../evidence/review-camera-1.md), which refused the camera. It is the lens on foot now; the one before it is behind `?lens=ours` until the reviewer has accepted this one. **Sections below about wall fights, `still` and `aims` describe `?lens=ours`.**

**The rule.** 1. Nothing turns the view but the hand. 2. He is in the picture: with no room behind him the lens stays beside his head and sees wider, up to 100 degrees. 3. One place, reached along one arm: in at once, out slowly after a pause, to the other shoulder as a movement. 4. Only firm things move it; people, horses and small things fade while they are between (`near.ts`, `stage/aside.ts`).

**Compared in the same places** (16 missions, 85,680 pictures turning at eight points of the compass; fights: twelve each; aiming: 200 places, 105,600 pictures):

| | new | before (`?lens=ours`) | `213364adc` |
|---|---|---|---|
| Turning: pictures without him (blind count, see above) | 0.29 % | 6.88 % | 7.13 % |
| longest without him (blind count) | 0.50 s | 3.57 s | 3.57 s |
| jumps over 0.2 m a tick (largest) | **202** (2.57 m) | 3,186 (3.35) | 2,464 (3.21) |
| view turned without the hand | **586°** | 72,274° | 74,495° |
| near view covered by walls | 2.99 % | 2.39 % | 5.64 % |
| he at the picture's edge | 2.10 % | 7.93 % | 7.23 % |
| Wall fights (`wall`, `backed`): without him, longest (blind count) | 0.0 %, 0 s | 0.9 and 0.4 %, 0.30 s | 5.0 and 5.1 %, 0.80 s |
| jumps, all five scenes | 231 | 576 | 592 |
| an attacker in sight of those possible, mean / worst fight, `wall` | 96.2 / 90.3 % | 96.8 / 88.3 % | 96.1 / 88.4 % |
| the same, `backed` | 95.3 / 89.3 % | 94.1 / 84.9 % | 91.2 / 72.4 % |
| longest without any attacker, `wall` / `backed` | 2.37 / 1.83 s | 3.30 / 1.87 s | 2.57 / 1.83 s |
| Aiming: over the cross (must be 0) | **25** | 0 | 53 |
| inside the circle (limit 105) | 59 | 32 | 1,715 |
| lens in a wall | 0 | 0 | 30 |
| leaps / to the other shoulder | 36 / 262 | 712 / 1,454 | 227 / 1,080 |

New: commit 9b4ceb370. The other two columns did not change since they were counted; aiming was counted again for all three. 85 of the 202 jumps and all of the 586° are in 09, where the scenes turn the view.

**What was behind the last faults**
- His head: the lens reckoned it always hangs away from it. Into a wall, facing the lens, he was out of the picture. Aiming, he lays it up to 28 cm to the gun, on the side of the lens, and had the cross in his neck. It knows the drawn head now (`leans`, `sways`).
- Door frames: `World.ray` (`src/sim/world.ts`) tests a wall with an opening only where it is entered. A line that comes slantwise through the opening goes on through the frame. The lens looks back along its line as well (`untilFrame` in `camera.ts`). **Shots and eyes use the same ray and still go through frames: for the owner of the simulation.**
- Getting in: the view turned up to 540 degrees to the seat; now the shortest way. Shot down, 160 degrees of hand gave 43 the other way; now one to one. A scene that pulls the view (09 `lean`) gives up once the hand has turned away from it.

**Tests:** `arm.test.ts` (9 of its 12), `drive-orbit.test.ts` (the shortest way in). The newest six were seen to fail on the state before. The three fight tests now also count "not drawn" and the longest stretch without an attacker.
`tools/characters/locomotion/aims.ts` tells the lens where his head is drawn, as the game does; before, it measured a blinder lens. That changes the count for every lens, so somebody else should check it. Tools: `turns.ts <mission> --with ours,arm`, `boarding.ts <mission> <act>`, `scuffle.ts <scene> --spread --with=arm`.

**Weak, or never tried**
- **`aims.test.ts` is red:** he lies over the cross in 25 pictures of 105,600, all at place 197 (01, a cupboard 1.40 m high and under a metre wide, crouched). There is no way past his head there but across the cross. The lens before cut across it, 712 leaps; this one may not cut. Not repaired, no limit touched.
- **`through.test.ts` is red** with both lenses. At the game's pace: new 2 of 11 pass, `ours` 5 of 11. Most of the new one's reds are one demand, never nearer than 1.8 m outside and 1 m inside, which speaks against rule 2 where there is no room; on a slow machine the lens itself agrees to the centimetre (at least half of the time 0.00 m apart). But `run16`, `run20`, `12` and `arba` also fail for "hidden" (up to 1.45 s in `run20`, 1.43 s with `ours`): a car, a man who counts as hiding him although he fades, and short moments in rooms. Who decides the new demand must not be me.
- Pace: `aims` starts its own processes and never ran at the old pace, nothing changes. `through`, old pace to the game's: new, `2` turns green; `ours`, `12` turns green, `2` and the slow `arba` turn red.
- Pressed into walls and corners he stands at the edge of the picture; once his hair was cut by it. At 100 degrees the room bends.
- Whatever leaves his head free does not shorten the arm: a parked car hid the rest of him for 1.45 s in `run20`, a person who crossed for 0.75 s.
- Cost: 0.63 and 0.88 ms at the median for an update in 06 and 04, 0.69 and 1.11 with `ours`, side by side in one run.
- Only bodies fade: an axe or an arm right before the lens covers him for a moment.
- He drops off a ledge: the lens follows with up to 1.7 m in a tick.
- Thrown down in a narrow place (`down.falls`) it is still the old lens, and there the view does not follow the hand. So do the scenes that hold the lens away from him (07, 09, 16).
- `wheel.test.ts`, "fast, it stands a metre or more farther back": green again, see the cars at speed below.
- No source says how The Last of Us or Left 4 Dead treat people between lens and player. That people fade instead of moving the lens rests on our fights only.
- Seen on film: 01 `home`, 04, 06 (yard, gym fight), 05 boarding, 09 `lean`. Not filmed: lying on the ground, and the last two changes (shoulders in the picture, 2 cm more air).

**Faults of others:** Leaves of the office plants in 09 are part of the building's surface without a mark (`tools/city/heroes/jc-kellam/offices.mjs` 76-91), so nothing can fade them: mark them and discard them near the lens, as `world/buildings/material.ts` does for bulbs (building surfaces).

**Next:** the reviewer's second look. Once accepted, take the old walking way out. Then from the driving review: 13 `out`, the bus in a building, only rooms for 2.7 s; 05 `lake`, the enemy boat's cabin through the lens; the bus roof over the road ahead; 15 `field`, the drainpipe scene; 05, the houseboat's hull cut open.

## Before

Silent Low runs in tools/play. Times count from the first order including the opening film. JPEGs removed after viewing. The first flat run warned about missing Arba prop data. The three local binaries were restored for subsequent runs. The wall also exists in the compiled simulation geometry.

* **01 Quiet Hours, home** (800 × 450). At 8.1 s the film looks past his head to a window. At 10.1, 12.1 and 14.1 s the handoff has left a brown wall across roughly 47% of the right side. He is visible left of centre. Moving forward clears it by 16.1 s. A separate ray check with the level loaded at his starting position found the right half hitting a wall 0.36 m ahead of the lens. The other shoulder has an open door in the way too.
* **12 Quiet Floor, quiet** (704 × 396). At 0.1 s twigs cross him on the outdoor stairs. Strafe against the rail, aim, swap shoulders and shoot. At 4.15 s the crossbow counter falls to zero. R + 2 then wheel changes the knife to a shotgun (7/3 at 5.5 s). No weapon name or slot is visible. At 12.25 s B puts the opening label directly on top of dialogue. The second loop lights on Right at 12.8 s.
* **04 New Year, The bowl** (704 × 396). Sprint toward the stands, sidestep across bodies, hold aim and switch shoulders. At 4.9 and 6.1 s he zooms while empty handed, with no reticle. Neither 2 nor the wheel produces a gun. At 12.1–12.7 s a wooden wheel enters from the left while backing up. The player is visible. Lighting makes the fighters hard to read beyond the firelight. This start cannot prove gun accuracy.

* **12 Quiet Floor, door** (704 × 396). At 1.4 s in the upper hall the arrow and boxes are visible. During a right turn the collapse fills the frame at 4.0 s and the player disappears. He is back by 5.3 s. At 9.2 s crouch and aim puts much of him below the frame against the marked wall. At 11.7 s he is back on his feet.

## Comparisons

* [The Last of Us Part I controls](https://blog.playstation.com/2022/08/26/the-last-of-us-part-i-full-list-of-accessibility-features/) separate shoulder choice during aim from backpack swaps. Preserve the player's preferred side across automatic clearance moves. [PC bindings](https://www.destructoid.com/the-last-of-us-part-1-all-controls-list-for-pc/) also distinguish immediate weapon choices from pack management.
* [Left 4 Dead 2 controls](https://strategywiki.org/wiki/Left_4_Dead_2/Controls) use direct slots and a wheel. Its first-person sight needs no lateral camera compensation. Here the same quick inputs need a second line from the shooter to the point under the cross.
* [Kingmakers gameplay](https://store.steampowered.com/app/2109770/Kingmakers/) and [developer reports](https://steamcommunity.com/app/2109770/announcements/) put the shooter, vehicles and dense ranks on one battlefield. Use that to judge sightlines over bodies and around a cab. No timing or unpublished controls inferred from footage.
* [Rockstar's GTA V perspective guide](https://www.rockstargames.com/newswire/article/25o2411812oa29/rockstar-game-tips-playing-with-perspective-in-gtav) documents separate vehicle and on-foot modes. Here, changing into a seat should retain the driver's bearing while the vehicle fills the lower part of the frame. [Uncharted 4 combat](https://primagames.com/eguides/uncharted-4-a-thiefs-end-eguide/basics/combat) describes retaining the chosen shoulder to work either edge of cover. The single Q action and persistent preferred side serve that purpose. These comparisons are from documentation, not independent footage measurements.
* Read the MIT licences and source of [Godot SpringArm3D 4.4](https://github.com/godotengine/godot/blob/4.4-stable/scene/3d/physics/spring_arm_3d.cpp), [camera-controls 2.10.1](https://github.com/yomotsu/camera-controls/blob/v2.10.1/src/CameraControls.ts), and the [Godot TPS demo](https://github.com/godotengine/tps-demo/tree/a82f15448e9b015440d3bbdf5e10801b260c4e9f/player) (code only). They use a swept camera volume, four oriented near-plane rays and a separate muzzle-to-camera-target direction respectively. [three-mesh-bvh 0.9.1](https://github.com/gkjohnson/three-mesh-bvh/blob/v0.9.1/src/core/cast/raycastFirst.template.js) (MIT) can cut off distant branches on a first hit. Keeping a second tree of destructible meshes in sync is unnecessary here.

## Changes and limits

The final orbit now sweeps a short, lens-sized cylinder through the prediction world's Rapier queries. A separate ray catches scenery visible only to the camera. Screen columns above and below centre check for a near doorway masking the sides. Early inward motion, an immediate physical stop and slower release are separate from the requested orbit. It is a sample of sightlines, not a per-pixel guarantee. Grip, submerged and detached views have their own solvers. When down, the last sweep now starts at the drawn torso.

The shot uses the cleaned eye position. The old 1.85 m minimum depth is gone. A separate trace from the simulation firing origin shows a red × at earlier cover. The short switch into aim or across shoulders holds a stationary world point until input, movement or a shot. Simulated recoil, spread, gravity and penetration still apply. This marker describes the first solid along the nominal shot, not the final impact after penetration. Driving uses the existing DriveEye hook with steering follow retained under reduced motion. After integrating f27bc1ca4, the client uses the same seat permissions and eye heights as the host. The horse and cart drivers and passengers can use weapons. Other drivers and anyone still sitting down cannot. Inputs while their hands are busy do not silently queue a gun swap.

The wheel filters small trackpad deltas and the actual equipped weapon is named briefly after a change. Explicitly unarmed campaign starts have the same empty wheel as the host. The pack accepts 1–3 alongside arrows and the pad after six ticks. Mouse drift no longer changes a loop. Nothing is used by selection alone. The pack sits above the subtitle band. No new dependencies, wire fields or per-mission code.

## Developer checks by build

The full-length samples below cover solo play during implementation, with no independent acceptance. 01 and 12 were before final doorway and impact adjustments. 04 and 02 were before final crowd adjustments. 03, 05 and 06 used 3c7caf377 or its immediate working changes, 07 used 1fbce92b3, 08 used e2e7e0efe and 09 used 1b1b50a99. 10 used the downed-view change later committed in 6bf6b083e. 11 and 13–16 included the faster aim change in b0e20e064. Treat older samples as needing revalidation on the integrated build. Subsequent short replays cover only the situations below.

Local review files in `reports/lens726/`, kept out of git:

* **01 home.** Continuous real-time capture with the cutscene team's Tab 1.4 s, S 0.9 s, W+D 1.2 s, then 3 s hands off. Their 552615edc trace shows a 0.994 m move at 17.035 s after the player stopped. `bed.mp4` and `bed.json.gz` reproduce the residual jamb at 13.6 s and a 0.20 m step on our earlier version with their film files. `bed2` checks the denser frame probes and `bed3` the shared shoulder preference across close and normal orbits, integrated on a33c43060. At 13.6 s the desk is visible, the jamb occupies less than one fifth. From 16.7 s to the end of bed3 the largest frame step was 0.023 m, while during W+D the maximum was still 0.189 m. The recorded end of film was 355 ms after hold release. The replay fixture in `tests/core/handoff-view.test.ts` failed on a33c43060 (1.744 m starting distance, 0.134 m maximum late step) and passed after the change.
* **08 battle.** At tick 6 a single soldier at the eye did not trip the crowd threshold. `battle-before.jpg` and `battle-after.jpg`, matching MP4 and JSONL traces, show a head occupying most of the view, then the unobstructed player and the stage. The old lens was 1.21 m from the player's eye line and 0.10 m horizontally from the soldier. Moving in to 0.65 m put the soldier behind it. A hard threshold alone produced a new step as a man walked past. The later code measures approaching bodies before contact. In the 9a34c35a8 repeat, `battle-final.jpg` shows the stage, the player and the exit at tick 6. The `battle-final.mp4` and JSONL cover the next second. The lens was 0.32 m horizontally from the soldier in the opening sample.
* **11 run.** `door.mp4` and `door.jsonl` are a 30 Hz step recording with the boarding changes. W 1.75 s, E .3 s, wait 2 s, W 2 s, W+A .5 s, W 1.5 s, S 3 s. Door walk at tick 59, settling at tick 64, road visible beyond the truck as it goes. Get out overlaps the person while boarding. A seat position correction on a33c43060 moved the lens 2.77 m in one frame of the synthetic pickup test. Pickup, bus and horse are covered by the door-to-seat regression.
* **12 quiet.** `sight.webm` (6bf6b083e) and `repeat.webm` (f27bc1ca4 with this branch's seat work) are real-time recordings at 960 × 540, Low. Matching JSON records mouse events and every animation frame. From right mouse down to 98% of camera zoom took 208 and 194 ms, then 166 and 146 ms after reserving a tick for input. In the repeat, keys 2 and 1 changed the recorded weapon in 47 and 21 ms. The picture shows Knife and Crossbow respectively. Longest recorded picture interval 45 ms over 700 frames. These are client events and frame samples, not hardware-to-display timings.
* **15 ride.** `ride.mp4` and `ride.jsonl` cover 11.5 s, one frame per tick. W 1, E 1, W 4, D 1, E 1, W+Shift 2, RMB .6, Q+RMB .5, RMB+LMB .4. At tick 353 on horse 1 the reticle is present and ammunition went from 9 to 8. The raised hands still appear empty. Sent to animation. The earlier 26 m relocation is with progression.

## Play after changes

Each row describes a single solo session with the real game at Low, 704 × 396. Times are elapsed game seconds in tools/play, not full mission completions. Where an act is named it may have been entered directly. A dash in the failure column means no obvious defect in the sampled frames. No claim of zero clipping between samples. Physical pad, four-player play, every wall and every film were not checked.

| Mission | Place and seconds | What I did | Seen to work | Seen to fail | Not checked |
|---|---|---|---|---|---|
| 01 Quiet Hours | home, 136.8 | Watched phone film, repeated opening turn, crossed bedrooms, circled and backed against washbasin | He stays visible by the basin. On the final opening replay at 12.1 s the desk, window and poster are visible with no near wall. | First correction still showed ~25% near wall, before adding clearance for trim. A door intruded at 56 s. Could not easily find the way back out of the bathroom. | Gun, later car |
| 02 Toll Road | line, 134.3 | Left the pickup, ran back, drove past flares, turned the mouse, backed up, exited, swapped during combat, went down and recovered | Truck and road both in frame at 45.1 s, side view on mouse at 50.1 s, back over the bed at 55.1 s. Weapon change readable at 24.1 s. | The drive prompt covered his back on exit. At 64.1 s only the upper body was in the bottom edge. | Long reverse, tyre model on the integrating branch |
| 03 Dine In | house, 130.5 | Crouched between tables, fired, used wheel and numbers, reloaded, backed into window, fought by crates, ran out to fire barrel | Weapon changes from pistol to pump and rifle, clear reticle in the lot and on return after defeat | At 12.1 s a white body filled much of the middle. At 39.3 s down in the wreckage I could not pick out the player. At 88.5 s the lens was tight against his head. | Van, supper scene |
| 04 New Year | The bowl, 132.7 | Repeated opening sprint, aimed, fought by the barrier, ran into stands and behind the seating | Player visible against approaching levy at 30.7 s and between barriers at 69.7 s. Objective advanced to riders. | A man's hat and polearm hid him near the fence at 60.7 s. Movement/world: reached the unlit underside of the stands at 90.7 s. | No gun in hand, no mounted shots |
| 05 Still Water | lake, 129.3 | Turned downhill through trees, aimed and swapped, went down stairs to the dock, waded, crouched, went down in water | Player visible over rails and beside the boat, gun count changed after firing on shore | At 28.1 s leaves entirely obscured him. At 119.3–124.3 s the waterline filled the view as he went down. After restart the roof still cut off the lower body. | Boat controls |
| 06 Home Court | keys, 132.1 | Ran below stands, swapped sides against barrier, fired and changed weapons, went down, tried the pack, fought by ticket window | Red × at the barrier at 7.1 s and trophy case at 90.1 s. Clear shot and visible impact in the concourse at 130.1 s. | At 0.1 s he starts partially hidden in seats. Stair slab covers his head at 28.1 s while going down. | Pens and roof |
| 07 High Water | tide, 120.1 | Ran beside bridge, crossed water, jumped, changed gun, fired and reloaded on slope | Player and crossing visible at 30.1 s. Shoulder changes and 15→9 pistol count. | Twigs in front at 0.1 s and reeds partly hid him at 10.1–20.1 s. Movement/animation: apparent swimming posture on visible dry slope at 80.1 s. | Actual boat ride |
| 08 Command Performance | wardrobe, 129.3 | Crossed stage entrance, switched guns, turned full circle in crowd, tried pack and backed through exit | Red × at red door, pistol name with shot at 99.3 s, recovery at ticket window | Blocked by helmets at 9.1 s, wall when down at 18.1 s, dark panel at 69.3 s. Animation: arm and blade through wall at 89.3 s. | Later stage and bus |
| 09 Top Down | knocking, 129.3 | Circled roof access, crouch, turned on stairs, fired and swapped beside banquet table, fell beside windows | Pistol and pump feedback, returned to roof on restart, stair rail and player visible at 69.3 s | Soldier and shield hid him on roof at 40.1 s. At 119.3 s downed in the window corner, player barely visible in lower left. | Lift, lower levels |
| 10 Epiphany | shot → houses, 125.3 | Tried to aim and cycle at ladder, fired, ran to stairs and backed under them, tried aiming while down and changed weapons after restart | Red × at ladder, visible pump impact at 50.1 s. Downed turn at 93.1–96.1 s kept body and attackers visible. Rifle in hands by shelves at 125.3 s. | Tree across him on entry, leaves over cross at 20.1 s. Downed reticle sits on his own head. | Rooftop shot at trial |
| 11 Last Mile | run, 120.1 | Looked for pickup on street, selected during run, drove and reversed, turned mouse, exited, aimed and fired | Pump label at 80.1 s, rear view at 100.1 s, front view reversing at 110.1 s. Shotgun and road visible after exit. | At 115.1 s the awning covered the upper strip. Close view against shop wall at 60.1 s put his ear by the cross. | Other vehicles, passenger aim |
| 12 Quiet Floor | door, 127.5 | Repeated collapse turn, crouched shot at tally wall, switched during reload, opened pack and pressed numbers, ran through desk rows into stair passage | Red × at the edge of the wall at 7.9 s, crossbow label at 10.5 s, third loop highlighted at 27.7 s. Clear camera through the corridor and on the landing. | At 4.0 s nearly all of him was off the left edge before impact framing. The replay showed the whole player and the falling slab together. Low in the crouched picture at 9.2 s. | Lower floors, item transfer |
| 13 Bus Loop | queue, 120.1 | Moved around bus, backed along low wall, shot from shelter, swapped, ran into crowd, went down | Red × over sill at 20.1 and 30.1 s. Body and attackers visible when down at 80.1 s. Rifle label at 110.1 s. | Crowd covered cross at 40.1 s. At 50.1 s neck and backpack filled centre while aiming (0.37 m lens). | Did not get a drive prompt on this route |
| 14 Office Hours | gun, 120.1 | Circled barrels, crouched in hallway, fired, tried pack, swapped while running and reloading | Downed player visible between benches at 30.1 s, shotgun 10→6 after engagement, rifle in hands at 120.1 s | Flames obscured player at 10.1 s, his cap under cross in tight corner at 90.1 s. | Cannon itself |
| 15 Open Gym | ride → field, 120.1 | Mounted by court, used W and turns to pool, tried aim, fire and numbers in saddle, rode outside, dismounted and fired | Horse and rider visible inside and out at 35.1–45.1 and 55.1 s. Shotgun use on foot at 70.1 s. | Black frame at 24.1 s coincides with relocation of ~26 m at tick 720, black during move outside at 50.1 s. Mount has no cross and ignores fire. Interactions: horse labelled Drive. | Mounted hits unavailable in driver rules |
| 16 First Day | breach → quad, 120.1 | Entered broken gate, tried climb, switched sides and guns, shot on ridge and moved toward trees | Red × beside rubble at 40.1 s. Multiple shots, rifle name and count by lantern at 110.1 s. | Logs hid player at 30.1 s, leaves at 120.1 s. Animation error by 30.1 s: hips 1.6 m from ground pose. | Last ascent and king |

## Regression evidence and scope

* The old `tests/client/pocket-controls.test.ts` intentionally expected a 51-pixel mouse move to step one loop. It now keeps that exact motion and asserts zero in both aim and loop actions, because moving the mouse while opening the bag could apply Enter or R to the wrong item. Wheel in both directions, numbers 1–3, arrows, stick, D-pad, Enter and unchanged packed buttons remain covered. Old input produced 16384 instead of 0. Both tests passed with the new input.
* A second mounted run after f27bc1ca4 showed Auto Shotgun at 12.1 s, firing from 10 to 8 rounds, then Lever Action at 16.1 s. The status and equipped slot changed on the horse. The gun itself still needs the animation team's work. Prediction previously refused every seated shot, and seeded four slots even for an explicitly bare campaign. The three new seating and prediction checks failed against e2e66a571. The 20 checks including both simulation seat cases, predicted shots, crowd motion, sight and door-to-seat cases passed after correction. The wider camera and sight batch passed 74 checks.
* Code areas: orbit and render-side clearance in `core/camera.ts`, sight geometry in `core/aim.ts`, button routing in `core/input.ts`, host-compatible shot input and prediction in `core/game.ts` and `combat/prediction.ts`, shared initial slots and pack timing in `shared/weapons.ts` and `shared/pockets.ts`. The UI connection passes the camera and seat permission to `ui/pockets.ts`, which draws the warning, brief weapon name and numbered loops.


Developer tests only. The original baseline was 11e744285. At 1fbce92b3, `tests/core/sight.test.ts` ran with a local Node load hook returning the original `camera.ts`, `input.ts` and `aim.ts` directly from that commit. Each of its five tests failed. The door hid 23 of 50 samples, the close shot missed, the aim transition drifted, the wheel or bag changed the wrong selection and there was no barrel obstruction function. The same five passed on the current modules, along with both `tests/core/drive-orbit.test.ts` cases and typecheck. No thresholds changed in existing tests. The shot test traces the nominal line against Rapier-backed World panels before the simulation adds spread. It is not a measured list of live hits.

Implementation references read directly, including the licences linked by each repository: Godot `scene/3d/physics/spring_arm_3d.cpp` (`process_spring`), camera-controls `src/CameraControls.ts` (`_collisionTest`), TPS demo `player/player_input.gd` and `player/player.gd` (reticle ray, shot direction), three-mesh-bvh `src/core/cast/raycastFirst.template.js`. The first three inform the original TS implementation. No assets copied.

The additional `tests/core/reduced-orbit.test.ts` failed against 11e744285 at steering follow, then passed with reduced motion using the chassis heading, manual look and reverse. For the recurring downed occlusion, the new doorway test against 1b1b50a99 had 35/50 columns blocked, then passed after including the drawn torso in the last clearance check. Typecheck passed. This fixture covers a doorway and solid walls. It cannot establish how the ragdoll looks in water or under moving debris.

## Repeating faults and handoff

**Developer tested at dd3332cf0.** Typecheck passed. `indoor-done.log` and `camera-done.log` under `reports/lens726/` record 25 and 75 passing tests, none skipped. This includes the bag test, the camera at rest and in motion, corners, crowds, vehicles and sight. None of the existing indoor bounds changed. The separate final `dd3332cf0.log` recorded zero size jumps above 5%, zero seconds with a wall between eye and player, and zero seconds out of frame in all four walks. These measures do not count the area covered by a passing wall on the side.

| Indoor route | Largest change of size in 1/30 s at 6bf6b083e | At dd3332cf0 | Mean distance at dd3332cf0 |
|---|---|---|---|
| 02 | 26.5% | 3.4% | 1.84 m |
| 09 | 49.3% | 3.4% | 1.64 m |
| 12 | 37.5% | 3.4% | 1.86 m |
| 01 Arba | 38.0% | 3.5% | 1.91 m |

* Running `tools/characters/locomotion/inside.ts` on the same integrated rooms with the camera from 6bf6b083e gave 1, 38, 6 and 23 leaps on 02, 09, 12 and Arba respectively. The only compatibility edit to the old file was the shared name for shin height. With 6edfedbb1 those counts were 1, 33, 6, 22. No other people are passed into the camera on these walks, ruling out the soldier check. Without the entire final clearance check, size changes fell but a wall came between player and lens again. Removing only the column check still left physical stops of up to 45 cm in one frame. Keep both checks.
* The old wall probe closed at 10 m/s after the size calculation. With the flat route, the arm went from 1.53 to 0.78 m in five frames without any change of field. In 9a34c35a8 a physical collision still stops the camera immediately. Passing edges close at a rate tied to current distance. The field and the outward travel now use the player's depth along the view after the sweep, so they account for the turn round his shoulder as well. `routes.json` records the older cameras and the intermediate depth fix, before anticipating doorways. On those four intermediate walks the largest step was 3.5% and no wall hid him.
* Compare `flat-motion-before.mp4` (f6c67d089) with `flat-motion-final.mp4` (9a34c35a8). Both are 301 rendered pictures from `tools/characters/locomotion/film.mjs --real --seconds 5 --size 896x504 --query tier=low --every 1`. At 2.45–2.60 s in the first the bedroom door suddenly disappears and the player's back fills the view. In the repeat the jamb passes to the right as he approaches the kitchen. His size changes gradually. While passing, the edge can still take more than a fifth. The Node walker recorded the step at 2.85 s. The movies are rendered at fixed steps, separate from the real-time handoff captures.
* The intermediate fix exposed a 1.058 m step during W+D at 15.941 s in `bed4.mp4`. Checking only after release missed it. The added moving check in `tests/core/handoff-view.test.ts` reproduced 0.986 m. The orbit now checks both shoulders 0.2 and 0.4 s along the walk and favours an open side early. `bed5.mp4` and `bed5.json.gz` show the same turn, with a maximum step of 0.143 m during W+D and 0.0003 m after 16.7 s. At a run, two jambs and a clear centre line bring the camera through the gap before a turn. With the four swings of `src/client/core/solid.test.ts` the largest relative step went from 2.16 m to 0.149 m, with no sample of the near plane in the wall. At 9a34c35a8 the flat still averaged only 1.895 m. At 7.55 s the two side probes hit obstacles 1.82 m apart along the route. In dd3332cf0 the camera requires a pair of aligned posts before drawing in for a run, and keeps the existing indoor distance under a roof.
* On 05, sampling the vegetation atlas along the whole arm every half metre still left the player behind a branch at 14 s and a shrub at 28 s. That experiment was discarded. Next isolate the drawn instances against the vegetation atlas. The waterline while down and overturned views during falls need separate checks. A crowd can still hide the player halfway along a clear camera arm.
* Control traces for the table are under `reports/lens726/play/` as gzipped JSONL. The files have the prefix `lens726`, then m01–m06, b07–b11, m12, b13–b16. The table records what was visible in those runs. Later mount and handoff results above supersede the initial failures only in the repeated passages.

## The driving review's camera findings, 31 December

Developer tested. The reviewer's orders (`docs/evidence/review-driving-1.md`) were repeated with the same keys and looked at as films (`reports/lens3/films/`, local). A finding counts as repaired only where its film looks right.

| Finding | Cause | Now |
|---|---|---|
| 5, 02 `line`, pickup: the view whips round in reverse | After 0.9 s of reversing the view went to the bonnet by itself | It stays behind the car. The same order: 364 degrees a second at most before, 24 now. Whoever turns the mouse to look back keeps that view until he drives on |
| 4, 05 `lake`, glass boat: roof and hull fill the picture | The lens hung under the awning, in the boat | It hangs 2.9 m from her middle, outside the rail on the driver's side. Water ahead over the left half and more, his head between two posts. He looks across: it changes sides through the open boat |
| 7, 11 `chase`, suburban cut open on getting out | The near plane began behind the corner of the body | It begins before every vehicle within 9 m |
| 13 `out`, the bus roof hides the road just ahead | 3.9 m high, 12.5 m back | 6 m high. It climbs there at 5 m/s at most, also after he has sat down (one picture used to jump 0.42 m) |
| 04 `The bowl`, golf cart roof on getting out | | Not seen again in the repeated order. No change made for it alone |
| 1, 15 `field`, a wall behind the rider: the lens in his face | No room behind him, and a rider has no shoulder | It stands beside his head and turns towards him: rider whole, cross free (film `horse4`). **Open:** on the way there the crown of a small tree hides him for about half a second |

**An enemy boat drives through the lens** in the second boat order. That is the other boat's way, not the camera's.

**A car at speed falls back again.** The bound made for the dirt bike (1539b4715) also held every car: the pickup stood nearer when fast, 6.4 to 5.0 m, always the same size. It now holds only for whoever sits in the open (bike, horse). Pickup, computed: 6.8 m and 56 degrees at 2 m/s, 8.1 m and 68 degrees at 24 m/s, 23 to 15 % of the picture's height; the bike as before. Seen in 02 `line` up to 18.7 m/s (`reports/lens5/king-of-marcos-play/car3/0004.mp4`, `all.jpg`): it falls back evenly from 6.8 to 9.5 m and comes in again while braking, no jump, truck whole. Not seen: faster, and other cars. `wheel.test.ts` is green, untouched.

**The dirt bike at speed (11 `chase`).** One limit in the existing drive orbit bounds distance and field of view together (1539b4715). Rider and bike as a share of the picture's height, with the wide road shot:

| | standing | 5 m/s | 9.5 m/s | 15 m/s | 23 m/s |
|---|---|---|---|---|---|
| before | | | | | 14.6 % |
| now | 36.6 % | 35.0 % | 35.1 % | 35.2 % | 35.3 % |

Computed with the test's own ride. On film (`bike3/0002.mp4`) rider and bike are well in the picture up to 9.5 m/s. **Not seen:** full speed; the rider hit hedges before that.

**A soldier who runs through the lens** while he sits on the bike fills the picture for half a second (`bike2/0003.mp4`, 3 s). On foot the lens steps aside or goes in front of him, in the saddle it does not. Open.

## A fight at arm's length with a wall behind him

`tools/characters/locomotion/scuffle.ts` plays such fights with the real rules, walls and soldiers, and says what the picture shows. `tests/core/scuffle.test.ts` holds the limits.

Each place is fought twelve times, with other seeds, starts up to 0.4 m and 15 degrees away and the men a quarter nearer or further. Mean / **worst** of the twelve, in per cent of the pictures, on the merged state of 31 December. Old is the camera of 3d84cd351, on the same state.

| Place | Camera | Without head or shoulders | Head and shoulders only | Cap only | Somebody before him | Attacker in sight, old count | new count |
|---|---|---|---|---|---|---|---|
| `wall` (06) | old | 1.8 / **5.3** | 6.9 / 16.9 | 18.6 / **53.6** | 6.5 / **19.1** | 69 / 42 | 94 / 78 |
| | now | 0.9 / **3.1** | 3.9 / 9.1 | 2.1 / **6.6** | 4.5 / **11.9** | 71 / 45 | 97 / 88 |
| `backed` (06) | old | 1.3 / **5.6** | 4.6 / 14.7 | 16.9 / **40.9** | 6.0 / **12.1** | 65 / 36 | 88 / 67 |
| | now | 0.6 / **3.0** | 4.0 / 12.1 | 2.8 / **6.0** | 5.1 / **12.1** | 71 / 57 | 94 / 85 |
| `lockers` (06) | old | 5.1 / **32.0** | 1.5 / 13.5 | 15.9 / **37.6** | 2.7 / **7.9** | 75 / 36 | 96 / 53 |
| | now | 2.3 / **3.9** | 0.7 / 2.8 | 5.1 / **13.5** | 3.8 / **11.8** | 82 / 69 | 99 / 95 |
| `gap` (05) | old | 0 / **0** | 0 / 0 | 5.0 / **23.2** | 8.1 / **22.9** | 88 / 68 | 99 / 94 |
| | now | 0.5 / **2.5** | 0 / 0 | 1.8 / **10.3** | 4.1 / **8.5** | 87 / 68 | 98 / 82 |
| `corridor` (12) | old | 0 / **0** | 2.5 / 5.6 | 6.8 / **29.2** | 8.3 / **21.0** | 94 / 84 | 95 / 84 |
| | now | 0.1 / **0.9** | 0.5 / 3.4 | 1.3 / **5.0** | 8.2 / **25.4** | 98 / 95 | 99 / 95 |

`open` (04) takes longer than the quick lane allows and was not measured.

* **Two counts were changed, and both make the test ask for less.** "Without him" was head or chest; it is now head or shoulders, and pictures without his chest have a column of their own. A lens half a metre behind him cannot show his chest. By the old count the worst fight would stand at the sum of the two columns at most: 12 % at `wall`, 15 % at `backed`. "Attacker in sight" was asked of every picture with somebody within 2.2 m. The new count leaves out whoever stands behind him, so between him and the lens, and whoever a lens with nothing in its way would not show either. The limit is 0.75 in every place.
* **Not held in all twelve:** in the corridor somebody covers him in 25 % of the pictures of one fight (21 % before), and the cap alone is at 13.5 % in one fight at the lockers and 10.3 % in one in the gap. The tests ask for twelve fights at `wall` and `backed`, and for one in the corridor.
* The rule: neither before nor past the man behind him is there room. With a soldier within 3 m and a wall within 5 m behind or a roof over him the lens comes closer, over the shoulder, and does not rise. Under the open sky, or with a bystander behind him, it rises as before: without that `run20` was worse.
* When he aimed, the picture narrowed from 56 to 40 degrees and the man beside him fell out of it. Now it narrows only as far as that man stays in it, and opens by 7 degrees beyond the player's own width at most.
* Cause: the lens rose over a man from three metres back and kept that height after it had come in. It rose for the crowd and once more for the man in front of it, and stepped aside where the wall left no room.
* The first repair looked right in numbers and wrong on film (`fight6/0002.mp4`): two seconds of bare wall with his cap below it. `backed` is that fight. After the second repair (`fight7/0002.mp4`) he is in the picture throughout with head and chest, and so is whoever strikes at him most of the time. But when he aimed, the cross sank to the floor and stayed there: his hand took over the whole tilt that had kept him in sight. Over men it now takes 0.12 rad of it at most (0.30 before, 0.15 left in the same fight). Film `fight14/0004.mp4` (merged state): he backs to the wall, three men come, he turns and aims; he is in the picture, the cross is free and at eye height, whoever strikes from the left is in it too. Two faults in it: a man before the lens hides him for about 0.3 s, and at the corner, turning, the picture dips to the floor for about 0.2 s with him in the lower left.
* **05, the lens inside the glass boat while he stands in the water between her and the jetty** (`coats`, 873.17, −39.59, −520.26, left shoulder). Cause: whoever is not aboard was never asked about boats, so her hull did not count. Now she is a closed box for him. Lens inside her 49 → 0 % of the pictures, hidden 72 → 0 % (`hull.test.ts`). Film `gapafter/0002.mp4`: from 1.5 s on he is in the picture throughout and the lens outside. The order puts him down inside the hull; while he comes through her side one or two pictures show planks only. With her at his back the lens comes as near as 0.22 m, and a turn there makes cuts of up to 2.5 m.
* 05 between the houseboats is another place: while he turns and swims, boards of a cabin cross the picture twice and hide him for about half a second. Open.
* Ruled out: a height limit by the distance the lens has just now. It swings with men who mill about (`behind-him.test.ts`).

## Slow frames in 09: what differs

**Repaired.** The step aside after a stop (`aside`) ended only while the stop still held. Where the stop was lifted first it stayed on for 13 s of walking, and as long as it is on the corner is not asked for. Now it ends as soon as he or the view has moved. At 20 a second 11.2 % became 4.6 %; the other rhythms are unchanged. Asking about the moments between slow pictures as well changed nothing and was dropped. What follows is the comparison before the repair.

`through` was run on place 9 with the camera at 60 pictures a second and in the four slow rhythms, and every field of the two cameras was compared at the same moments (31 December, on 2c436d86c with the boat, bus and near plane changes above). Share of pictures more than half a metre apart: 7.0 % at 30 a second, 11.2 % at 20, 4.8 % at 15, 2.3 % in the uneven rhythm. The limit is 8 %, so the 20 a second case fails.

* At 30 and 15 a second the longest parting is at 12.0 to 12.2 s and lasts 1.0 and 1.3 s, 1.0 m at most. Just before it the fast camera has seen a corner ahead (`cornerHold` 0.6) and gives the shoulder over to the left. The slow camera has not (`cornerHold` 0), keeps the right shoulder and swings round him instead. The question about the corner is asked once a picture, and the answer is yes for a moment that falls between two slow pictures.
* The other partings last 0.2 to 0.5 s and stay under 0.45 m, mostly a change of shoulder that begins one slow picture later. In the uneven rhythm there are two longer ones, from 17.4 s (2.8 s, 0.8 m) and from 28.2 s (0.8 s, 0.7 m).
* It is a decision that depends on the moment it is asked, and neither the gait nor a speed.
* The 20 a second case, every parting over the whole walk: three are longer than a second, from 28.2 s (1.8 s, 1.25 m), from 30.7 s (3.1 s, 0.9 m) and from 37.2 s (4.1 s, 2.15 m). The last two are the same thing as at 12 s: the fast camera has seen the corner and gives the shoulder to the left, the slow one never does. At 28.2 s the slow camera is still stepping aside after a stop (`aside`), the fast one is through with it. 30 a second shows the corner at 37.2 s as well (1.6 s, 1.4 m).
* `tests/characters/through.test.ts` on the merged state (31 December), old camera is 3d84cd351 on the same state. Red with both: 9 (leaps 3 before, 2 now), 9 on a slow machine at 30 pictures a second (one jump, the same), 12 (one jump, the same), `run16` and `run20`. Green with both: 2, course, arba, course and arba on a slow machine.

| | Hidden | Too near | Turned aside | Jumps |
|---|---|---|---|---|
| `run16` old | 0.98 s | 6.63 s | 0.00 s | 23 |
| now | 0.97 s | 7.92 s | 0.00 s | 22 |
| `run20` old | 3.28 s | 2.03 s | 0.00 s | 6 |
| now | 3.02 s | 1.00 s | 0.23 s | 7 |

## At rest, and his head before the cross

* `still.test.ts` was red with the camera of 3d84cd351 on the same state, with the same numbers: toproom 8 and library 15 of 400 places, up to 6 cm in one picture, and the four known places. (Arba: 4 of the first 200 places.) Cause: where the lens swings past a door post it tried to come back in every picture, by a step that did not fit its search, and went round between three positions. Now it stays while the way back is shut. In one place in arba it rose over a thing, did not see it from up there, came down and rose again; now it stays up until he moves. 0 of 400 in toproom and library, 0 of 270 in arba (the test itself asks 400 there and allows itself more time).
* `aims.test.ts`: the same 11 pictures with the camera of 3d84cd351, at places 17 and 197, nooks with walls on both sides. Now the lens goes as far past his head as there is room: 0 of 105,600.
