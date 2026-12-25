# Handoff: missions 6 to 8 (home court, high water, command performance)
Branch `cloud/missions-6-8`, merged with cloud/next at 6c4e427f. Every order given is done as far as it is polish. Read this, then `STATUS.md`, then the NOTES.md of the mission.

## 1. Who and what
King of Marcos is a browser co-op shooter for one to four: a medieval army in a Texas university town. The job: finish and polish missions 6 (`06-home-court`) and 8 (`08-command-performance`). "at this point i want perfection in what is already planned without adding more major contents": nothing new of any size.
- **Mine:** `content/missions/06-home-court` and `08-command-performance` except as below, their tests (`tests/missions/home-court.test.ts`, `command.test.ts`), their NOTES.md, sections 06 and 08 of `content/missions/SIGNALS.md`. `src/client/stage/missions/06-camp.ts`, `08-velvet.ts`, `08-boards.ts`; `06.ts` and `08.ts` only in small commits of their own.
- **Mission 7** (`07-high-water`): one repair so far, "the player stands still for two minutes". Nothing about downs or danger: the lead decides on the balance of all missions.
- **Set pieces:** `fall.ts`, `board.ts`, `army.ts`, `06-fall.ts`, the fall of the board and its crowd. Agreed by names: `siege0` to `siege3` are my men, up to the brake; `flood*` and `pushers` are theirs, and their `scatter()` sends mine away when the cable snaps.
- **Level engine:** act `dark` of mission 6 with its list of waves (`night` in `army.ts`), and all of `src/sim`. **Residents:** one drawing function each in `06.ts` and `08.ts`.

## 2. Finished (files and proof in STATUS.md, "Take over")
- **Mission 7, in cloud/next as 58c8c4ba: c9eb6696** (the arrow led the boat through a garden wall) and **f1b5a296** (it went out before the boat offers a seat). The table of all places, also those left alone, is in STATUS.md.
- In cloud/next: **bad8d332** (no bars above the hip before the lens), **9e3b250f** (the stands look lived in), **1ef9b2b2** (each sentence once, the right one wins).
- **1d47e87c**, mission 6 `star`: the father has his daughter in his arms before the act ends; nobody waits longer than 14 s for a dead one.
- **ae9fe53a**, mission 8: `gaps` held a brick wall instead of a railing, and 23 tonnes of roof fell into the hall in the first second of every game.
- **934d1ac7** and **6b6b16da**, mission 6 `snaps`: the view goes to the rope, not to one's own feet, and the lens stays out of the truss (2 / 8 / 12 % of the pictures before, 0.2 / 0 / 0 after).
- The film of the play, mission 8: **d1627011** velvet, **abaac3e0** the first two rows, **3a6ddec5** and **d27786e1** the painted boards.
- `docs/handoff/missions-6-8-seats.patch`: the 5,000 seats, passed on to the owner of the stadium kit.
- `death` was repaired by the Level engine and counted: both big moments of mission 8 are seen (tester-c, answers/moments-8.md). Balance of 8: alone 1.6 downs in ten minutes, with four 1.7 (answers/swords-8.md).

## 3. Half done
Nothing. **The very next step:** read the testers' answer to order 0 (mission 7). If somebody is put at the goal in `lake`, `horse` or `drift` again, go on as in "Learnt", first line. Then order 1: whether `bridge` in mission 8 is long as seldom with the audience (9cd3ab57, before: abaac3e0) as without. For single games it is proven to be chance, see STATUS.md.
- Two cues: take `cueLow` out of `storm` and `cueWalk` out of `wood` in `SCENES` (`scenes.ts`), no new voice. Then see that the house can still reach 5 (`fight.ts:264`, `will`).
- Idea 10: `git show origin/cloud/encounter-groups:STATUS.md`, item 10. `hold` on the prop `sheet`, a new prop `beam` at [139.6, -28.5, 262.2]; `WAITS` and `POOL` in `scenes.ts`.
- `swords`: `REAL` and `lots` in `scenes.ts`. `fall`: steps `mast` and `trees` in `big.ts`.
Must not be done: nothing in `swords` or `herald` (the balance is one change for all missions, by the Soldiers); no change to `dark` in mission 6, to the fall, or to `pens`; no balance (downs, attacks, men) before the lead has decided it for all missions together.

