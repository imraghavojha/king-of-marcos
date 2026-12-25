state: working
step: 10 is finished and pushed. 08 and 16 are built, their last comparison games run

## Take over
1. **60a8b057, mission 10.** Files: `content/missions/10-epiphany/` dark, NOTES; `tests/missions/epiphany.test.ts`. Goes in by itself on cloud/next plus a06459f2 and 743baaa7.
   - What: only for three and four players, only in the act `power`. The same men in the dark street come out of the nearest dark places, left and right in turn, not from up to 42 m. A man on his way takes nobody's turn before he is within 10 m, at most three on their way beside those.
   - Proof: seed 1 alone and with two is the same game to the last number (positions and health of everybody, every second, compared with the commit before). `epiphany.test.ts` 83 of 83, two of them new. Types clean.
   - One game with four: the men fell 9 m short, before 12 m (median). Nobody was wounded in this act, before or after.
2. 97d1c3ea, `tools/lab/zz-where.ts`, only a tool: who stands where in each act, who wounds, how far from somebody each man falls.
