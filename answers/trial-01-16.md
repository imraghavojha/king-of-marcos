# trial-01-16 (commit 08238fc9)

- **Order 1 (moments 01): holds.** Every step is seen by 6 of 7 in two of three seeds, `wing` included (7/7/6). But `quiet`, the finish, is 6/5/6, and the lab's own line "nobody may miss the finish" says MISSED.
- Order 2 (acts 01): running.
- Order 3 (16 `wall`): not started.
- Order 4 (moments 16): not started.

Checkout: clean worktree of 08238fc9, one folder; packs cloud-inputs-1224-2101 (core, meshes, arba, audio; models from 1224-1145, army from 1224-0802); md5sum of buildings/index.json 1bb26d05 (sha256sum 95284147). Machine: 4 processors.

## Order 1: `moments 01 --draw --seeds 3`

Players (of 7) who saw the step, seeds 1/2/3:

| step | corner | front | slab | lot | wing | quiet |
|---|---|---|---|---|---|---|
| saw it | 7/7/7 | 7/7/7 | 7/7/6 | 7/7/7 | 7/7/6 | 6/5/6 |

`wing`, share of its time in sight (more than half is needed):

| player | seed 1 | seed 2 | seed 3 |
|---|---|---|---|
| runs back (before: 41 %) | 51 % | 99 % | **44 %** |
| shoots elsewhere (before: 46 %) | 65 % | 0 %, counted as allowed refusal | 66 % |

The step does not fail, so I did not trace it second by second.

All misses of `quiet` (share of its 9.0 s in sight): runs back 47 % / 22 % / 10 % (seeds 1/2/3), shoots elsewhere 39 % (seed 2).

Near the lens: under 5 % in every step.

## Seconds to look at
Mission 01, act `run`; the time is where the lab's recording of the miss ends.
- seed 3, 0:55, runs back: `slab` only 38 % in sight
- seed 3, 1:21, runs back: `wing` only 44 %
- seed 2, 1:34, runs back: `quiet` only 22 %
- seed 1, 1:59, runs back: `quiet` only 47 %

## Left out
Nothing. Three seeds are few: one player more or less changes 6/5/6 to a pass or a fail of a seed.
