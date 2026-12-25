# Handoff: command-performance (missions 6 and 8)
Branch `cloud/play-06`. Mission 6 is finished for the gameplay pass, mission 8 is next. Read this, then `STATUS.md`, then the NOTES.md of the mission.

## 1. Who and what
King of Marcos is a browser co-op shooter for one to four: a medieval army in a Texas university town. The job: make the acts of mission 6 (`06-home-court`) and mission 8 (`08-command-performance`) that are too tame dangerous, and repair the big moments of mission 8 that are missed.
- **Mine:** `content/missions/06-home-court` and `08-command-performance` except as below, their tests (`tests/missions/home-court.test.ts`, `command.test.ts`), their NOTES.md, sections 06 and 08 of `content/missions/SIGNALS.md`. `src/client/stage/missions/06.ts` and `08.ts` only in small commits of their own.
- **Set pieces:** `fall.ts`, `board.ts`, `army.ts`, `06-fall.ts`, the fall of the board and its crowd. Agreed by names: `siege0` to `siege3` are my men, up to the brake; `flood*` and `pushers` are theirs, and their `scatter()` sends mine away when the cable snaps.
- **Level engine:** act `dark` of mission 6 with its list of waves (`night` in `army.ts`), and all of `src/sim`. **Residents:** one drawing function each in `06.ts` and `08.ts`.

## 2. Finished
Merge 300cc1f9 holds `origin/cloud/next` (fb54fb29). Tests on it: mission 6 77 of 77, mission 8 38 of 38, signals 16 of 16, `tsc` clean.
- **`out`** (`scent.ts`, the dog): ad137de4 and 73c0a173. Already in cloud/next. Attacks 2.6 to 6.6 % alone, near 26 to 58 %, when it was made.
- **Hold in `board`** (`siege.ts`): 5dfc2f1b and ba078058, on top of cloud/next in 300cc1f9. NOT in cloud/next yet. Three ways in one after the other. Both columns are measured on the merged state, cloud/next without and with it; 8 games alone, 4 with four:

| | alone, without | alone, with | four, without | four, with |
|---|---|---|---|---|
| up to the brake: near / attacks / health a minute | 88 % / 3.2 % / 0 | 88 % / 13.9 % / 28 | 77 % / 2.3 % / 0 | 70 % / 4.6 % / 17 |
| whole act in whole games | 39 % / 0.4 % / 10 | 51 % / 5.0 % / 9 | 28 % / 0.2 % / 0 | 29 % / 1.2 % / 3 |

  All 12 games finish both ways. One game alone has one knockdown, with and without it.
- **`lab -- moments 06`**, seeds 1 to 3, seen by how many of seven, without / with the hold: brake 7/7/7 / 7/7/7, snaps 7/7/7 / 7/7/7, drops 7/7/7 / 7/7/6, runs 7/6/7 / 7/6/7, **shuts 6/6/7 / 7/6/6**, quiet 7/7/7 / 7/6/7. The lab says NO for `shuts` both ways ("looks away" sees 49 to 50 % of 5.2 s). That step is Set pieces'.
- Earlier in mission 6: the way in with their own horn (`horn.ts`) and the critic's five. In cloud/next.

## 3. Half done
Nothing. No act is begun. **The very next step:** mission 8, `death` (section 4, first item).
Must not be done: no change to `dark` in mission 6, to the fall, or to `pens`; no second mission 6. My own `dark` (`blind.ts`, 0c019d56, 3b38f03f) gave way to the Level engine's and is only in the history: do not bring it back.

