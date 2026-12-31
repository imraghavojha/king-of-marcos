# Camera, aiming, selection: for the independent reviewer

Everything here is developer tested only. Build: see the lead's message. Details: [camera-aiming.md](camera-aiming.md). Try to break it; do not follow only the orders below. Film with `--film`, at most 12 s an order.

## Try this

| Mission, start | Do | It should |
|---|---|---|
| 01 | Turn at once after the opening film, walk through the bedroom door, stop in it | No wall over a third of the picture, no jump |
| 06 `yard` | Go to the locker rooms, let three of them come, back into a wall, step left and right, turn round, aim | He and whoever strikes at him are in the picture. This was the worst case today |
| 12 `quiet`, `door` | The same in a corridor; crouch, aim round both edges of a door | Red mark where the barrel is blocked; the shot goes where the cross is |
| 04 `The bowl` | Sprint into the crowd, stand still, aim | He stays visible, the lens does not go in and out |
| 09 | Walk round corners, once with the page slowed down | The same shoulder and no swing |
| 02 `line --beside pickup` | Drive, reverse 5 s, turn the mouse, drive on | The view stays behind the car and looks back only when asked |
| 05 `lake --beside glassBoat` | Ahead, turn, reverse | Open water ahead, the driver in view |
| 11 `chase --beside suburban`, `dirtBike` | Get in, drive, get out. Bike: a small step forward first, then `e` | No car cut open. Rider and bike about a third of the picture's height at any speed |
| 13 `out` | Drive the bus | Road visible from just before the bonnet |
| 15 `field --beside horse` | Ride against the house, stop, turn the view round, aim | Rider whole, cross free |
| Any fight | Wheel, 1 to 9, R, right mouse button, Q, while running | The weapon changes at once; aiming within 0.2 s; Q changes the shoulder |

## Known to be open

* 15: a small tree by that house hides the rider for half a second while the view turns. Branches and reeds hide him in 05 and 07 too.
* 05 `coats`, in the water between the houseboats: while he turns, boards of the cabin cross the picture and hide him for half a second; aiming there, only his cap is in it.
* In the saddle or at the wheel, somebody who runs through the lens fills the picture for a moment (11; the enemy boat in 05).
* 06, against a wall: in about one picture of ten somebody still stands before him.
* The table of 16 missions is from earlier builds; since then only the places above were seen again.

* `through.test.ts` 9, run16, run20 and 9 on a slow machine are red; the first two and the last were red before today's changes too.

## Not checked

The cross while he aims with men behind him (06): changed last, measured, never filmed. The dirt bike above 9.5 m/s on film.
A gamepad in the hand. A real mouse at real speed. Two or more real players. Whole missions with this camera.
