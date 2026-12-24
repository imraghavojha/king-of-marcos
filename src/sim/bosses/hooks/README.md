# Changes elsewhere, each tried on its own and together

Made on the cloud machine in a private copy, because these files are not mine. `git apply src/sim/bosses/hooks/<name>` from the top of the project. No one needs another.

| Patch | Where | What it is for | Without it |
|---|---|---|---|
| `wounds.patch` | `src/sim/combat.ts`, one place in `wound()` | somebody at the head of the army loses no more than his next wound, in the engine itself | `basis.ts` puts it right one tick later. A death can then be sent to the clients that did not happen, if something of a mission kills him after his own turn |
| `yards.patch` | `content/missions/index.ts` | `?mission=yard-archivist`, `yard-rider`, `yard-herald`, `yard-escort` (the Herald guarded), `yard-champion` | nobody can open the yards |
| `12-archivist.patch` | mission 12, `blind.ts` and its test | the new fight in the place of the present one, with the old signals still sent for the pictures and sounds that know them | the present Archivist stays |
| `15-rider.patch` | mission 15, `works.ts`, `index.ts` and its test | when the line has broken, their captain comes himself; the act ends when he is beaten, or when the players walk on to the banner without beating him. Then he stays on his field | no captain in the field |
| `08-herald.patch` | mission 8, `show.ts`, `index.ts` and its test | once the play has stopped he writes the scenes; your machines still hurt him, one wound each (three instead of four); your follow spot becomes his page | the present Herald stays |

The three for missions change how long an act is and what its tests say. That is for their authors to want or not to want.

Seen in the lab: in mission 12 one can go past the Archivist without fighting him, as before. In mission 15 a player who had run about for three minutes first never met the captain.
If he has to be beaten, the act after him needs `enter: 'done'`. I left that to you, because it takes away a way round.

They fit `build` as merged on the night of December 24 (52c317e), with its armour, doors and bands. Where a mission has gone on since then, `git apply --3way`.
