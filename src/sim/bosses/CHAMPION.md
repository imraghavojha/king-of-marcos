# The Champion in three phases: a study for the author of mission 4

**You have designed him since then**, in `content/missions/04-new-year/CHAMPION.md`, and that is what counts. This page is only a second opinion that can be played. Where the two differ, yours is right.

He is yours. Nothing here touches `content/missions/04-new-year`. This is a proposal that can be played, `?mission=yard-champion`
(after `hooks/yards.patch`), and `champion.ts` is its code. Take it whole, take one phase, or take only the numbers.

**The one thing it wants to show:** he studies how you fight, and it is fun to be studied when he tells you what he has seen.

| | What changes for the player | What he studies | How he says it | The answer |
|---|---|---|---|---|
| Greeting | nothing can happen for 1.5 s | – | he salutes | look at him |
| **On horse** | leave a line | to which side you jump, and how far | a second salute, `learns/left` or `learns/right`; the next line lies beside you, where you usually go | jump the other way, or stay |
| **On foot** | make him lower the shield | whether you stay away, roll, or stand close; counted over about 20 s and forgotten again | one gesture of 1.5 s, `learns/far`, `rolls`, `close` | change it. Far: he runs at you in a straight line, 24 ticks of warning, and stands open for 66. Rolls: his arm stays up longer, 34 ticks; wait. Close: he shoves, which hardly hurts |
| **When he has lost** | decide | – | no helmet, no shield; he only strikes whoever struck him | six seconds without a blow and he holds out his sword |

What the test players showed (`tests/sim/boss-champion.test.ts`): always jump to the same side and the third pass or so hits you, two seconds
after he has said so. Alternate and he learns nothing in a minute. In the last phase he hurts nobody who leaves him alone.
What they cannot show: whether being studied feels like respect or like a trick. That needs people.

What would fit your crowd that changes sides: `ended(c, 'study') === 'yields'` is the moment for it, and `end/killed` the opposite one.
If the crowd is loud, `frights` can make the horse shy at it (`{ at, reach }`, metres): then the crowd takes part in the first phase.

To try one phase in your own mission without the rest: `body`, `charge` and `pass` from `basis.ts` and `ride.ts` are independent of `champion.ts`.
As you write "no net and no hook in his round": nothing in the study needs one. His shove and his horse throw people, and both go through `control.ts`.

Two warnings. The engine turns every man with a pose away from the army's own mind, so whoever uses `body()` may not also be driven by `10-epiphany/captain.ts`
or by your present code in the same tick. And his health is split into as many parts as there are phases: a crowd bonus that adds health would break "one wound, one phase".
