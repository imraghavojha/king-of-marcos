# Balance

**What this is worth.** Machines played this. They show what is broken, missing, too long or too hard for them. Whether it is fun they cannot say.

**Which game.** Commit b62c332c of `build`, no patch applied. On that commit the lab walks the **old** way, because the new walk is switched on by `?gait=2` in the address only. The numbers for the new walk come from its own branch, the ones for the old walk on the same commit (e0ef4115) are in `acts-old-walk.jsonl` and at the top of `STATUS.md` of the branch `cloud/green-tests`.

**How to read the table.**
- *Everybody gets to the end*: the players of the lab, who play the game wrongly for three minutes (walk back, sit, shoot everything, run for the border, split up, go straight into a later act and so on, see `tools/lab/README.md`), then somebody who cannot be hurt tries to finish from exactly where that left off. The one who behaves and the stranger, who does not see the marker, are among them. Each mission was played alone, to the last game, with 900 s of computing for each game so that none is cut off.
- *Can it be missed*: seven people at the big moment. One plays along, the others look away, stop, run back, shoot at something else, go down, stay behind. Missed means that a named part of it was in their sight for less than half of its time.
- *Whose*: the mission's author, unless the rule points at what all missions share (steps over 33 ms, over 40 KB/s, soldiers, checkpoints). "Place" is a spot in the city or in the mission's own building. Whoever looks first may find that it is the other one.
- *A tell*: a sound, a line or a movement that announces the blow. *Control taken*: net, hook, dogs, stun. `docs/GAMEPLAY.md` allows one in 20 s and never while somebody else strikes.
- One seed for each player so far. "Yes" means that nobody failed in this many games, no more.

## The sixteen missions

2026-12-24 21:32 UTC, commit b62c332c, lab build 0c89775d, 21 games, each played to its end. **Not played yet: 01-quiet-hours, 02-toll-road, 03-dine-in, 04-new-year, 05-still-water, 06-home-court, 07-high-water, 08-command-performance, 10-epiphany, 11-last-mile, 12-quiet-floor, 13-bus-loop, 14-office-hours, 15-open-gym, 16-first-day.**

| Mission | Written in | Everybody of the lab gets to the end, from wherever they had got to | Rules still broken, and whose | Big moment | Can it be missed? |
|---|---|---|---|---|---|
| 01-quiet-hours | acts, 6 | not played yet | | run | |
| 02-toll-road | acts, 7 | not played yet | | out | |
| 03-dine-in | acts, 10 | not played yet | | supper | |
| 04-new-year | acts, 5 | not played yet | | The tower | |
| 05-still-water | acts, 11 | not played yet | | hall | |
| 06-home-court | acts, 12 | not played yet | | board | |
| 07-high-water | acts, 10 | not played yet | | water | |
| 08-command-performance | acts, 13 | not played yet | | death, fall | |
| 09-top-down | acts, 13 | **yes**, 14 of 14 | moment missed 2x (author) | yes: lean | **yes**, by 2 of 7: runs back, stays behind |
| 10-epiphany | acts, 14 | not played yet | | star | |
| 11-last-mile | acts, 8 | not played yet | | none | |
| 12-quiet-floor | acts, 6 | not played yet | | fire | |
| 13-bus-loop | acts, 5 | not played yet | | tower | |
| 14-office-hours | acts, 6 | not played yet | | site | |
| 15-open-gym | acts, 9 | not played yet | | ride | |
| 16-first-day | acts, 5 | not played yet | | none | |

## Variety, control, warning, company

People who play it, nothing made easier, two seeds alone and one game each for two and four. Downs are for each player in ten minutes, alone · two · four.

| Mission | Groups with an idea | Control taken | Hits without a tell | Downs and waiting | To the end |
|---|---|---|---|---|---|
| 09-top-down | 3.5 different in a game, 3.6 in 10 min, 0x the same within two | 0x, 0 of 0 less than 20 s after the last; struck meanwhile 0x | 0 of 27, 17 not known | 0.5 · 0.0 · 0.3; waiting 27% · 30% | 4 of 4 |

## Every broken rule

| | Rule | Act | What | Where | Games | Whose |
|---|---|---|---|---|---|---|
| 09 | moment missed | lean | "hangs and falls" missed by whoever runs back, stays behind. runs back: "hangs and falls" in sight for 20% of the 16.4 s, more than half is needed | 136, -7, 64 | 2 | author |
| 09 | moment missed | lean | "hangs and falls, second player" missed by whoever stays behind. stays behind, second player: "hangs and falls" in sight for 7% of the 90.0 s, more than half is needed | 138, -7, 62 | 1 | author |
