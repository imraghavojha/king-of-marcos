# Camera: review 2 (the new walking lens)

Camera reviewer 1. Attack and Compare. **Verdict: refused for 06 and for the leaning house of 09; accepted for what I filmed in 01, 04, 05, 11, 12, 16 and the rest of 09.** Sections 1 to 3 are the first half, 4 to 10 the second. The lens itself is right, and better than both before it: nothing turns the view but the hand, and the cuts are gone. But in 06 something solid stands between the lens and him, in the lobby for as long as he stands still, and in two fights he is not to be seen while he is struck. **Do not go back to `?lens=ours`.** Most of what is left is one cause, and it is not in `arm.ts` (fault 1).

My measure for refusing: he cannot be seen while somebody strikes him, or while he stands still, or for half a second and more. Shorter moments are listed, they do not decide.

Build: `3cdfe20c4`, sessions `p…` and, second half, `q…`. Compared with my films of `fa78a010e` (`n…`) and `213364adc` (`o…`), same orders, same places. How to repeat, THE TURN, and where films and logs lie: [review 1](review-camera-1.md). Picture n of a film is the first tick of the order plus 3n. Seen: on film. Measured: log. Inferred: my conclusion. My findings were written down before I opened the maker's page.

| Mission | Verdict | What I saw |
|---|---|---|
| 06 | **refused** | Lobby, weight room, `wall` 3 and lockers: he is covered or not drawn for 0.5 to 1.6 s. `backed` 0, `wall` 8 and aiming with men behind him are good |
| 12 | accepted | Both turns without a cut, he is there throughout. Between the shelves he is gone once, for 0.2 s |
| 01 | accepted | Bedroom: 0.2 s without him instead of 1.5 s, then a cap at the lower edge for about a second. Pickup with riders: never lost |
| 05 | accepted | The hull is whole, the swing on boarding is gone. Between the houseboats the hull hides him for 0.3 s |

## 1. The ten old findings

| | Then | Now |
|---|---|---|
| 1 | 06 `backed` 0: not drawn while he aims and is struck | **Gone.** In the picture throughout, lens never nearer than 0.40 m. `p06/0003` |
| 2 | 01 bedroom: 1.5 s without him, standing still | **Smaller.** Not drawn tick 666–669, then hair at the lower edge until about 690; the picture is 86 to 100 degrees wide for 2.7 s. `p01/0005` [Picture](camera-2/01-bedroom.jpg) |
| 3 | Turning beside things: he vanishes, two to five cuts | **Cuts gone everywhere.** 12: gone. Concourse: smaller, 0.1 s, but see fault 5. Weights, yaw 45: smaller, 0.1 s. **Weights, yaw 135: not better,** fault 2 |
| 4 | 05 houseboats: hull cut open, he vanishes | Hull **gone** as a fault. He vanishes: **smaller**, fault 6. Body inside the hull: **as before**, contact, not the lens |
| 5 | 01 pickup: a horse's head before him while he is struck | **Smaller.** Riders fade; he is covered in one picture only. Fault 7 |
| 6 | 05 boarding: the view swings 138 degrees and back | **Gone.** The direction stays. One cut of 3.2 m is left as he sits down (`p05v/0003` tick 168); the old lens had one there too. [Picture](camera-2/05-boarding.jpg) |
| 7 | The view stands still, then jumps 53 to 74 degrees | **Gone** in 12 and 06, the view follows the hand evenly. In the 06 lobby **exchanged** for fault 1 |
| 8 | The lens pumps (`wall` 8); floor in the picture (`wall` 3) | `wall` 8: **gone**, one step of 0.9 m left at tick 1389. [Picture](camera-2/06-wall8-holds.jpg) `wall` 3: **exchanged** for fault 3 |
| 9 | 06 lockers: his cap at the lower edge for 1.6 s | **Exchanged** for fault 4 |
| 10 | `q` beside a shelf: his head sweeps through the picture | **Gone.** But boards stand before him as he aims there, fault 1 |

## 2. The faults, most serious first

