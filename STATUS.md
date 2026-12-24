state: ready
step: **measuring missions 01-04 is done**, table below. The student halls Lantana, Butler and Sterry are ready to take in as before

## Measured: missions 01-04, 144 games
Commit 68df7536 of `build`, `tools/lab/downs.ts` unchanged, 1 to 4 players, easy, regular and hard, seeds 1 to 3, four at a time. All lines are in `balance2/all-01-04.txt`, the table in `balance2/sum-01-04.txt`.

```
                          games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen
01-quiet-hours               36                  1.7                3.4          3%         5%        23     20%
02-toll-road                 36                  2.2                8.1          0%         1%        27     23%
03-dine-in                   36                  0.9                4.0          0%         0%        19     28%
04-new-year                  36                  6.5                0.0          0%         0%       100     14%
all                         144                  2.8                3.9          1%         2%        42     18%
easy, 1 player               12                  1.8                3.0          0%         0%        31     12%
easy, 2 players              12                  1.8                3.7          0%         0%        28     15%
easy, 3 players              12                  1.5                4.2          0%         8%        31     23%
easy, 4 players              12                  1.5                4.0          0%         0%        32     21%
hard, 1 player               12                  5.0                4.3          4%         0%        58     22%
hard, 2 players              12                  4.4                3.7          0%         5%        54     21%
hard, 3 players              12                  3.6                3.3          0%         0%        48     13%
hard, 4 players              12                  4.0                5.5          0%         3%        52     18%
regular, 1 player            12                  3.5                3.3          5%         0%        48     14%
regular, 2 players           12                  3.2                4.7          0%         4%        48     16%
regular, 3 players           12                  3.2                3.3          0%         0%        45     17%
regular, 4 players           12                  2.3                3.4          0%         0%        41     19%
```

Downs per 10 minutes and player, by mission and level (12 games each, added up from the same file; `sum` does not split these):

| Mission | easy | regular | hard |
|---|---|---|---|
| 01-quiet-hours | 0.8 | 1.8 | 2.5 |
| 02-toll-road | 0.9 | 2.1 | 3.5 |
| 03-dine-in | 0.6 | 0.6 | 1.5 |
| 04-new-year | 3.9 | 6.8 | 8.7 |
| all | 1.6 | 2.8 | 4.0 |

- **The level reaches the game.** Mission 02, seed 1, two players: damage 65 on easy, 398 on regular, 260 on hard, and other groups sent each time. Regular played twice gave the same file, byte for byte, so the difference comes from the level. In all 48 sets of mission, crew and seed the three levels gave three different results.
- **Games that did not run, hung or ended with an error: none.** 144 of 144 ended with exit code 0, no `STOPPED` line, nothing on the error output, the longest took 105 s.
- Two games ended before the five minutes because no objective was left: 03-dine-in regular, 4 players, seed 1 (4.7 min) and 03-dine-in hard, 4 players, seed 3 (4.9 min).
- 04-new-year has 0.0 encounters in all 36 games: the `SENT` line is empty every time. Not looked into, nothing repaired.
- Three seeds are few: a single row of level and crew rests on 12 games. Bots played.

## Take over
All three together, or Lantana first: Butler and Sterry use files in `dorm-lantana/`, and all use `landmark-joann/`, which is in `build` already. If you took Butler before: one inner door moved 40 cm since, away from a column.

- `tools/city/heroes/dorm-lantana/`, whole folder. `python3 tools/city/heroes/dorm-lantana/model.py`. Four floors, 64 open rooms of 179, lobby over two storeys, portico with clay screens, stair of 25 steps, flat roof, 165 lamps. 2,951 panels, 50,656 triangles outside, 116,308 inside, 167 far.
  Set `occupied`: the regiment's tree, pikes and shields 4.5 m high through both storeys of the lobby, the king's sun on top.
- `tools/city/heroes/dorm-butler/`, whole folder. `python3 tools/city/heroes/dorm-butler/model.py`. Three floors, 56 open rooms of 146, teal alcove, maroon wall, brick stair, 123 lamps. 2,463 panels, 46,911 outside, 92,099 inside, 132 far.
  Set `occupied`: the king's barber in the alcove. Everybody gets the same moustache, sixty hang ready on a board.
- `tools/city/heroes/dorm-sterry/`, whole folder. `python3 tools/city/heroes/dorm-sterry/model.py`. Four floors, 62 open rooms of 203, lobby over two storeys under white coffers, letters TXSL, curved orange bench, brick stair under the dark canopy, an iron stair from the roof of the block to the west roof, 196 lamps. 3,221 panels, 59,751 outside, 116,661 inside, 160 far.
  Set `occupied`: the king's bed, twenty layers of the hall's mattresses, three metres high, with a gangplank from the gallery and a cannon ball at the bottom.
