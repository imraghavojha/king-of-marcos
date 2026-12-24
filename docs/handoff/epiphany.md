# Handoff: mission 10 "Epiphany" (branch cloud/play-10)
## 1. Who and what
You are the author of mission 10 of a browser co-op shooter for one to four players; this is the gameplay pass, in which every act that was planned as dangerous gets its danger. The three acts ordered for mission 10 (`power`, `wire`, `drag`) are finished; what comes next is "what is left over", and the coordinator says which.
- **Yours:** content/missions/10-epiphany/*, tests/missions/epiphany.test.ts, section 10 of content/missions/SIGNALS.md. Read first: PLAN.md and NOTES.md there, docs/GAMEPLAY.md, tools/cloud/README.md, and `git show origin/build:reports/gameplay/orders.md` and `acts.md`.
- **Others':** src/client/stage/missions/10.ts, only where something must be seen, each time as a small commit of its own, because others add to it too. The marker repair (096baaa2) is by cloud/old-main-rooms (its tests/needs/arrow/10.patch), one line fitted to `drag`. src/sim and src/shared: read only.
## 2. Finished (all pushed; STATUS.md has the files and the full table)
| what | commits |
|---|---|
| `power`: three pulls, three flashes, they walk only in the dark (dark.ts) | e8176042, 792e39a6 (needs 096baaa2), picture 14fbba5b |
| `wire`: a candle, one without a light, then a beam (stairs.ts) | cbe70066, 7123a594, pictures 592f16f8, 06d30375 |
| `drag`: they shut and wedge the front door, and come in together (door.ts) | 5d100a6b, ba3619cb, 94b21ebb, fad4c13e, efd8e3fa, picture c08b391b |
| the marker on the doorstep | 096baaa2 |

Proof, twelve whole games of the lab's player each time, alone (8) / with four (4). "Before" is de81cabf, "now" is this branch with cloud/next cd0ff4ec merged in:

| | before | now |
|---|---|---|
| finished; games helped on | 8 of 8, 4 of 4; 0 / 2 | 8 of 8, 4 of 4; 1 / 0 |
| downs in ten minutes | 1.07 / 2.04 | 2.31 / 1.96 |
| attacked: `power`, `wire`, `drag` | 0, 0.3, 0.9 % / 1.6, 0.8, 1.7 % | 10.0, 2.7, 6.2 % / 0.4, 0.3, 0.9 % |
| health lost a minute, same order | 0, 0, 0 / 0, 0, 0 | 29, 3, 31 / 0, 0, 1 |
| near, men of the scene counted | not counted | 89, 54, 65 % / 90, 65, 70 % |

With cloud/next: epiphany.test.ts 81 of 81, stage.test.ts 46 of 46, c-signals.test.ts all green, types clean. Big moment (`lab -- moments 10`, three seeds): each step seen by at least six of the seven; the thinnest is `falls`, 5 % once for the one who aims elsewhere on purpose. The table in STATUS.md is from the old base.
## 3. Half done
**`wire` when her stairs are gone** (they can break during `houses`). Alone, seed 4: 148 s, 40 s of nothing, and helped on once. He stands below her, and those who come up the stairs have none. It also takes over a minute to begin: `withHer` (houses.ts:112) wants 12 s in one go within 9 m of her, and the lab's player walks further than that and starts again each time. An older game with four took 170 s with 57 s of nothing; probably the same, not looked at.
- **Very next step:** repair that inside content/missions/10-epiphany: let those of `climbers` (stairs.ts) come to him in the room below when `!stairs(c)` (houses.ts:142), and let the 12 s survive a few steps away. Then a test with the stairs gone, the twelve games, STATUS.md.
- **Must not be done:** begin another act unasked; add men to lift the attack numbers; touch the acts that are right as they are; take an act over without its last commit.
## 4. Orders that still hold, in their words
- The gameplay brief: "First the acts power, wire and drag, in this order … After mission 10 you get what is left over." "You work on the logic of the acts only: content/missions of your missions, their tests, their NOTES.md; the staging file in src/client/stage/missions only where an act needs something to be seen, each time as a small change of its own". "Nothing in src/sim or src/shared; what you need there goes into STATUS.md under Needs from others, with place and reason."
- "For every act: first find out why the planned danger does not arrive. If it is a fault, repair it, measure again, and perhaps you are done. Measure before and after with the counter …, eight games alone and four with four players. Then the disobedient ones: one who runs past, one who stands still, one who goes back, one who shoots at once."
- "Hand over act by act: a finished act is one commit that can go into build by itself, named at the top of STATUS.md under Take over with its files and its numbers before and after." "New spoken lines only if the act cannot be understood without them; list them, they still need a voice." "At the end of a mission one short report: before, after, and what only people can judge."
- orders.md, in short: pressure before numbers, more men last; heard or seen two seconds before it can hurt; two ways through, one without a shot in a quiet act; control never taken twice in a row; nobody appears in view; no new goal text; nothing may outdo or delay the big moment.
- Its bars, for acts meant to be dangerous: enemy near 60 % of the time; attacked 8–20 %; nothing happening 15 s at most (quiet acts 25 s); health lost alone 20–60 a minute (quiet acts none for the careful); downs in ten minutes 1–2.5 alone, 2–4.5 with four; finished as often as before, no standstill.
- Coordinator, 24 December: "Whoever wants to touch the engine or the director (src/sim: director, acts, population, answers, crew, big, land, navigation; also server, transport, prediction) asks first, under 'Needs from others' in STATUS.md: mission, act, what should happen, what happens now." "quiet: 'no waves' and send with a plan often do it without any change."
- "A step of a big moment needs 5 s from its first sound to its end, or 3.5 s if it begins where people look already or a warning has drawn the view there. It passes if six of seven see it in two of three seeds." (docs/SETPIECES.md)
- tools/cloud/README.md and earlier briefs: push only to the branch you are given, never force, no pull request; no `*.glb`, `data/`, `assets/built/` in a commit; nothing rendered in software, ask for pictures; no real names, brands differ by one letter; never more waves, longer walks or more doors; goals of four words at most; nobody says what is on the screen.
## 5. Learnt
- **Measure whole games.** From saves at the start of an act `drag` looked fine (attacked 7 %), in whole games he lost nothing. Saves are good for quick tries only.
- The lab's player hits nearly always: whoever comes alone is dead within two seconds, three metres away. Together, from two sides, and one shooting from outside is what hurts.
- A marker less than about 3 m away counts as reached: he wanders there. So never put one in front of a door he has to go through.
- **Ruled out:** the two minutes of nothing in `power` were not the shut front door (it is open by then), and not the corner beside it (he gets out in 15 s). It was an empty gun, and six men chasing him across the Square.
- Posed men (`steady` 4e9, `calm` 1) belong to the scene until `rise`; the counter calls them "staged". `hidden()` is false within 12 m. `towards()` ignores walls; `seek()` uses the map of ways, which does not know a hinged piece that is shut (door.ts leads round by hand). New props go to the end of the list and need a guard: old saves lack them. epiphany.test.ts counts the pieces of the course (9).
- Setup: `git fetch origin && git checkout -b play-10 origin/cloud/play-10 && tools/cloud/setup.sh --no-check`
- Tests: `node --test --experimental-strip-types --no-warnings tests/missions/epiphany.test.ts` (81; six minutes on one core, so split it with `--test-name-pattern` into four), tests/stage/stage.test.ts, tests/missions/c-signals.test.ts, `npx tsc --noEmit -p .`
- The counter (do not commit it): `git show origin/cloud/acts-558fd3ea:tools/lab/zz-acts.ts > tools/lab/zz-acts.ts`, then
  `(for s in 1 2 3 4; do echo 4 $s; done; for s in 1 2 3 4 5 6 7 8; do echo 1 $s; done) | xargs -P4 -L1 sh -c 'node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts play 10-epiphany $0 $1 > /tmp/c$0-s$1.json'` (about eight minutes; in the background)
- Big moment: `npm run lab -- moments 10`.
## 6. Running or waiting
Nothing runs. Waiting: pictures and films (STATUS.md), the take-over into the next build, the next order. Two wishes under "Needs from others": the map of ways and shut hinged pieces, one more column in the counter.
## 7. Not proven
- **Nobody has seen any of it.** No graphics chip here. The door leaf, the beam, the candle and the flash are checked by types and tests only.
- `wire` and `drag` stay under 8 % attacked, and `wire` costs four players almost nothing.
- The disobedient ones were played on the old base (de81cabf), not again with cloud/next. One of 16 in each act was not through in time; in `wire` the lab's player hung on furniture in the first house after a restart, for over 420 s. The way there is free; the cause is not found.
- Whether the dark frightens, whether one understands to hold the cord, whether one ducks under the beam, whether the room shows that the front door is lost, whether one finds the crossbow: only people can say.
