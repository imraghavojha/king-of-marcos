state: ready
step: all eight groups work, as plans of the frame in `src/sim/bands.ts`. Still running: `npm run lab -- all`, before and after
## Take over
- All of `src/sim/groups/` (replaces the empty `index.ts` that came with the frame), `content/missions/yard/groups.ts`, `tests/sim/groups-*.ts`.
- Safe to take without the hooks: a band with one of these plans is then a band of ordinary soldiers. Then the four small hooks:

      for p in src/sim/groups/hooks/*.patch; do git apply $p; done

- Then play `?mission=yard-wall`, `yard-drum`, `yard-riders`, `yard-engineers`, `yard-hookmen`, `yard-archers`, `yard-falcon`, `yard-smoke`.
- For the director: `src/sim/groups/README.md`, the interface, goals, signals and how to choose. Sources: `src/sim/groups/SOURCES.md`.
- Since the last `ready`: my own list of bands, my `control.ts` and seven of my eleven patches are gone, because the frame has all that. Names changed with it: signals are `band/<id>/<state>` (before: `group/…`), and `groups.enrol` is `formBand(g, id, slots)`.
## Tested
- `node --test tests/sim/groups-*.test.ts`: 85 of 85. They apply the patches to a copy in the temporary folder as long as `army.ts` does not have them, so they also show that the patches fit. For each kind: what is heard and seen before the first wound and how long before, what a step aside or going away does, at least two ways to break it, the same after a save in the middle, one to four players on three levels, somebody who joins late, at least 15 s for whoever does nothing.
- All other `tests/sim/*.test.ts`: 330 of 330, on `build` alone and on `build` with the hooks (run before the last small change in `groups/`, which only plans use).
- Type check: only `tests/missions/c-pilot.ts(5,10)`, which was there before.
- Cost, 4 players, 300 awake, `tests/sim/tick-cost.ts`: mean 0.98 ms, p95 1.28 on `build`, the same with the hooks and no group. With one group 1.02 / 1.35, two 1.09 / 1.45, about twelve at once 1.34 / 1.78. So two at once stay under 1.5 ms, twelve do not.
- In the save about 0.5 to 0.9 kB for each group. In the snapshot nothing new: clients see men, mantlets, smoke, birds and signals.
- On the real map: all eight yards run. Sent into 01, 03, 07, 13 and 15 at the start of the mission, seven kinds each (the shield wall in 01, 03, 07 and 13, before the change of frame): in the open places they arrive, form and strike. Inside the building of 01 most give up formation and go on as single men. Smoke does not work in 07 and 13, because there is a storm; `fits` says so.
- Shield wall, 16 games each: whoever waits until it opens needs 10 shots with the carbine, whoever shoots at the shields 41. With the pistol 12 of 16 win against 3 of 16.
- LAB: still running, see `step`.
## Pictures, please
Afternoon, clear, the player at [1458.5, -37, -240], looking north. The first group stands there 3 s after the start. One film of 45 s with sound for each yard, without shooting, answers most:
1. `yard-wall`: camera [1458.5, -35.4, -240] towards [1458.3, -36, -266]. Does everybody see at a glance when it is open?
2. `yard-drum`: the same camera. Does one see the shields part, and who the drummer and the officer are, without being told?
3. `yard-riders`: camera [1458.5, -33, -236] towards [1440, -36, -250]. Is it clear in time that the riders at the side are the danger and not the spears?
4. `yard-engineers`: does the mantlet simply appearing after the hammering look wrong? If so it needs a half-built state.
5. `yard-hookmen`: is the man with the rope readable at 11 m? He uses the pose `throw`.
6. `yard-smoke`: is the second of silence before the cry really quiet, or does other noise cover it?
## Needs from others
- **Soldiers:** the four patches, 25 changed lines without comments and context. `bands.ts`: `Plan.tick` (every tick) and `Plan.moves`. `army.ts`: one line. `index.ts`: `groupsTick(this)` near the end of a tick. `content/missions/index.ts`: the yard.
- **Sound:** groups borrow sounds of other scenes, all signals but these three are heard. `blade/turn/group`: the rope turning over his head, about twice a second, has no rule. `band/drumOfficer/silence`: the drum stops, everybody gasps. `band/drumOfficer/striking`: a roll. The loop in `host.ts` starts at any moment; if it began at `band/drumOfficer/beat`, feet and drum would be together.
- **Client:** a bolt that ends in a mantlet is gone in the simulation and followed by `impact`. The picture may let it fly on.
- **`director-learns`:** `fits`, `danger`, `again` and `takes` on the cards. Please ask `fits` for the place where they will fight.
- **Whoever owns items and animals:** meat for the dogs and a horse one can take do not exist in the game, so these two answers of the table do not either.
## Open
What I could not judge:
- Whether any of it is fun, or frightening. Bots show that it works, can be beaten and leaves time.
- What it looks and sounds like. Nobody has seen or heard it.
- Whether 40 m is enough to tell the eight apart. The tests only show that the shape, the sound and the state change in time.
- With a shotgun or carbine most groups fall in 5 to 15 s to somebody who aims well from the first moment. That is what guns are here, but then the idea is hardly seen. It wants a person to say whether they should come from behind something.
What is not there:
- Engineers build only mantlets, no stakes and no platform. One can walk through a mantlet, as through all of them.
- Naming the officer: nobody shouts who he is, he can only be seen pointing.
- Wind is only the weather `storm`.
- Goals: a group goes to the thing and holds the place. It does not set fire, open doors or carry anything away.
