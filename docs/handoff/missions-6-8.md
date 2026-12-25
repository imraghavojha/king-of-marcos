# Handoff: missions 6 and 8 (home court, command performance)
Branch `cloud/missions-6-8`, from cloud/next 45e9b013. Every order given is done as far as it is polish. Read this, then `STATUS.md`, then the NOTES.md of the mission.

## 1. Who and what
King of Marcos is a browser co-op shooter for one to four: a medieval army in a Texas university town. The job: finish and polish missions 6 (`06-home-court`) and 8 (`08-command-performance`). "at this point i want perfection in what is already planned without adding more major contents": nothing new of any size.
- **Mine:** `content/missions/06-home-court` and `08-command-performance` except as below, their tests (`tests/missions/home-court.test.ts`, `command.test.ts`), their NOTES.md, sections 06 and 08 of `content/missions/SIGNALS.md`. `src/client/stage/missions/06.ts` and `08.ts` only in small commits of their own.
- **Set pieces:** `fall.ts`, `board.ts`, `army.ts`, `06-fall.ts`, the fall of the board and its crowd. Agreed by names: `siege0` to `siege3` are my men, up to the brake; `flood*` and `pushers` are theirs, and their `scatter()` sends mine away when the cable snaps.
- **Level engine:** act `dark` of mission 6 with its list of waves (`night` in `army.ts`), and all of `src/sim`. **Residents:** one drawing function each in `06.ts` and `08.ts`.

## 2. Finished (files and proof in STATUS.md, "Take over")
- **bad8d332**, mission 6: no bars above the hip before the lens on the bridge and the falling board. In cloud/next as 04d6bd2b.
- **9e3b250f**, mission 6: the stands look lived in near the four aisles (`src/client/stage/missions/06-camp.ts`). 9 draw calls instead of 80.
- **1ef9b2b2**, mission 8: the critic's points about sentences. Each is said once, and the right one wins.
- `docs/handoff/missions-6-8-seats.patch`: the 5,000 seats, for whoever owns the stadium kit. Not applied, not mine to commit.
- Point 2 of the old orders, `sparks`: 80, 82, 96 % seen with seeds 1 to 3. Nothing to repair.
- Earlier: the hold in `board`, the way in, `out`; `death` was repaired by the Level engine (2d7a7f1e).

## 3. Half done
Nothing. **The very next step** depends on the lead's answers to the three questions in STATUS.md, "Open": two cues instead of three, idea 10 for four players, the shortening of `swords` and `fall`. All of them move the balance, so none is begun.
- Two cues: take `cueLow` out of `storm` and `cueWalk` out of `wood` in `SCENES` (`scenes.ts`), no new voice. Then see that the house can still reach 5 (`fight.ts:264`, `will`).
- Idea 10: `git show origin/cloud/encounter-groups:STATUS.md`, item 10. `hold` on the prop `sheet`, a new prop `beam` at [139.6, -28.5, 262.2]; `WAITS` and `POOL` in `scenes.ts`.
- `swords`: `REAL` and `lots` in `scenes.ts`. `fall`: steps `mast` and `trees` in `big.ts`.
Must not be done: no change to `dark` in mission 6, to the fall, or to `pens`; no balance (downs, attacks, men) before the lead has decided it for all missions together.

