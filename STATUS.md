state: ready
step: all ten situations of "Quiet Hours" are in, with their tests, notes and signals. The Mac should look at one film

## Take over

- **New files:** `content/missions/01-quiet-hours/life.ts`, `src/client/stage/missions/01-life.ts`, `tests/missions/life-01.test.ts`.
- **My lines in the author's files.** `index.ts`: one import, `...lifeSetup` at the end of `setup`, `...lifeProps` at the end of `props`, `lifeBeat,` as the first beat of each of the six acts. `src/client/stage/missions/01.ts`: one import, and `life(f);` after `truck` is declared. Nothing else there.
- "Life" is the last part of `NOTES.md` (all ten: where, why, what goes on, what one can do, what stays) and of section 01 in `SIGNALS.md`.
- **Home:** the cars that answer, the sleeper on the stairs, the pram upstairs, the door that falls shut, the chalk, the star, the fire between the lines. **Armed and truck:** the ice machine, the nurse, and the star and the fire again. **Truck only:** the lamp in the east lot. Nothing in run, drive and overpass.
- Four teach without a word: a sound calls people (cars), one can pass unseen (sleeper), they can be led away (pram), a door can be held (door).
- `content/missions/01-quiet-hours` has no PLAN.md. I worked from NOTES.md, docs/PLAYBOOK.md and docs/GAMEPLAY.md.
- **Missing in build from my earlier work:** `balance2/` (all-05-08.txt, sum-05-08.txt), `balance3/` (answers-07 to -10.txt, sum-07 to -10.txt) and the STATUS.md that described them. Everything else of mine is in build. They are still reachable: `git show fcb92f9:balance3/sum-07.txt`.
- This branch began at build 77ac5f7. Its first commit keeps the older history of the branch as a second parent, so that nothing had to be forced.

## Tested

- **life-01: 17 of 17.** Each situation runs without a player. The ways to meet it end. The same after a restore and for somebody who joins late, in home and in armed. Nothing in the run and the drive. None of it within 60 m of the shutter or the truck, nor in the lanes, the court, the passage, the hall or the lounge. The shot at the pot and at the lamp is given to the thing directly, not aimed with a gun.
- **quiet-hours: 5 of 5. Types clean.** `lanes.ts`: 0 faults, 2.00 m free round the middle of the lounge.
- **Moments 01:** exit 0, all seven kinds of player see all six moments, as before. The percentages move both ways: lot 79 to 95% for "plays along", 95 to 76% for "stays behind".
- **Time:** somebody who touches nothing hears the horn at 150.03 s, to the tick as before, with three seeds.
- **Lab 01, 3 seeds, 300 s: not as clean as before.** All 31 games finish, before and after. Before: 2 broken rules. After: 6 lines, which are three things: `act does not begin: run` (as before), `soldiers stacked`, and `soldier frozen`, which is new. So I played more, always the same players and seeds on the untouched build and on mine:

| | Untouched | With the ten |
|---|---|---|
| finished, 24 + 28 + 28 games | all | all |
| stacked in drive | 2, 0, 1 games | 6, 6, 4 games |
| stacked in truck | 2, 3, 1 | 4, 2, 1 |
| stacked in run | 0, 0, 0 | 0, 0, 1 |
| frozen | 0, 0, 0 | 2, 2, 0 (the 2 are the same two games) |

  (24: pacifist, runner, driver, sitter with seeds 1 to 6. 28: pacifist and sitter with 1 to 14, then with 101 to 114. The first two share some games.)
  I replayed the recordings and asked who the men are. In all that I looked at they are street patrols (`armed/street`, once `siege`), on both builds, never one of mine. Mine are not in the director's count and in none of its squads. **Why it happens at all:** `unstack` in `src/sim/pressure.ts` stops 45 m from the player, and the lab looks as far as 90 m; of the six pairs I looked at, five stood 52 m away or more. **Why it happens more often with mine I do not know.** It may be that the machines stop at the new things and the patrols have more time, but I have not shown that. The frozen one is a straggler of the group `first`, in a pocket between obstacles at (3587.8, -31.3, -318.6), in one game with seed 2.
- **Other tests that read this mission:** all.test, explore, caught, together, pack, curve, session, occupied, save pass. `stage.test.ts` found a real mistake of mine (three lights had the name of the thing they belong to), now repaired and tested. What still fails there (4), in people.test and people-in-mission.test (files of the wardrobe are missing here), in opening.test (5) and picture.test (1) fails on the untouched build as well.
- `tools/cloud/setup.sh` ended with NOT READY on the untouched build: 11 of 644 simulation tests fail. I changed nothing in `src/sim` and did not run those again.

## Pictures, please

One film of 60 s in which nobody shoots, mission 01, act home, one player, from the start:

1. 0 to 8 s: out of the own flat on the third floor of building 2. Beside the door the four chalk strokes.
2. 8 to 22 s: the dark corridor to the chair with the monitor. Use it, and wait two seconds.
3. 22 to 38 s: the door at the north end. Hold it until they have carried her out.
4. 38 to 50 s: the open gallery. Look down to the cars, take the keys from the chair, press once.
5. 50 to 60 s: down the south stairs, past the sleeper.

If there is time for a still: the star, from 25 m, after the power has gone.

## Needs from others

