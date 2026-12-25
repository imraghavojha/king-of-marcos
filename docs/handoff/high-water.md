# Handoff: mission 7, High Water (25 December, branch `cloud/play-07`)

Mission 7, `07-high-water`: three pins hold a dam, one pulls them, the flood takes an army, and on the lake one fetches people by boat. The gameplay pass on its tame acts `dam`, `tide` and `drift` is finished. **No act is half built, and no new one is to be begun without an order.**

- **Yours:** `content/missions/07-high-water/`, `tests/missions/water*.test.ts`, section 07 of `content/missions/SIGNALS.md`, `STATUS.md` on this branch. Read `NOTES.md` in the mission's folder first: it explains every file, second and metre.
- **Others add to it too:** `src/client/stage/missions/07.ts`, only small changes in commits of their own.
- **Not yours:** `src/sim`, `src/shared`, server, transport, prediction, `src/client/audio`, `tools/lab`. What you need there goes into `STATUS.md`, "Needs from others".

## 1. Finished
| Commit here | What | In `cloud/next` |
|---|---|---|
| `fe97018f` | the whole mission on the new walk | yes |
| `77991eac`, `77bf9cab` | `dam`: a crew hammers the pins back in; the arrow from drum to pin | yes, `c272d1a8`, `79c70778` |
| `aaf7d31a`, `a2ecf12e` | `tide`: men on the edge of the door, a crossbow on a roof, tree, car | yes, `c240235e` |
| `e36705e9`, `3b8e523e` | `drift`: pontoon, two ropes, the hook, the roof of the bus | yes, `7c9ac8d0` |
| `351ef8a0` | big moment: whoever stands on the ramp is taken ashore before it goes | **no, to be taken** |

`cloud/next` is merged in up to `21b10d5b`. With that and the ramp all 123 tests of the mission pass, and the type check is clean. `351ef8a0` alone also goes onto `cloud/next` `b6448d47` without a conflict; there the 49 tests of `water.test.ts` pass forwards and backwards (`tests/order.mjs`).

Whole games, eight alone and four with four, before -> after. **All measured before `cloud/next` was merged in, with the lab's older player:**

| | attacked alone | health a minute alone | attacked, four | longest nothing alone |
|---|---|---|---|---|
| `dam` | 8.5 -> 8.1 % | 35 -> 23 | 6.2 -> 9.3 % | 2 to 22 -> 3 to 26 s |
| `tide` | 0 -> 8.6 % | 0 -> 15 | 0 -> 1.2 % | 25 to 35 -> 7 to 20 s |
| `drift` | 0 -> 5.1 % | 0 -> 28 | 0 -> 0.2 % | 16 to 18 -> 11 to 32 s |

All twelve finished and saved the bus. Downs per ten minutes 0.79 -> 0.94 alone, 0.25 -> 0.28 with four. More in `STATUS.md`.

## 2. Open
- **The lab's newest player loses the bus in `drift`, and that is not the act.** `flees()` and `steer()` in `tools/lab/players.ts` (`fad5b1aa`): he leaves the wheel only when his goal has kept still, and the bus drifts. Saved: 1 of 4 games with him, 4 of 4 with the player of `12bb555c` on the same level, 0 of 2 with him on `cloud/next` before it had `drift`. Not repaired in `21b10d5b`. Until it is, lab numbers for `drift` mean nothing; afterwards measure all three acts again.
- **Too easy with four.** Not yours: "The balance with four comes later, from the lead, for all missions together."
- **The crossbow post at the dam**, alone: two of eight games stood still in that act for two minutes. An idea, not ordered and not measured, so the post stays: a beat in act `dam` of `index.ts`, `{ id: 'nestGoes', gap: 0, when: (c) => c.players.length < 2 && [SAW, POST, TOW].some((k) => c.used('wedge' + k)), actions: [{ group: 'nest', pose: 'flee' }] }`.
- **Wanted from others** (`STATUS.md`): sounds for `raft/*` and `drift/*`, the horn that should come from the bus and not from behind the player, `arrivals()` in `src/sim/acts.ts`.
- The critiques of missions 9 to 12 were stopped by the coordinator. Do not resume them.

