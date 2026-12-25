# Handoff: mission 7, High Water (25 December, branch `cloud/play-07`)

## 1. Who and what
You carry on mission 7, `07-high-water`: a dam, a flood, a lake where people are fetched by boat. The job was the gameplay pass on its three tame acts, `dam`, `tide` and `drift`; all three are done, no act is half built.

- **Yours:** `content/missions/07-high-water/`, `tests/missions/water*.test.ts`, section 07 of `content/missions/SIGNALS.md`, `STATUS.md` on this branch. `NOTES.md` there explains every file, second and metre; read it first.
- **Others add to it too:** `src/client/stage/missions/07.ts`, only small changes in commits of their own.
- **Not yours:** everything in `src/sim`, `src/shared`, server, transport, prediction, `src/client/audio`, `tools/lab`. What you need there goes into `STATUS.md`, "Needs from others".
- **Agreed:** nothing changes in the big moment (`moment.ts`, `letRampGo`). The coordinator takes commits out of this branch, act by act.

## 2. Finished
| Commit | What | In `cloud/next` |
|---|---|---|
| `fe97018f` | my finished mission on the new walk | yes, checked by content |
| `77991eac`, `77bf9cab` | `dam`: the crew hammers pins back in; the arrow from drum to pin | yes, as `c272d1a8`, `79c70778` |
| `aaf7d31a`, `a2ecf12e` | `tide`: men on the edge of the door, crossbow on the roof, tree, car | yes, as `c240235e` |
| `e36705e9`, `3b8e523e` | `drift`: the pontoon, two ropes, the hook, the roof of the bus | **no, still to be taken, both together** |
| `b689b7e5` | `cloud/next` (`fcee624e`) merged in | |

Whole games, eight alone and four with four, before -> after, **all measured before that merge**:

| | attacked alone | health a minute alone | attacked, four | longest nothing alone |
|---|---|---|---|---|
| `dam` | 8.5 -> 8.1 % | 35 -> 23 | 6.2 -> 9.3 % | 2 to 22 -> 3 to 26 s |
| `tide` | 0 -> 8.6 % | 0 -> 15 | 0 -> 1.2 % | 25 to 35 -> 7 to 20 s |
| `drift` | 0 -> 5.1 % | 0 -> 28 | 0 -> 0.2 % | 16 to 18 -> 11 to 32 s |

All twelve finish and save the bus. Downs per ten minutes 0.79 -> 0.94 alone, 0.25 -> 0.28 with four. Tests after the merge: 122 of 123, type check clean. More in `STATUS.md`.

**On the merged state the lab's newest player loses the bus, and that is not the act.** Played there from act `horse` on:
| Level | Lab player | Bus saved |
|---|---|---|
| `cloud/next` without my `drift` | new | 0 of 2 |
| mine, merged (whole games) | new | 0 of 2 alone, 1 of 2 with four |
| mine, merged | the one of `12bb555c` | 4 of 4 (3 alone, 1 with four), first cut after 21 s alone as before |

Cause: `flees()` / `steer()` in `tools/lab/players.ts` (`fad5b1aa`). He leaves the wheel only when his goal has kept still for two thirds of a second, and the bus drifts.

## 3. Half done
Nothing in the code. **Very next step:** once the lab's player gets up beside a goal that drifts along with him, measure all three acts again, eight games alone and four with four, and put the numbers into `STATUS.md`. Then what the coordinator orders. Do not start an act unasked. Do not touch the ramp (its test fails on purpose, see 5), and do not resume the critiques of missions 9 to 12: the coordinator stopped them.

## 4. Orders that still hold
From the coordinator, in their words:
- "So change nothing in the big moment itself." "Nothing in src/sim or src/shared; what you need there goes into STATUS.md under Needs from others, with place and reason."
- "For every act: first find out why the planned danger does not arrive. If it is a fault, repair it, measure again, and perhaps you are done." Eight games alone, four with four, before and after. "Then the disobedient ones: one who runs past, one who stands still, one who goes back, one who shoots at once."
- "Hand over act by act: a finished act is one commit that can go into build by itself, named at the top of STATUS.md under Take over with its files and its numbers before and after." "New spoken lines only if the act cannot be understood without them; list them."
- "Whoever wants to touch the engine or the director (src/sim: director, acts, population, answers, crew, big, land, navigation; also server, transport, prediction) asks first, under "Needs from others" in STATUS.md: mission, act, what should happen, what happens now." "quiet: 'no waves' and send with a plan often do it without any change."
- "A step of a big moment needs 5 s from its first sound to its end, or 3.5 s if it begins where people look already or a warning has drawn the view there. It passes if six of seven see it in two of three seeds." (`docs/SETPIECES.md`)
- People who run for their lives: `src/client/stage/panic.ts`, newest state `cloud/residents-next` `3f50461d`, "use that one", "as a commit of its own". It is not in this branch; an older one is. Check a plan with `node --experimental-strip-types --no-warnings tests/stage/panic-walls.ts <mission> <module with export const plan> [act]`. It knows no water in 7. None of my three acts has a crowd that flees.
- "Push only to that branch, whatever other branch name the session suggests. No pull requests." Never force-push. No `*.glb`, `data/`, `assets/built/` in a commit. No pictures rendered here: the Mac takes them.

