# Camera, aiming, selection: for the independent reviewer

Everything here is developer tested only. Build: see the lead's message. Details: [camera-aiming.md](camera-aiming.md). Try to break it; do not follow only the orders below. Film with `--film`, at most 12 s an order.

## Try this

| Mission, start | Do | It should |
|---|---|---|
| 01 | Turn at once after the opening film, walk through the bedroom door, stop in it | No wall over a third of the picture, no jump |
| 06 `yard` | Go to the locker rooms, let three of them come, back into a wall, step left and right, turn round, aim | He and whoever strikes at him are in the picture, also while he aims, and the cross stays at eye height. This was the worst case |
| 12 `quiet`, `door` | The same in a corridor; crouch, aim round both edges of a door | Red mark where the barrel is blocked; the shot goes where the cross is |
| 04 `The bowl` | Sprint into the crowd, stand still, aim | He stays visible, the lens does not go in and out |
| 09 | Walk round corners, once with the page slowed down | The same shoulder and no swing |
| 02 `line --beside pickup` | Drive, reverse 5 s, turn the mouse, drive on | The view stays behind the car and looks back only when asked |
| 05 `coats --beside glassBoat` | Stand in the gap between her and the jetty, turn, swim along her | He is in the picture, the lens outside her hull |
| 05 `lake --beside glassBoat` | Ahead, turn, reverse | Open water ahead, the driver in view |
| 11 `chase --beside suburban`, `dirtBike` | Get in, drive, get out. Bike: a small step forward first, then `e` | No car cut open. Rider and bike about a third of the picture's height at any speed |
| 13 `out` | Drive the bus | Road visible from just before the bonnet |
| 15 `field --beside horse` | Ride against the house, stop, turn the view round, aim | Rider whole, cross free |
| Any fight | Wheel, 1 to 9, R, right mouse button, Q, while running | The weapon changes at once; aiming within 0.2 s; Q changes the shoulder |

## Known to be open

* 06, at the wall, in a fight: a man right before the lens hides him for about 0.3 s, and turning at the corner the picture dips to the floor for about 0.2 s, with him in the lower left (film `fight14`, 2.2 s and 3.5 s). A higher price for rising there made `run16` worse and was dropped.
* 12, in a corridor: in one of twelve fights somebody covers him in 25 of 100 pictures. 06 lockers and 05 gap: in the worst fight only his cap is in the picture in 13.5 and 10.3 of 100.
* 05 beside the glass boat: with her at his back the lens comes as near as 0.22 m, and turning there it cuts, by up to 2.5 m. Between the houseboats, boards of a cabin hide him for half a second while he turns in the water.
* 15: a small tree by that house hides the rider for half a second while the view turns. A drainpipe there filled a third of the picture for half a second in the lead's film: **not looked at yet**. Branches and reeds hide him in 05 and 07 too.
* In the saddle or at the wheel, somebody who runs through the lens fills the picture for a moment (11; the enemy boat in 05).
* The table of 16 missions is from earlier builds; since then only the places above were seen again.
* `through.test.ts`: 9, 12, `run16`, `run20` and 9 on a slow machine are red, with the camera from before today as well. `run16` stands too near for 7.9 s of 50, before today 6.6; `run20` hides him less and stands too near for half as long, with one jump more; the others are as they were.

## Two counts to judge

The test of the fights was changed together with the camera, so please judge the counts as well. Both numbers for both cameras are in [camera-aiming.md](camera-aiming.md#a-fight-at-arms-length-with-a-wall-behind-him).

* **An attacker in sight.** The old count asked it of every picture with somebody within 2.2 m. In `backed` it reaches 57 of 100 in the worst fight: in the others he looks away from them, or the man stands behind him, between him and the lens. The new count asks only where one stands before or beside him and a lens with nothing in its way would show that one. Limit 75 of 100 everywhere; the worst fight has 82.
* **He himself in the picture.** It was head and chest, it is head and shoulders. A lens half a metre behind him, with a wall behind it, cannot show his chest. Those pictures are counted apart: up to 12 of 100 in the worst fight.

## Not checked

The dirt bike above 9.5 m/s on film. `open` (04), a fight among many under the sky, with the new count.
A gamepad in the hand. A real mouse at real speed. Two or more real players. Whole missions with this camera.
