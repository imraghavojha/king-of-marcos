state: working
step: third round: a body for the beam round the roof, the ways into every act, ten small situations (docs/LIFE.md)

## Take over

Acts: `roof` → `knocking` → `down` → `lean` → `cloth` → `out` → `look`. `down` and `lean` are new. `origin/build` is merged up to `52c317e`.

- `content/missions/09-top-down/`: new `lean.ts` (the leaning half). Changed: `index.ts`, `places.ts`, `tower.ts`, `NOTES.md`.
- `content/missions/SIGNALS.md`, section 09: the three `big/` signals, `eight/*`, the ladders.
- `tests/missions/top-down.test.ts`: 28 tests.

The five points:

1. **Step cost.** Ordinary steps are cheap now, single ones are not. One game alone: half of all steps under 1.2 ms, 99 of 100 under 5.2 ms. The table has four games at once, there 3.8 to 7.1 ms. What was expensive is the map of where men walk: the engine looks at the same ground again for every broken panel. `Later` and `remap` in `tower.ts` merge that and spread it. Still above 6 ms, each once: the first step of a game (20), the clock jump before the half falls (28 to 46), the last fall (14), a few steps of 7 to 11 while it leans, and every restart (25 to 350, before 100 to 5,400). Those need the engine, see Needs 1 and 2.
2. **No floor falls while somebody is on it.** The stages did wait. But the three stones for every cloth over the nets, a sapper or a grenade launcher wore down the walls that carry a floor, until it went from under somebody. Only the stages can take floors and what carries them now (`brace` in `tower.ts`). I could not get your very failure (panel 748 at 105.2 s) to happen here, so this is the cause I found by looking for what can take that panel at all, not one I have seen in your recording. Please run the test on the Mac once more. Beside the crews in the test, eight more have played it to the end without a floor falling under anybody: crews of 1, 2, 2, 2, 2, 3, 4 and 4, with other seeds.
3. **Can the big moment be missed?** `npm run lab -- moments 09 --draw`, seven habits: seeds 1 to 4, which I tuned with, 28 of 28. Seeds 5 to 8, which I did not, 27 of 28: with seed 5 "shoots elsewhere" sees the first part for 44 %. Whoever plays along sees every part for more than 80 %.
4. **The tower leans.** The pond half of storeys seven to ten, as the 318 real panels everybody has just walked through, goes over in three jolts with everybody in it. Desks and men slide, you slide and shoot, run up and jump the gap. Then it hangs until all have seen it, and falls into the ponds. Not the whole tower: see Open.
5. **A third way** out of `knocking`: ladders in the holes that the stones have made in the roof, eleven and ten. They are real ladders. The lab no longer reports it.

## Tested

`npm run lab -- 09 --seeds 3 --budget 420`, on `35609be`:

```
09-top-down
player                    finished  by accident  quiet s   KB/s  step ms   broken rules
moment, plays along       1 of 1                       0      0      0.0   
control                   1 of 1                       0     10      5.6   
moment, looks away        1 of 1                       0      0      0.0   
moment, runs back         1 of 1                       0      0      0.0   
moment, stops             1 of 1                       0      0      0.0   
moment, shoots elsewhere  1 of 1                       0      0      0.0   
moment, goes down         1 of 1                       0      0      0.0   
wanderer                  3 of 3                       0     25      4.8   1 2
moment, stays behind      1 of 1                       0      0      0.0   
jumper                    3 of 3                       0     34      7.1   1
sitter                    3 of 3                       0     32      5.5   
runner                    3 of 3                       0     10      4.5   2
vandal                    3 of 3                       0     26      3.8   2
driver                    3 of 3                       0     10      4.4   2
backtracker               3 of 3                       0     31      4.7   
speedrunner               3 of 3                       0     24      4.5   
pacifist                  3 of 3                       0     14      4.1   1
trespasser                3 of 3                       0     19      4.1   
pair                      3 of 3                       0     34      5.8   3
  1  slow                roof                        5 games   30 steps take longer than the 33 ms they may take, twice in a row, the longest 86 ms   (140, 8, 70) 1:37 jumper 1
  2  soldier frozen      knocking                    4 games   walks on the spot for 10 s   (123, -31, 30) 2:05 wanderer 1
  3  soldiers stacked    cloth                       1 games   two men in one place for 3 s   (150, -22, 75) 1:38 pair 3

41 games, 163 minutes of play in 346 s (1088 s of computing). Lists: content/missions/<mission>/LAB.md
```

All 41 finish, none by accident, never quiet. What is left, each one played again from its recording:

1. *Slow*: 30 of the 31 steps above 33 ms are restarts of a player who jumps off the roof again and again, the other is the first step of the game.
2. *Frozen*: men of `out/street`, the engine's own population, against the hillside at tower metres (34, −13). Not a group of mine.
3. *Stacked*: two men of my group `stores` on four who have lost their nerve and ran into the same corner, tower metres (−16, 7.4). The running is the engine's.

Other checks:

- `npx tsc --noEmit`: one error, not mine: `tests/missions/c-pilot.ts` wants `soundSources` from mission 12.
- `top-down.test.ts` 28 of 28, `all` 29 of 29, `every-*` 48 of 48, among them that a checkpoint in the middle of an act goes on the same way.
- `tests/sim` 346 of 347 and `stage.test.ts` 50 of 52 (5 skipped). The same three fail on `origin/build` without my work: the buildings held by the army, and mission 12 twice.
- `c-signals` 13 of 16: missions 1, 3 and 4.
- After a restart the merged map has the same squares as the engine's and 0 to 2 other links out of 30,000, 47 at the very end.
- Not looked at by anybody: how any of it looks or sounds.

## Pictures, please

World metres, camera → target. The first two decide something, the rest can wait.

1. **Film, the leaning, through the player's eyes**: from the start of `lean` to `cloth`, one player who plays along, High. Can the moment be seen in which the building becomes the moving piece? Do floors flicker against each other? Is it clear without a word that one has to run up and jump?
2. **Film, the same from outside**, over the ponds: (175.5, −5.4, 101.7) → (148.3, −5.4, 64.4). Does it look like a building that breaks, or like a box that turns? Is there anything behind the torn edge that should not be seen?
3. Still, over the gap while it hangs, 5 s after `big/hangs and falls`: (134.6, −5.6, 58.6) → (144.3, −7.4, 66.5). Does the strip of wall at the edge belong there?
4. Still, the red floor: (140.4, −16.7, 59.9) → (142.9, −17.4, 66.7). Red at a glance?
5. Film, the opening, 10.5 s, and the ending from `look/back`. Is it black before the tower reaches the ground?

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

## Open

- **The whole tower does not lean, half of it does.** The other half has to stand, because it is where one jumps to, and because the rest of the mission goes down through it. It comes down behind the players as before.
- If somebody is already below eight when the others get there, the leaning is left out: nobody may be under it, and nobody shut in above it. The boards open instead.
- In a crew of four, half of them are enough for the half to fall after 28 s. The other two may be looking elsewhere.
- In the opening a hand should take the cup. No body can do that yet, so it goes over the edge.
