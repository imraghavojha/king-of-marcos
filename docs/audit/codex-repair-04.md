# New Year · logic repairs

The [audit](../evidence/codex/logic-m03-04.md) gives the positions, timings and original symptoms. Mission 04 only. All gameplay changes are in [04-new-year](../../content/missions/04-new-year/).

- `03dddc547` limits the riot to The bowl. The ladder gets its 24 seconds from the start of the climb. The rush turns before the tunnel, leaves clearance for shoulders and follows the ramp elevations. Seven prisoners still suffice. With fewer, the ten seconds start when the last standing player leaves. Each walker keeps their route until they join the road group. Walkers and players use the same height tolerance at town.
- `9e9a2a758` checks the state of the king, the truck, the siege tower and the camp panels. A departing rider takes the warning torches with him. A gift already in flight lands even during a break or retreat. The siege crew and the hunt ignore downed players. The passage timer starts on entry. Betting closes when the Champion enters and an existing bet can still settle.

## Developer tests

On `1ac4de4ea`, seed 3, four simulated players, the [escape](../../tests/missions/escape-04.test.ts) and [arena](../../tests/missions/rounds-04.test.ts) cases reproduced 18 failures. The control for an existing bet passed. On `9e9a2a758` all 19 passed with the built city. The fixtures move players, advance time and invoke individual rules. The escape test follows all 130 runner positions through the east tunnel with two obstructions. The route test checks a preserved yard order and a later join after placing a walker outside. It does not prove the whole walk. TypeScript passed.

Eight existing cases passed on the same build. [Contact](../../tests/missions/contact-04.test.ts) covers the horse route, box floor and tunnel ramp. [Gladiator](../../tests/missions/gladiator.test.ts) covers ladder availability, the beacon after closure, arena camera framing, shoulder contacts and the end of the rush. The combined run timed out after Contact, so Gladiator ran in two smaller groups.

No rendered result. The silent game check timed out waiting for a snapshot and settled buildings after pausing. The retry left the graphics queue as usage reached the lead’s 88% cutoff. I closed the page before it captured the rush. The runner measurements establish positions only.

## Open

The shared act-only Continue repair must reconstruct Out after midnight. The original probe set both early and midnight to 1. Restricting the riot also prevents gates closing in Out, but does not initialize a missing save. The health increase on a full restore is deliberate. No other shared change requested.

Next, play four through the tower and both cells on the integrated stadium, with one runner outside and one turning back. Recheck the rush after the stadium rebuild. No complete mission playthrough, network session or independent review here.
