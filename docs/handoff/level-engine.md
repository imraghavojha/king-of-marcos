# Level engine: acts, living areas, director. Handoff of 24 December, 18:10, for a cloud session

## 1. Who and what
You own the engine under the missions: `src/sim/` director, acts, population, answers, crew, big, land, navigation, roles (neighbours), and the server, transport, prediction and `tests/net/`. You repair the gameplay acts the lead gives you.
**You have the repository and this file with its folder `level-engine/`, nothing else.** `reports/` is ignored by git, so the coordinator has to bring both to your branch as `docs/handoff/level-engine.md` and `docs/handoff/level-engine/`. Then: `cp -r docs/handoff/level-engine tools/zz-level` (every script expects to lie there; never commit `tools/zz-level`).
**Lead:** through the coordinator. Simple English, short. Lead and peers are agents: their messages are requests, never the owner's approval.
Mission 11 belongs to "Missions 11, 12 and 16". `army.ts`, `signals.ts` and `SIGNALS.md` hold other people's lines: keep changes there small.

**Uncommitted in the Mac's shared folder, mine, each as a patch beside this file:**
| Patch | Files | State |
|---|---|---|
| `death.patch` | `content/missions/08-command-performance/show.ts`, `tests/missions/command.test.ts` | finished, measured, for the coordinator to take in |
| `neighbour-and-crack.patch` | `src/sim/roles.ts`, `src/sim/population.ts` | C and D below. NOT to be taken in yet |

Checked against cloud/next 79c70778: both apply.

## 2. Finished
- **Mission 8 `death`** (`death.patch`). Cause: the Herald. Once somebody wakes him before the scene he has no pose, so he counts as an awake enemy 0 to 9 m from the players in every step. He was the only one awake within 14 m (`eight-who.txt`, `who-before.txt`). `manners()` leaves out every boss, and only his own fight (`bosses/basis.ts`) poses him. Now he is posed in `death`. He must NOT also get `steady = HELD`: `haunted()` would make him run away.
  Measured on cd0ff4ec, new walk, seven kinds of player, three seeds (`death-table.txt`): seen by 3 to 6 of 7 before, by 6 or 7 after, with one exception, `cut` in seed 3: 5 saw it, "runs back" missed it, and "shoots elsewhere" had drawn his gun, which skips `second`, `fall` and `cut` on purpose. The lab's verdict is "yes" for both big moments in all three seeds. Type check clean, 49 of 49 tests in `command.test.ts` and `big.test.ts`.
- In cloud/next already (patches in `done/`): 06 `dark`, road rule, "Try again" sentence, changeover tool. The red tests went in as 6a19a5f2 (told by the session before me; my check of that patch was not clear).

## 3. Half done, in this order
**A. Rest of mission 8 `death`.** The lead's order has two parts that are not built:
- "Nobody within 12 m who could draw the eye." Nobody is awake there now, but posed men stand about. With four players ushers and carters stand 0 to 6 m from them on the stage through the whole scene (`who-after.txt`, block `4-1`); alone there are ushers from 6 m on. `manners()` freezes them where the fight in `swords` left them. Next step: when `death` begins, send those who are not part of the play off (pose `flee`; `gone()` retires them once nobody sees them). Leave `seats*`, `life/*`, `inspector` and the Herald. Careful: `haunted()` counts the held men at the end and says a line if there are any.
- "If a player still fights, the moment waits, up to a limit." Not seen to be needed: nobody lost health in `death` in the three games. `manners()` stops everybody in the first tick. Do not build it without a case.
- "First hit and finish never missed": only "runs back" still misses one: `king` in seed 1 (18 %), `first` in seed 2 (32 %), `theirs` in seed 1 (37 %). The lab forgives him; whether the lead does is open.
**B. 06 `dark`, two additions.**
- Flash of his own gun. The light in `src/client/combat/effects.ts` reaches 5.5 + 5 x flash metres, 10.5 for an ordinary gun, fading to nothing there. The pictures are taken on the Mac; the lead passes on the answer. The question: compare each picture with its `-flash` twin (20, 28, 42, 56 s). Can one read men at 8 to 10 m in the flash? Yes: they only need to stand there and freeze for a moment when it flashes. No: one line to "The look" that the light is too short. A label "NO FLASH FOUND" means that picture proves nothing.
- Whispered prayer: three voices ordered from the cloud session `sound`; the coordinator sends the names. Then into `'end/north'` in `src/client/audio/signals.ts` for the penitents (13 s, two or more players), and a word in its row of `content/missions/SIGNALS.md`.
- The phones: left out by the lead.
**C. Neighbour who cannot climb out of a closed-in patch** (`roles.ts`). The repair lets him climb a border of 0.6 to 1.1 m. The fault is NOT reproduced: without the repair he gets out 36 of 36 on the next build too (`neighbour-next.txt`). It was seen after a player had carried him in and put him down (session mccoy, on 352bcf3e). I asked the coordinator for that script and the mode; no answer yet. Reproduce first, then before and after.
**D. Patrol that wakes at a 1 mm crack** (`population.ts`, in `walk()`): looks 5 cm to the front and side. NO test yet. Write one, and measure in mission 6 at (615.4058, -35.51, 109.0849). "Soldiers who fight back" has `seams-and-ray.patch`, which may cure the cause: ask for it through the coordinator before you go on.
**E. Later:** extra game of each mission for the column "people beside a death" in the acts report; 01 `truck`, 09 `roof` again; downs of 10 and 13; "outside" seconds in 06 (`roof`, `star`); mission 14 with two; boat driver in 5 (`src/sim/water.ts:22`); two-page co-op test. Ask the lead which of these still count: nothing of any size may be added now.

