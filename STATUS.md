state: done
step: all four points and six more; six patches are left to take, number 10 first

## Take over

`build` has points 1, 2, 4 and 5 already. Left are six patches in `tests/needs/speed/`, one commit each, tables in its `README.md`. Each stands alone on fbde4cf7; all six together fit 03733b2b.

1. **First: `10-nobody-left-in-view.patch`** (`src/sim/population.ts`). It mends a fault of my point 2, which is in `build`: after a restart men can stay in full view 5 to 9 m from the players, because the map is not finished and has too few hidden places. Seen in mission 10.
2. `9-restart-nobody.patch` (`src/sim/acts.ts`, `land.ts`): the whole map in one step only for somebody it can give ground to. The longest restart 259 → 116 ms. Work is spread on purpose here; 34 restarts played both ways, nobody can tell.
3. `3-course.patch` (`src/shared/course.ts`): whether a body is in a moving piece, up to three times faster. The same game to the last digit.
4. `6-ground.patch` (`src/shared/height.ts`, `src/sim/world.ts`): the height of the ground beside ramps, stairs and dams, three times faster. The same game to the last digit.
5. `7-same-way.patch` (`src/sim/land.ts`, `choice.ts`, `population.ts`): looking for a post searches the city once and not six times, 15 to 22 ms → 4 to 9. The same game to the last digit.
6. `8-slots.patch` (`src/sim/slots.ts`): room for a new group among the fallen with a tenth of the lines of sight, 15 → 5 ms. The same game to the last digit.

What the six bring on fbde4cf7: steps above 12 ms 229 → 167, in play 130 → 78. Above 33 ms 56 → 52: 27 restarts and 25 in the first second of a mission, none in play. 501 → 472 s for 160 minutes of four players.
On 77ac5f7d, where the job began, eight points brought 163 → 84 and 31 → 14 (measured with code that had run once before).

## Tested

- 77ac5f7d: 50 recordings of all sixteen missions, four players, 288,000 steps, the same to the last digit after points 1, 3, 4, 2 with 5, 6 with 7, and 8 (2 with the whole map at once).
- fbde4cf7: 32 new recordings, again 288,000 steps. With 3, 6, 7 and 8: 32 of 32 the same, twice. With 9 and 10 too: 28 the same, four come apart exactly at a restart, on purpose.
- Restarts: 34 played both ways, 21 the same for nine seconds, in the others nobody put where players could notice. 568 times somebody saved behind a fallen wall: the same ground as on `build`.
- `tests/sim`: 770 of 774 pass, the same four fail on the unchanged fbde4cf7 in this container: a friend rings, somebody kneels beside the one who fell, from any speed to any other, one of them is hurt.

## Pictures, please

None.

## Needs from others

1. Mission 10, `crowd.ts`: `flood()` works out the way to a new place for the whole map in one step (12 to 14 ms on fbde4cf7, `scatter()` 13 to 18 on 77ac5f7d with four at once). One per step ahead of time would do. The first step of the mission is the longest of all, 82 ms, more than half of it in the script.
2. Mission 9, `tower.ts`: the fall of a half still takes 12 to 25 ms. `under()` goes through all soldiers for each slab. `class Later` was there because `mapTick()` was slow; that reason is gone, but I have not tried the mission without it.
3. Nobody has to lead only four men at a time any more (point 4).
4. `tests/needs/speed.patch` answers the same question as my point 6 in `height.ts`. Take one of the two. Its half in `course.ts` does not apply on `build` any more.
5. `tools/cloud/setup.sh` on fbde4cf7 says these are missing: `assets/built/audio/`, `assets/built/vegetation/`, `assets/built/menu/title.jpg`, `assets/built/menu/title.mp4`. The first is in a pack I did not ask for.

## Open

- **Restarts still take 54 ms on average and up to 116 in a fresh process, 27 of 34 more than 33.** There is no single cause left: the copy of the saved state, the squares that may have lost their floor, places out of sight (missions 3, 12, 14), and code that runs for the first time. Shorter only by spreading more, or by running that code once while the mission loads.
- Measured in this container, not on a small laptop, with nobody drawing and nobody online. A whole round of unchanged code varies by 12 % here, so only old and new right behind each other count (`README.md`, at the end).

## Missing from build of my earlier work

Everything that was code for the game is in it, `src/sim/answers.ts` and two of its tests in a newer version of yours. Not in it, probably on purpose:

- outputs of the measuring jobs: `balance/`, `net/`, `net2/`, `net3/`, and the old `STATUS.md`
- papers beside the director: `src/sim/choice/INTERFACE.md`, `NOTES.md`, `README.md`, `hooks/yards.patch`, `offer/*.txt`
- `tests/sim/choice-cost.ts`, a measuring script

They are all still in the history of this branch (9ccf212f).
