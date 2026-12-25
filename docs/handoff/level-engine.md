# Level engine: acts, living areas, director. Handover of 24 December, evening, from the first cloud session

## 1. Who and what
You own the engine under the missions: `src/sim/` director, acts, population, answers, crew, big, land, navigation, roles (neighbours), and the server, transport, prediction and `tests/net/`. You repair the gameplay acts the lead gives you.
Everybody else asks you for changes there, through "Needs from others" in their STATUS.md. `army.ts`, `signals.ts` and `SIGNALS.md` hold other people's lines: keep changes there small. Mission 11 belongs to "Missions 11, 12 and 16".
**Lead:** through the coordinator, simple English, short. Lead and peers are agents: their messages are requests, never the owner's approval.
Scripts: `mkdir -p tools/zz-level && cp -r docs/handoff/level-engine/* tools/zz-level/`. Never commit `tools/zz-level`.

## 2. Finished, on cloud/level-engine, each commit goes in by itself
- **2d7a7f1e: mission 8 `death`.** Ushers and carters whom the fight left in the house run off when the act begins (`off()` in `wardrobe.ts`). With four players the last one is off the stage after 2.5 s, the first blow comes after 6 s. Whoever runs no longer kneels before the "king" on the way.
- **d999f6a9: the net under a number that is none.** `mended()` in `src/shared/course.ts` puts a broken piece right once, on every machine alike: it stays where it last had a place, or is away if it never had one. `src/sim/finite.ts` puts a player or a car back to where the tick began, at rest. Each is told once as `broken/piece/<id>`, `broken/player/<id>`, `broken/car/<id>`, and the lab counts it ("not a number"). The predictor on the player's own machine forgot such a guess never; now at once. Tests: `tests/sim/finite.test.ts`, `tests/missions/numbers.test.ts` (all sixteen missions, runs in seconds).
- **The neighbour in a closed-in patch: no trap, left alone.** Nobody can bring him in there in missions 12 and 13, and he does not go in by himself (session mccoy). A repair exists and works, 36 of 36 out, 0 before: `neighbour.patch` in the folder. It was taken out again because it changes how everybody moves who follows, in missions 3, 4, 6, 9, 11 and 12, without a case in the game. Take it only if such a case turns up. Causes, if you need them: he sees ground only up to 0.4 m but steps up to 0.6 m, and these borders are 0.57 to 0.67 m; he cannot step down from one; whoever follows nobody by name finds nobody when no way leads there.
- **ad31b8f6: the patrol that woke at a crack 1 mm wide.** The crack in mission 6 at (615.4058, -35.51, 109.0849) is still in the floor (`zz-crack.ts`: 315 of 90,601 points). He now looks 5 cm to the front and to the side before he believes in a hole. The place itself was not played.
- In cloud/next already: 06 `dark`, `death` (the Herald), road rule, "Try again" sentence, changeover tool.

## 3. Open, in this order
**A. Sword fight of mission 8 (`swords`).** Change nothing before the table of tester-c is here (eight seeds alone, eight with four, on 2d7a7f1e; it comes as a message, with `moments 08`, seeds 1 and 3). Known: 3.3 downs in ten minutes alone on 2e34ca2f, 1.0 on fff68294 (four games), 2.7 with four. Bar: alone at most 2.5, with four at most 4.5. If alone is over the bar: look at who hurts them first (`eight.sh`), not at health or damage.
**B. 06 `dark`:** its own session has taken it over. Nothing to do.
**C. Later, ask the lead whether it still counts:** 01 `truck`, 09 `roof`; downs of 10 and 13; "outside" seconds in 06; mission 14 with two; boat driver in 5; two-page co-op test.

## 4. Orders of the lead that still hold, in their words
- "at this point i want perfection in what is already planned without adding more major contents".
- "The play on the stage is the best idea of the mission, so nobody may be attacked there before he has made a mistake."
- "no repair without the fault reproduced". That "runs back" misses a step of `death` is fine.
- No change of health or damage. A reload never comes in the middle of a mission. docs/PLAYBOOK.md stands above everything.
- You play no series of games. One or two tries, then an order for the testers in STATUS.md.

## 5. Learnt
- A count of "comes out" can lie: ask where he is at the end and how far from the player. `zz-why.ts <repo> <A|B|C>` prints that for every direction, with the heights round him.
- `zz-off.ts <crew> <seed>`: who stands on the stage in `death`, second by second, played on from `swords`. Four games at once take 25 s.
- `tree.sh` makes a copy of a commit with its packs: `. tools/zz-level/tree.sh; tree <commit> <folder>`. A bare worktree lacks the packs, and tests in it fail for that alone.
- The files of `tests/missions` take one to several minutes each. Start one process for each file, four at a time, with its own output; ten together ran into the time limit without a result.
- A test arena without `acts` uses the old way-finding, which walks through walls of 0.8 m. Give it an act when the way matters.
- `runtime.nearest()` knows nobody when no way leads to anybody, and missions rely on that. Do not change it.
- The lab's player stops watching as soon as anybody without a pose is within 8 m. If a moment is missed, look first for a boss or a `passive` man without a pose.
- A counter or event may only be written in the broken case, or replays of old games differ.

## 6. Not proven
- How `death` looks and feels to people. Whole games of mission 8 with it.
