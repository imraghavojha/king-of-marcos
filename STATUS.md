state: handoff
step: orders done. The new session begins with docs/handoff/level-engine.md, and with the table of tester-c for `swords`
## Take over
Each commit goes in by itself. 2d7a7f1e (mission 8 `death`) is in cloud/next already.
**d999f6a9** The net under broken numbers, finished and tested: a number that is none costs one plank or one step, not the evening.
Files: src/shared/course.ts, src/sim/finite.ts, src/sim/index.ts, src/client/core/predict.ts, tools/lab/rules.ts, tests/sim/finite.test.ts, tests/missions/numbers.test.ts
Proof: one broken piece under four players: all four stand after three seconds and the mission goes on; without the change player 0 has no place at tick 33. A save played twice gives the same. All sixteen missions have only real numbers in their courses today.
**ad31b8f6** A patrol no longer wakes at a crack 1 mm wide between two pieces of floor, and still does at a hole.
Files: src/sim/population.ts, tests/sim/town.test.ts
Proof: the new test walks a patrol over 23 cracks of 4 cm and over a hole of 50 cm; it fails without the change. The place in mission 6 itself was not played.
## Tested
Type check clean.
d999f6a9: tests/missions/command.test.ts 39 of 39, all.test.ts 32 of 32, tests/net 95 of 95, tests/sim course with tests/lab/rules 44 of 44, acts, big, cars, crew, footing, water-and-traps 64 of 64, finite 5 of 5, numbers 17 of 17.
tests/missions/still-water.test.ts 81 of 82. **"whoever goes in beside the walk: the arrow leads to steps, and one gets up them" fails with '44/2.4: at 42.7'. It fails in the same way on 2ebaa090, without the net: not from here.**
ad31b8f6: tests/missions/home-court.test.ts 75 of 75, tests/sim town 41 of 41, pastime 10 of 10, the new test fails without the change. The crack in mission 6 at (615.4058, -35.51, 109.0849) is still in the floor.
## For the testers
With tester-c already: mission 8, act `swords` (eight seeds alone, eight with four; bar 2.5 and 4.5 downs in ten minutes) and `moments 08 --draw`, seeds 1 and 3, both on 2d7a7f1e. `swords` stays as it is until the table is here.
## Pictures, please
None.
## Needs from others
- Whoever has mission 5: the failing test above.
- To the Soldiers: yes, all four calls in src/sim/index.ts are right, the glance (e4efd2c4) and the supper (efa36f22): put on after the ranks, taken off in the reverse order. Read, not run. d999f6a9 touches the same file at other lines.
## Open
- Neighbour in the closed-in patches of mission 12: **no trap**, left alone. The repair is not small in what it touches: it changes everybody who follows. It is taken out of the branch (commit ff3bbb43 and its revert, do not take either) and kept as docs/handoff/level-engine/neighbour.patch.
- How `death` feels to people is not proven. The three games with four players were run before `off()` was widened from the stage to the whole house, the one with three was run again after it.
