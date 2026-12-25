# joined-a (tester-k)

(verdict sentence comes with parts 1 and 2 complete)

Commit c1bee71e, clean worktree. Pack: core and meshes from release cloud-inputs-1224-1715 (other parts from 1223-1917, 1224-0802, -1021, -1145, as tools/cloud/inputs.json names them). sha256 of assets/built/city/buildings/index.json: 6c0f61d8. Seeds 1, 2, 3. One count at a time on 4 processors. Raw lines: answers/joined-a/.

## Part 1: moments (--draw)
| Mission | Seen by, per step, seeds 1/2/3 | Result |
|---|---|---|
| 16 | light 7/5/7, goes 7/7/7, silence 7/7/7, meet 7/7/7, crush 7/7/7, hand 7/7/6, hold 7/7/7, turns 7/6/7, look 6/6/7 | all steps pass the 6-of-7 bar; finish step `turns` OUTSIDE (nobody may miss it) |

16, who misses:
- `turns` (finish step, nobody may miss): runs back, seed 2, in sight 38 %.
- `light`: seed 2 only: shoots elsewhere 4 %, goes down 49 % (after the fall). Seeds 1 and 3 nobody.
- Also: `look` runs back seed 1 13 %, seed 2 20 %; `hand` stays behind (second player) seed 3, never larger than 22 % of picture height.
