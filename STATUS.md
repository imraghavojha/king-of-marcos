state: ready
step: fourth round, length and shape: all three parts done. 10 to 12 minutes straight through instead of 3, thirteen acts, lab clean

## Take over

`origin/build` is merged up to `8529f1c`, nothing outside my own files is changed. Mission 9 is now `roof` → `knocking` → `door` → `down` → `lean` → `cloth` → `lift` → `ward` → `saws` → `last` → `drive` → (`out`) → `look`, with `phone: false`. New file on the stage side: `src/client/stage/missions/09-ways.ts`.

**On the Mac, once:** compile the tower again (`hero.ts build jc-kellam`). The beam round the roof has its body since `104ea21`, but only in a tower built after that.

### The curve, before and after

`npm run lab -- curve 09`, one player who goes straight for the goal:

| | Before | Now |
|---|---|---|
| Minutes | 2:48, 3:21 (4:14 in GAMEPLAY.md, 3:30 to 5 on your Mac) | 11:46, 10:42, 9:52, 9:55 (seeds 1 to 4) |
| Acts one plays | 7 | 12 |
| Kinds of play | 3 | 8: holding a place, sneaking, sabotage, riding, rescue, talking or pretending, driving, escaping |
| Longest stretch of one kind | 61 s | 2:00 at most (the silence on nine and the last round) |
| Longest nothing at all | 0 s | 4 s |
| Likeness to mission 10 / 15 (0.75 counts as the same) | 0.33 to 0.64 / 0.09 to 0.66 | 0.39 to 0.65 / −0.33 to 0.38 |

Kinds and stretches are counted by act, by me; minutes, nothing and likeness come from the lab. Nobody was helped on and nobody had to start again. **Two of the four are 5 and 8 seconds short of ten minutes.** One of them leaves the roof through its broken corner in the middle of the radio call. I did not stretch anything to hide that.

### 1. The new parts

- **The radio.** The first stone takes the aerial in the middle of her sentence. Somebody has to stand it up again and hold it.
- **Whoever is knocking.** The frame has shut on his door. A crowbar leans between two sleepers one floor up, or there is a hole in the wall, which wakes them. Not a shot on the whole floor. Then he does his last round before he comes along.
- **The red floor.** Twice now. The second time they have understood and pull the cloth in, and the third stone takes the stairs.
- **The lift.** One rides down on the roof of the car, their bales as ballast, a basket of stones on the other end. On four it stops, and two men load a chest in under one's feet.
- **The hospital.** Weapons down, hold his lamp, carry three of theirs out from under a crack.
- **The archive** is right below those beds. Cut three ropes between the shelves while they saw; or be loud, and somebody outside pulls; or see to the two men at the windlass on the canopy, and nobody does.
- **The last man, and the drive.** One is left who cannot walk. Over the bridge between lowered crossbows, into the van, and at walking pace through the middle of their army. A man steps out of the ranks: it is his brother in the back.

**What is different from the assignment, and why.** The counterweight is there, but one is on the car while they load it: a shaft is best when somebody is in it who must not be heard. The hospital comes before the archive, so that the saws are about people one has just carried. And the way out leads through the whole army without a shot, because everything loud has happened by then.

Whoever shoots in the hospital or on the bridge, or leaves another way, gets the old last third (`out`).

### 2. The big moment

It was `Act.big` already and still is. Before it there are now 26 seconds of nothing, the guard's last round, and after it another 30.

### 3. The small situations

Eleven, one line each in NOTES.md. All of them work in the longer mission.

## Tested

`npm run lab -- 09 --seeds 3 --budget 1500`, on the state that is pushed. LAB.md says: "Nothing. Every game kept every rule."

```
09-top-down
player                    finished  by accident  quiet s   KB/s  step ms   broken rules
moment, plays along       1 of 1                       0      0      0.0   
moment, looks away        1 of 1                       0      0      0.0   
moment, stops             1 of 1                       0      0      0.0   
moment, runs back         1 of 1                       0      0      0.0   
moment, shoots elsewhere  1 of 1                       0      0      0.0   
control                   1 of 1                       0     20      5.4   
moment, goes down         1 of 1                       0      0      0.0   
moment, stays behind      1 of 1                       0      0      0.0   
wanderer                  3 of 3                       0     21      6.1   
jumper                    3 of 3                       0     19      5.6   
runner                    3 of 3                       0     23      5.9   
sitter                    3 of 3                       0     19      5.9   
vandal                    3 of 3                       0     23      5.5   
driver                    3 of 3                       0     23      5.6   
backtracker               3 of 3                       0     21      7.3   
speedrunner               3 of 3                       0     19      8.1   
pacifist                  3 of 3                       0     19      6.7   
trespasser                3 of 3                       0     10      5.8   
pair                      3 of 3                       0     21      7.0   

41 games, 371 minutes of play in 937 s (2789 s of computing). Lists: content/missions/<mission>/LAB.md
```

- **It needs `--budget 1500` now**, 16 minutes on four processors: the games are three times as long.
- **Step time is at the limit of 6 ms, not safely below it.** The same games gave 5.2 to 6.6 in the run before, and the well-behaved one alone anything from 5.2 to 6.1.
- `npm run lab -- moments 09 --draw`, seven habits, seeds 1 to 8: 54 of 56 saw it. Both others are "runs back": seed 3 jumps short and hangs by his hands on the torn edge while everything slides, seed 7 has the first part in sight for 48 % instead of 50. Played before the last two small changes (the quiet lift, fugitives); the lab above has all seven habits once, on the final state.
- `top-down.test.ts`: 58 tests, all pass, in one go.
- `every-*` 42 of 42. `all` 31 of 32: `14-office-hours stands on ground that can be walked on`. `c-signals` 12 of 16: missions 1, 2, 4 and 15. Outside mission 9 my branch is the same as the build, so these come from there.
- `npx tsc --noEmit`: no errors.
- **Nobody has seen any of the new parts.** The drawing code runs on every floor without an unknown model, and every piece has been measured against the walls around it. That is all I can say from here.

