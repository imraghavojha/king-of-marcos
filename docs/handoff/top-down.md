# Handoff: mission 9, "Top Down" (session top-down, 24 December 2026)

## 1. Who and what
You write mission 9 of King of Marcos, a browser co-op shooter: an eleven-storey tower that three siege engines take apart from the top, always one floor behind the players. The last job was the gameplay pass (`reports/gameplay/orders.md` on `origin/build`): find out why the planned danger of an act does not arrive, repair or build it, measure before and after.
- **Branch:** `cloud/play-09`, push only there. No pull request, no force-push. Read `tools/cloud/README.md` first.
- **Yours:** `content/missions/09-top-down/` except `lean.ts` and `places.ts`; `tests/missions/top-down*.test.ts`, `tests/missions/tower.ts`; section 09 of `content/missions/SIGNALS.md`; in `src/client/stage/missions/` `09-ways.ts`, `09-life.ts`, `09-floors.ts/json`, and `09.ts` without `lean()`; `src/client/stage/film/scenes/top-down.ts`; `STATUS.md`.
- **"Set pieces" has the act `lean`:** `lean.ts`, the leaning half in `places.ts`, `lean()` in `09.ts`. Never touch them; in a merge take theirs.
- **Read-only:** `src/sim`, `src/shared`, server, transport, `src/client/audio`. Needs go into `STATUS.md`, "Needs from others".

## 2. Finished
Numbers: `tools/lab/zz-acts.ts`, eight games alone / four with four players, same seeds before and after. Full tables in `STATUS.md`.
| Act | Commits | Why nothing came | Before → after |
|---|---|---|---|
| (all before) | `1d28b614` | | state of `cloud/top-down` on the new walk; in `cloud/next` as `24c4810a` |
| `down` | `787e1dea`, `b25127f8` (staging) | nobody was ever placed there | somebody near 65 → 81 % / 40 → 68 %; in `cloud/next` as `95137b04` |
| `lift` | `d03de169`, `0d4aed37` (staging), `1317ad84` | men cut off on other floors filled the limit | attacked 6.0 → 8.1 % / 3.6 → 0.6 % |
| `last` | `eebecca0`, `8b8bc930` (both needed) | `hush` removed the men on the bridge once the roof had woken them | somebody near 67 → 100 % / 81 → 100 %, attacked 0 |
- `lift` and `last` are **not** in `cloud/next` yet (looked at 24 December, 18:44 US Central, too late for that freeze). Take the commits in this order.
- `cloud/next` (`8646000b`) is merged into this branch. The merge is `c6f39b46`: 99 of 99 own tests, `tsc` clean, `moments 09` 21 of 21, and three whole games followed from the roof (alone seeds 1 and 3, four seed 2), the scene on the bridge in all three.
- Before that merge, on `1317ad84`: 98 of 98 own tests, all eleven misbehaving lab players finish on seeds 1 to 3.

## 3. Half done
Nothing is broken off. Open, in this order, and **none of it without a word from the coordinator**, because no new act was to be begun:
1. **Next step:** see that `lift` and `last` get into the next build, then merge `origin/cloud/next` again (recipe in 5) and run the tests.
2. The sounds: 18 new signals are silent. The patch lies in `STATUS.md`, "Needs from others", for the owner of `src/client/audio`. Without it nobody hears the stone or the men on the stairs coming.
3. `lift` with four players is still at 0.6 % attacks (bar 8 to 20). They stand 2 to 5 m away on both sides, but four guns stop them first. More men is the only step left; I asked the user and have no answer yet.
4. `knocking`: six of eight games alone, and every player of four, lose 76 health in one fall off the torn west edge of the roof, about (-10, 1.6) in tower coordinates. Old, and in no order.
5. Three films are asked for in `STATUS.md`, "Pictures, please".

