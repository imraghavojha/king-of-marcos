state: done
step: missions 01 and 13 on 01b867e1 are measured, everything is in next-lab-c.md
## Take over
next-lab-c.md. No code was changed.
## Tested
- npm run lab, 01 and 13, --seeds 2: 63 of 64 games played, 1 stopped (13, backtracker 2, the tool finds no way). Without the moment games 46 of 50 got to the end, 3 strangers did not
- zz-acts.ts: 12 games, all to the end. Downs in ten minutes, each: 01 alone 0.77, with four 1.99. 13 alone 1.01, with four 0.31
- npm run lab -- moments, --draw --seeds 3: 01 passes. 13 fails at `falls` by the tool's rule, passes by six of seven in two of three seeds
- 54 games a second time with a watch on hanging and standing still
## Pictures, please
None.
## Needs from others
Nothing.
## Open
- 13: the ground `road` starts the act `out` from any earlier act, so the queue and the tower can be skipped
- 13: the edge `lip` at the garage holds the tool's player for up to two minutes. Whether a person gets off it at once was not tried
- Downs with four rest on two seeds, alone on four
