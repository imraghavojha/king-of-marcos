state: done
step: lab run `blocked` on commit 4710ee28; there: 01-04, 05-08, 09-12, 13-16

| Part | Whole output, unchanged | Took | Played | Exit code |
|---|---|---|---|---|
| 01-04 | `blocked-01-04.txt` | 3 min 44 s | 4 missions, 8 games | 0 |
| 05-08 | `blocked-05-08.txt` | 4 min 9 s | 4 missions, 8 games | 0 |
| 09-12 | `blocked-09-12.txt` | 3 min 2 s | 4 missions, 8 games | 0 |
| 13-16 | `blocked-13-16.txt` | 3 min 56 s | 4 missions, 8 games | 0 |

- Each part: `npm run lab -- blocked <four missions> --seeds 2`, on a clean checkout after `tools/cloud/setup.sh --no-check`. 4 processors, no graphics chip, three games at a time, the parts one after the other.
- Before that `blocked 01 --seeds 2` alone: 151 s, exit code 0, nothing thrown, no "people of the stage are missing".
- How much was played, summed from the output: 4, 11 and 13 have 24.0 to 24.1 minutes for two games, which is the 12-minute limit of each game. What comes after that in them was not seen. 12 has 12.4 minutes for both games together, the others 19.7 to 23.9.
- Nothing repaired, no conclusions drawn. This branch has only these text files and STATUS.md on top of 4710ee28.
