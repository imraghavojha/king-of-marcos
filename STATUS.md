state: ready
step: critique/09.md is ready. critique/10.md is being written now.

## Take over
- `critique/09.md`: for the author of mission 9. Five changes with file and number.
- `critique/10.md`: follows.

Nothing in the missions was touched.

## All changes, sorted by what a player gains
1. **09, `cloth`:** the stairs fall with the third cloth instead of the second. Tried: one more shot with their engines, and the act is no longer. No cloth over the bridge, or the best scene of the evening has nobody in it.
2. **09, `down`:** the guard's last round, 80 to 91 seconds without anything to do, becomes 54 to 63. Ten of them are a mistake: he stops 1.5 m from the window, the code wants 1.4.
3. **09, `ward` and `saws`:** two beds instead of three, the beam 6 seconds instead of 11.
4. **09, `drive`:** "I think that was thank you." belongs at the carts, right before the house falls. "Somebody drive. Slowly." not while we have to stand still.
5. **09, `lift`:** whoever is on four hears about the lift and never sees it. Close the flight from four to three.

## Tested
Mission 9 on b6c51938: three whole evenings, the lab's person alone (seeds 1 and 2) and as four (seed 3). Nobody had to be pushed on.
Changes 1 to 3 were built in a copy that is thrown away: two whole evenings alone, with four only up to the red floor (my time limit). The tests of the mission were not run with them.
Changes 4 and 5 were not tried. No picture, no sound.

## Pictures, please
None.

## Needs from others
- Whoever owns the engine: `tests/needs/gestures.patch` is in the build and can go.
- `tests/needs/cart.patch` is for the owner of mission 4, if it is not in yet.

## Open
- The first critique of mission 4 is not on this branch.
- Mission 5 with four players, seed 3, calculates very slowly.