**Bars** (`reports/gameplay/orders.md` on `origin/build`, `docs/GAMEPLAY.md`): dangerous acts: enemy near 60 %, attacked 8 to 20 %, longest nothing 15 s, health lost alone 20 to 60 a minute. Quiet acts: longest nothing 25 s. Downs per ten minutes 1 to 2.5 alone, 2 to 4.5 with four. Finished as often as before, no standstill. A danger is heard or seen 2 s before it can hurt. Pressure before numbers, more men last. Two ways through. Control is never taken twice in a row. The big moment stays the largest.

## 5. Learnt
- **The cause in `tide` and `drift` was the truce** (`calm()` in `dam.ts`, called by `truce()` in `lake.ts`): it makes everybody passive except the groups on its list. A new group has to go on that list, and needs `pose(g, i, 'join')` to wake.
- **The counter does not count passive men**, and "near" ends at 25 m. So whoever hangs on the door, and the bowman on the roof at 35 m, never count as "enemy near".
- **Starting at an act misleads:** men stay awake who are gone in a real game (`tide`: 59 % enemy near, really 12 %). Compare only whole games. `startAt` needs 130 ticks first, and for `drift` the older `save/*` props switched off.
- **Boat and bus:** both are moved by setting positions, so their velocity does not show it. Bolts and hooks need the aim carried along (`aims()`, `theirs()` in `drift.ts`). The bus drifts faster than one swims: without the waiting for swimmers, three of eight alone and all four with four lost it.
- **A tied boat has to be turned and pulled in,** or she lies askew, out of reach of the ropes. And an arrow at something beyond the deck walks people into the water.
- **All tests passed while the lab lost the bus.** After every merge play whole games too, not only the tests.
- **Ruled out:** that the new engine breaks `drift` (table in 2). Letting him get up as soon as his boat is slower than 1 m/s is not enough: 2 of 3, first cut only after 70 s, not explained. And the two games alone that need a push in `dam` (seeds 3 and 4): not about pins going back in. Followed in seed 3: he goes down once, then hides near the second pin from the crossbow post on the bank for nearly two minutes. Seed 4 was not looked at.
- **Fails on `12bb555c` too:** "the ramp goes, and nobody who hangs from it goes under the river with it". One line in `letRampGo` would mend it; it belongs to the big moment. In shared files `c-signals` and `c-game` failed there as well, about other missions.

The counter is not in this branch. Fetch it, never commit it; a game takes one to three minutes, so run four at a time:
```bash
git show 34f9499a:tools/lab/zz-acts.ts > tools/lab/zz-acts.ts   # git fetch origin unrest-2 first, if it is unknown (cloud/unrest-2)
node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts play 07-high-water 1 3   # crew, seed
node --test --experimental-strip-types --no-warnings --test-name-pattern="^whoever falls" tests/missions/water-drift.test.ts
```
It is a newer edition than the one I measured with (mine did not split up "unnoticed"), so measure "before" again with it.

## 6. Running or waiting
- Nothing runs. **Waiting for an answer:** should the post on the bank leave after the first pin when somebody plays alone? Not measured. One beat in act `dam` of `index.ts`: `{ id: 'nestGoes', gap: 0, when: (c) => c.players.length < 2 && [SAW, POST, TOW].some((k) => c.used('wedge' + k)), actions: [{ group: 'nest', pose: 'flee' }] }`. Without an answer the post stays.
- Waiting for others: **the lab's player**, sounds for `raft/*` and `drift/*`, the horn that should come from the bus, `arrivals()` in `src/sim/acts.ts`. All in `STATUS.md`.
- Gone with the old machine: my scripts for the disobedient ones, and unfinished drafts of the critiques of 9 and 10.

## 7. Not proven
- **Nobody has seen or heard any of it.** Not whether hands, planks and ropes explain themselves, whether the hook annoys, or whether the big moment is still the largest.
- **With four it is too easy,** and in `drift` three of the lab's four swim 60 m away from the boat; whether real groups stay together is unknown.
- The big moment has not been judged with the new version of the lab's player, and the twelve games have not been repeated after the merge: only four, see 2.
