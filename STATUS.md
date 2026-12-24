state: ready
step: points 1 to 8 are ready. Last: the final tables

## Take over

One commit and one patch per point, tables in `tests/needs/speed/README.md`. All of them touch files of the level engine.

1. `tests/needs/speed/1-first-wall.patch` (`src/sim/land.ts`): the first thing that breaks in a mission took 13 to 38 ms, now 2 to 4 in most. The same game to the last digit.
2. `tests/needs/speed/2-restart.patch` (`src/sim/acts.ts`, `land.ts`): a restart no longer makes the whole map in one step. 72 ms before, 31 with point 5, the longest 223 → 84. The one place where work is spread on purpose. 36 restarts played both ways: 23 the same to the last digit, in the others the players stand where they stood and some men come another way.
3. `tests/needs/speed/3-course.patch` (`src/shared/course.ts`): whether a body is in a moving piece is answered up to three times faster. `loose()` itself is mended on `build` already. The same game to the last digit.
4. `tests/needs/speed/4-ways.patch` (`src/sim/navigation.ts`, `lure.ts`, one line each in `land.ts` and mission 9): twelve men led to twelve places cost 0.1 to 0.2 ms a step, was 1 to 2. Nobody has to lead four at a time any more. The same game to the last digit.
5. `tests/needs/speed/5-restart-rest.patch` (`src/sim/floors.ts`, `world.ts`, `population.ts`, `director.ts`): the rest of a restart. The same game to the last digit.
6. `tests/needs/speed/6-ground.patch` (`src/shared/height.ts`, `src/sim/world.ts`): the height of the ground beside ramps, stairs and dams, three times faster. The same game to the last digit.
7. `tests/needs/speed/7-same-way.patch` (`src/sim/land.ts`, `choice.ts`, `population.ts`): looking for a post along the players' way searches the city once and not six times. 15 to 22 ms → 4 to 9. The same game to the last digit.
8. `tests/needs/speed/8-slots.patch` (`src/sim/slots.ts`): room for a new group among the fallen, with a tenth of the lines of sight. 15 → 5 ms. The same game to the last digit.

## Tested

- 50 recordings of all sixteen missions, four players, 288,000 steps, played again on unchanged code and after each point. State compared every 15 steps, with everything the players hear.
- `tests/sim`: 633 of 644 pass, before and after. The 11 that fail do so on the unchanged build 77ac5f7d in this container: numbers 5, 164, 185, 214, 250, 450, 451, 464, 470, 578, 608 of the run (leaving player, runner on the floor, beaten man hides, piece takes panels out, pedestrian and sedan, half are down, Guild gives up, boat under passengers, column turns, contingents, a shot brings the nearest).

## Pictures, please

None. Nothing looks different.

## Needs from others

Nothing yet.

## Open

- What else is slow (`tests/needs/speed/long-steps.md`).

## Missing from build of my earlier work

Everything that was code for the game is in it, `src/sim/answers.ts` and two of its tests in a newer version of yours. Not in it, probably on purpose:

- outputs of the measuring jobs: `balance/`, `net/`, `net2/`, `net3/`, and the old `STATUS.md`
- papers beside the director: `src/sim/choice/INTERFACE.md`, `NOTES.md`, `README.md`, `hooks/yards.patch`, `offer/*.txt`
- `tests/sim/choice-cost.ts`, a measuring script

They are all still in the history of this branch (9ccf212f).