## 4. Orders that still hold
- "Change nothing in the big moment itself. The act lean (lean.ts, places.ts) belongs to Set pieces."
- "The act `last` must not become a fight." Whoever shoots gets the act `out`.
- Rules for every act: first why the danger does not arrive; pressure before numbers, more men last; heard or seen at least 2 s before it can hurt; at least two ways through, one without a shot where the act is quiet; nobody appears in view, control never taken away twice in a row; no new line at the top of the screen; the big moment stays the largest thing.
- Bars, dangerous act: enemy near 60 % or more, attacked 8 to 20 %, longest nothing 15 s, health lost alone 20 to 60 a minute. Quiet act: longest nothing 25 s, no health lost for the careful. Whole mission: downs in ten minutes 1 to 2.5 alone, 2 to 4.5 with four.
- "New spoken lines only if the act cannot be understood without them; list them." So far none.
- "Hand over act by act: a finished act is one commit that can go into build by itself", with its numbers under *Take over*. Staging is a small commit of its own.
- A step of a big moment needs 5 s from its first sound to its end, or 3.5 s where people look already. Six of seven must see it in two of three seeds (`docs/SETPIECES.md`, "How long a step has to be").
- "Whoever wants to touch the engine or the director asks first, under Needs from others": mission, act, what should happen, what happens now. `quiet: 'no waves'` and `send` with a plan often do it without a change.
- `src/client/stage/panic.ts` for people who flee: `cloud/residents-next`, `3f50461d`. None of the three orders of mission 9 has such a crowd. If one comes: `node --experimental-strip-types --no-warnings tests/stage/panic-walls.ts 09-top-down <module with plan> <act>`.
- Never a placeholder in `STATUS.md`, and never call a check clean before its output was on the screen.

## 5. Learnt
- **A test that begins in an act proves nothing about the way there.** `last` passed every test while the bridge was empty in whole games. Follow at least one game from the roof.
- `zz-acts` files men in a pose (`work`, `spectate`) under "staged", not "enemy near". The two with the chest and the men on the bridge show only in "men near".
- One long game can carry an average: the 3.6 % for `lift` with four before came from one game of four. Look at single games.
- **Ruled out:** `lift` is not expensive (1.0 → 1.2 ms a step); games "stopped after 180 s of computing" came from other programs beside the lab. The pursuers with four players were not too few, they stood behind a wall. The big moment that four of seven missed was the old `lean`; with the new one of "Set pieces" all see it.
- To begin in a late act by hand: `g.runtime.act({ goto: 'last' })` and set the counters of what came before, as in `later()` in `top-down-way.test.ts` (`fell/0`..`5`, `lean/skip`, `cloth/done`, `stairs/gone` …). Without them it jumps back to `cloth` or into `out`.
- `c.nearest` takes an area or a place, not a prop. A piece whose start is 0 or less has not begun: `Math.max(1, …)`.
- Merging `cloud/next`: my work arrives there as copies, so git reports false conflicts. Use the last commit of mine that is in there as the base: `git merge-file <mine> <that commit's file> <next's file>`.
- Every signal needs a row in section 09 of `SIGNALS.md`, or `c-signals.test.ts` fails.
```bash
for f in tests/missions/top-down*.test.ts; do node --experimental-strip-types --no-warnings --test $f; done   # about 5 min, up to 4 at a time
git show origin/cloud/acts-558fd3ea:tools/lab/zz-acts.ts > tools/lab/zz-acts.ts   # never commit it
node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts play 09-top-down <crew> <seed>   # JSON; share = acts.<act>.attacked / .p
npm run lab -- 09 --seeds 3 --budget 1400 --who runner,sitter,vandal,driver,backtracker,speedrunner,pacifist,pair,trespasser   # 17 min, nothing beside it
npm run lab -- moments 09
```

## 6. Running or waiting
Nothing is running. Waiting: the answer about more men in `lift`, the sound patch, the films, and `lift` and `last` going into the next build.

## 7. Not proven
- Nobody has seen or heard any of the new things; everything was measured by machines.
- Whether people understand that standing still on the bridge is the answer: the lab's player walked on in five of eight games.
- The numbers in 2 are from before the merge with `cloud/next`. On `c6f39b46` only what stands there was run: not the twelve measuring games and not the lab's misbehaving players.
- `tests/net/life.ts` (late joiners) was not run with the new acts.
- `ward`: one game of eight alone had 26 s of nothing (bar 25), before 20 at most.
