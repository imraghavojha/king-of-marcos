state: ready
step: points 1, 3 and 4 are ready. Going on with point 2, the map after a restart

## Take over

One commit and one patch per point, tables in `tests/needs/speed/README.md`. All of them touch files of the level engine.

1. `tests/needs/speed/1-first-wall.patch` (`src/sim/land.ts`): the first thing that breaks in a mission took 13 to 38 ms, now 2 to 4 in most. The same game to the last digit.
3. `tests/needs/speed/3-course.patch` (`src/shared/course.ts`): whether a body is in a moving piece is answered up to three times faster. `loose()` itself is mended on `build` already. The same game to the last digit.
4. `tests/needs/speed/4-ways.patch` (`src/sim/navigation.ts`, `lure.ts`, one line each in `land.ts` and mission 9): twelve men led to twelve places cost 0.1 to 0.2 ms a step, was 1 to 2. Nobody has to lead four at a time any more. The same game to the last digit.

## Tested

- 50 recordings of all sixteen missions, four players, 288,000 steps, played again on unchanged code and after each point. State compared every 15 steps, with everything the players hear.
- `tests/sim`: 633 of 644 pass, before and after. The 11 that fail do so on the unchanged build 77ac5f7d in this container: numbers 5, 164, 185, 214, 250, 450, 451, 464, 470, 578, 608 of the run (leaving player, runner on the floor, beaten man hides, piece takes panels out, pedestrian and sedan, half are down, Guild gives up, boat under passengers, column turns, contingents, a shot brings the nearest).

## Pictures, please

None. Nothing looks different.

## Needs from others

Nothing yet.

## Open

- Point 2, then what else is slow (`tests/needs/speed/long-steps.md`).

## Missing from build of my earlier work

Everything that was code for the game is in it, `src/sim/answers.ts` and two of its tests in a newer version of yours. Not in it, probably on purpose:

- outputs of the measuring jobs: `balance/`, `net/`, `net2/`, `net3/`, and the old `STATUS.md`
- papers beside the director: `src/sim/choice/INTERFACE.md`, `NOTES.md`, `README.md`, `hooks/yards.patch`, `offer/*.txt`
- `tests/sim/choice-cost.ts`, a measuring script

They are all still in the history of this branch (9ccf212f).