## 3. Orders that hold
- The big moment: only the line in `letRampGo` was allowed, and it is done. "Nothing else in the big moment."
- "Nothing in src/sim or src/shared; what you need there goes into STATUS.md under Needs from others, with place and reason." For engine and director ask first: "mission, act, what should happen, what happens now". "quiet: 'no waves' and send with a plan often do it without any change."
- "For every act: first find out why the planned danger does not arrive." Eight games alone, four with four, before and after. "Then the disobedient ones: one who runs past, one who stands still, one who goes back, one who shoots at once."
- "A finished act is one commit that can go into build by itself, named at the top of STATUS.md under Take over with its files and its numbers before and after." "New spoken lines only if the act cannot be understood without them; list them."
- "A step of a big moment needs 5 s from its first sound to its end, or 3.5 s if it begins where people look already or a warning has drawn the view there. It passes if six of seven see it in two of three seeds." (`docs/SETPIECES.md`)
- People who run for their lives: `src/client/stage/panic.ts` as in `cloud/residents-next` `3f50461d`, checked with `tests/stage/panic-walls.ts`. None of the three acts has a crowd that flees.
- "Push only to that branch, whatever other branch name the session suggests. No pull requests." Never force-push. No `*.glb`, `data/`, `assets/built/` in a commit. No pictures rendered here: the Mac takes them.
- **Bars** (`docs/GAMEPLAY.md`): dangerous acts: enemy near 60 %, attacked 8 to 20 %, longest nothing 15 s (quiet acts 25 s), 20 to 60 health a minute alone. Downs per ten minutes 1 to 2.5 alone, 2 to 4.5 with four. A danger is heard or seen 2 s before it can hurt. Pressure before numbers. Two ways through.

## 4. Traps
- **The truce** (`calm()` in `dam.ts`, called by `truce()` in `lake.ts`) makes everybody passive except the groups on its list. It was why nothing happened in `tide` and `drift`. A new group has to go on that list and needs `pose(g, i, 'join')` to wake.
- **The counter leaves out passive men, and "near" ends at 25 m.** Whoever hangs on the door and the bowman on the roof never count.
- **Starting at an act misleads:** men stay awake who are gone in a real game (`tide`: 59 % enemy near, really 12 %). Compare whole games.
- **Tests can pass while the game is lost.** After every merge play whole games too.
- **Boat and bus are moved by setting positions,** so their velocity does not show it: carry the aim along (`aims()`, `theirs()` in `drift.ts`). A tied boat has to be turned and pulled in with the bus. Without the waiting for swimmers three of eight alone and all four with four lost the bus.
- **An arrow at something beyond the deck** walks people into the water.
- **`sweep` takes everybody within its radius.** With 3 m the ramp also carried off friends who were safe on the bank, in two of four games with four. Now 1 m for whoever stands.
- **Ruled out:** that the engine of `cloud/next` breaks `drift` (section 2). That the standstill at the dam comes from pins going back in: in seed 3 he hides from the post. Seed 4 was not looked at.

The counter is not in this branch. Fetch it, never commit it. A game takes one to three minutes, four at a time:
```bash
git fetch origin cloud/unrest-2 && git show 34f9499a:tools/lab/zz-acts.ts > tools/lab/zz-acts.ts
node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts play 07-high-water 1 3   # crew, seed
node --test --experimental-strip-types --no-warnings --test-name-pattern="^the ramp goes" tests/missions/water.test.ts
```
It is newer than the one I measured with, so measure "before" again with it.

## 5. Not proven
- **Nobody has seen or heard any of it.** Not whether hands, planks and ropes explain themselves, whether the hook annoys, whether the big moment is still the largest, or how being taken off the ramp looks.
- Whether real groups of four stay together: three of the lab's four swim 60 m away from the boat in `drift`.
- The steps of the big moment have not been checked against the 5 s rule, nor with the lab's new player (`npm run lab -- moments 07`).
- The scripts for the disobedient ones are gone with the old machine; only their results are in `STATUS.md`.
