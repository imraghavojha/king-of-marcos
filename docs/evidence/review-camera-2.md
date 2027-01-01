# Camera: review 2, first half (the ten old findings on the new walking lens)

Camera reviewer 1. Attack and Compare. **Verdict: refused for 06, accepted for what I filmed again in 01, 05 and 12.** The lens itself is right, and better than both before it: nothing turns the view but the hand, and the cuts are gone. But in 06 something solid stands between the lens and him, in the lobby for as long as he stands still, and in two fights he is not to be seen while he is struck. **Do not go back to `?lens=ours`.** Most of what is left is one cause, and it is not in `arm.ts` (fault 1).

My measure for refusing: he cannot be seen while somebody strikes him, or while he stands still, or for half a second and more. Shorter moments are listed, they do not decide.

Build: `3cdfe20c4`, sessions `p…`. Compared with my films of `fa78a010e` (`n…`) and `213364adc` (`o…`), same orders, same places. How to repeat, THE TURN, and where films and logs lie: [review 1](review-camera-1.md). Picture n of a film is the first tick of the order plus 3n. Seen: on film. Measured: log. Inferred: my conclusion. My findings were written down before I opened the maker's page.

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

## 4. Not seen yet

Driving and the dirt bike on this build, lying on the ground, ledges, crowds, two more missions, `run20`; the changed tests and the demand in `through.test.ts` are not judged. All that is the second half.

## 5. Next, for the makers

1. Whoever owns the stage of 06: bodies for the lobby pillars, the lockers and the weights. 05: the houseboats' hulls. Then I film the same places again.
2. The lens: his drawn head up and down when he is bent or struck (fault 2); `wall` 3 (fault 3); one movement in the width (fault 5).
