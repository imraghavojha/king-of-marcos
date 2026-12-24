# Changes elsewhere, each tried on its own and together

Made on the cloud machine in a private copy, because these files are not mine. `git apply src/sim/bosses/hooks/<name>` from the top of the project. No one needs another, except that `08-herald.patch` goes on top of `08-staff.patch`.

| Patch | Where | What it is for | Without it |
|---|---|---|---|
| `wounds.patch` | `src/sim/combat.ts`, one place in `wound()` | somebody at the head of the army loses no more than his next wound, in the engine itself | `basis.ts` puts it right one tick later. A death can then be sent to the clients that did not happen, if something of a mission kills him after his own turn |
| `12-archivist.patch` | mission 12, `blind.ts` and its test | the new fight in the place of the present one, with ten nooks between the shelves. The two novices stay: whoever they see with a lamp, he hears of. The old signals are still sent for the pictures and sounds that know them. No `lamps` yet: that would need props of yours | the present Archivist stays |
| `15-rider.patch` | mission 15, `works.ts`, `index.ts` and its test | when the line has broken, their captain comes himself; the act ends when he is beaten, or when the players walk on to the banner without beating him. Then he stays on his field. Four racks with timber round them stand there from the beginning (`structures: timber`), and one to four riders keep at his side | no captain in the field |
| `08-staff.patch` | mission 8, `show.ts`, `machines.ts`, its test, `SIGNALS.md` and a few lines in `src/client/stage/missions/08.ts` | the Herald as he is today, but he teaches before he kills. The staff goes up first (1.6 s the first time, 0.7 s later), and whoever leaves is not hit. His light takes 2.2 s to choose somebody the first time. The first of each leaves 25 health. Staff and weight never together, 4 s of peace after the first of each and 2.4 s later | two attacks without a lesson: the staff without any warning, and 48 points from the weight on top of it. Replayed beside his desk: 92 points within 4.3 s |
| `08-herald.patch` | mission 8, `show.ts`, `index.ts` and its test | once the play has stopped he writes the scenes; your machines still hurt him, one wound each (three instead of four); your follow spot becomes his page | the present Herald stays |

The three for missions change how long an act is and what its tests say. That is for their authors to want or not to want.

Seen in the lab: in mission 12 one can go past the Archivist without fighting him, as before. In mission 15 a player who had run about for three minutes first never met the captain.
If he has to be beaten, the act after him needs `enter: 'done'`. I left that to you, because it takes away a way round.

They fit `build` at 8e9ab0e. Where a mission has gone on since then, `git apply --3way`.