- All three `hero.json` have `cuts` (the hill goes out of the lowest storey) and `clear` (stairs, doors).
- `NOTES.md` in each folder: sure and guessed, doors, supports, which shared file does what.

## Tested
- `build` merged. All three models come out the same, byte for byte, when made twice.
- `quad-kit/walk.ts`, the game's own movement: Lantana 8 of 8 routes, Butler 9 of 9, Sterry 14 of 14.
- `science-kit/flood.ts`: every named place reached in all three (231,653, 219,430 and 173,827 standing places). It opens all doors; in the game the outer doors under "Ways in" stand open, closed rooms have to be broken open.
- **Two ways into every open room:** each door of every open pair and every big bathroom was shut in turn on the staged building (78 doors in Lantana, 68 in Butler, 78 in Sterry) and its room reached another way, all good. That was a script of my own, which floods only round the pair.
  `flood.ts --ways` in full: Butler names only the two balconies and the roof (run before the one inner door was moved). Lantana names those and 43 rooms, but wrongly: each time it shuts a circle of 0.95 m round the *bath* door, and that circle also covers the lane beside it from the room's own door. I compared all 43, the door named is the bath door every time.
  Sterry: every room has two ways; it names only the flat roof of the east wing, which has the lobby stair and nothing else.
  Dead ends on purpose: the balconies behind the screens, the flat roofs of Lantana and Butler, the east roof of Sterry.
- Supports with single panels, rows and whole storeys: numbers in the notes. One panel takes at most 31 others with it in Lantana, 25 in Butler, 20 in Sterry; all columns of the lowest storey more than 130.
- Panes: blinds in off-white 52 %, nothing 48 %, curtains 0.2 %, with the shader's own rule.
- Ground: after the `cuts` it lies nowhere above a floor (every 30 cm, all three halls).
- Trees with the rule of `settle.mjs`: nothing stands on a stair or before a door, a few step aside by less than a metre.
- `npx tsc --noEmit` clean. `tests/sim`: 308 of 311 pass. The three that fail are all in `tests/sim/slabs.test.ts`; they fail in the same way in an untouched checkout of `origin/build` (ed2a0a7).
- No mission was played. I looked at the shapes in a plain viewer with flat colours, which says nothing about materials, light or trees.

## Pictures, please
10:00, clear, set `occupied` on. World metres.

| View | Camera | Target | Question |
|---|---|---|---|
| Lantana, long stair | -57.3, -29.2, 275.1 | -72.8, -23.5, 265.3 | Clay screens orange-red enough? Brick not yellow? |
| Lantana, lobby | -76.4, -24.9, 261.7 | -82.8, -25.0, 252.5 | The tree, the maroon desk: bright enough? |
| Lantana, corridor of level 2 | -114.4, -25.0, 271.1 | -144.1, -25.5, 275.4 | Too dark? |
| Lantana, west wing from the south | -120.9, -28.5, 296.4 | -103.9, -24.5, 273.8 | Does it stand well in the hill? |
| Butler, brick stair | -28.3, -30.8, 269.8 | -19.0, -27.6, 256.4 | Different enough from Lantana? |
| Butler, the barber | -17.6, -29.4, 248.7 | -17.8, -30.1, 240.5 | Teal, white tiles, can one read the board? |
| Butler, lobby from the door | -19.9, -29.4, 257.1 | -10.3, -30.2, 246.1 | |
| Butler, a packed room on level 3 | 13.7, -23.4, 250.4 | 15.4, -24.4, 246.8 | |
| Butler, roof of the block | -22.5, -15.6, 259.3 | -11.5, -22.2, 245.3 | |
| Sterry, brick stair and canopy | -95.3, -27.1, 293.7 | -100.1, -24.8, 314.6 | Grey enough? Do the arches read from here? |
| Sterry, letters, bench and bed from the door | -99.3, -24.6, 319.6 | -99.5, -24.3, 334.8 | The view one should remember |
| Sterry, hall from the gallery | -105.8, -21.6, 330.9 | -98.3, -23.3, 335.6 | Coffers too bright? |
| Sterry, pink bathroom on level 1 | -114.8, -27.5, 326.3 | -112.8, -28.4, 326.3 | |
| Sterry, lower court | -69.0, -27.3, 328.8 | -91.4, -23.3, 334.6 | Too plain? |
| Sterry, roofs | -110.5, -15.5, 321.7 | -97.2, -19.8, 336.4 | |

## Needs from others
Nothing.

## Open
- `tests/sim/slabs.test.ts` fails in `build`, see above.
- Behind the doors of closed rooms there is next to nothing. If players break many of them, say so and I put beds in.