**1. Something solid stands between the lens and him, and the lens does not know it. 06, lobby: a brick pillar for as long as he stands there.** Seen and measured. `p06y/0005`: `set --at 627.9,-36.11,79.2,45`, `wait 0.5; s 1.6; wait 0.6; wait 3 turn 360 0; wait 2`. From tick 687 to the end at 737 he stands still and is not to be seen; from about 693 bricks fill two thirds of the picture. It does not correct itself. In the turn before, at tick 672, the same pillar fills the whole picture for a moment. `n06/0011` showed him whole at the same place. [Picture](camera-2/06-lobby-pillar.jpg)
I asked the simulation, `reports/camera-1/tool/between.ts`: from the lens to his head, chest and hip nothing is in the way. So the pillar is drawn where it has no body (inferred). The same answer, and something solid on film, at three more places:
- 06, the weight plate of fault 2, ticks 471 and 477;
- 06, the boards of the lockers, `p06/0006` tick 699 and 708, and as he **aims** there, `p06/0011` from tick 2073 to the end at 2092: two boards, he a strip between them, struck at 2084. Orders: review 1, finding 10. [Picture](camera-2/06-aim-planks.jpg)
- 05, the hull of fault 6.

The maker's page knows this of the weight plates only. **Every count built on the same bodies is blind to it:** mine says "hidden 0.0 %" for the lobby, where he cannot be seen at all. The old lens had the same gaps, but it mostly stood elsewhere; this one stands close to walls, so it meets them. Should be: bodies as large as what is drawn (lobby pillars, lockers, weights, hulls), or the lens asks what is drawn. Until then no number about "hidden" is a proof; only film is.

**2. 06 weight room: under three men he cannot be seen for 1.4 s.** Seen, twice, identical to the tick. `p06/0004` and `p06y/0004`: first the order of finding 1 in review 1, then `set --at 607.2,-36.11,123,135`, THE TURN. Blows at 465 and 504. [Picture](camera-2/06-weights-covered.jpg)
- Tick 465–488: the plate covers him (fault 1).
- Tick 489–506, to the end of the order: nothing covers him. The blow has bent him, his drawn head is at 1.16 to 1.35 m instead of 1.6, and the lens, 0.4 to 0.8 m from him, looks level over him. His head lies below the lower edge (measured, -1.07 to -2.09 where -1 is the edge). The log's "gone" is 0 and the standing head would be in the frame. This half belongs to the lens: near him it has to look at the head as it is drawn, up and down too, and keep it in the picture.

**3. 06 `wall` 3: not drawn for 0.6 s while he is struck.** Seen. `p06/0010`, order in review 1, finding 8. Tick 1813–1822 and 1827–1831 he is taken out of the picture, in between he is a ghost; the blow comes at 1814, three men stand before the lens. Just before, his cap is a third of the picture. The maker's page says 0.0 % and 0 s for these fights; in the game it is not so. [Picture](camera-2/06-wall3-gone.jpg)

**4. 06 lockers: back to the locker, gone for 0.5 s, standing still.** Seen. `p06/0006`, `set --at 614.2,-36.06,141.7,0`, THE TURN. Boards run through the picture from tick 714, only his cap is left at 738–748, nothing of him at 749–764. 100 degrees wide for 2.2 s. [Picture](camera-2/06-lockers.jpg)

**5. Close to a wall his face fills the edge, and the width of the picture jerks.** Seen and measured. Concourse, `p06/0007` tick 921–954, more than a second: his face, cut off, a quarter to a third of the picture, and one looks at him, not where he looks. [Picture](camera-2/06-concourse-face.jpg) The width goes from 56 to 100 degrees and back in three or four ticks, by up to 28 in a single one: `p06y/0004` tick 486 up 22, 489 down 16; `p12/0003` tick 171–178 down 13, up 20, down 15, up 10; `p06y/0005` tick 568 down 26. That is what the cuts were exchanged for. It is the smaller evil, but it should be one movement out and one back.

**6. 05 between the houseboats: the hull hides him for 0.3 s.** Seen. `p05/0003` (`coats`, order in review 1, finding 4), tick 186–192, nobody strikes. [Picture](camera-2/05-hull-hides.jpg) Passed on, contact: climbing down he stands in the hull, at tick 147 only cap, shoulder and pistol look out of it. [Picture](camera-2/05-climb-in-hull.jpg)

**7. 01 pickup: riders close to the lens flicker.** Seen. `p01c/0003`, tick 270–285: faded, gone, faded, whole again for two pictures. In one of them (tick 282) a mail coat covers him, in the next a horse's forehead fills the right half. He was not hit this time. [Picture](camera-2/01-horses.jpg)

**8. 12 shelves: gone for 0.2 s** as he steps back to the shelf, `p12/0005` tick 483–487, then a ghost of his face. [Picture](camera-2/12-shelves-gone.jpg)

## 3. What holds

