# midnight (tester-n)

## Does it hold

1. **Mission 8, ae9fe53a against abaac3e0: holds.** abaac3e0 is not clearly worse (21 downs against 22, mean length 10:27 against 10:02, both finished 8 of 8), but its act `bridge` ran longer than 60 s in 4 of 8 games against 0 of 8.
2. Mission 4, stranger: running.
3. The tower: to do.
4. Mission 8 `death`/`fall` and mission 6: to do.
5. Mission 4, whole games: to do.

Set-up: clean worktrees, `tools/cloud/setup.sh --no-check`; 4 processors; lab's default lanes, one count at a time. Packs: ae9fe53a and abaac3e0 core+meshes `cloud-inputs-1224-1715`, arba `cloud-inputs-1224-1145`; 08238fc9 all three `cloud-inputs-1224-2101`. `assets/built/city/buildings/index.json` sha256 begins `6c0f61d8` on all three.

## 1. acts 08, seeds 1-8, one player

Raw: `midnight/acts08-<commit>.txt` and `.json`. The lab exits with code 1 although the tables are complete and every game finished.

| | ae9fe53a | abaac3e0 |
|---|---|---|
| finished | 8 of 8 | 8 of 8 |
| length, shortest to longest | 8:38 to 10:51 | 8:52 to 12:19 |
| length, mean | 10:02 | 10:27 |
| downs, all eight games | 22 | 21 |
| downs in ten minutes (lab's bar 1 to 2.5) | 2.7 (too many) | 2.5 (marked too many) |
| longest quiet | 16 s, wood | 16 s, wood |
| put at the goal (all in swords) | 3 | 3 |
| restarts, all games | 9 | 8 |
| `bridge`, seconds by seed 1..8 | 39 31 31 29 41 31 37 36 | 142 73 32 41 63 38 30 105 |
| `bridge`, downs | 0 | 2 |

Length: the difference of means (25 s) is less than the scatter between seeds. Downs: with about 22 a side, only a difference of roughly half or double would show. `bridge`: 4 of 8 over 60 s against 0 of 8 is the one difference that looks like more than scatter, but eight games do not prove it.

Seconds to look at (mission 8, abaac3e0, one player; times from the start of the game, from the act lengths):

| seed | minute:second | what happens |
|---|---|---|
| 1 | 8:43 to 11:05 | `bridge` takes 142 s, one down |
| 1 | from 9:44 | 10 s quiet inside `bridge` |
| 8 | 10:20 to 12:05 | `bridge` takes 105 s; 13 s quiet from 9:51 (lab's clock) |
| 2 | 10:11 to 11:24 | `bridge` takes 73 s |
| 2 | 6:08 | swords: player put at the goal (both commits) |

