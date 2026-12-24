state: working
step: habits.ts and answers.ts are built to sections 2 and 3 of docs/DIRECTOR.md, their tests pass. Now the eight bots with one habit each, then the lab

## Take over

Nothing but the interface yet (`src/sim/choice/INTERFACE.md`). The rest follows when the bots have played.

## Where I depart from the design, and why

- **Stakes and a rope across the way**: the simulation has no object for either, and the client has nothing to draw. Until there is one, a block of spears stands on the road (wheels), and dogs with spears stand in the lane (run). What the player has to do is the same: get out and come from the side, or take another way.
- **"Nobody walks in a shield wall" (blast)**: the wall is formed by pressure.ts for each player, not for each group. While a group that keeps apart is near, nobody forms one.
- **Officer**: all by gestures. While the coat shouts, the others hold their blows for a second. Then they turn their heads to the real one. It needs no voice, but a voice would make it clearer.
- **run, wheels**: these groups need a place on the way of the player. If the director finds none for three seconds, an ordinary group comes, so that no answer makes the fight quieter.

## Open

- `choice.ts` and `difficulty.ts` are untouched and equal to origin/build. My old versions are in `src/sim/choice/offer/` with notes on top.
