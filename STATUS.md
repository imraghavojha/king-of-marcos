state: ready
step: the critique of all sixteen endings; next is the second critique of the bowl, as soon as the commit is named

## Take over
- `critique/endings.md`: the table, the three that end alike, one change for each, what the good ones have in common.

Nothing in the missions was touched.

## What a player gains most from
1. 01, with friends: one of us arrives and it is over for all. With four, three were up to 930 metres away when the title came.
2. 12: "I'll read them out", and nobody reads. Two or three names and places over the page, and the places are those of 13.
3. 02: Rosa says "Walt" when she counts. One word, and the silence in 10 is about somebody one knows.
4. 04: the only evening without a last picture. A menu lies over people who are still walking.
5. 14: the last take shows an empty street. The man with something long is in the plan and in the comment, and nobody puts him there.
6. 15: the ride home is right, but the marker leads straight into a group of trunks. By the road it is 34 seconds; straight on, the horse is dead after 23.
7. 16: the surgeon's reminder is the last thing said before the corridor, in two of three games.

## Tested
48 full evenings with the lab's person on build b6152d5 with `gestures.patch`: every mission alone (seeds 1 and 2) and with four (seed 3). 46 reached the end. 11 alone, seed 2, was still driving about after forty minutes, and 05 with four I stopped at 7:39 because it had become very slow to calculate. In 18 the lab's person had to be helped on somewhere.
Again on 45635bb: 03, 11 and 15 alone, 15 with four, and the hill in 15 ridden straight and by the road.
None of the changes was tried.

## Pictures, please
None.

## Needs from others
- **Authors of 12 and 13 together:** which names and places Aadin reads.
- **Authors of 02 and 10 together:** whether Walt from the cart and Walt Hanley are the same man. I take it they are; no line says so.

## Open
- `gestures.patch` is in the engine now (45635bb), so `tests/needs/gestures.patch` can go. The tests for gestures and for mission 15 pass on that build (44 of 44).
- The second critique of the bowl waits for its commit. 45635bb says "mission 4 played through after its critic", but changes no file in `content/missions/04-new-year`.
- 05 with four, seed 3, calculates far slower than any other evening, about 14 minutes for 7:39. I have not looked into why.