## Pictures, please

1. **Film, from `lift` to `ward`.** The ride on the roof of the car: is it clear that one stands on something that is being loaded? Can one see the two men below, and the basket coming up?
2. **Film, from `last` to `look`.** Do nearly two hundred men who make room look like a crowd, or like pieces being pushed? Does one see who the brother is?
3. Still, act `door`: the crooked frame with the light under it. Does one see that it will not open, and where the bar is one floor up?
4. Stills: the hospital with the crack over the beds; the archive with the three ropes, and the same ropes from outside at the windlass; the aerial lying down and standing.
5. Film, 60 s, nobody shoots, down from ten to one with a stop at each small situation: boots (10), sweeper (9), telephone (7), window cleaner (6), copier (4), listener (2), seventh bowl (1). Do they look like men with something to do?
6. Still open from before: the leaning through the player's eyes, from `lean` to `cloth`; and from outside, (175.5, −5.4, 101.7) → (148.3, −5.4, 64.4).

## Needs from others

The first two cost every mission in which much breaks.

1. `src/sim/acts.ts`, `mapTick`: `stale` has one rectangle for every broken panel, and they overlap many times. Restart behind the leaning moment: 5.2 s, merged 0.27 s, same map. Please look at each square metre once per step. `Later` in my `tower.ts` does it in twelve lines (the iterator). A game loaded fresh does not have my workaround in its first step and still takes the five seconds.
2. `src/sim/land.ts`, `grow`: nine tenths of the time are `passes`, 18 µs for each neighbour and 8,800 of them for the tower. If it could stop and go on in the next step, about 250 a step, nothing here would be above 6 ms. My workaround goes then.
3. `src/shared/course.ts`, `loose()`: things that have come to rest against something are tried again in every step for as long as the floor is steep, and all of it is worked out anew when the start of a piece changes. That is the 28 to 46 ms. Leaving things alone that have rested for a second would do.
4. `src/sim`: a piece that waits. The half hangs until everybody has seen it, and for that I move `course.state.starts` myself. And a `when` for the end of a `big`; today only `goto` or `lasts` end it.
5. `src/sim/heave.ts`, `handTick`: a guard's hand holds for ever if there is no room above the edge. I keep the edges short because of it.
6. `src/sim/lure.ts`, `stepTo`: four ways are kept for everybody (`lane & 3`). When more than four men are led to different places, they take turns throwing each other's way out, and each new one is expensive. I lead four at a time.
7. Street population walks against glass at (118, −33, 59), (130, −32, 35) and (123, −31, 30).
8. Men who flee stop at the first obstacle, on top of the next one.
9. `src/client/audio`: sounds for `cloth/horn`, `radio/calls`, `radio/on`, `van/horn`, `dust/paper`, `eight/groan`. I send `host/recall`, `cars/horns` and `stacks/ledger` in their place.
10. `src/client/stage/lines.ts`: a place for the speaker `surgeon`. He falls back to the party.
11. `src/sim`, `Land`: soldiers do not know course pieces. `rubble` in `people.ts` cuts the squares out by hand.
12. The engine takes a table top for a floor and puts people on it. `tables` in `people.ts` puts them beside it.
13. `tools/city/heroes/jc-kellam`: the lobby's curved wall (panels 1709 to 1719) runs out through the outer wall beside the entrance. This mission takes three of them out, others near the tower still have it.
14. Weather: torn cloud with a hard low sun. There is only `overcast`.
15. Residents: a **window cleaner** (overall, harness, cap). `janitor` stands in for him.
16. Models: a copier (there is one in `heave-look.ts`, only for loose things on moving floors), a round sweeping robot, an office telephone with a receiver, a cake that can be cut, a candle, a plumb bob, a window cleaner's cradle.
17. `src/client/stage/lines.ts`: a place for the speaker `caller`, at the telephone on seven, and a voice as if down a line. Falls back to the party.
18. `src/client/audio`: `phone/rings`, `copier/flash`, `boots/dropped`, `bowl/down`, `sweeper/bump`, and above all `two/listens`: the saws on two have to fall silent.
19. `src/sim/mission.ts`: `active: false` in the definition of a prop is accepted and does nothing. Only `setProp` in the setup works.
20. `src/sim`: a wounded man who is hidden (`mode: 'hide'`) can still be lifted by somebody standing over him. I move him away as well.
21. `src/sim`: `weaponsLowered` binds only the four. A truce in which the others stop too is hand work (`truce` in `below.ts`).
22. `src/client/audio`, for the new parts: `mast/down`, `lift/load0`, `lift/chest`, `lift/jam`, `ward/crack`, `two/slack`, `drive/halt`. SIGNALS.md says for each what happens. The lift and the ward live from what one hears.


## Open

- **The whole tower does not lean, half of it does.** The other half has to stand: one jumps to it, and the rest of the mission goes down through it.
- If somebody is already below eight when the others get there, the leaning is left out. The boards open instead.
- A crew of four can split up over the new parts. The tests play one, two and four to the end, but how two of them share the lamp and the beds has only been seen by machines.
- The first stone's corner is a way down for whoever falls through it, and then the rest of the radio call is left out.
- In the opening a hand should take the cup. No body can do that yet, so it goes over the edge.
- The sloped red sheet above the beam round the roof is still only drawn. One sees it from outside.
