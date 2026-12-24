state: working
step: lab run `blocked` on commit 4710ee28; there: 01-04, 05-08, 09-12; the next part is running

| Part | Whole output, unchanged | Took | Played | Exit code |
|---|---|---|---|---|
| 01-04 | `blocked-01-04.txt` | 3 min 44 s | 4 missions, 8 games | 0 |
| 05-08 | `blocked-05-08.txt` | 4 min 9 s | 4 missions, 8 games | 0 |
| 09-12 | `blocked-09-12.txt` | 3 min 2 s | 4 missions, 8 games | 0 |

- Each part: `npm run lab -- blocked <four missions> --seeds 2`, on a clean checkout after `tools/cloud/setup.sh --no-check`. 4 processors, no graphics chip, three games at a time, the parts one after the other.
- Before that `blocked 01 --seeds 2` alone: 151 s, exit code 0, nothing thrown, no "people of the stage are missing".
- Nothing repaired, no conclusions drawn. This branch has only these text files and STATUS.md on top of 4710ee28.
