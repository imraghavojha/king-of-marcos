# Handover: too easy (02 to 07)

Branch `cloud/too-easy`, on `origin/cloud/next` plus `pressure` (a06459f2, 743baaa7). Why nobody went down is on
`docs/handoff/too-easy/page.md`. Orders, proof and questions are in `STATUS.md`.

## What holds
| mission | commit | what changed | one game, downs before → after |
|---|---|---|---|
| 04, three and four | c9d77db8 | no wound given back in the middle of a round | four 0 → 3 |
| 06 | a76f2c2a | both ends of the stand at once, no bandage while somebody is on them | alone 0 → 0 and 1.0, four 0 → 0.5 |
| 02 | 71be7f36 | whoever comes for the batteries walks up and runs only from 26 m; alone the quick ones | alone 0 → 0, four 1.0 → 2.5 |
| 07, three and four | 5b75ae3a | far men run from the wall, more near ones stay, both groups of `bed` and `drum` at once | four 0 → 0.4 |
| 03 | bbea7f64 | first group sets off when `house` begins and has room; company in twos for three and four | alone 0.8 → 0.8, four 0 → 0 |
| 05 | none | the quiet one, question to the lead in STATUS | |

These are single games: they show a direction and nothing more. The count of the testers decides.

## What is next, in this order
1. The counts: orders 1 to 5 in `STATUS.md` (04, 06, 02, 07, 03). Those in the goal go in, each commit by itself; the others stay out or get one more change.
2. 03, 07 and 06 with four, if the count finds them short: the places to begin are below.
3. 05 only after a word from the lead (question in `STATUS.md`). Nothing has been begun there.

Nothing is half done, and nothing is uncommitted.

## What I expect of the count
- 04 and 02 with four: in the goal or near it.
- 06 with four, 07 with four and 03 with four: better, probably still short. Next steps, if wanted:
  - 03 four: `house` lasts 24 s for each of them and twelve men stand within 25 m without a blow. Whoever comes through the
    windows (beats `windows` 17 s, `sides` 26 s) could come with the first group.
  - 07 four: from `tide` on nobody is near for 50 to 60 s of every minute. That is the pause the mission wants, so the rest
    has to come from `bed`, `dam` and `drum`. `dam` took 2 minutes instead of 1 in my game: look at that in the count.
  - 06 four: `home-court/people.ts`, table `nights`.

## What I learnt
- A `send` waits up to 20 s for room (`src/sim/acts.ts`, `arrivals()`), and awake men far away are counted. Whoever sends a
  group and does not see it: look at `hunters(g)` against `limitOf(g) * 1.4` first.
- `breath` holds everybody back as well (03 `house`: 14 s, wanted).
- "Put at the goal" in 02 `fare` alone is the length of the scene (129 s), not a fault.
- Red before me: toll-road "whoever ends up on foot under the new bridge…", since the two commits of `pressure`.

## Tools
- `node --experimental-strip-types tools/lab/zz-easy.ts <mission> <players> <seed>`: one game, numbers a minute for each act, and
  `print`, which is the same only if the game is the same to the last number.
- `tools/lab/zz-men.ts`, same arguments: each group, how near it came, how many died before a blow.
- Slow test files: split them with `--test-name-pattern="/^[a-k]/"` and `"/^[^a-k]/"` and run the parts side by side.
