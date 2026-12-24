state: ready
step: the bosses and the new way of moving: the rule is in (src/sim/bosses/way.ts). Next: patches for the bosses in missions 3, 4, 10 and 12

**This branch is cloud/moving-bodies (c2397e87) merged with build (4866962e). It goes in with cloud/moving-bodies, never alone.** Without `gait.on` everything is the same to the last digit.

## Take over
- `src/sim/bosses/GAIT.md`: every attack of every boss, old, new, and new with the rule; what was unfair, what was too easy; bots at 0.25, 0.4 and 0.6 s; whole fights.
- `src/sim/bosses/way.ts`: the rule. A warning, and the opening after it, are longer by what today's player needs more for the way out of the blow. A horse in a ride goes as fast as ever but gathers herself. No single number was changed.
- `tests/sim/boss-dodge.ts`, `boss-react.ts` (tools, about 10 and 16 s), `boss-gait.test.ts` (fails without the rule).

**For cloud/moving-bodies:** touched are only `src/sim/bosses/*`, `tests/sim/boss-*` and STATUS.md. In your `basis.ts`, `ride.ts`, `rider.ts`, `herald.ts`, `champion.ts` your flat ten ticks (`heed`) are replaced by `more(reach)`; `b.warned(ticks)` without a way still gives them. STATUS.md conflicts when you merge: keep yours.

## Tested
All ten `tests/sim/boss-*.test.ts`, with the old and with the new gait: 104 pass, none fail. Old gait: both tools print exactly the same with and without the rule.

## Open
- `npx tsc --noEmit` has one error that comes with build, not from here: `tests/needs/speed/ways.ts` wants `Ways` from `src/sim/navigation.ts`.
- Missions 8 and 15 use these bosses; their tests are running.
