state: working
step: life in mission 13: reading, measuring how the mission is before I change it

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
- `npm run lab -- 13 --seeds 3 --budget 300` and `moments 13`: running

## Pictures, please
Nothing yet.

## Needs from others
Nothing yet.

## Open
Ten situations, none built yet.
