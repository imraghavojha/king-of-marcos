state: ready
step: the second critique of the bowl; the critique of all sixteen endings was finished before it

## Take over
- `critique/04-second.md`: the owner's four questions, nine changes, what to leave alone.
- `tests/needs/cart.patch`: for the owner of mission 4. Riders fall at the carts (`riders.ts`, two places).
- `critique/endings.md`: unchanged but for one line, mission 4 checked again on 5a86579a.

Nothing in the missions was touched.

## The four answers in short
1. Rounds 2 and 3: yes. Round 1: only who comes. Round 4: no.
2. One gets to the Champion's end, but does not notice that there is something to decide. In six evenings chance, a late blow, the clock or nobody decided it. Only the duellist in the party of four may have meant it.
3. The lanes of fire: yes, 5 hits in 112. The carts: one thinks of them, and then the horse goes round them.
4. The road home after "Have you seen Thomas?", the third wave of round 2, the 36 seconds in which the tower rolls.

## What a player gains most from
1. "He looks to the king. The king is looking at them.", before the first blow can fall, not after it.
2. Round 4 never ends by the clock while he is on foot.
3. `cart.patch`.

## Tested
On 5a86579a: six whole evenings (lab's person alone twice and as four, the owner's fighter alone twice, a party of four), and 20 games up to the end of round 2 with players who do one thing each.
With `cart.patch`: `gladiator.test.ts`, 15 of 15. Riders fall in 10 of 10 lanes for somebody right at a cart (one game), before 16 of 24, and 2 of 27 under mercy. The whole evening was not played with the patch.
No other change was tried.

## Pictures, please
One, for the cart: a rider falling at 2.4 metres from the middle of the cart. Does it look as if he had hit it?

## Needs from others
- **Owner of mission 4:** `critique/04-second.md`. His fighter runs against the foot of the tower for more than a minute in round 3, in both games; probably the test player, not the mission.
- **Authors of 12 and 13, and of 02 and 10, together:** see `critique/endings.md`, numbers 2 and 3.

## Open
- `gestures.patch` is in the engine since 45635bb, so `tests/needs/gestures.patch` can go.
- The first critique of mission 4 is not on this branch, so I have not compared the two.
