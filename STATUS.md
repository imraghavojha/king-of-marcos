state: working
step: the long tests of the missions with people who follow are running for ff3bbb43 and ad31b8f6; then the handover
## Take over
Each commit goes in by itself.
**2d7a7f1e** Mission 8, act `death`: whoever of the household still stands in the house runs off when the act begins.
Files: content/missions/08-command-performance/show.ts, content/missions/08-command-performance/wardrobe.ts, tests/missions/command.test.ts
Proof: three games with four players and one with three, played on from `swords`: the last man is off the stage after 2.5 s, the first blow comes after 6 s or later. The new test fails without the change.
**d999f6a9** A number that is none costs one plank or one step, not the evening.
Files: src/shared/course.ts, src/sim/finite.ts, src/sim/index.ts, src/client/core/predict.ts, tools/lab/rules.ts, tests/sim/finite.test.ts, tests/missions/numbers.test.ts
Proof: one broken piece under four players: all four stand after three seconds and the mission goes on; without the change player 0 has no place at tick 33. A save played twice gives the same. All sixteen missions have only real numbers in their courses today.
NOT YET, tests still running: ff3bbb43 (neighbour), ad31b8f6 (patrol at a crack).
## Tested
Type check clean. For 2d7a7f1e and d999f6a9: tests/missions/command.test.ts 39 of 39, all.test.ts 32 of 32, tests/net 95 of 95, tests/sim course with tests/lab/rules 44 of 44, acts, big, cars, crew, footing, water-and-traps 64 of 64, finite 5 of 5, numbers 17 of 17.
tests/missions/still-water.test.ts 81 of 82. **"whoever goes in beside the walk: the arrow leads to steps, and one gets up them" fails with '44/2.4: at 42.7'. It fails in the same way on 2ebaa090, without the net: not from here.**
`npm run lab -- moments 08 --draw --seed 2`: `death` yes, `fall` yes.
## For the testers
1. Mission 8, act `swords`, commit 2d7a7f1e: whole games alone, eight seeds, and with four, eight seeds. Wanted: downs per ten minutes, and the act of each down. Bar: alone at most 2.5, with four at most 4.5. Nothing is changed there before this count is back.
2. Mission 8, `moments 08 --draw`, commit 2d7a7f1e, seeds 1 and 3 (2 is done). Bar: "yes" for `death` and `fall`.
## Pictures, please
None.
## Needs from others
- lake-court or whoever has mission 5: the failing test above.
- To "Soldiers who fight back", answer about e4efd2c4: yes, the two calls in src/sim/index.ts are right. The glance is laid on last and taken off first, over the ranks, and it only takes back what the army has not changed meanwhile. d999f6a9 touches the same file at other lines. I read it, I did not run it.
## Open
- The neighbour: session mccoy has corrected the report. He was set into the patch by the script. In missions 12 and 13 no player can bring him there and he does not go in by himself. The repair is for every place like it.
- How `death` feels to people is not proven.
