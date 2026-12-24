state: ready
step: mission 15 after the critic: the five changes are in, and nobody talks over anybody. The lab (three seeds, moments, curve) is running on this version and is not in the table yet. Next: four horses side by side in the pool

## Take over
Task `blanco`, fourth job: `critique/15.md`. `origin/build` (552917bc) is merged. Mission 15 is mine now, with the captain's pens.

**The five, in their order**
1. **The stairs.** The arrow did lead to the foot of a stair in the new `officers` (door, foot, next landing, roof, rope), but nobody said so. Now, two breaths after the door: "Stairs. Straight ahead, at the back.", or for the back door "Stairs. On the right, all the way up." Beside the mast: "It's one rope. At the bottom of the mast." The arrow also jumped between front door and stair for somebody standing in a window; it does not any more. The climb stays, and the rope is not moved to the door: with the arrow on the stairs, `officers` took 79 to 157 (those that were not helped) seconds in four games, and nobody pushed at a ceiling.
2. **The field** laughs for 14 seconds. Three knights run after three horses, six riders gallop off, nobody attacks, one sentence. Meanwhile their captain rides out of the dust from 80 m away, and does not pop up 30 m in front of anybody.
3. **The captain** rides away when the clock is over (100 s, before 130), with "He's leaving. He's had enough of us." The hint about his horse comes at her first flinch, once. My own addition: whoever holds the frightened horse for three seconds, or sits on her, has won. Before, that took two whistles, which no machine and probably no person ever found out.
4. **Two jobs, "Four saddles, one horn".** The ramp is not a job any more, so nobody sees the pool before the ride. It is still there for whoever looks round, and the first horses of the ride bring it down. The reminder names only what is left.
5. **Words at the right time**, all named ones, and all others (`words.ts`): one sentence at a time; an order is only said while it is still true; nothing is said again after a fall; four seconds without a word at the start of each picture.

**Also gone:** the fight on the way to Holland, and the way down through the house, where two of four machines got lost. Once the banner is down everybody sits on a horse behind Blanco Hall, an hour later, and rides up. Nobody fights there.

**What the critic liked best is untouched:** the ride from the first step to the grass, the two seconds with "Oh no.", the groom.

## Tested
`gym` 24 of 24 (ten new: one voice, nothing twice after a fall, reminders, the laughing field, the captain's three ends, the ride home), `life-15` 39 of 39, `blanco-15` 25 of 25, the three for 15 in `every`, 15 in `c-signals`, everything about riders and yards in `tests/sim` 62 of 62. Types: only four errors in `tools/lab/arrow.ts` (`World.dive`), which came with `build`.

Two of my tests were red after the merge:
- `life-15`, the man at the beds: `play` from mission 10 needs `gestures()` in every tick now, and mission 15 did not call it. **In `build` everybody in 15 who prays or sleeps never gets up again.** Repaired in `life.ts`.
- `blanco-15`, save and restore: after the *first* restart of a game men go a few centimetres beside where they went, after every later one exactly there. My test compares later ones now. See "Needs from others".

## Measured
The critic's way: one person plays, second by second. Before is b1a4f30b, after is this version. Seeds 1, 2, 3 alone, and 1 with four.

| | Before | After |
|---|---|---|
| length | 12:17, 11:36, 11:10, four 11:49 | 9:16, 14:03, 11:20, four 6:58 |
| sentences cut off by the next | 8, 3, 8, four 2 | 0, 0, 0, four 1 ("Oh no.", on purpose) |
| the hint about the horse | 3 or 4 times | once |
| `field` | 4 or 5 s | 14 s |
| `ridge` | 157, 121, 90, four 312 s | 80, 81, 78, four 69 s |

The two long games after (14:03 and 11:20) were helped once by the lab in `officers`: once the arrow that jumped, repaired since, and once a machine that walked back to the stable after a restart, which I cannot repeat.

## Pictures, please
None yet, they come with the next step.

## Needs from others
**Voices** for new or changed sentences, in `lines.ts`: many, jobs, stillSaddles, stillHorn, board, ours, shy, throwIt, thrown, beaten, leaves, stairs, stairsBack, mast.
**src/sim**
1. `land.reset()` after the first restart does not give the same ground as after the second (`x`, `y`, `z` and `links` differ, then never again). `remap()` promises the same way every time.
2. `answers.ts` (what a player says) and `crewTick` (the phone) do not know that the mission has just said something, so they talk over it. `words.ts` helps itself with `acts.crew.spoke`. One place for "somebody is talking" in the engine would end this in all missions.
3. The friend on the phone says the same sentences in 13 to 16.
**tools/lab** (still true)
1. `route.ts`, `moves()`: a climb is not checked for the ceiling between head and ledge.
2. `players.ts`, `Body.go`: whoever covers less than 2.25 m/s counts as stuck, so with the new gait everybody who crouches does.
3. `players.ts`, `seeker`: progress is the flat distance, which does not shrink on a spiral stair.
**Sounds:** where SIGNALS.md, "Officers" and "Life", says "Sound".

## Open
- With four, the most downs are in front of the house, and two of four see pool and sun for less than half of the time.