## 4. Orders that still hold, in their words
1. "Mission 8 [...] the big moment `death` is missed too often, counted with the lab's new player on the first players' build (843a01ac, seed 1). Seen by how many of seven: king 5, first 3, second 3, fall 4, cut 5, rise 3, theirs 3; six are the bar. Even "plays along" misses six of the seven steps, with 2 to 44 % in view. `fall` is good. The lab's reason: somebody awake stands within 8 m or has just hit him, so he fights and does not look. While they play dead nobody should be near enough to fight: hold them back until `theirs` is over, or let them kneel and watch, which the scene wants anyway. One commit of its own."
2. "With the new walk (ec0bb15b) the player "shoots elsewhere" sees `sparks` (big.ts:81) for 28 % of its 10.0 s; more than half is the least [...]. Please make it hold with room to spare over seeds 1 to 3 (npm run lab -- moments 08), as a commit of its own, before the shortening of `swords`."
3. "A step of a big moment needs 5 s from its first sound to its end, or 3.5 s if it begins where people look already or a warning has drawn the view there. It passes if six of seven see it in two of three seeds." (docs/SETPIECES.md, "How long a step has to be")
4. Then the critic: "the same for mission 8, which is yours too: critique/08.md on the same branch ("I tore it out Tuesday. He never noticed." stays)." It is `git show origin/cloud/education-commons:critique/08.md`. And: "several sentences in the same second [...] Look for every such place in yours".
5. For four players: "`wood` and `storm` are seventh and tenth of the ten places in the game where one of four has least to do [...] git show origin/cloud/encounter-groups:STATUS.md has two worked-out ideas for them" (items 7 and 10, lines 439 and 451).
6. "Whoever wants to touch the engine or the director (src/sim: director, acts, population, answers, crew, big, land, navigation; also server, transport, prediction) asks first, under "Needs from others" in STATUS.md: mission, act, what should happen, what happens now. [...] quiet: 'no waves' and send with a plan often do it without any change."
7. For mission 6: "`dark` is built already, by the Level engine [...] Please leave it as it is, also its list of waves". "its `pens` are the very best place in the whole game for four, so keep them as they are."
8. "Hand over act by act: a finished act is one commit that can go into build by itself, named at the top of STATUS.md under Take over with its files and its numbers before and after." "New spoken lines only if the act cannot be understood without them; list them". "At the end of a mission one short report: before, after, and what only people can judge."
9. Bars for an act (reports/gameplay/orders.md in `origin/build`): dangerous: enemy near at least 60 %, attacks 8 to 20 %, longest nothing 15 s, health lost alone 20 to 60 a minute. Quiet: longest nothing 25 s, no health lost for the careful. Downs in ten minutes: 1 to 2.5 alone, 2 to 4.5 with four. Finished as often as before.
10. tools/cloud/README.md: push only to your branch, never force, no pull requests, no rendering, no `*.glb`, `data/` or `assets/built/` in a commit.

## 5. Learnt
- **Begin an act the way a real game reaches it.** Loaded straight into `board`, nine unbeaten men sit at the table and spoil every number. In a real game they are beaten long before.
- `board` was tame because the player is at the brake after 32 to 45 s and the door gave after that, and nobody was sent while somebody was up there. Not because of too few men.
- From below only a crossbow or a climber reaches somebody on the steps. Swords stay at the foot. Changing who comes raised the attacks, more men did not.
- `send` lets men march to the middle and look round first; `{ group, pose: 'join' }` wakes them at once. A group from `passage` starts 86 m away and never arrives.
- The student ends `dark` by herself in an empty hall: a test that removes every man is over after 68 s. `population.ts:623` wakes a patrol at a 1 mm crack in the lane (x 615).
- In the first seconds of a save the diners still sit, so counting only men on their feet counts none.
- Commands (`zz-acts.ts` is not in the repo: fetch it, and never commit it):
  `git show origin/cloud/acts-558fd3ea:tools/lab/zz-acts.ts > tools/lab/zz-acts.ts`
  `node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts play 08-command-performance 1 1` (crew, seed; four at once on four cores)
  `node --test --experimental-strip-types --no-warnings tests/missions/command.test.ts` (the same for `home-court` and `c-signals`)
  `npm run -s lab -- moments 08` (all three seeds; ends with exit 1 and "No real picture" here, the counts above that are valid)

## 6. Running or waiting
Nothing runs. Waiting: the coordinator takes the hold in `board`. Sounds for `siege/door`, `siege/stands`, `siege/behind`, `scent/*` and `leaf/*`, voices for the new lines of the way in, and the crack at `population.ts:623` are in STATUS.md under Needs from others.

## 7. Not proven
- No person has played any of it and no picture has been taken. Whether one hears where they come from cannot be judged before the sounds exist.
- With four, the attacks in the hold stay under 8 % (4.6 %), and downs are far under the bar in the whole mission. Bots shoot well.
- The numbers of `death` and `sparks` are the coordinator's and older ones; `moments 08` has not been run on this branch since the merge.
- Whoever runs past, stands still or goes back in the hold was tried before the merge with cloud/next, not after.
- For the Level engine, seen and not touched: `dark` alone in whole games has 0.7 % attacks on cloud/next, and 3.4 % with the hold before it.