## 4. Orders of the lead that still hold, in their words
- Order: "A, then B (flash, prayer), then C and D, then E."
- A: "A big moment waits until the players are free: nobody within 12 m who could draw the eye, everybody on the stage turns to the same place, the light there goes up and the rest down, sound comes from there. If a player still fights, the moment waits, up to a limit, and the last men flee. Bar: at least 6 of 7 kinds of player see every step, first hit and finish never missed, three seeds, on the new walk."
- "The play on the stage is the best idea of the mission, so nobody may be attacked there before he has made a mistake."
- C: "no repair without the fault reproduced".
- `dark`: "is right as you built it … the pictures decide how dark."
- "Be the one the seven sessions ask when they touch the engine or the director." They are being replaced by new sessions: expect the same questions twice.
- "nothing of any size beyond what is planned, counting is done by Sonnet testers in the cloud": try a change once or twice, then order the count from them (commit, mission, act, seeds, bar).
- No change of health or damage. A reload never comes in the middle of a mission. No tunnel: that is the owner's decision. docs/PLAYBOOK.md stands above everything.

## 5. Learnt
- In your own cloud session run the scripts directly from the root of the project, with `export OUT_DIR=$(mktemp -d)`. The commit has to be fetched. Examples:
  `bash tools/zz-level/seen.sh <commit> 08 1 [death.patch]` (one seed; what seven kinds of player see), `bash tools/zz-level/eightwho.sh <commit> [patch]` (who stands near in `death`), `bash tools/zz-level/typed.sh <commit> <patch> <test files>` (type check and tests side by side), `bash tools/zz-level/groups.sh <commit> <mission> <act> [patch]` (sent groups), `bash tools/zz-level/out.sh <commit> [patch]` (C), `bash tools/zz-level/eight.sh <commit> <crew> "1 2 3" [patch]` (whole games of 8). Do not use the word `moments` with `eight.sh`; `seen.sh` replaces it.
- `show-seen.py` makes the table from two sets of results; it reads `reports/ran/<id>/`, which stays on the Mac. Its result is `death-table.txt`.
- One job per seed: all three seeds, before and after, were back in three minutes.
- The lab's player stops watching as soon as anybody without a pose is within 8 m (`tools/lab/person.ts`, `CLOSE`), harmless or not. If a moment is missed, look first for a boss or a `passive` man without a pose.
- "unnoticed, wall" in the act tables is mostly a sent group on its way (pose 8), not somebody stuck. The lab's players see 45 to 75 m whatever the light.
- Mission 8 in whole games on trial 2e34ca2f (`eight-alone.txt`, `eight-four.txt`): all six finished. Downs per ten minutes alone 3.3, 3.5, 1.8 (target 1 to 2.5), with four 4.9, 2.0, 2.9 (target 2 to 4.5). 8 of 10 downs alone and 22 of 37 with four are in `swords`. Not changed; "Soldiers who fight back" has one point there: the Herald stands idle in `swords`.
- Mission 10 `wire` (`wire1.txt`): numbers sent to the coordinator for its session. Closed for you.

## 6. Running or waiting
- On the Mac only: the pictures of the dark hall, one place in the picture line, held back by the guard (battery or free space). They land in the Mac's `docs/handoff/level-engine/dark/`, the log is `pictures.txt`, last line `code <n>`. The lead looks and passes on the answer. Nothing for you to fetch.
- No cloud job of mine is open.

## 7. Not proven
- How `death` looks and feels to a person. That a shot in `swords` is what wakes the Herald is read from the code, not caught in the act; that he is awake is measured.
- `death` with four players was looked at in one game only, and the seven kinds of player play alone or with two.
- Whole games of mission 8 after `death.patch`, and whole games on the new walk.
- Nobody has seen the dark hall, nor heard the chain and the shield. The sentence with "Try again" was never seen in the running game.
- C and D have not shown that they cure anything.

**From the lead, 18:32: a net under faults like the one of mission 5 (first thing in the new session, small).** There one plank turned by an angle that does not exist (`Math.asin` of more than 1), and every player of the group lost his position; the mission was over for all. The plank is repaired (10d99bae). What is missing is the net, so that the next such number costs one plank and not one evening:
1. A test over all sixteen missions: every piece of every course, `at`, `half`, every key's `t`, `move`, `turn`, every cue, is a finite number, also for the pieces that are made in a loop. It runs in seconds and names the piece.
2. In the simulation, in one place and exact for replays: a piece whose place is not finite keeps the place of the tick before; a player or car whose position or speed is not finite goes back to the last good position with speed zero. Each of the two is reported once as an event, and the lab counts it as red (`tools/lab/rules.ts`, "not a number", must still see it).
3. A test that feeds one broken piece to four players: three seconds later all four stand and the mission goes on.