- No turning of the view without the hand in any of these films, no cut in any of the turns. Jumps over 0.3 m: as he climbs down to the water (1.3 m, 05), `wall` 8 (0.9 m), boarding (3.2 m).
- 06, aiming with men behind him (`p06/0012`): cross at eye height, he and the men in the picture, lens 1.9 m and more away, both shots within 0.01 m. Beside the lockers 0.01 to 0.07 m; one shot past an edge 0.19 m at 40 m.
- People who fade at the wall (`wall` 8, `q` beside the shelf): one still understands who strikes.
- 05 houseboats, fighting in the water and climbing aboard (`p05/0005`): good.
- 12, both turns. [Picture](camera-2/12-holds.jpg)

## 4. Second half: driving, lying, a stand, two more missions, and the tests

Same build, `3cdfe20c4`, sessions `q…`. **Verdict: refused for the leaning house of 09 (fault 9): as he slides the view turns by itself. 06 stays refused, now also lying down at the lockers. Accepted: driving and getting in and out, 11, 16, the rest of 09, and 04 with fault 10.** The walking lens stays; nothing I saw speaks for going back to the old one.

| Mission | Verdict | What I saw |
|---|---|---|
| 01, driving the pickup | accepted | In, away, reversing, turning, a collision, out: one line, nothing turns by itself. Two steps, 1.2 m on getting in and 1.2 m on getting out |
| 01, places of `run20` | accepted | A parked car hides him up to the chest, head and shoulders stay. He is understood at once |
| 04, the bowl | accepted, fault 10 | Crowd and the jump off the stand are good. Between the rows the seats hide all but his cap, again and again |
| 09, `lean` | **refused** | Nobody touches the mouse, and the view swings 85 degrees and back, 48 of them in one tick |
| 09, `ward` and `roof` | accepted | Turns, doorways, the roof's edge, the stone that hits: he and the thing are in the picture. [Picture](camera-2/09-stone.jpg) |
| 11, dirt bike | accepted | On, away and thrown off without a spin. Then 0.5 s behind a hedge |
| 06, lying on the ground | **refused at the lockers** | Weight room good. At the lockers he is not to be seen for 0.6 s as he goes down |
| 16, breach | accepted | The fall of the crates is in the picture. [Picture](camera-2/16-breach.jpg) In the gap between two walls his face is large and cut: fault 5 |

## 5. Faults, going on from fault 8

**9. 09 `lean`: he slides with the floor and the view turns by itself, then jumps.** Seen and measured. `start … --mission 09-top-down --act lean --query 'lens=arm'`, `space 1.6; wait 0.6`, `set --god`, `wait 11`, `wait 8`, `wait 6`; no key and no mouse. `q09karm/0004`: from tick 500 to 525 the view goes from -117 to -31 degrees, away from the tear to the window; 542 to 546 another 57 degrees, 48 of them in tick 546 alone; then back to -115 within two seconds. [Picture](camera-2/09-slide-turn.jpg) `q09karm/0005`, tick 764 to 808: 121 degrees the other way, and in it a desk fills the picture and he is not drawn for 0.3 s (775–783). [Picture](camera-2/09-slide-gone.jpg) Whoever had turned the view with the mouse before is spared (`q09l/0004`: steady). It is the great moment of the mission.
It is not `arm.ts`: while he slides he is in a stunt (`skid`), and `walks()` in `camera.ts` gives him the old lens then (log and code; that this alone is the cause is inferred). `lens=ours` does it too, 30 and 16 degrees in two ticks (`q09kours/0004`, tick 536, 537). Should be: the same rule as on his feet, nothing but the hand turns the view.

**10. 04, the rows of the stand: the backs of the seats cover all but his cap, and it flickers.** Seen. `q04s/0004`: `set --god --at 1240.496,-33.37,-214.134,98` (act "The bowl"), THE TURN, then `w 1.5; d 1.5; wait 2 turn -180 0; w 2; a 1; rmb 1.5 turn 40 0; wait 1`. As he walks down the rows, tick 444 to 486, a man strikes him at 444 and the red backs rise and fall before the lens from a fifth to more than half of the picture, several times in a second and a half; at tick 459 and 471 only his cap is left, one picture later he is there to the hip. Turning on the spot it is the same once, `q04s/0003` tick 195–210. Measured: the lens hangs 1.72 m over his feet and 1.8 m behind him all the time, it does not see the seats coming: asked at ten ticks (`between.ts`), the simulation knows nothing between it and him. So this is fault 1 again, and the seats stand in the list below. The old rule kept it a metre over the row behind; that was the price of "the lens does not lift itself". No half second at a stretch, so I do not refuse for it. [Picture](camera-2/04-seats.jpg)

**11. 04, he drops from the front wall: 0.3 s without him.** Seen. Same order, tick 516–524: he lands 1.3 m lower and bends, the lens hangs back over the seats, his drawn head is below the lower edge (measured, -1.0 to -1.19). This is the lower half of fault 2 once more, without a fight. [Picture](camera-2/04-drop.jpg)

