state: working
step: fourth round: length and shape. Measuring the curve before, then new parts, then the moment, then the situations. Section 7 of docs/GAMEPLAY.md is not on origin/build yet (8e9ab0e), so I work from the measure as it was sent to me

## Take over

`origin/build` is merged up to `8e9ab0e`. Acts are as before: `roof` → `knocking` → `down` → `lean` → `cloth` → `out` → `look`.

**On the Mac, once:** compile the tower again (`hero.ts build jc-kellam`). The beam has no body there before that, and its test skips itself with a message.

1. **The beam along the edge of the roof** belonged to the model. `tools/city/heroes/jc-kellam/model.mjs`: concrete kerb and red beam are 64 panels of their own now, behind all others in the list. The 1,842 old panels are the same, number for number. `site.json`, `collapse.json` and my `stages.ts` are made anew from it.
2. **Too few ways into an act.** The lab measures from a point it draws by lot. In 15 of 24 draws that point lay on a plant box or a stair head nobody could get up to, or behind the only stairs. Now there is a second chain of ladders from the roof to nine, in the back over the ponds, and a ladder up onto each of the four. My own lab runs do not report it. If the Mac still does, please send me the line from its LAB.md.
3. **Life.** Eleven small situations, one line each in NOTES.md. `life.ts` runs them, `09-life.ts` draws them, SIGNALS.md has their signals. What can be used counts only on its own floor, and nothing can be used while the boards on eight are waiting or the tower splits. The first version did not have that rule, and five of 28 players missed the big moment because of it.

## Tested

`npm run lab -- 09 --seeds 3 --budget 420`, on `c7fcc37`:

```
09-top-down
player                    finished  by accident  quiet s   KB/s  step ms   broken rules
moment, plays along       1 of 1                       0      0      0.0
control                   1 of 1                       0      9      4.7
moment, looks away        1 of 1                       0      0      0.0
moment, stops             1 of 1                       0      0      0.0
moment, shoots elsewhere  1 of 1                       0      0      0.0
moment, runs back         1 of 1                       0      0      0.0
moment, goes down         1 of 1                       0      0      0.0
wanderer                  3 of 3                       0     30      8.9
moment, stays behind      1 of 1                       0      0      0.0
jumper                    3 of 3                       0     23      3.4
runner                    3 of 3                       0     10      3.2
sitter                    3 of 3                       0     12      4.2
vandal                    3 of 3                       0     10      3.7
driver                    3 of 3                       0     10      3.1
speedrunner               3 of 3                       0     31      4.3
backtracker               3 of 3                       0     13      3.4
pacifist                  3 of 3                       0     22      4.1
trespasser                3 of 3                       0     17      3.2
pair                      3 of 3                       0     34      4.3

41 games, 171 minutes of play in 292 s (918 s of computing). Lists: content/missions/<mission>/LAB.md
```

LAB.md says: "Nothing. Every game kept every rule." All 41 finish, none by accident, never quiet, at most 34 KB/s. Four games at once take 3.1 to 4.7 ms a step, the wanderer 8.9: that one is still above your 6.

- `npm run lab -- moments 09 --draw`, seven habits, seeds 1 to 8: 55 of 56 saw it. The one: seed 4, "runs back" follows a man up to nine after the boards are ready, and falls out of a window there. The lab keeps players alive until the moment begins, so he goes on from the podium and the moment is left out; in a game that fall kills, and he is back on eight.
- `top-down.test.ts`: 45 tests, all pass, 15 of them for the small situations. Each goes round for 75 s without a player and nobody of them leaves the floor, jumps or looks for a fight; each way to use or spoil one ends.
- `every-*` 48 of 48. `all` 30 of 31: `11-last-mile stands on ground that can be walked on` fails, and fails the same way on `683eeb8`, before the small situations. Not my mission.
- `c-signals` 13 of 16: missions 1, 4 and 11.
- `npx tsc --noEmit`: errors only in `c-pilot.ts` and `c-places.ts`, about missions 11 and 12.
- The drawing code has been run on every floor: no unknown model, nothing without a place. **Nobody has looked at any of it.**

## Pictures, please

1. **Film, 60 s, nobody shoots.** Down from ten to one with a stop at each: boots (10), sweeper round the guard (9), telephone (7), window cleaner from inside six, copier (4), listener (2), seventh bowl (1). Do they look like men with something to do? Can one tell without a word what the man with the boots wants, and why the saws stop?
2. Stills, because their things are put together from models meant for something else: the copier (two coolers), the sweeper (a small shield upside down), the cake (a small drum), the telephone (two mobiles). Which of them does not pass?
3. Still open from round two: the leaning through the player's eyes, from the start of `lean` to `cloth`; and from outside, (175.5, −5.4, 101.7) → (148.3, −5.4, 64.4).
4. Still over the gap, 5 s after `big/hangs and falls`: (134.6, −5.6, 58.6) → (144.3, −7.4, 66.5). The red floor: (140.4, −16.7, 59.9) → (142.9, −17.4, 66.7). The opening and the ending; the opening's second shot starts a little further out now, because the beam would be in front of it.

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

## Open

- **The whole tower does not lean, half of it does.** The other half has to stand, because it is where one jumps to, and because the rest of the mission goes down through it. It comes down behind the players as before.
- If somebody is already below eight when the others get there, the leaning is left out: nobody may be under it, and nobody shut in above it. The boards open instead.
- In a crew of four, half of them are enough for the half to fall after 28 s. The other two may be looking elsewhere.
- In the opening a hand should take the cup. No body can do that yet, so it goes over the edge.
- The sloped red sheet above the beam round the roof is still only drawn. One sees it from outside.
- The lab's count of ways can still find too few if its point falls on the podium roof, which nobody can reach from upstairs before the nets, on purpose.
