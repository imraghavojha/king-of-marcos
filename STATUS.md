state: ready
step: diving, all six points: movement with collision and prediction, breath and pockets of air, the army and the lab, the camera and the depth of the eye

## Take over

Swimming under water as a part of the engine. **`src/sim/DIVING.md`** says how to use it, what it does, what was measured, and what was taken from which game.

- New: `src/shared/dive.ts`, `src/sim/dive.ts`, `tools/lab/dive.ts` (beside the lab's files, so that those need only a few lines), `tests/sim/dive.test.ts`, `tests/net/dive.test.ts`.
- Changed in files of others, a few lines each: `movement.ts`, `sim/index.ts`, `players.ts`, `mission.ts`, `client/core/{level,camera,context,game}.ts`, `tools/lab/{route,players,person}.ts`. The same as patches, one per owner: `src/sim/dive-hooks/`. `state.ts` needed nothing.
- No mission uses it yet. **Mission 5 can now**: its theatre carries people along lines "until the engine can dive". With `dive: [areas.theatre]` they swim there themselves, and its three tin boxes work as they are, without `pockets`. All six of its lines are ways a bot finds in one breath. What is left for its author: the scripts that wait for `dived/…` and `p.stunt` have to ask for `p.under` or the place instead.

**For missions 5 and 7, before a room is drawn: no water on the map is deeper than 4.03 m.** The spring has 3.95 m. See "Needs from others", first point, and DIVING.md for what works without digging.

## Tested

- **Without `dive` nothing changes, to the last digit.** All 16 missions, and 5 and 7 (and what else has acts there) from each of their acts: 30 runs of 40 s with two bots, the whole state hashed every second, against a clean copy of `build` at e94549d5. 30 of 30 the same, 6558 ticks of them swimming. The same at 77ac5f7 with 24 runs of 60 s.
- `tests/sim/dive.test.ts` 23 and `tests/net/dive.test.ts` 2, all pass. On a line of 150 ms with lost packets the server does not pull a diver at all in a minute; beside moving pieces by 4 cm at most.
- The patches: each alone and all together on a clean copy of `build` at e94549d5, with types and the 25 tests.
- The whole suite: running on the merged state, result follows here.

## Pictures, please

No picture of this exists. Three would decide something, in mission 5 with `dive: [areas.spring]` added:

1. Going down at the spring, one short film from the surface to the bed: does the change of the lens through the surface look like going under, or like a cut?
2. From the bed up to a hull or a lantern: can one tell where up is?
3. Close to the bed, looking up and looking down: is the swimmer in the picture, or does the lens sit in his neck?

## Needs from others

1. **Whoever owns the ground** (missions 5 and 7 wait for it): the bed of the lake lower where a hall is to stand. `cutGround` already lowers hills for interiors, from `cuts` in the city index; I have not tried whether it serves under water. Without it: a box of water with a level *above* the lake, which is a flooded building.
2. **`src/sim/heave.ts`**, one word: `dive-hooks/wish-heave.patch`. Worked round meanwhile.
3. **`src/client/characters/players/animator.ts`**: `dive-hooks/wish-animator.patch`, for somebody a wave takes under water. And the body of a diver should lie along his way: `p.under` says when, `p.velocity` where to. Today he is drawn with the swimming clip, level, whichever way he goes.
4. **The picture**: `ctx.local.depth`, metres of water above the lens. Nothing uses it yet, so under water still looks like air.
5. **The display and the ear**: `breathOf(state, mission)` from `src/shared/dive.ts`, 1 to 0. `state.air` is absent while his lungs are full. Nothing shows it yet, so today a player finds out by losing health.
6. **The lab**: the fault with swimmers in `Body.go` that the author of mission 5 reported is still there for missions without `dive`. Mending it changes what the bots do in missions 5 and 7, so it is for its owner.

## Open

- Nobody has played it. Speeds and times are those of the brief; whether 14 s frighten or annoy is for a person with a keyboard.
- The study rests on excerpts of a web search. No page could be opened from here. About Uncharted 4 nothing useful was found, and Tomb Raider 2013 has no swimming.
- Soldiers stand still while everybody is under. They do not search the water, and they do not wait at the place where he went down.
- Explosions set off by players' own charges are not kept out of the water; what flies and what burns is.
- From my last job, still missing in `build`: the fourth pen of the rider at `[-1222, 34]` instead of `[-1216, 6]` (commit dbe1529; numbers in 1d359cd). Harmless while mission 15 uses the captain without pens.
