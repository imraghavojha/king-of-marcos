# Changes elsewhere, each tried on its own and together

Made on the cloud machine in a private copy, because these files are not mine. `git apply src/sim/bosses/hooks/<name>` from the top of the project. No one needs another.

| Patch | Where | What it is for | Without it |
|---|---|---|---|
| `wounds.patch` | `src/sim/combat.ts`, one place in `wound()` | somebody at the head of the army loses no more than his next wound, in the engine itself | `basis.ts` puts it right one tick later. A death can then be sent to the clients that did not happen, if something of a mission kills him after his own turn |
| `12-archivist.patch` | mission 12, `blind.ts` and its test | the new fight in the place of the present one, with ten nooks between the shelves. The two novices stay: whoever they see with a lamp, he hears of. The old signals are still sent for the pictures and sounds that know them. No `lamps` yet: that would need props of yours | the present Archivist stays |
| `15-rider.patch` | mission 15, `works.ts`, `index.ts` and its test | when the line has broken, their captain comes himself; the act ends when he is beaten, or when the players walk on to the banner without beating him. Then he stays on his field. Four racks with timber round them stand there from the beginning (`structures: timber`), and one to four riders keep at his side | no captain in the field |

The two for missions change how long an act is and what its tests say. That is for their authors to want or not to want.

Seen in the lab: in mission 12 one can go past the Archivist without fighting him, as before. In mission 15 a player who had run about for three minutes first never met the captain.
If he has to be beaten, the act after him needs `enter: 'done'`. I left that to you, because it takes away a way round.

They fit `build` at 8529f1c. The timber in 15 stands clear of the way of the new ride. The two for mission 8 are gone: its author has the Herald in `fight.ts` now, with lessons of their own. Where a mission has gone on since then, `git apply --3way`.