## 4. Orders that still hold, in their words
- "A step of a big moment needs 5 s from its first sound to its end, or 3.5 s if it begins where people look already or a warning has drawn the view there. It passes if six of seven see it in two of three seeds." (docs/SETPIECES.md, "How long a step has to be")
- "Whoever wants to touch the engine or the director (src/sim: director, acts, population, answers, crew, big, land, navigation; also server, transport, prediction) asks first, under "Needs from others" in STATUS.md: mission, act, what should happen, what happens now. [...] quiet: 'no waves' and send with a plan often do it without any change."
- For mission 6: "`dark` is built already, by the Level engine [...] Please leave it as it is, also its list of waves". "its `pens` are the very best place in the whole game for four, so keep them as they are."
- "Hand over act by act: a finished act is one commit that can go into build by itself, named at the top of STATUS.md under Take over with its files and its numbers before and after." "New spoken lines only if the act cannot be understood without them; list them". "At the end of a mission one short report: before, after, and what only people can judge."
- Bars for an act (reports/gameplay/orders.md in `origin/build`): dangerous: enemy near at least 60 %, attacks 8 to 20 %, longest nothing 15 s, health lost alone 20 to 60 a minute. Quiet: longest nothing 25 s, no health lost for the careful. Downs in ten minutes: 1 to 2.5 alone, 2 to 4.5 with four. Finished as often as before.
- tools/cloud/README.md: push only to your branch, never force, no pull requests, no rendering, no `*.glb`, `data/` or `assets/built/` in a commit.
- "You do not run series of games. One or two tries of your own change are fine. Counts [...] are done by the testers: write the order into STATUS.md under "For the testers"." Their page: `docs/TESTERS.md` in cloud/next.
- The critic: `git show origin/cloud/education-commons:critique/08.md` ("I tore it out Tuesday. He never noticed." stays).

## 5. Learnt
- **Begin an act the way a real game reaches it.** Loaded straight into `board`, nine unbeaten men sit at the table and spoil every number. In a real game they are beaten long before.
- `board` was tame because the player is at the brake after 32 to 45 s and the door gave after that, and nobody was sent while somebody was up there. Not because of too few men.
- From below only a crossbow or a climber reaches somebody on the steps. Swords stay at the foot. Changing who comes raised the attacks, more men did not.
- `send` lets men march to the middle and look round first; `{ group, pose: 'join' }` wakes them at once. A group from `passage` starts 86 m away and never arrives.
- The student ends `dark` by herself in an empty hall: a test that removes every man is over after 68 s. `population.ts:623` wakes a patrol at a 1 mm crack in the lane (x 615).
- In the first seconds of a save the diners still sit, so counting only men on their feet counts none.
- `src/client/core/turns.ts` hands out the sentences: one at a time, a shout (ends in "!") cuts in, two in the same tick are said one after the other, `must: true` waits ten seconds. The text is the key of the voice: new words need a new recording.
- During `death` everybody in the hall is sent out before the first blow. Only somebody outside is left to have seen ghosts, so with an empty bank the Herald has the word.
- The lens hangs outside a rail because rays with `eye` skip bars thinner than 7 cm. Solid and drawn are two things: `look: 'none'` is solid and not drawn.
- `standRails` and the like: one thing has at most 4,000 triangles, and loose parts are declared in `PIECES` of `tests/stage/things.test.ts`.
- Commands: `node --experimental-strip-types --no-warnings tools/lab/words.ts 08 --crew 1 --seed 1 --rule` (every sentence of a whole game, five minutes) · `npm run -s lab -- moments 08 --habit "shoots elsewhere" --seed 1` (13 s) · `npm run -s lab -- acts 08 --seeds 1 --crews 1` · one test: `node --test --experimental-strip-types --no-warnings --test-name-pattern="..." tests/missions/command.test.ts`. The whole file in four parts side by side: 80 s.

## 6. Running or waiting
Nothing runs. Waiting: Locomotion (camera at a rail, bars near the lens), the owner of the stadium kit (seats), two voices of mission 8, the sounds and voices of mission 6, the crack at `population.ts:623`, mission 4's `stadium/encore`, two counts by the testers, three pictures. All in STATUS.md.

## 7. Not proven
- No person has played any of it and no picture has been taken. Whether the stands read as a camp, and whether the bars are out of his way in the film, only a picture can say.
- No time per picture has been measured, only calls and triangles counted.
- `moments 08` with all seven players has not been run on 1ef9b2b2, only "shoots elsewhere" with seed 1. `home-court.test.ts` as a whole not since 9e3b250f.
- The sentences were read in two games (seed 1, alone and with four), not in more.
- With four, the attacks in the hold of `board` stay under 8 % (4.6 %), and downs are far under the bar in the whole mission. Bots shoot well.
