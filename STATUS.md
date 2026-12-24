state: done
step: the bosses and the new way of moving: table, rule and patches (ready after each, now all three)

**This branch is cloud/moving-bodies (5fcd9daa) and my part on top. It goes in with cloud/moving-bodies, never alone.** Without `gait.on` my bosses play the same to the last digit.

## Take over
1. **The table**, `src/sim/bosses/GAIT.md`: every attack of every boss and named opponent, old, new, and new with the rule; what was unfair, what was too easy; openings; hard; bots at 0.25, 0.4 and 0.6 s; whole fights.
2. **The rule**, `src/sim/bosses/way.ts`: a warning, and the opening after it, are longer by what today's player needs more for the way out of the blow. A horse in a ride goes as fast as ever but gathers herself first. No single number was changed.
3. **The patches**, `src/sim/bosses/hooks/03-gait.patch`, `04-`, `10-`, `12-gait.patch`, one for each author; what each does is in the README there. Mission 5 (the hook) and the Champion's charge in 4 needed nothing.
4. Tools and test: `tests/sim/boss-dodge.ts`, `boss-react.ts` (about 10 and 16 s for everything), `boss-gait.test.ts` (fails without the rule).

**For cloud/moving-bodies:** touched are only `src/sim/bosses/*`, `tests/sim/boss-*` and STATUS.md. Your flat ten ticks (`heed`) are replaced there by `more(reach)`; `b.warned(ticks)` without a way still gives them. Merging gives a conflict in STATUS.md only: keep yours.

## Tested, on the merged state, with the old and the new way of moving
- All nine `tests/sim/boss-*.test.ts`: 104 pass, none fail.
- With the patches, on c386eed1: mission 10 72 of 72, 4 (`gladiator`) 15 of 15, 12 16 and 27 of 27, 3 71 of 74, 4 (`life-04`) 42 of 44. Without patches: 8 36 of 36, 15 15 of 15 and 38 of 39.
- On 5fcd9daa again: boss tests, table and bots, all the same.
- The six red ones are red on c386eed1 without anything of mine, too: `dine-in` "keys: the lanterns get in", "call: two are faster", "call: whoever does nothing"; `life-04` "life: all of it goes on", "3, Walter: somebody in a hurry"; `life-15` "the house: all of it goes on" (`life/beds 8.10`).
- Not run: the whole suite and the full lab.

## Needs from others
- Authors of 3, 4, 10, 12: the patches. They need `way.ts`, so after this branch.
- Build: `npx tsc --noEmit` has one error, `tests/needs/speed/ways.ts` wants `Ways` from `src/sim/navigation.ts`.

## Open
- Mission 12's own Archivist cannot be escaped on foot after 0.25 s, and never could. Now a dive does it. More would be a decision for its author.
- Whoever walks past my Archivist and needs 0.4 s is hit more often than before (35 instead of 17 of 100; without the rule 65), and by the captain's sabre too (26 instead of 3; without the rule 18): bots who have to stop first are more often in its reach. After 0.25 s both are nearly as before (9 instead of 2, 3 instead of 0), and a dive gets out of both.
- Test players in whole fights are few (8 a cell). Whether it feels right is for people to say.
