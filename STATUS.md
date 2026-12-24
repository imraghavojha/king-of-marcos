state: ready
step: the critique of all sixteen endings; next is the second critique of the bowl, as soon as the commit is named

## Take over
- `critique/endings.md`: the table, the three that end alike, one change for each, what the good ones have in common.

Nothing in the missions was touched.

## What a player gains most from
1. 01 and 15, with friends: one of us arrives and it is over for all. With four, three were up to 930 metres away when the title came.
2. 12: "I'll read them out", and nobody reads. Two or three names and places over the page, and the places are those of 13.
3. 02: Rosa says "Walt" when she counts. One word, and the silence in 10 is about somebody one knows.
4. 04: the only evening without a last picture. A menu lies over people who are still walking.
5. 14: the last take shows an empty street. The man with something long is in the plan and in the comment, and nobody puts him there.
6. 16: the surgeon's reminder is the last thing said before the corridor, in two of three games.

## Tested
48 full evenings with the lab's person on build b6152d5 with `gestures.patch`: every mission alone (seeds 1 and 2) and with four (seed 3). 46 reached the end. 11 alone, seed 2, was still driving about after forty minutes, and 05 with four I stopped at 7:39 because it had become very slow to calculate. In 18 the lab's person had to be helped on somewhere.
None of the changes was tried.

## Pictures, please
None.

## Needs from others
- **Whoever owns `src/sim/big.ts`:** `bring()` for missions as well, as an action or a call on the context. Then the last act of 01 and 15 can fetch whoever is not there. Today only a big moment may.
- **Authors of 12 and 13 together:** which names and places Aadin reads.
- **Authors of 02 and 10 together:** whether Walt from the cart and Walt Hanley are the same man. I take it they are; no line says so.

## Open
- `tests/needs/gestures.patch` is with the owner of the engine and not in b6152d5 yet. Until then men in 4, 13 and 15 kneel for ever.
- 05 with four, seed 3, calculates far slower than any other evening, about 14 minutes for 7:39. I have not looked into why.
