state: ready
step: answers to strong habits measured in missions 14-16, 24 games, in balance3/; before that missions 13-16 in balance2/; the three buildings are ready as before, pictures would help

## Measured: does the army answer strong habits (missions 14-16)
Commit c77885ae of `build` in a fresh folder, `tools/cloud/setup.sh --no-check`, `tools/lab/answers.ts`, 1 player, level regular (the tool's default), seeds 1 and 2, 12 minutes at most, four at a time. All games: `balance3/answers-14 15 16.txt`; the table: `balance3/sum-14 15 16.txt`.

```
mission                   games  seen in  groups sent  two at once
14-office-hours               8      38%          0.9          0 s
15-open-gym                   8       0%          0.0          0 s
16-first-day                  8      38%          0.4          0 s
all                          24      25%          0.4          0 s
```

The tool's own aim is one answer seen in every second mission and never two at once. Seen: 6 of 24 games. Two at once: never.

- Did not run: none. Ended with an error: none. 24 of 24 games in the file, 12 to 69 s each.
- An answer was wanted at some time in 16 of 24 games, sent in 7, seen in 6. So in 9 games the army wanted to answer and no group ever carried it; in 8 it never wanted to.
- By pair of habits:
  - still,blast: seen in 3 of 6, sent in 3 of 6
  - far,officer: seen in 1 of 6, sent in 1 of 6
  - roof,indoors: seen in 1 of 6, sent in 1 of 6
  - run,wheels: seen in 1 of 6, sent in 2 of 6
- In 14-office-hours with run,wheels, seed 1, the answer seen was to `officer`, which is not one of the two habits given.
- 18 games ended before 12 minutes because the mission was over. 15-open-gym was over after 3.1 to 4.1 minutes in six of its eight games, which leaves little time for an answer.
- Two seeds for each pair: enough to see that answers are rare, too few to compare single pairs.
- Nothing was repaired.

| Mission | Habits | Seed | Minutes | Groups | Wanted | Sent | Seen (minute) |
|---|---|---|---|---|---|---|---|
| 14-office-hours | still,blast | 1 | 11.2 | 6 | 580 s | 2 | still 3:26 |
| 14-office-hours | still,blast | 2 | 12 | 7 | 266 s | 1 | still 7:54 |
| 14-office-hours | far,officer | 1 | 12 | 11 | 4 s | 0 | - |
| 14-office-hours | far,officer | 2 | 12 | 6 | 356 s | 0 | - |
| 14-office-hours | roof,indoors | 1 | 10.8 | 10 | 556 s | 0 | - |
| 14-office-hours | roof,indoors | 2 | 12 | 6 | 404 s | 0 | - |
| 14-office-hours | run,wheels | 1 | 11.6 | 11 | 391 s | 3 | officer 6:41, officer 7:36 |
| 14-office-hours | run,wheels | 2 | 11.7 | 11 | 95 s | 1 | - |
| 15-open-gym | still,blast | 1 | 3.1 | 3 | 0 s | 0 | - |
| 15-open-gym | still,blast | 2 | 4.1 | 7 | 0 s | 0 | - |
| 15-open-gym | far,officer | 1 | 7 | 6 | 239 s | 0 | - |
| 15-open-gym | far,officer | 2 | 4.1 | 7 | 0 s | 0 | - |
| 15-open-gym | roof,indoors | 1 | 3.1 | 3 | 90 s | 0 | - |
| 15-open-gym | roof,indoors | 2 | 4.1 | 7 | 90 s | 0 | - |
| 15-open-gym | run,wheels | 1 | 12 | 11 | 0 s | 0 | - |
| 15-open-gym | run,wheels | 2 | 4.1 | 7 | 0 s | 0 | - |
| 16-first-day | still,blast | 1 | 10.1 | 5 | 158 s | 0 | - |
| 16-first-day | still,blast | 2 | 7.4 | 4 | 90 s | 1 | still 3:12 |
| 16-first-day | far,officer | 1 | 11.2 | 2 | 0 s | 0 | - |
| 16-first-day | far,officer | 2 | 9.4 | 3 | 342 s | 1 | officer 4:22 |
| 16-first-day | roof,indoors | 1 | 12 | 5 | 0 s | 0 | - |
| 16-first-day | roof,indoors | 2 | 9.8 | 2 | 90 s | 1 | roof 3:14 |
| 16-first-day | run,wheels | 1 | 11.4 | 5 | 297 s | 0 | - |
| 16-first-day | run,wheels | 2 | 9.5 | 1 | 0 s | 0 | - |

## Measured: missions 13-16
Commit 68df7536 of `build` in a folder of its own, `tools/cloud/setup.sh --no-check`, `tools/lab/downs.ts`, 5 minutes a game, 1 to 4 players, easy, regular and hard, seeds 1 to 3, four at a time. All games: `balance2/all-13-16.txt`; the table: `balance2/sum-13-16.txt`.

```
                          games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen
13-bus-loop                  36                  1.4                7.6          6%         7%        29     37%
14-office-hours              36                  2.4               10.6          2%         2%        37     30%
15-open-gym                  36                  1.6               10.3          0%         2%        27     27%
16-first-day                 36                  1.5                5.2          0%         0%        23     21%
all                         144                  1.7                8.3          2%         3%        29     29%
easy, 1 player               12                  0.8                7.8          4%         2%        24     48%
easy, 2 players              12                  0.6                7.8          0%         5%        22     41%
easy, 3 players              12                  1.3                7.6          0%         7%        25     24%
easy, 4 players              12                  0.9                8.5          4%         4%        20     32%
hard, 1 player               12                  3.6                8.6          4%         0%        48     38%
hard, 2 players              12                  2.5                8.5          4%         0%        38     32%
hard, 3 players              12                  3.0                9.6          2%         2%        37     27%
hard, 4 players              12                  3.5                8.7          4%         2%        36     21%
regular, 1 player            12                  1.4                7.8          0%         0%        26     38%
regular, 2 players           12                  1.5                8.7          0%         4%        32     30%
regular, 3 players           12                  1.1                8.5          2%         6%        25     25%
regular, 4 players           12                  0.7                8.0          0%         4%        24     31%
```

Downs per 10 minutes and player, three games in each cell, so single cells jump about:

| Mission | Level | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| 13-bus-loop | easy | 0.0 | 0.0 | 0.9 | 0.5 |
| 13-bus-loop | regular | 2.0 | 1.0 | 0.9 | 0.7 |
| 13-bus-loop | hard | 2.0 | 3.0 | 2.7 | 3.2 |
| 14-office-hours | easy | 2.0 | 1.3 | 1.3 | 2.0 |
| 14-office-hours | regular | 3.4 | 2.0 | 1.3 | 0.7 |
| 14-office-hours | hard | 4.7 | 3.0 | 3.8 | 4.7 |
| 15-open-gym | easy | 0.7 | 0.0 | 0.8 | 0.2 |
| 15-open-gym | regular | 0.0 | 1.1 | 0.2 | 0.6 |
| 15-open-gym | hard | 3.9 | 2.5 | 3.7 | 4.2 |
| 16-first-day | easy | 0.7 | 1.0 | 2.0 | 0.7 |
| 16-first-day | regular | 0.0 | 2.0 | 2.0 | 0.8 |
| 16-first-day | hard | 4.0 | 1.3 | 2.0 | 1.8 |

- Level check, before the run: mission 14, seed 1, 2 players gave three different games (easy 1 down, regular 2, hard 5), and hard played twice gave the same file. In the full run no game is the same on two levels.
- Games that did not run: none. Games that ended with an error: none. Games stopped after four minutes: none (13 to 91 s each). 144 of 144 in the file, each with the mission, crew, level and seed asked for.
- 18 games are shorter than five minutes because the bots had completed the mission:
  - 14-office-hours, 1 player, regular, seed 2: 4.7 min
  - 14-office-hours, 4 players, regular, seed 3: 4.4 min
  - 15-open-gym, 1 player, regular, seed 1: 3.1 min
  - 15-open-gym, 1 player, regular, seed 2: 4.1 min
  - 15-open-gym, 1 player, regular, seed 3: 4.6 min
  - 15-open-gym, 1 player, hard, seed 3: 2.9 min
  - 15-open-gym, 2 players, easy, seed 1: 2.9 min
  - 15-open-gym, 2 players, easy, seed 2: 3.3 min
  - 15-open-gym, 2 players, regular, seed 1: 3.5 min
  - 15-open-gym, 2 players, hard, seed 3: 3.8 min
  - 15-open-gym, 3 players, easy, seed 2: 3.1 min
  - 15-open-gym, 3 players, regular, seed 2: 4.9 min
  - 15-open-gym, 3 players, hard, seed 1: 3.5 min
  - 15-open-gym, 4 players, easy, seed 1: 3 min
  - 15-open-gym, 4 players, easy, seed 2: 4.2 min
  - 15-open-gym, 4 players, easy, seed 3: 3.3 min
  - 15-open-gym, 4 players, regular, seed 1: 3.8 min
  - 15-open-gym, 4 players, regular, seed 2: 2.9 min
- No encounter at all in two games: 16-first-day, hard, seed 3, with 1 and with 4 players.
- Nothing was repaired.

## Take over
- `tools/city/heroes/landmark-chem/`: ready. Run `python3 tools/city/heroes/landmark-chem/model.py`, then the compiler. 2,051 panels, 35,430 triangles near, 116,767 inside, 374 far. The three buildings share `landmark-chem/parts.py` and its checks (`falls.ts`, `leaks.ts`, `ground.ts`, `look.ts`).
- `tools/city/heroes/landmark-health/`: ready. 1,173 panels, 24,481 triangles near, 72,590 inside, 106 far. Sets `barricade` and `occupied`.
- `tools/city/heroes/landmark-hines/`: ready. 1,334 panels, 36,311 triangles near, 107,068 inside, 266 far. Set `occupied`. It reads files of the two others, so take all three folders.

## Tested
- `tools/cloud/setup.sh`: Ready after 89 s (types, tests/sim, lab 01: 1 of 1 on control). `npx tsc --noEmit` is clean.
- Chemistry, staged with the city: every named place can be walked to (145,000 standing places); all but the balance room and the locker room by two ways. One wall or column costs at most 24 floors, roofs and walls; the piers along the Quad together 42, the columns of the street level 76. Nothing falls when `occupied` is hidden.
- Student Health Center, staged with the city: every named place inside can be walked to (94,000 standing places) with and without its sets; one wall or column costs at most 13 panels, the columns of the ground floor together 128. Three places on the flat roofs are reached only by climbing; the heights of that way were checked against the movement code, the climb itself was not played.
- Hines, staged with the city: every named place can be walked to (102,600 standing places) with and without its set; archive, two offices, copies, kitchen and the high roof have one way only. One wall or column costs at most 4 floors, roofs and walls; the columns of the lowest floor together 73, of the street floor 47. Nothing falls when `occupied` is hidden. The climb from the terrace to the roof over the foyer was not played.
- Not tested: how it looks in the game, and the missions.

## Pictures, please
Chemistry, camera and target in world metres (x, y up, z), morning light if possible:

| Picture | Camera | Target |
|---|---|---|
| outside: walk and name wall from the Quad | -66.9, 1.1, -12.4 | -51.7, 3.0, -25.9 |
| outside: end of the walk, north-east side | -14.8, 0.0, -28.1 | -43.6, 4.0, -39.9 |
| outside: State Street, dock, tank | -29.8, -2.5, -84.6 | -61.1, 2.0, -63.1 |
| outside: court behind the passage | -93.2, -4.0, -47.3 | -69.5, 3.0, -52.0 |
| inside: lecture hall with the alchemist's still | -50.2, 1.1, -33.3 | -45.1, -2.5, -46.0 |
| inside: teaching lab with hoods | -62.7, 5.5, -32.3 | -61.5, 4.8, -39.9 |

Student Health Center:

| Picture | Camera | Target |
|---|---|---|
| outside: front with the covered drive and the dormer | -679.0, 11.8, -142.6 | -697.2, 13.8, -155.0 |
| outside: ambulance bay | -673.1, 12.4, -188.3 | -688.2, 11.8, -184.7 |
| outside: back, from West Sessom Drive | -745.9, 12.8, -167.5 | -714.3, 14.2, -169.1 |
| outside: from the south-west | -695.4, 12.2, -119.8 | -705.3, 14.2, -149.4 |
| inside: waiting hall | -699.1, 12.0, -159.5 | -710.1, 12.8, -160.7 |
| inside: gallery, down to the barricade | -709.0, 16.0, -157.6 | -697.0, 15.6, -157.2 |

Hines (with set `occupied`):

| Picture | Camera | Target |
|---|---|---|
| outside: forecourt and folded roof | 54.8, -15.3, -67.0 | 56.6, -16.3, -85.2 |
| outside: sunken stair from the street | 38.6, -15.0, -78.2 | 38.2, -18.7, -85.0 |
| outside: north-east corner, three storeys | 88.5, -21.3, -135.3 | 64.2, -17.3, -107.7 |
| outside: tower and beds, north-west | 12.6, -18.3, -132.5 | 40.2, -17.3, -108.2 |
| inside: gallery, hall and mural | 58.4, -12.9, -89.1 | 63.0, -13.9, -95.6 |
| inside: foyer with drums | 56.9, -17.4, -83.6 | 52.9, -18.7, -88.0 |

## Needs from others
- `quad-centennial/model.py`: its block "N" stands outside Centennial's surveyed outline and inside Chemistry's (local to Chemistry x -42 to -18, y -5 to 13; world x -100 to -82, z -79 to -61). It fills our west rooms and pokes through the wall. Please cut it back to the surveyed outline of c34018.
- `content/names.ts`: add CHEMISTRY → CHYMISTRY, HEALTH → HEARTH (as in STUDENT HEARTH CENTER), HINES → HINDS.
- `src/client/stage/campus.ts`, lines 31 and 35: lights and hero files are only read for `quad-*` and `old-main`. `landmark-*` has to be added or the lamps of these buildings stay dark.
- Simulation: panels named `gas.*` could explode like a propane bottle (`explode(..., 'propane')`), and the places in the group "Safety showers" could put out a burning player.

## Open
- The rooms of all three buildings are guessed; only the outlines, heights and what the brief says are sure. See each NOTES.md.
- Climbing routes on the outside were checked by their heights only.
- Glass fronts and planting beds stand on solid ground and stay when the ground storey is gone (Chemistry and Hines in part, 13 panels in the Health Center).
