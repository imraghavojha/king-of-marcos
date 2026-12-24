state: working
step: life in mission 13: all ten are built and staged, the measuring of all ten is running; the first four of ten are done and measured (commit "the first four"); the other six follow

## Take over
- **Missing in build of my last jobs** (raw measurements only, everything else is there): `balance2/all-13-16.txt`, `balance2/sum-13-16.txt`, `balance3/answers-14 15 16.txt`, `balance3/sum-14 15 16.txt`. They are in this branch's history at 67d22aa.

## Tested
Base: build 77ac5f7, before any change of mine.
- `tests/sim`: 644 tests, 633 pass, **11 fail before I began**:
  - one player who leaves takes the mission along and leaves the others in peace
  - whoever runs across the floor is found
  - a beaten man hides out of sight and comes back
  - a piece takes panels out of a building at its start, silently, and a checkpoint puts them back
  - a pedestrian cannot walk through an empty sedan, and lands on the roof from above
  - when half are down one runs for his pay, one prays, one steps back in line, one does not care
  - the Guild gives up when its sergeant falls, the household and the Brothers do not
  - a driver turns a boat under walking passengers and a guard on deck
  - a column with its back to the gun starts within 0.3 s and has turned after one second
  - contingents change movement and the Guild breaks through occupied buildings
  - a shot brings the nearest, up to the limit, and the others as those fall
- Before me: `npm run lab -- 13 --seeds 3 --budget 300`: 28 games, 27 finished ("moment, stays behind" missed "comes"), 4 findings: moment missed, soldiers stacked, twice soldier frozen. `moments 13`: six of seven saw it, "stays behind" missed "comes" with 42 %.
- With the first four: 28 games, 27 finished ("moment, runs back" missed "tips" with 48 %, more than half is needed), 2 findings: that one, and one soldier frozen on the Mall at (-590, 11, 44), which is none of mine. `moments 13 --no-film`: seven of seven saw it, but that run took its copy later, with an unfinished state of the other six in it. It says nothing about the first four alone. The run on all ten is below.
- `tests/missions/life-13.test.ts`: all pass. `tests/missions/west.test.ts`: 11 of 11.

## Pictures, please
Nothing yet.

## Needs from others
Nothing yet.

## Open
Six of ten are not staged yet.