## 4. Orders that still hold, in their words
- "A step of a big moment needs 5 s from its first sound to its end, or 3.5 s if it begins where people look already or a warning has drawn the view there. It passes if six of seven see it in two of three seeds." (docs/SETPIECES.md, "How long a step has to be")
- "Whoever wants to touch the engine or the director (src/sim: director, acts, population, answers, crew, big, land, navigation; also server, transport, prediction) asks first, under "Needs from others" in STATUS.md: mission, act, what should happen, what happens now. [...] quiet: 'no waves' and send with a plan often do it without any change."
- For mission 6: "`dark` is built already, by the Level engine [...] Please leave it as it is, also its list of waves". "its `pens` are the very best place in the whole game for four, so keep them as they are."
- "Hand over act by act: a finished act is one commit that can go into build by itself, named at the top of STATUS.md under Take over with its files and its numbers before and after." "New spoken lines only if the act cannot be understood without them; list them". "At the end of a mission one short report: before, after, and what only people can judge."
- Bars for an act (reports/gameplay/orders.md in `origin/build`): dangerous: enemy near at least 60 %, attacks 8 to 20 %, longest nothing 15 s, health lost alone 20 to 60 a minute. Quiet: longest nothing 25 s, no health lost for the careful. Downs in ten minutes: 1 to 2.5 alone, 2 to 4.5 with four. Finished as often as before.
- tools/cloud/README.md: push only to your branch, never force, no pull requests, no rendering, no `*.glb`, `data/` or `assets/built/` in a commit.
- "You do not run series of games. One or two tries of your own change are fine. Counts [...] are done by the testers: write the order into STATUS.md under "For the testers"." Their page: `docs/TESTERS.md` in cloud/next.
- "RULE FOR EVERY BIG MOMENT from now on, the lead's words: during a big moment nothing stays in the picture within 1.5 m of the lens, and the thing that falls is in the picture." A check comes into `lab moments` (bar: under 5 % of each step); you hear when it is there.
- The critic: `git show origin/cloud/education-commons:critique/08.md` ("I tore it out Tuesday. He never noticed." stays).

