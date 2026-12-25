state: working
step: the net under broken numbers (a piece, player or car whose place is not a number), asked by the lead on 24 December
## Take over
**2d7a7f1e** Mission 8, act `death`: whoever of the household still stands in the house runs off when the act begins.
Files: content/missions/08-command-performance/show.ts, content/missions/08-command-performance/wardrobe.ts, tests/missions/command.test.ts
Proof: three games with four players and one with three, played on from `swords`: the last man is off the stage after 2.5 s and out of its surroundings after 5.5 s, the first blow comes after 6 s or later. The new test fails without the change and passes with it.
## Tested
Type check clean. tests/missions/command.test.ts: 39 tests. The whole file ran once, 38 passed, the new test failed because of a man its own setup had put too far out; put right, it passed in a second run of six tests, not of the whole file. tests/sim/big.test.ts 11 of 11.
`npm run lab -- moments 08 --draw --seed 2`: `death` yes, `fall` yes. Only "runs back" misses `first` and `cut`.
The games with four were run before the circle was widened from the stage to the whole house; the one with three was run again after it.
## For the testers
1. Mission 8, act `swords`, commit 2d7a7f1e: whole games alone, eight seeds, and with four, eight seeds. Wanted: downs per ten minutes, and the act of each down. Bar: alone at most 2.5, with four at most 4.5. Nothing is changed there before this count is back (3.3 alone on 2e34ca2f; 1.0 alone in four games and 2.7 with four on fff68294).
2. Mission 8, `moments 08 --draw`, commit 2d7a7f1e, seeds 1 and 3 (2 is done). Bar: "yes" for `death` and `fall`.
## Pictures, please
None.
## Needs from others
The script of mccoy for the neighbour in a closed-in patch (mission 12): carried in, put down, does not climb out.
## Open
How `death` feels to a person with four players is not proven.
