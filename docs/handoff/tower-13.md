# Hand-over: mission 13, the trial of Friday (25 December, 06:15 UTC; branch `cloud/tower-13`)

Read `docs/handoff/missions-13-15.md` for everything about 13 to 15 that is not here. Commits, proof and the testers' orders: `STATUS.md`.

## Done
The order "somebody is put at the goal in 13 `tower` when more than one plays", and its second point, the quiet stretch in `out`.
1. `climb` in `crowd.ts`: 25 s after the first of the crew has come to the garage's stair the men on it run, in `tower` until the bridge comes down. It is the twin of `uncork` in `out`; both use `empty`.
2. `downstairs` in `crowd.ts`: one mark for the whole crew, before the first one down. After 12 s without a step it leads the last one (`deck/last`, `deck/step`), and only downwards.
3. `breath` of `out` is 12 s, was 14.

4. `holds` in `bridge.ts` (d19f296f): columns, decks and stairs of the garage cannot be shot away. Four, seed 8: the crew's own rounds had felled the front of the roof, where the big moment begins.

## Open
- **Four, seed 2 with `holds`:** put at the goal at 9:04; without it not. No ammunition from about 5:00, 13 downs in the street. Not known whether chance. STATUS.md, "Tested".
- **The counts** in STATUS.md, "For the testers". If somebody is still put at the goal: replay that seed on the counted commit with `zz-still.ts`, and see where the mark is and who is above or below it.
- Two players, seeds 4 and 5: everybody down once in `tower` (6:36 on the loop, 7:29 on the roof before the bridge). A fight, not a standstill. Left alone; the strength is decided by the lead.
- `upstairs` follows the highest one, as before. Two, seed 6 stood 74 s on the ground under its mark and were put at the goal at 7:44: from the half landing (16.17) the limit of 2.5 m does not reach the ground (14.0). A nuisance for a person, left. Idea, not tried: 1.8. STATUS.md, first answer.

## Learnt
- `acts 13 --seeds 8` plays seeds 1 to 8. One seed alone: `zz-four.ts`.
- Seconds on the stair: 25 to 30 for a climb without trouble.
- Tried and thrown away: working out the mark for the last one anew in every tick. It jumped between three steps, and both stood on the flight for minutes.
- After a restore the stair is whole and the picture agrees with the simulation (two players, seed 5, STATUS.md). Whoever "hops at its foot" at height 14 stands under the upper flight, not on it.
- A counted game replays exactly only with the counter's own script: its route finder changes the game, `zz-still.ts` goes another way after a while.
- The flight itself is free: panels, rails and floor were the same before and after the fight. Whoever hops there pushes towards a mark under him.
- Do not change a mission's file while a game of it starts in the background: it is read by the game. For two versions at once: `git worktree add`, with links to `assets/built`, `data`, `node_modules` and the `.cloud-*` folders.
- A help 60 s after a help is only the consequence of the first.

## Tools, in `docs/handoff/tower-13/tools` (copy to `tools/`, do not commit them there)
`N="node --experimental-strip-types --no-warnings"`; each a whole game, three at once.
- `$N tools/zz-stairmen.ts <crew> <seed> <until>`: every 4 s of `tower` who stands on the stair and around it, by group, and height, health and ammunition of the crew; every down with its place.
- `$N tools/zz-block.ts <crew> <seed> <second,second>`: what is solid on the flight at these seconds, what has changed, and a map of the floor (`#`: nobody fits).
- `$N tools/lab/zz-picture.ts <crew> <seed>` (copy it to `tools/lab/`): a counted game second by second, and whether what a screen was told agrees with the simulation (`PICTURE` lines) and the stair changes (`STAIR CHANGED`).
- `$N tools/lab/zz-four.ts <crew> <seed> <from> <until>` (copy it to `tools/lab/`): one counted game exactly, about four minutes. Every second the step, the mark and each player; which decks fall (`B`), a map of the roof at 300, 480, 520 and 580 s.
- `$N tools/lab/zz-hits.ts <crew> <seed> <until>` (the same): who breaks the garage's columns, by what.
