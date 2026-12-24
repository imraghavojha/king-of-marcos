# Changes elsewhere, each tried on its own and together

Made on the cloud machine in a private copy, because these files are not mine. `git apply src/sim/bosses/hooks/<name>` from the top of the project. No one needs another.

| Patch | Where | What it is for | Without it |
|---|---|---|---|
| `wounds.patch` | `src/sim/combat.ts`, one place in `wound()` | somebody at the head of the army loses no more than his next wound, in the engine itself | `basis.ts` puts it right one tick later. A death can then be sent to the clients that did not happen, if something of a mission kills him after his own turn |
| `12-archivist.patch` | mission 12, `blind.ts` and its test | the new fight in the place of the present one, with ten nooks between the shelves. The two novices stay: whoever they see with a lamp, he hears of. The old signals are still sent for the pictures and sounds that know them. No `lamps` yet: that would need props of yours | the present Archivist stays |
| `15-rider.patch` | mission 15, `works.ts`, `index.ts` and its test | when the line has broken, their captain comes himself; the act ends when he is beaten, or when the players walk on to the banner without beating him. Then he stays on his field. Four racks with timber round them stand there from the beginning (`structures: timber`), and one to four riders keep at his side | no captain in the field |

**`15-pens.patch` is the newest, for `build` at c18095e3.** Mission 15 has the captain in a version of its author's own, and there not only the fourth pen is missing but all four. The patch puts them in (`works.ts`, `index.ts`: `structures: timber`) and moves the fourth one, there and in the yard. It stands at `[-1218, 26]` and neither at `[-1216, 6]`, which is in the way of the herd, nor at `[-1222, 34]`, which I had named: the ride goes right through that one, and the ground falls 2.7 m under it. All four are 5 m or more from both ways. `15-rider.patch` is out of date.

**For the new way of moving, for the state of cloud/moving-bodies at c386eed1.** They need `../way.ts`, so they go in after this branch. Each one fits alone, all four fit together. Figures: `../GAIT.md`, at the end.

| Patch | Where | What it does | Without it |
|---|---|---|---|
| `03-gait.patch` | mission 3, `boss.ts` | the ladle is announced as long as its 2.5 m need, and he is open afterwards for 1.73 s | he is ready again (0.90 s) before a knife is there (1.03 s) |
| `04-gait.patch` | mission 4, `champion.ts` | the same for his sword; the first charge that meets somebody leaves 25 health | whoever walks at him and needs 0.4 s is hit by 23 blows of 100 instead of 1 |
| `10-gait.patch` | mission 10, `captain.ts` | sword, rest and knees are longer by the way out of 5.3 m; pushes through `shove`; the first blow leaves 25 health | from 2.5 m nobody gets out on foot; 79 of 100 hit at 0.25 s |
| `12-gait.patch` | mission 12, `blind.ts` | the staff is announced longer by the way out of 1.9 m; the first blow leaves 25 health. Not needed with `12-archivist.patch` | not even a dive after 0.25 s gets anybody out |

With the old way of moving they change nothing but the lesson.

The two for missions change how long an act is and what its tests say. That is for their authors to want or not to want.

Seen in the lab: in mission 12 one can go past the Archivist without fighting him, as before. In mission 15 a player who had run about for three minutes first never met the captain.
If he has to be beaten, the act after him needs `enter: 'done'`. I left that to you, because it takes away a way round.

They fit `build` at 692cf61. The two for mission 8 are gone: its author has the Herald in `fight.ts` now, with lessons of their own. Where a mission has gone on since then, `git apply --3way`.