- **Sound** (`src/client/audio/told.ts`, table `'01'`). Until these lines are in, the car horns and everything else here are silent, and situation 1 teaches only half of what it should. All of them use sounds that exist. I tried them in a copy of the repository: `signals.test.mjs` says the same with and without them.

```ts
    'life/car': seen, 'life/car/answers': t(...again(5, 1, ['car.horn', 1, 0, OPEN])), 'life/car/chirps': t(['car.body', -2], ...again(3, 0.8, ['car.horn', -1, 0.1, OPEN])), 'life/car/spoiled': t(['crowd.gasp', 0]),
    'life/sleeper/stirs': t(['mail.move', 13], ['shelf.creak', -6, 0.2]), 'life/sleeper/spoiled': t(['plate.fall', 2], ['mail.move', 14, 0.4]), 'life/monitor': t(['pa.click', 0]), 'life/monitor/speaks': t(['pa.click', 4], ['film.buzz', -6, 0.1]),
    'life/door/open': t(['shelf.creak', 2]), 'life/door/shut': t(['car.door', -3]), 'life/door/wedged': t(['imp.wood', 0]), 'life/door/through': t(['chair.roll', -4]), 'life/door/spoiled': t(['car.door', 2]),
    'life/chalk': t(['page', -4]), 'life/chalk/again': seen, 'life/star': seen, 'life/star/off': t(['light.clunk', 3]), 'life/star/on': t(['light.clunk', 0], ['crowd.gasp', -2, 0.5]), 'life/star/spoiled': t(['crowd.gasp', 1]),
    'life/fire': t(['spoon', 3]), 'life/pot': seen, 'life/fire/spoiled': t(['hit.clang', 2], ['steam', 4, 0.1]), 'life/ice/falls': t(...again(4, 0.06, ['spoon', 1])), 'life/ice': t(['gear', 6], ...again(14, 0.17, ['spoon', 3, 0.2])), 'life/ice/spoiled': seen,
    'life/nurse': t(['page', -2]), 'life/nurse/spoiled': t(['crowd.gasp', -3]), 'life/lamp': t(['gear', 6]), 'life/lamp/trips': t(['light.clunk', 5, 0, OPEN]), 'life/bulb': seen, 'life/lamp/spoiled': t(['light.break', 3]),
```

- **Models**, today made of other things: an ice machine (four coolers on top of each other), a pram, a baby monitor, a garage lamp on a pole, an adult's hand with a bandage. None is urgent.
- **Men in one place** (`src/sim/pressure.ts`, `unstack`): it leaves the loop at `c.distance[i] > 45`. With 90 there, and beyond 45 m only every eighth tick, the pairs the lab finds should come apart. Not tried, because it is not my file.
- **`tools/audio/listen/signals.test.mjs`** fails twice without my doing: `archivist: first/ is new`, and nobody plays keeper, stagehand, prompter, master and groom.

## Open

**What I could not judge.** Nothing here has been seen by anybody, only drawn on paper and measured:

- whether the chalk reads as chalk (it is a thin glowing strip), the star as a star, and four coolers as an ice machine;
- how bright the lamp, the fire and the star are in this fog, and whether the star draws too much attention on the first evening;
- whether hands and things meet: the chair that is carried, the pot, the bandage, the lantern;
- whether anybody notices the keys on the chair and connects them with the car;
- whether any of it is funny, or sad. A test cannot tell.
- The people of the town are drawn only. A shot goes through them.

## For the author: the one change to the shape that would help most

`npm run lab -- curve 01`, two games: 9:21 and 7:50, against 10 to 14 minutes in docs/GAMEPLAY.md. In both the machine was stuck twice on the drive and helped on, so the drive is 180 s there and not what it takes. Two things show:

- From the first shot (3:11 and 2:54) to the end, danger stays between a tenth and a half. After the big moment there is no valley and no second summit, only one long slope. Armed takes 93 and 49 s, truck 91 and 61 s.
- What the evening teaches is never needed again. After the horn nobody has to creep, to call or to hold a door.

**One act between "armed" and "truck": the battery.** The mechanic has a dead battery and now the cables, but nothing at the other end of them. The only car that answers stands in the row west of building 2, at (3478.0, -32.5, -271.0), and its keys lie on the gallery above it, at (3502.7, -24.9, -280.2).

- **Goal:** "A battery that works". Four words.
- **There,** 99 m from the lounge (3514.8, -363.3): the place comes back changed. Four to six calm men have made their camp in the row, on the very places of the first evening. One sleeps on the same stairs.
- **Use what one knows:** creep past the sleeper, up to the keys, press. The car calls, the men go to the wrong one or to the right one. A brick does it too. Whoever would rather shoot gets the same battery, and a patrol with it.
- **Back,** 178 m to the truck (3622, -376): it is carried with both hands, as Ana is, at about half the pace. Alone one puts it down to shoot. In a crew one carries and the others look.
- **Numbers:** 60 to 80 s there and about 70 s back, so 2:10 to 2:30 more, and the mission is at 10 to 11:50. Danger should fall below a tenth for the first 60 s and rise again on the way back, straight into the siege at the truck, which then is a summit.
- **What it costs:** one act, one thing to carry, one group of men. The keys, the car, its lights and its sound are there. No new waves, no longer walk through empty ground, and a kind of play that this mission has only in its first two minutes.
