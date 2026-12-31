# Camera, aiming, weapon choice: review 1, first stage (06, 12, 01, 05)

Camera reviewer 1. Attack and Compare. **Verdict: refused.** The cross and the weapon keys are sound. The camera is not: on the new build the player himself is not in the picture for up to a second and a half, often while somebody strikes him, and the picture cuts twice within a fifth of a second.

Builds: **new** `fa78a010e`, **old** `213364adc` (known bad; one word changed in my copy so that I can place him: `lab` is on the page). Same orders on both. Films are in this worktree, not in git: `reports/camera-1/king-of-marcos-play/<session>/<order>.mp4`, every tick in `log.jsonl` beside them. `n…` is new, `o…` is old. A film has ten pictures a second: picture n is the first tick of the order plus 3n. Seen: on film. Measured: log or simulation. Inferred: my conclusion. My first findings were written before I read the makers' two pages.

**To repeat.** `T=reports/camera-1/tool` (my copy of the player's tool: places him and logs every tick). `PLAY_HOME=/tmp/cam1 node $T/play.mjs start n06 --mission 06-home-court --act yard`, `do n06 "space 1.6; wait 0.6"`, then `set n06 --at …`, then `do n06 "…" --film`. Acts: 12 `quiet`, 01 `home` and `drive --beside pickup`, 05 `coats` and `lake --beside glassBoat`. **THE TURN** below is `wait 0.5; s 1.6; wait 0.6; wait 3 turn 360 0; wait 0.4`: back against whatever is there, then once round.

## 1. What breaks it, most serious first

**1. He is not in the picture while he aims at a wall and is being struck.** New, seen. 06, `n06/0006`: `set --god --world --at 619.87,-36.11,144,245.23 --men sergeant@-2.4,-1.4/levy@-2.2,0.2/levy@-1,-2.6`, then `wait 1.5; s 1; wait 0.6; d 0.8; wait 0.5 turn 90 0; a 0.8; wait 0.4 turn -180 0; wait 0.8; rmb 1; wait 0.8`. Tick 819–824: a sliver of him at the edge while he aims. Tick 852–872, to the end of the order: he is not drawn at all, lens 0.41–0.48 m from him, two men striking at nobody. This is the makers' own fight `backed` 0, and their count is content with it (question 1). It should be: he stays, over the shoulder; if the lens has no room, it goes beside or above him. [Picture](camera-1/06-backed-not-drawn.jpg)

**2. 01, his bedroom: back against the wall he is gone for a second and a half, standing still.** Both builds, seen and measured. `home`, `set --at 3517.84,-25.36,-294.47,90`, THE TURN, `n01b/0004` tick 299–348 (old `o01b/0004` 308–342): the lens hangs 0.2 m from his head, above it, and shows an empty room. Nobody turns the view, nobody fights; the lens stays there for 1.1 s, until the mouse moves again. The first room of the first mission. Again from tick 439 as the turn ends. The film `n01/0004` shows the same in small in the living room: he dissolves at tick 531, half his face at 585. [Picture](camera-1/01-bedroom-gone.jpg), [living room](camera-1/01-house-ghost.jpg)

**3. Turning on the spot beside things he vanishes and the picture cuts two to five times.** New, seen and measured, in every mission of this stage. The lens creeps in, he dissolves, the lens cuts to another place, he comes back.
- 06 weight room, `set --at 607.2,-36.11,123,135`, THE TURN, `n06/0003`: a weight plate covers him, tick 213–240, while two men strike. Then the lens jumps 1.3 m on each of the ticks 243, 244, 245 and 1.8 m at 249; the picture widens from 57 to 86 degrees in one tick; he is gone about 243–252. Health 100 to 64. [Picture](camera-1/06-weights-gone.jpg)
- The same place, yaw 45, `n06/0004`: tick 347–362, first a ghost of his face across the picture, then nothing for about 0.5 s; jumps of 1.2, 1.8 and 2.3 m. [Picture](camera-1/06-weights-ghost.jpg)
- 06 concourse, `set --at 570,-36.11,90.3,270`, `n06/0010`: gone at tick 1741–1752, a blow for 17 lands at 1743, the view turns 33 degrees in one tick at 1749.
- 12 shelves, `set --at -404,8.6,14,225`, `n12/0005` tick 535–549: fades out and in within 0.4 s, lens 0.33 m; next order, `n12/0006` 807–814: gone, two cuts. [Picture](camera-1/12-shelves-fades.jpg)
- 05 between the houseboats, see 4.

Old cuts there too (`o06/0004` tick 319: 2.6 m, 354: 2.5 m), but he stays in the picture. So one fault was exchanged for another. It should be: one slow way round him, and he fades only if the lens touches him.

**4. 05, in the water between the houseboats: the hull is cut open, his head is in the hull, and he vanishes.** New, seen. `coats`, `set --god --at 856,-39.96,-525,225`, THE TURN, `n05/0003`; then `set --at 856,-39.96,-525,135`, THE TURN, `n05/0004`.
- `0004` tick 432–443, to the end of the order: the right half of the picture is the inside of the houseboat, open, with floor and roof hanging in the air. Tick 405 the same from the other side. Old: the same place, longer (`o05/0004` tick 405–430: only the inside of the boat, not him). [Picture](camera-1/05-coats-hull-open.jpg)
- `0003` tick 159 and 247–260: a body without a head stands in the water. His head is inside the white hull (inferred from where the log puts it). That is a matter of contact, not of the lens; I pass it on. [Picture](camera-1/05-coats-head-in-hull.jpg)
- `0003` tick 179–198: the lens cuts 2.1 m, stands 0.22 m from him, and he is gone for about 0.6 s while the view turns 65 degrees.

`hull.test.ts` and the makers' film cover the glass boat only. They list boards in this place as open; the open hull and the missing man they do not.

**5. 01, at the pickup: a horse's head stands before him while he is struck for 40.** New, seen. `drive --beside pickup`, `space 1.6; wait 0.6`, then `e; wait 0.4; e; wait 2.5; w 5; w+d 1.5; w 2`, `n01c/0003` (the second `e` breaks off the boarding, so he stands at the door). Riders come past. The lens climbs over the first one, comes down again, and the next horse's head and neck fill the left half of the picture, him behind them, from tick 285 to 302. The lance hits at 299. It should be: the lens stays up or goes to the other side while the second horse is there. [Picture](camera-1/01-horse-covers.jpg)

**6. Boarding the glass boat swings the view right round and back, and loses him.** New, seen and measured. 05 `lake --beside glassBoat`, `space 1.6; wait 0.6`, then `e; wait 1.5; w 5; w+d 2`, `n05v/0003`, no hand on the mouse. From about tick 80 to 107 the view turns by itself 138 degrees away from the bow, at up to 160 degrees a second, and until tick 135 115 degrees back. Tick 90–99: the lens is 0.07–0.22 m from his head and he is not in the picture; tick 100 it jumps back 1.8 m; tick 106 it jumps 4.3 m and he is outside the frame until 116. Old: one cut, no spin, but then he cannot be seen at the helm. It should be: the shortest way to the view he will drive with. [Picture](camera-1/05-boat-boarding-spin.jpg)

**7. The hand turns evenly, the picture stands still and then jumps.** Both builds, seen and measured. 06 lobby, `set --at 627.9,-36.11,79.2,45`, THE TURN, `n06/0011` tick 1900–1912: the hand turns 4 degrees a tick; the picture slows to 0.2 a tick, then 53.5 degrees and 3.2 m in one tick (old 44 degrees). 12, `n12/0003` tick 171: 74 degrees and 2.5 m (old 66). Whoever aims by turning loses the target there. [Picture](camera-1/06-lobby-jump.jpg)

**8. The lens pumps in a fight.** New, seen and measured. 06, `set --god --world --at 620.177,-36.11,144.112,231.39 --men levy@-2.92,-1.7/sergeant@-2.67,0.24/levy@-1.21,-3.16`, `wait 2.5; s 1; wait 1; d 0.8; wait 0.6 turn 90 0; wait 0.8; a 0.8; wait 0.4 turn -180 0; wait 1.2; rmb 1; wait 1`, `n06/0009` (their `wall` 8). Tick 1388–1559: nine times it creeps from 1.9 to about 1.0 m and snaps back in one tick, every 0.5 to 0.8 s. Old: three steps in the same time. At tick 1382 the sergeant's back covers him completely as he is struck. [Picture](camera-1/06-wall8-covered.jpg) Their `wall` 3, `set --god --world --at 619.992,-36.11,144.159,255.19 --men levy@-1.84,-1.08/sergeant@-1.69,0.15/levy@-0.77,-2`, same order, `n06x/0005`: cuts of 1.6, 1.9 and 2.7 m at tick 635, 657 and 710; from 711 to 720 the picture is the floor. [Picture](camera-1/06-wall3-floor.jpg)

**9. 06 lockers: his cap at the lower edge for 1.6 s.** Both, seen. `set --at 614.2,-36.06,141.7,0`, THE TURN, `n06/0005` tick 484–530: cap and pack at the lower left, a plank over him, then the view jumps 52 degrees. Old 2.1 s (`o06/0005` 469–530). [Picture](camera-1/06-lockers-cap.jpg)

**10. Smaller.**
- `q` beside a shelf, when the wall has already pushed the lens to the left shoulder: the shoulder stays as it is, but his head sweeps through the picture, large and half clear, for 0.3 s. `n06x/0004`: `set --god --at 616.1,-36.06,142.8,0 --men levy@1.6,3/levy@0.2,5`, then `1; rmb 0.8; rmb+lmb 0.1; rmb 0.4; q; rmb 0.8`, tick 344–354.
- 05, he climbs aboard the houseboat: the lens stands above the roof and looks through it for some pictures (`n05/0005`, tick 669–680).

## 2. Old faults on the new build

| Fault of `213364adc` | On `fa78a010e` |
|---|---|
| The lens hangs high over a fight, he is a cap at the lower edge for seconds (06, `o06/0009` tick 1413–1470) | Gone in the same fight: he and the men are in the picture from beside. [Old](camera-1/old-06-wall8-from-above.jpg). In the lockers it remains, 1.6 s |
| Walls fill the near view (06 weights, 01 bedroom) | Gone or rare |
| Bedroom of 01: he is not in the picture | Remains (finding 2) |
| Houseboat cut open, 05 | Remains, shorter (finding 4) |
| The view jumps by 44 to 74 degrees while one turns evenly | Remains (finding 7) |
| The boat's roof hides the helm | Gone; new: the swing on boarding (finding 6) |
| The view whips round 138 degrees when the pickup reverses (01, `o01c/0004` tick 550) | Gone: 5 s in reverse up to 8.8 m/s, no turn, no jump (`n01d/0005`) |

## 3. The questions

**Is the new count (head or shoulders) fair?** Half. A close view over the shoulder without his chest is fair, as long as he is drawn. But the count only asks where his head would be in the frame, not whether he is drawn. With the game's own rule for taking him away (`Self` in `near.ts`) in the makers' own fights `wall` and `backed`, all 24: 43 of 6,612 pictures have no player in them, `wall` 3 for 0.87 s at a stretch. Their count calls 1 of the 43 lost, 37 "head and shoulders only" and 5 fine. Finding 1 is one of the 37. Put in "not drawn counts as lost", and the longest stretch beside the share: at `wall` 3 the old count is above the limit for 1.00 s on end, and a share of 2.2 % hides that. Per fight, new and old count, in per cent: `wall` 0 3.1 / 9.4, 3 2.2 / 11.3, 4 0.9 / 8.2, 8 0.3 / 8.8, `backed` 0 0 / 12.1. I did not reach 15 %.

**Is it fair to count attackers only before or beside him?** As a second number yes, as the only one no. Who turns to the wall cannot ask to see a man behind the lens, and the red arc tells him where the blow came from. But the filter also removes the stretches in which nobody who strikes him is in sight: `wall` 8 3.30 s, 4 2.47 s, 0 2.20 s, and in 05 `gap` 6 2.23 s. In `gap` 2 it is 1.27 s although a lens with nothing in its way would show one. Unfiltered 71 % (worst fight 45 %), filtered 94 to 97 %. Both numbers and the longest stretch belong into the test.

**Which red tests does a player notice?** I ran each on its own.

| Test | What it says | Noticed? |
|---|---|---|
| `low-room.test.ts:26` | roof 2.2 m, cuts at 6.40 and 6.42 s | **Yes.** In the test it is one cut over two pictures; in the game double cuts are what finding 3 shows |
| `through` run16 | hidden 0.97 s, too near 7.92 s, 22 jumps (8 allowed) | **Yes,** the clearest of them |
| `through` run20 | hidden 3.02 s, 1.43 s at a stretch behind a sedan at 79.78 s; 7 jumps; lens 0.08 m at 98.63 s | **Yes** |
| `wheel.test.ts:36` | the lens stands nearer when fast, 5.0 m against 6.4 m | Not as a fault. On film (`n01d/0004`) it goes back from 6.4 to 7.0 m up to 13.8 m/s and widens from 56 to 62 degrees; old went to about 9 m at that speed. Faster I have not seen the pickup |
| `through` 9 | two jumps, 0.67 m at 41.95 s, near for 0.03 s | Hardly |
| `through` 12 | one jump of 0.42 m at 38.92 s | No. What one notices in 12 (findings 3 and 7) no test asks for |

**06, the cross while he aims with men behind him.** Good, seen. `n06/0007`: `set --god --at 612,-36.06,140,200 --men levy@0.5,-1.5/sergeant@-0.6,-1.6/levy@1.3,-0.9/levy@0.3,7`, then `rmb 2 turn 20 0; rmb+lmb 0.2; rmb 1.2 turn -40 0; rmb+lmb 0.2; rmb 1 turn 20 -8; s+rmb 1; wait 0.5`. No jump, the cross stays at eye height, he and the three men are in the picture, both shots land 0.01 m from the cross. It breaks at the wall, finding 1.

**11, the dirt bike above 9.5 m/s.** Good, seen. `chase --beside dirtBike`, `space 1.6; wait 0.6`, then `w 0.15; e; wait 2; w 6`, `n11b/0003`: from 9.4 m/s at tick 180 to 19.1 at 219 rider and bike stay whole and in the middle, the lens goes back evenly from 5.0 to 5.5 m, the picture widens from 59 to 65 degrees, no jump. At tick 223 a blow throws him off and the lens jumps 1.5 m. [Picture](camera-1/11-bike-19ms.jpg)

## 4. What holds

New build. Aiming and weapon choice held on the old build too, wherever I filmed both.
- **The cross.** Pistol 0.01–0.07 m from the cross at 4 to 19 m: standing, walking, over either shoulder (`n06/0007`, `0008`, `n12/0006`, `0009`); crouched 0.00–0.02 m (`n12e/0006`, `n06x/0004`). Crossbow 0.00–0.03 m at 6 to 7 m, also while he steps sideways (`n12d/0003`). Shotgun at a wall 1.5 to 2.7 m away: every pellet within 0.07 m (`n12d/0004`). Running from the hip 0.13 m at 13.8 m, 0.32 m at 18.2 m.
- **Beside a corner.** He steps out along a wall and shoots at every step (`n12e/0004`): five shots within 0.04 m. At the sixth, tick 312, the cross is already past the edge and the barrel is not: a red mark shows where the wall stops it, and there the shot lands. The mark is small, and on a red wall hard to see. [Picture](camera-1/12-corner-red-mark.jpg)
- **Weapon choice.** Keys 1 to 4, the wheel both ways, 1-2-3 in a row, while aiming, after a shot, sprinting, reloading, diving, crouching, jumping: the weapon and the rounds on the screen change one tick after the key (`n12/0007`, `0008`, and in good light `n06x/0003`, where the right gun is in his hands when he aims). Direct slots as in [Left 4 Dead 2](https://strategywiki.org/wiki/Left_4_Dead_2/Controls). The last bolt shot, he takes the shotgun by himself (`n12d`, tick 298).
- **Walls before the picture.** In my turns at eight compass points a wall fills the near view in 1.4 % of the pictures at the weights (old 9.3 %) and 0.8 % in the bedroom of 01 (old 8.4 %); he is hidden in none (old 4.8 and 5.0 %). Simulation, and the films agree. This is the gain. The price is findings 1, 3 and 8: jumps 43 against 11 at the weights, 13 against 8 in the bedroom, 10 against 3 at the coats; and he is out of the picture or too near more often.
- **Driving forward, 01.** `n01d/0004`: pickup whole, road free, view back behind him after the crash, no jump.
- **Three men in the water, 05.** `n05/0005`: he and they are in the picture, better than old, where he is behind a fender for a second (`o05/0005`).
- **The view from the boat.** Open water ahead and the driver at the helm (`n05v/0003`, tick 200 to 320); in `o05v` one looks through the roof bars and does not find him.

## 5. What was not tested in this stage

- 02, 04, 11 (but the bike), 15 and the other missions: second stage.
- Two or more players, a gamepad, a real mouse, sound. A slow machine.
- More than four weapons; the look of the hands in 12, which is too dark to judge.
- Footage of the known games. I have not found out how The Last of Us moves its camera at walls; the [talk on its shooting](https://www.gdcvault.com/play/1034215/A-Second-Shot-Improving-Ranged) does not say so in its summary. For fading somebody near the lens without flicker, [Opsive's fader](https://opsive.com/?p=435) waits before it comes back. I found no source on GTA's camera in reverse.
- In 01 the old build had no furniture on my machine (its library is missing there), so I compare only what walls do.

## 6. Where the [makers' pages](../audit/camera-review.md) claim more than I saw

| They say | I saw |
|---|---|
| "He and whoever strikes at him are in the picture, also while he aims", 06 | Finding 1, in their own fight `backed` 0 |
| 05: "He is in the picture, the lens outside her hull" | True of the glass boat only. In the houseboat the lens is in the hull (finding 4) |
| Open in 06: a man hides him 0.3 s, the picture dips for 0.2 s | Also: not drawn for up to 0.9 s, cuts two to five times in a turn, pumps nine times in one fight |

They call it developer tested and no more.