## 5. Learnt
- **"Put at the goal" in the lab:** games are the same to the last digit on the same commit. Give `play()` of `tools/lab/curve.ts` a callback, write down place, `use`, vehicle and mark of everybody, and look at the two minutes BEFORE: the act named is often the next one. To learn whether a person gets out, wrap `g.input` in that callback and steer him yourself from that second.
- Mission 7, `lakeside.ts`: `BARS` is what a hull cannot cross, `PASSES` are points in open water, `sail()` goes between them. The mission sets the bus and the boat anew in some acts, so a scene built by hand may not hold them where you put them.
- `World.blocked` knows no vehicles and tests solids of the ground only at the centre point: a coarse grid misses a thin wall (0.2 m finds it).
- **Begin an act the way a real game reaches it.** Loaded straight into `board`, nine unbeaten men sit at the table and spoil every number. In a real game they are beaten long before.
- `board` was tame because the player is at the brake after 32 to 45 s and the door gave after that, and nobody was sent while somebody was up there. Not because of too few men.
- From below only a crossbow or a climber reaches somebody on the steps. Swords stay at the foot. Changing who comes raised the attacks, more men did not.
- `send` lets men march to the middle and look round first; `{ group, pose: 'join' }` wakes them at once. A group from `passage` starts 86 m away and never arrives.
- The student ends `dark` by herself in an empty hall: a test that removes every man is over after 68 s. `population.ts:623` wakes a patrol at a 1 mm crack in the lane (x 615).
- In the first seconds of a save the diners still sit, so counting only men on their feet counts none.
- `src/client/core/turns.ts` hands out the sentences: one at a time, a shout (ends in "!") cuts in, two in the same tick are said one after the other, `must: true` waits ten seconds. The text is the key of the voice: new words need a new recording.
- During `death` everybody in the hall is sent out before the first blow. Only somebody outside is left to have seen ghosts, so with an empty bank the Herald has the word.
- The lens hangs outside a rail because rays with `eye` skip bars thinner than 7 cm. Solid and drawn are two things: `look: 'none'` is solid and not drawn.
- Whoever changes a key of the stage runs the whole test file of the mission: `home-court.test.ts` asks for keys by name, and I left it red once.
- `show(g, i, n)` of `src/sim/gesture.ts` changes only what one sees of a man (numbers of `CrowdPose`). A pose changes how he hears, sees and runs. Sitting (1, 2, 6) and standing do not blend.
- `matters.at` is where the view is led to, from the height of somebody's head. On a thing people stand on it must not lie under their feet: the lens goes up 3.5 m and into the ceiling (`snaps`). The lab's `Lens` leaves the leading out (`pull: 0`), so a test has to work out the view by itself.
- **Is a difference between two commits chance?** Write down per tick the die (`g.s.seed`), the player and a checksum of every array of the army, and look for the first line that differs. Then play the new commit again with one more `g.random()` at that tick: if the difference is gone, it was chance. A nudge of his view for one tick does nothing. Where a man stands and turns is simulation, only `gesture` is picture.
- Mission 8, `bridge`: the post at the south end hears a shot up to 60 m away, and comes to the stage door from the tenth second on. Whoever is still fighting behind the stage then has it in the doorway, and the act takes 60 to 140 s and not 35.
- **The lead, for places where somebody stands still:** if a real person could stand there without knowing where to go, light, a voice or a friend shows him the way. Never a marker, neither a new one nor a bigger one.
- A piece of the course as a drawn thing: `poseAt`, then `angles()` in `08-boards.ts`. All its boxes `none`, or the two judder against each other. Whatever comes by surprise is made before, at `size: 0`.
- `standRails` and the like: one thing has at most 4,000 triangles, and loose parts are declared in `PIECES` of `tests/stage/things.test.ts`.
- Commands: `node --experimental-strip-types --no-warnings tools/lab/words.ts 08 --crew 1 --seed 1 --rule` (every sentence of a whole game, five minutes) · `npm run -s lab -- moments 08 --habit "shoots elsewhere" --seed 1` (13 s) · `npm run -s lab -- acts 08 --seeds 1 --crews 1` · one test: `node --test --experimental-strip-types --no-warnings --test-name-pattern="..." tests/missions/command.test.ts`. The whole file in four parts side by side: 80 s.

## 6. Running or waiting
Nothing runs. Waiting: Test lab (bandages 3 m above him, parked vehicles in `route`), testers (order 0), Locomotion (bars near the lens), the owner of the stadium kit (seats), of `things/theatre.ts` (edge of `paperKing`), of the theatre's model (edge of the painted houses), Army looks (sitting and standing), two voices of mission 8, sounds and voices of mission 6, the crack at `population.ts:623`, three counts, the pictures. All in STATUS.md.

## 7. Not proven
- Mission 7: two games with four after the repairs, one of them only up to 12:36. Not played with the balance a06459f2, no `moments 07`.
- No person has played any of it and no picture has been taken. Whether the stands read as a camp, and whether the bars are out of his way in the film, only a picture can say.
- No time per picture has been measured, only calls and triangles counted.
- Whether `bridge` of mission 8 is long as seldom with the audience as without: two games were taken apart, sixteen are ordered.
- Velvet, boards and audience have not been seen in the game by anybody. `moments 08` not since the boards.
- With four, the attacks in the hold of `board` stay under 8 % (4.6 %), and downs are far under the bar in the whole mission. Bots shoot well.
