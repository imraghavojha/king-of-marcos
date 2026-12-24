state: done
step: diving, all six points: movement with collision and prediction, breath and pockets of air, the army and the lab, the camera and the depth of the eye

## Take over

Swimming under water as a part of the engine. **`src/sim/DIVING.md`** says how to use it, what it does, what was measured, and what was taken from which game.

- New: `src/shared/dive.ts`, `src/sim/dive.ts`, `tools/lab/dive.ts` (beside the lab's files, so that those need only a few lines), `tests/sim/dive.test.ts`, `tests/net/dive.test.ts`.
- Changed in files of others, a few lines each: `movement.ts`, `sim/index.ts`, `players.ts`, `mission.ts`, `client/core/{level,camera,context,game}.ts`, `tools/lab/{route,players,person}.ts`. The same as patches, one per owner: `src/sim/dive-hooks/`. `state.ts` needed nothing.
- No mission uses it yet. **Mission 5 can now**: its theatre carries people along lines "until the engine can dive". With `dive: [areas.theatre]` they swim there themselves, and its three tin boxes work as they are, without `pockets`. All six of its lines are ways a bot finds in one breath. What is left for its author: the scripts that wait for `dived/…` and `p.stunt` have to ask for `p.under` or the place instead.

**For missions 5 and 7, before a room is drawn: no water on the map is deeper than 4.03 m.** The spring has 3.95 m. See "Needs from others", first point, and DIVING.md for what works without digging.

## Tested

- **Without `dive` nothing changes, to the last digit.** All 16 missions from the start, and missions 5 and 7 from each of their later acts too: 30 runs of 40 s with two bots, the whole state hashed every second, against a clean copy of `build` at e94549d5. 30 of 30 the same, 6558 ticks of them swimming. The same at 77ac5f7 with 24 runs of 60 s.
- `tests/sim/dive.test.ts` 23 and `tests/net/dive.test.ts` 2, all pass. On a line of 150 ms with lost packets the server does not pull a diver at all in a minute; beside moving pieces by 4 cm at most.
- The patches: each alone and all together on a clean copy of `build` at e94549d5, with types and the 25 tests.
- The whole suite on the merged state: 1807 pass, 24 are skipped, 27 fail. **All 27 fail in the same way on a clean copy of `build` at e94549d5**, so none is from here. tools/cloud/setup.sh said NOT READY for the same reason. `whoever runs across the floor is found` is a test of my Archivist from the last job; I have not looked into it.

<details><summary>The 27</summary>

- 01-quiet-hours staging cues have a description
- 01-quiet-hours starts from any act without stale props
- 02-toll-road staging cues have a description
- 04-new-year staging cues have a description
- 10 both ladders carry a player between street and roof
- 12-quiet-floor starts from any act without stale props
- 14-office-hours staging cues have a description
- 16-first-day staging cues have a description
- a driver turns a boat under walking passengers and a guard on deck
- a hard wake breaks the patrol stealth route and the boat remains usable
- a pedestrian cannot walk through an empty sedan, and lands on the roof from above
- a shot brings the nearest, up to the limit, and the others as those fall
- blackout, toppling, active shot points, repeated signals and moving props
- each watch responds at most once and a broken hull leaves an exit
- life: the light on the roof sends the riders away, and the keys call the others to the car
- one is carried over the shoulder wherever the other goes, and is let down beside him
- one player who leaves takes the mission along and leaves the others in peace
- taking the glass boat early trades the keys for a pursuit
- tests/stage/people.test.ts
- the civilian wrist solves for a world grip on a rotated character without stretching
- the people of mission 1 are drawn when the real stage plays the real mission
- the propeller cannot foul outside the drifting zone or strand a drifting crew
- the searchlight passes above a crouched player in the hall
- then they are given real swords: guns are up at once, it ends by itself, and it is a play again after it
- wardrobe is metre scale after skinning away from the world origin
- way out: front
- whoever runs across the floor is found

</details>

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