**12. 06, shot down at the lockers: 0.4 s nothing of him, 0.2 s only his boots.** Seen. `set --at 614.2,-36.06,141.7,0`, `s 0.6; wait 0.5`, knocked out (`do: 'down'` of the lab, `set --down` in my tool), `wait 2; wait 3 turn 360 0; wait 1.5`, `q06d/0004`. The lens stands in the locker at the height where he was. Tick 129 to 140 he is not drawn at all, until 148 one sees his boots, then his head comes back. After that he may look round and is there. [Picture](camera-2/06-lying-lockers.jpg) In the weight room, `set --at 607.2,-36.11,123,135`, `q06e/0004`, he is there from the first picture to the last. In the open, 01, too; a horse's head covers a part of him. [Picture](camera-2/01-lying.jpg)

**To fault 5, more places, one worse.** 16, the gap between the wall and the house, `set --at -324.6,-7.45,38.6,0`, THE TURN, then `w+shift 2; rmb 1.5 turn 60 0; …`, `q16b/0007`: for 2 s his face, the back of it cut off, is a quarter of the picture, 100 degrees wide. **And while he aims there (tick 1341–1352) it stays 100 degrees wide** and his head hides the left third: aiming does not come nearer, it is wider than walking. [Picture](camera-2/16-narrow.jpg) The width jumps by 17 and 26 in one tick (1357, 1367). Smaller: 09 `lean`, `q09l/0003` tick 130–155, beside the door. [Picture](camera-2/09-door-face.jpg)

**13. 11, thrown off the dirt bike he lies behind the hedge: 0.5 s only green.** Seen. `q11b/0003`, `chase --beside dirtBike`, `w 0.15; e; wait 2; w 6`, tick 249–264. [Picture](camera-2/11-hedge.jpg) Small.

### Drawn without a body, one list

| Mission | Place | Thing |
|---|---|---|
| 06 | 630.9, 82.6 | brick pillar of the lobby |
| 06 | 609, 119 | weight plates |
| 06 | 614–617, 142 | boards of the lockers |
| 05 | 854, -526 | hull of the houseboat |
| 04 | 1239–1243, -218 | backs of the seats (fault 10) |
| 11 | -147, 694.7 | hedge (not asked, inferred) |

## 6. `run20` and the demand in `through.test.ts`

**The parked car (`run20`, 79.8 s, "hidden" 1.45 s; 25.9 s, 0.77 s) is no fault for the eye.** I put him at both places and filmed them, `q01r/0003`: `set --god --at 3589.357,-32.094,-340.529,50`, `wait 1; wait 1.5 turn 40 0; wait 1`, and `q01r/0004`: `set --at 3587.5,-32.07,-336,0`, `w 2; wait 0.5`. The car covers hips and chest, head and shoulders stand free in the left third. [Picture](camera-2/01-sedan.jpg) The count wants two of five points and the head is one. I leave "hidden" as it is, as asked; but whoever repairs the lens for this number repairs nothing.

**The demand "never nearer than 1.8 m outside and 1 m inside" was wrong, and I have written a new one into the test.** With his back to a wall no lens keeps it without turning the view or cutting, and that is exactly what review 1 refused. In the films distance alone never was the fault. Three things were, and these are asked now (`asked` in `tools/characters/locomotion/through.ts`):

1. Where there is room behind him, it is used: nearer than 1.5 m outside, or 1 m under a roof, between two walls and while he aims, though half a metre more is free, for 1.2 s at most.
2. Never in him (nearer than 0.36 m) for more than 0.15 s: there the game does not draw him.
3. At his head (nearer than 1 m) he is not cut by the edge of the picture for more than 0.5 s.

"hidden" and everything else in the test stands as it was.

| | new lens | old lens |
|---|---|---|
| in him, longest | run16 0.15 s, else 0 | **run16 0.83 s** |
| cut by the edge, longest | **run20 1.00 s**, run16 0.18 s, else 0 | 0 |
| near for nothing, longest | run16 1.05 s, run20 0.90 s, else up to 0.77 s | 0.63 s |

So the demand fails for the old lens where it stood in him, and for the new one at one place: `run20` at 57.5 s, the hall door at 3584.35, -371.3. I stood him there and turned once round, `q01s/0003`: `set --god --at 3584.35,-31.939,-371.32,180`, `wait 1.5; wait 3 turn 360 0; wait 1.5`. Tick 198 to 208 half his face stands at the left edge, 100 degrees wide: 0.4 s with my even turn, a second where the player's hand rested (his second is measured, not filmed). It is fault 5. It also finds, in my films of the first half, what I had called faults by eye before it existed: 06 `wall` 3, the lockers, the bedroom of 01.

