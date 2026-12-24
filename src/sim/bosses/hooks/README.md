# Changes elsewhere, each tried on its own and together

Made on the cloud machine in a private copy, because these files are not mine. `git apply src/sim/bosses/hooks/<name>` from the top of the project. No one needs another.

| Patch | Where | What it is for | Without it |
|---|---|---|---|
| `wounds.patch` | `src/sim/combat.ts`, one place in `wound()` | somebody at the head of the army loses no more than his next wound, in the engine itself | `basis.ts` puts it right one tick later. A death can then be sent to the clients that did not happen, if something of a mission kills him after his own turn |
| `12-archivist.patch` | mission 12, `blind.ts` and its test | the new fight in the place of the present one, with ten nooks between the shelves. The two novices stay: whoever they see with a lamp, he hears of. The old signals are still sent for the pictures and sounds that know them. No `lamps` yet: that would need props of yours | the present Archivist stays |

The two for mission 15 are gone: the captain, his four pens and `structures: timber` are in its `field.ts` now. The fourth pen stands at `[-1218, 26]`, there and in the yard: `[-1216, 6]` is in the way of the herd, and at `[-1222, 34]` the ride goes right through it and the ground falls 2.7 m under it. All four are 5 m or more from both ways.

The one for mission 12 changes how long an act is and what its tests say. That is for its author to want or not to want.

Seen in the lab: in mission 12 one can go past the Archivist without fighting him, as before.
If he has to be beaten, the act after him needs `enter: 'done'`. I left that to you, because it takes away a way round.

They fit `build` at 692cf61. The two for mission 8 are gone: its author has the Herald in `fight.ts` now, with lessons of their own. Where a mission has gone on since then, `git apply --3way`.
