state: done
step: all four points and four more are ready to be taken, one by one

## Take over

One commit and one patch per point, tables in `tests/needs/speed/README.md`. All of them touch files of the level engine. 2 needs 1 first and 7 needs 4, the others stand alone.
Steps above 12 ms 163 → 84, above 33 ms 31 → 14, none of those in play: ten restarts and four first steps of a mission. In a fresh process, where no code is compiled yet: 426 → 276 and 56 → 39, one of them in play.

1. `tests/needs/speed/1-first-wall.patch` (`src/sim/land.ts`): the first thing that breaks in a mission took 13 to 38 ms, now 2 to 4 in most. The same game to the last digit.
2. `tests/needs/speed/2-restart.patch` (`src/sim/acts.ts`, `land.ts`): a restart no longer makes the whole map in one step. 72 ms before, 31 with point 5, the longest 223 → 84. The one place where work is spread on purpose. 36 restarts played both ways: 23 the same to the last digit, in the others the players stand where they stood and some men come another way.
3. `tests/needs/speed/3-course.patch` (`src/shared/course.ts`): whether a body is in a moving piece is answered up to three times faster. `loose()` itself is mended on `build` already. The same game to the last digit.
4. `tests/needs/speed/4-ways.patch` (`src/sim/navigation.ts`, `lure.ts`, one line each in `land.ts` and mission 9): twelve men led to twelve places cost 0.1 to 0.2 ms a step, was 1 to 2. Nobody has to lead four at a time any more. The same game to the last digit.
5. `tests/needs/speed/5-restart-rest.patch` (`src/sim/floors.ts`, `world.ts`, `population.ts`, `director.ts`): the rest of a restart. The same game to the last digit.
6. `tests/needs/speed/6-ground.patch` (`src/shared/height.ts`, `src/sim/world.ts`): the height of the ground beside ramps, stairs and dams, three times faster. The same game to the last digit.
7. `tests/needs/speed/7-same-way.patch` (`src/sim/land.ts`, `choice.ts`, `population.ts`): looking for a post along the players' way searches the city once and not six times. 15 to 22 ms → 4 to 9. The same game to the last digit.
8. `tests/needs/speed/8-slots.patch` (`src/sim/slots.ts`): room for a new group among the fallen, with a tenth of the lines of sight. 15 → 5 ms. The same game to the last digit.

## Tested

- 50 recordings of all sixteen missions, four players, 288,000 steps, played again on unchanged code and after 1, 3, 4, 2 with 5, 6 with 7, and 8: 50 of 50 the same each time (for 2 with the whole map at once, `--at-once`). State compared every 15 steps, with everything the players hear.
- `tests/sim`: 633 of 644 pass, before and after. The 11 that fail do so on the unchanged build 77ac5f7d in this container: numbers 5, 164, 185, 214, 250, 450, 451, 464, 470, 578, 608 of the run (leaving player, runner on the floor, beaten man hides, piece takes panels out, pedestrian and sedan, half are down, Guild gives up, boat under passengers, column turns, contingents, a shot brings the nearest).

## Pictures, please

None. Nothing looks different.

## Needs from others

Mission scripts, not touched here. All of it is in `tests/needs/speed/long-steps-after.md`.

1. Mission 10, `crowd.ts`: `scatter()` floods the whole map once for each of the four gaps in one step (13 to 18 ms), and `flood()` again for each place later (13 to 14). One gap per step while the trial still goes on would do. Its first step takes 31 to 59 ms, nearly all of it in the script.
2. Mission 9, `tower.ts`: the fall of a half takes 18 to 26 ms. `under()` goes through all soldiers once for each slab; the men who stand anywhere below, picked out once before `drop()`, would do. `class Later` and its `queue()` were there because `mapTick()` was slow. That reason is gone; I have not tried the mission without them.
3. Nobody has to lead only four men at a time any more (point 4).

## Open

- Ten restarts still take 33 to 108 ms on this machine, with no single cause left: the copy of the saved state, the squares that may have lost their floor, places out of sight in missions 3, 12 and 14. Making it shorter would mean spreading more of it over steps, or warming the code up while the mission loads.
- Everything was measured on this container and not on a small laptop, and with nobody drawing.
- Online was not measured: only the simulation itself.

## Missing from build of my earlier work

Everything that was code for the game is in it, `src/sim/answers.ts` and two of its tests in a newer version of yours. Not in it, probably on purpose:

- outputs of the measuring jobs: `balance/`, `net/`, `net2/`, `net3/`, and the old `STATUS.md`
- papers beside the director: `src/sim/choice/INTERFACE.md`, `NOTES.md`, `README.md`, `hooks/yards.patch`, `offer/*.txt`
- `tests/sim/choice-cost.ts`, a measuring script

They are all still in the history of this branch (9ccf212f).
