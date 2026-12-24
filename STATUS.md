state: ready
step: the first four of ten situations in mission 01 can be taken: the three that teach without a word, and the monitor. The other six follow on this branch

## Take over

- **Missing in build from my earlier work:** `balance2/` (all-05-08.txt, sum-05-08.txt), `balance3/` (answers-07 to -10.txt, sum-07 to -10.txt) and the STATUS.md that described them. Everything else of mine is in build. They are still reachable: `git show fcb92f9:balance3/sum-07.txt`.
- This branch is build at 77ac5f7. Its first commit keeps the older history of the branch as a second parent, so that nothing had to be forced. The files are exactly those of build.
- `content/missions/01-quiet-hours` has no PLAN.md. I work from NOTES.md, docs/PLAYBOOK.md ("Mission 1") and docs/GAMEPLAY.md.

- **New files:** `content/missions/01-quiet-hours/life.ts`, `src/client/stage/missions/01-life.ts`, `tests/missions/life-01.test.ts`.
- **My lines in the author's files.** `index.ts`: one import, `...lifeSetup` at the end of `setup`, `...lifeProps` at the end of `props`, `lifeBeat,` as the first beat of each of the six acts. `src/client/stage/missions/01.ts`: one import, and `life(f);` after `truck` is declared.

## Tested

- Before any change (build 77ac5f7): lab 01 with 3 seeds and 300 s played 31 of 41 games, all finished, 2 broken rules (`act does not begin: run` in one game, `soldiers stacked: drive` in three). Moments 01: exit 0. quiet-hours: 5 of 5.
- `tools/cloud/setup.sh` ends with NOT READY on untouched build: 11 of 644 simulation tests fail, and the short lab names `fixed wait: home` ("takes 110 s for everybody, whatever they do"). None of it is mine.
- With the first four: life-01 7 of 7, quiet-hours 5 of 5, types clean. Moments 01: all seven kinds of player still see all that they saw, a few percentages differ by up to 16 points (lot 79 to 95% for "plays along") because more men are in the count and the dice fall differently.
- quiet-hours took 115 s instead of 25 s. That is the test's own player: in this run the jumper goes down at the start of the drive, and `search` in its path finder then takes nearly all the time. My code took 0.12 s of 22 s in the profile.

## Pictures, please

Nothing yet.

## Needs from others

Nothing yet.

## Open

Everything.
