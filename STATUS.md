state: ready
step: nobody loses his gun for good any more. Two commits, on top of cloud/second-step. The second can wait.

## Take over
A. `8c84b86e` the game: src/sim/guns.ts (new), src/sim/{combat,players,index,specialists,state}.ts, src/shared/{types,codec}.ts, tests/sim/guns.test.ts
B. `19802de1` the lab's player: tools/lab/person.ts, tests/lab/person.test.ts (needs A)

What A does
- A dropped gun knows whose it is (`owner` on the pickup, optional). Whoever is up again, by himself, helped by a friend, stood up by the mission, back from the dead or after a restart, has his own gun back in his hand if it lies within two metres and no wall is between. It is loaded as it always was when taken from the ground. Further away it stays, and he takes it with the use key. With two like it in reach he takes his own first.
- By hand anybody can still take anybody's gun, as before.
- A restart, with or without acts, gives everybody: the guns of the save, those he was already missing in it, and those he has come by since. Each has a full magazine. The gun leaves the ground, or the sack of the looter who had it.
- The hand does not reach down: there is no drawing for it in the client, only the sound of taking a gun, which plays. The gun is simply back in the hand.
- The owner is not sent over the network. The packets are the same size as before.

Missions that begin without guns or take them away, and how they are told apart
- `weapons: []` with acts (01, 04, yard/hunted): who has no gun at all in the save begins without one again, and what he found since lies where it lay. Once a save knows him with a gun, the new rule holds.
- `sidearm: false` (04, yard/hunted): nobody drops anything there, so a restart gives back what was saved and nothing found since.
- Lowered weapons (`weaponsLowered`: 02, 03, 04, 06, 08, 09, 10) are a switch of their own in the save and are not touched. No mission takes a gun out of a player's kit.

## Tested
- Types clean. tests/sim 913 of 913, tests/net 96 of 96, tests/lab 184 of 184, tests/missions of 03, 10, 14 and 16 389 of 389. Nothing is red.
- All 19 new tests in tests/sim/guns.test.ts and all 3 in tests/lab/person.test.ts are red on the old code. The rules about whose gun it is, missions without guns, the lent pistol, guns on the ground, arm's length, distance, driving and giving up were also taken out one at a time: a test went red each time.
- The reported case in all 16 real missions, played by a script: fall with every gun, save without them, restart. Before: only the pistol and what cannot be dropped, in the 12 missions where a gun can be dropped at the start. Now: all guns, loaded, none left on the ground (in 09 one hunting rifle lies there, it is the mission's own). In 01 and 04 he starts bare, in 03 and 10 with lowered weapons: nothing is dropped there at the start.
- Whole games, all finished: 14 alone seed 2 in 9:36, seed 3 in 8:24; 01 with four, seed 1, in 8:09. None of them had a restart.

## What has to be counted
- Downs. These three games are below the bar, and so are the same three on the old code: 14 alone 0.6 in ten minutes (0.5 before, bar 1 to 2.5), 01 with four 0.3 (0.6 before, bar 2 to 4.5). Far too few games to say whether A or B changes it.
- 14 alone over many seeds: restarts, rounds left before a fall, how often he walks off without his rifle.
- With B: time lost and downs on the way back to the gun.

## Pictures, please
None.

## Needs from others
- Existing fault, not touched: in missions without a pistol (11, 13, 14, 15, 16) the pistol that comes out at a fall gets a slot the client does not know about. A gun found after that has another number on the host than on the player's machine, so the key for it can bring out the pistol. src/client/core/game.ts keeps its own list from `pickup` events.

## Open
- If a friend took my gun before the save, the restart gives me one and he keeps his: two of it. The other way one of us would be left with a pistol.
- If a mission lays a gun down only after the save (01 `run/door`), it does so again after the restart, although he has it already. Taking it gives rounds.
- A save from before does not say whose gun lies there. The restart gives the gun back all the same, and the old one stays on the ground.
- Decided here: a gun found since the save comes with the reserve it has when found; the pistol that only comes out at a fall is not kept through a restart unless it was in the save. The lab's player goes back from 20 m, from 8 m with enemies in view, and nobody may stand within 3 m of him or the gun.