State of the test: `2`, `course` and the slow machine on `course` pass. Red for "hidden": 9 (0.07 s), 12 (0.45 s), arba (0.15 s), run16 (0.73 s), run20 (3.82 s), and the slow machine on 9 and arba. Red for the new demand: run20 only. I have changed no number of "hidden" to make anything pass.

What the new demand does not see: his drawn head leans to the lens, it asks where the standing head is (concourse, fault 5); and things without a body.

## 7. The tests the maker changed himself

I ran the 18 tests that now run on the old lens only with the new one: all 18 fail. So each was a promise that is really gone.

| Test | Judgement |
|---|---|
| `lens.test.ts`, rows of the stand, 1 m to 0.12 m | **A fault hidden,** fault 10. The stand of the test is a smooth slope without seats; the real one has backs. The test needs the backs; then it should be red (inferred) |
| `lens.test.ts`, under a roof 0.8 m to 0.12 m | Right. In 09 and 06 no lamp came before the lens |
| `handoff-view.test.ts`, step 0.15 to 0.20 m, start 1.4 to 1.9 m | Right. `p01/0003`: no jump to be seen, and one sees the room better |
| `aims.ts` told where his head is drawn | Right, the game does the same. `aims` stays red at 25 for the cupboard |
| `camera.test.ts`, `solid.test.ts`, `sight.test.ts` | Harmless |
| `drive-orbit.test.ts`, the shortest way in | Right, new; pickup and boat on film |
| Old lens only: a wall at his back keeps the distance; aims beside a wall; crush look over 45 degrees | Right to retire. These are the turning of the view and the cuts that were refused |
| Old lens only: a rider before the lens; a man behind him; over a crowd (2); one person in the orbit; a horse at his back (2) | Right to retire, people fade now. Crowd in 04 and men in 06: one understands the fight. They flicker, fault 7 |
| Old lens only: the picture begins before somebody; 0.9 m in the open; a wall left out (3) | Right to retire: nothing is cut open any more |
| Old lens only: a thin bar across his back | Right to retire, smaller than what I saw at rails in 04 |
| Old lens only: a scene lifts the view, his head in the lower third | Right to retire for the height of his head (mid-picture now). That the scene still draws the view I saw in 16: 39 degrees in two and a half seconds, softly, only while the hand rests |
| Old lens only: a horse or a car through the lens is known half a second before | **A fault hidden, small:** fault 7, riders beside the lens go and come within a few pictures. One that comes from behind at a gallop I could not bring about, see section 8 |
| Old lens only: a mission's own lens through a big blow; the same tower after a checkpoint (2) | Right to retire, as far as I saw. I filmed the crates in 16, the stone on the roof and the falling half in 09; the last with both lenses, and the old one shows nothing more. **But** `walk()` never asks `BlowLens` any more, and `strikes.test.ts` stays green for it. Either it goes, or that test says so |

## 8. Not seen, and what did not work

- A rider at a gallop from behind through the lens: two places in 01, two orders each, and no rider came near (`q01r/0006`, `0007`, `q01u`). My way of placing them, not the game.
- A fight that ends with him shot down in a narrow place: nobody attacked in two tries in 06 (`q06l`, `q06m`), so I knocked him out through the lab. Somebody who finishes him off on the ground is not seen.
- 03, 13, 02, 07, 08, 10, 14, 15: not filmed on this build. 04 only the west stand.
- More than one player.

## 9. Where the maker says more than is seen

- "Without him, longest: 0.0 %, 0 s" in the wall fights: on film he is not drawn in `wall` 3 (fault 3), and the count does not know what has no body.
- "Nothing turns the view but the hand", rule 1: true on his feet, not while he slides (fault 9). The page names the falls (`down.falls`) and the scenes as still on the old lens, the slide it does not name. That he is thrown down with the old lens is said there, so fault 12 is a known gap; its picture is new.

## 10. Next, for the makers

1. The lens: fault 9 first (the same rule while he slides), then his drawn head up and down when he is bent, struck, landing or falling (faults 2, 11, 12), `wall` 3 (fault 3), one movement in the width and aiming that comes nearer also where it is narrow (fault 5), and for the seats of 04 (fault 10) bodies first.
2. Whoever owns the stages: the list of things without a body in section 5. Then I film the same places again.
3. `lens.test.ts`: seats with backs. `strikes.test.ts`: see section 7.
