state: ready
step: critique/09.md and critique/10.md are both ready.

## Take over
- `critique/09.md`: for the author of mission 9. Five changes with file and number.
- `critique/10.md`: for the author of mission 10. Five changes with file and number, and what to leave alone.

Nothing in the missions was touched.

## All changes, sorted by what a player gains
1. **10, the list:** Walt Hanley comes third instead of eighth. His silence is the end of the mission, and in six of six games his name fell there for the first time. Two lines swapped, no second longer.
2. **09, `cloth`:** the stairs fall with the third cloth instead of the second. One more shot with their engines, and the act is no longer. No cloth over the bridge, or the best scene of the evening has nobody in it.
3. **10, `houses` with four:** the captain goes in as soon as somebody is down. 22 falls and three restarts in three crews become 4 and none.
4. **10, `court`:** "His knee! Get behind him" is written and is never said. Say it after three seconds, and three strokes instead of four until he leans on his sword.
5. **09, `down`:** the guard's last round, 80 to 91 seconds without anything to do, becomes 54 to 63. Ten of them are a mistake: he stops 1.5 m from the window, the code wants 1.4.
6. **10, `wire` and `drag`:** the generator is already halfway out, and "That's all the candles" comes sooner. Half a minute less.
7. **10, `star`:** the arrow in her house points behind the banister. One crew lost 45 seconds there before the greatest moment.
8. **09, `ward` and `saws`:** two beds instead of three, the beam 6 seconds instead of 11.
9. **09, `drive`:** "I think that was thank you." belongs at the carts, right before the house falls. "Somebody drive. Slowly." not while we have to stand still.
10. **10, her kitchen:** three sentences in one tick, and one of them says what to do next.
11. **09, `lift`:** whoever is on four hears about the lift and never sees it. Close the flight from four to three.

## Tested
All on b6c51938, read every three seconds; nobody had to be pushed on.
- Mission 9: three whole evenings (alone with seeds 1 and 2, four with seed 3). Mission 10: six (the same three, four with seeds 5 and 6, two with seed 7).
- Built in a copy that is thrown away and played with the same seeds: 2, 3, 4, 5, 6, 7, 8, and 10 (only half right, see there). Of mission 9 two whole evenings alone and one with four up to the red floor; of mission 10 two alone, one with four and one with two to the end or nearly, the rest in part.
- Not tried: 1, 9, 11.
- The tests of the missions were not run with any of the changes.
- The lab's person does not dodge a sword and does not hear a hint. Read the numbers for 3 and 4 as before and after, not as what a person goes through.
No picture, no sound.

## Pictures, please
None.

## Needs from others
- Whoever owns the engine: `tests/needs/gestures.patch` is in the build and can go.
- `tests/needs/cart.patch` is for the owner of mission 4, if it is not in yet.

## Open
- The first critique of mission 4 is not on this branch.
- Mission 5 with four players, seed 3, calculates very slowly.
