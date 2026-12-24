# Big moments, cloud/next, 53d2176c

9 of 10 missions with all three seeds, 16 has no big moment to play. Clean checkout in a folder of its own, `setup.sh --no-check`, `npm run lab -- moments <mission> --draw --seed 1` (2, 3): without pictures from the game, there is no graphics chip here. Everything was played on 53d2176c, nothing on ea800de7. Nothing was repaired.

A step passes if six of the seven players see it in two of three seeds. **yes \***: it passes by that rule, but not by the one the lab itself uses: there only the impatient one, "runs back", may be the seventh. Seen: in sight for more than half of the step, and large enough. "Not there": his game ended or went another way before the step began. Forgiven: in sight for half or less, but the lab counts it as seen, because this player refused on purpose with a hand on the mouse (that may cost him one step each time), or because he saw another piece that began in the same second. **†**: it passes only because of that; if these players counted as missing it, it would fail.

## What looks bad, and why
- **08, act `death` (the king on the stage): six of seven steps fail, and the cause is the lab's player, not the mission.** Nothing hides the king: nearly all rays arrive. He is not in the picture, because the player wanders up and down the stage and does not let the view be led. In `tools/lab/person.ts` he only does so if nobody who is awake stands within 8 m (`drawn = ... && !(foes[0]?.d < CLOSE)`, since fad5b1aa, today 16:39), and the men who act beside him count as such, although all weapons are down.
  - **Checked:** 53d2176c in a scratch copy with one condition changed, `(!!s.weaponsLowered || !(foes[0]?.d < CLOSE))`, all seven players, seeds 1 to 3, 42 games: all 13 steps of 08 pass, by the rule of the lab too. Only "runs back" still misses any, king, first (2 seeds), cut and rise once. For the author of the lab. The table below is the unchanged commit and still says NO.
- **It is not the wall repair:** the same game on ea800de7 is the same tick for tick (seed 1, "plays along").
- **16 has no big moment.** The lab played nothing ("its course has no piece that moves"), and its own `NOTES.md` names it as missing. That is not a pass.
- **03 `roof`** passes by your rule, but by the rule of the lab it fails in seeds 1 and 3. It lasts only 2.3 s, and who is walking then turns to it a little late: "plays along" has it in sight for 49 %, "stays behind" for 32 and 26 %. Whoever stands still sees all of it. `docs/SETPIECES.md` asks for 2.5 s at least, and for 5 s where the view has to be led somewhere new.
- **Everything else passes by both rules.** No step passes only by forgiveness.
- **03 `count`, `boy`, `knock` "not there":** a shot at the table breaks up the supper there, so "shoots elsewhere" never comes to them. The lab counts that neither way.

## All missions
| mission | seeds | steps | pass | fail | only the lab says no (*) | passes only by forgiveness (†) |
|---|---|---|---|---|---|---|
| 02-toll-road | 3 | 11 | 11 | - | - | - |
| 03-dine-in | 3 | 9 | 9 | - | roof | - |
| 05-still-water | 3 | 6 | 6 | - | - | - |
| 06-home-court | 3 | 6 | 6 | - | - | - |
| 07-high-water | 3 | 6 | 6 | - | - | - |
| 08-command-performance | 3 | 13 | 7 | death/first, death/second, death/fall, death/cut, death/rise, death/theirs | death/king | - |
| 09-top-down | 3 | 3 | 3 | - | - | - |
| 10-epiphany | 3 | 7 | 7 | - | - | - |
| 14-office-hours | 3 | 7 | 7 | - | - | - |
| 16-first-day | none | - | - | **not a pass: no game was played.** The lab says "has no big moment yet: its course has no piece that moves." | - | - |

## Every step
### 02-toll-road
| step | seed 1 | seed 2 | seed 3 | passes | who misses it, and how much of it was in sight (seed) |
|---|---|---|---|---|---|
| groans | 7 | 7 | 7 | yes | forgiven: shoots elsewhere 49 % (1), shoots elsewhere 36 % (3) |
| gives | 7 | 7 | 7 | yes |  |
| trestle | 7 | 7 | 7 | yes |  |
| hangs | 7 | 7 | 7 | yes |  |
| abyss | 7 | 7 | 7 | yes |  |
| climb | 7 | 7 | 7 | yes |  |
| slips | 7 | 7 | 7 | yes |  |
| truck | 7 | 7 | 7 | yes |  |
| hand | 7 | 7 | 7 | yes |  |
| falls | 7 | 7 | 7 | yes | forgiven: shoots elsewhere 0 % (3) |
| look | 7 | 7 | 7 | yes | forgiven: shoots elsewhere 39 % (3) |

### 03-dine-in
| step | seed 1 | seed 2 | seed 3 | passes | who misses it, and how much of it was in sight (seed) |
|---|---|---|---|---|---|
| seat | 7 | 7 | 7 | yes |  |
| count | 6 (1 not there) | 6 (1 not there) | 6 (1 not there) | yes | not there: shoots elsewhere (1), shoots elsewhere (2), shoots elsewhere (3) |
| boy | 6 (1 not there) | 5 (2 not there) | 6 (1 not there) | yes | not there: shoots elsewhere (1), looks away (2), shoots elsewhere (2), shoots elsewhere (3) |
| knock | 6 (1 not there) | 5 (2 not there) | 6 (1 not there) | yes | not there: shoots elsewhere (1), looks away (2), shoots elsewhere (2), shoots elsewhere (3) |
| groan | 7 | 7 | 7 | yes |  |
| roof | 5 | 7 | 6 | yes * | plays along: 49 % (1); stays behind: 32 % (1), 26 % (3) |
| through | 7 | 7 | 7 | yes |  |
| down | 7 | 7 | 7 | yes |  |
| look back | 7 | 7 | 7 | yes |  |

### 05-still-water
| step | seed 1 | seed 2 | seed 3 | passes | who misses it, and how much of it was in sight (seed) |
|---|---|---|---|---|---|
| listen | 7 | 7 | 7 | yes |  |
| gives | 7 | 7 | 7 | yes |  |
| slides | 7 | 7 | 7 | yes | forgiven: runs back 5 % (2), shoots elsewhere 3 % (2) |
| flood | 7 | 7 | 7 | yes |  |
| out | 7 | 7 | 7 | yes |  |
| below | 7 | 7 | 7 | yes |  |

### 06-home-court
| step | seed 1 | seed 2 | seed 3 | passes | who misses it, and how much of it was in sight (seed) |
|---|---|---|---|---|---|
| brake | 7 | 7 | 7 | yes |  |
| snaps | 7 | 7 | 7 | yes |  |
| drops | 7 | 7 | 7 | yes | forgiven: runs back 16 % (3), shoots elsewhere 0 % (3) |
| runs | 7 | 7 | 7 | yes | forgiven: runs back 47 % (1), shoots elsewhere 50 % (1) |
| shuts | 7 | 7 | 7 | yes | forgiven: runs back 47 % (2) |
| quiet | 7 | 7 | 7 | yes | forgiven: shoots elsewhere 42 % (2) |

### 07-high-water
| step | seed 1 | seed 2 | seed 3 | passes | who misses it, and how much of it was in sight (seed) |
|---|---|---|---|---|---|
| pin | 7 | 7 | 7 | yes |  |
| gives | 7 | 7 | 7 | yes |  |
| run | 7 | 7 | 7 | yes |  |
| swept | 7 | 7 | 7 | yes | forgiven: runs back 29 % (1), runs back 15 % (2), shoots elsewhere 30 % (2) |
| bridge | 7 | 7 | 7 | yes |  |
| lookback | 7 | 6 | 6 | yes | runs back: 34 % (2), 49 % (3) |

### 08-command-performance
| act | step | seed 1 | seed 2 | seed 3 | passes | who misses it, and how much of it was in sight (seed) |
|---|---|---|---|---|---|---|
| death | king | 5 | 6 | 6 | yes * | runs back: 43 % (1); shoots elsewhere: 38 % (1), 3 % (2), 12 % (3) |
| death | first | 3 | 3 | 5 | **NO** | plays along: 43 % (1), 42 % (3); runs back: 41 % (1), 33 % (2); shoots elsewhere: 17 % (1), 38 % (2); goes down: 44 % (1), 36 % (2), 29 % (3); stays behind: 38 % (2) |
| death | second | 3 | 5 | 3 (1 not there) | **NO** | plays along: 39 % (1), 33 % (3); shoots elsewhere: 41 % (1); goes down: 44 % (1), 21 % (2), 33 % (3); stays behind: 23 % (1), 44 % (2), 44 % (3); not there: shoots elsewhere (3) |
| death | fall | 4 | 4 | 4 (1 not there) | **NO** | plays along: 44 % (1); goes down: 45 % (1), 36 % (2), 33 % (3); stays behind: 1 % (1), 20 % (2), 0 % (3); shoots elsewhere: 33 % (2); not there: shoots elsewhere (3) |
| death | cut | 5 | 4 | 4 (1 not there) | **NO** | plays along: 2 % (1), 37 % (3); stays behind: 30 % (1), 29 % (2); shoots elsewhere: 49 % (2); goes down: 43 % (2); runs back: 44 % (3); not there: shoots elsewhere (3); forgiven: runs back 2 % (1), shoots elsewhere 38 % (1) |
| death | rise | 3 | 3 | 4 | **NO** | plays along: 32 % (1), 13 % (2), 28 % (3); runs back: 29 % (1); goes down: 24 % (1), 24 % (2), 23 % (3); stays behind: 49 % (1), 0 % (2), 0 % (3); shoots elsewhere: 1 % (2); forgiven: shoots elsewhere 6 % (1), runs back 3 % (2), shoots elsewhere 1 % (3) |
| death | theirs | 3 | 3 | 5 | **NO** | plays along: 29 % (1), 0 % (2); shoots elsewhere: 25 % (1), 14 % (2); goes down: 47 % (1), 31 % (2), 31 % (3); stays behind: 14 % (1), 32 % (2), 39 % (3) |
| fall | sparks | 6 | 7 | 7 | yes | runs back: 48 % (1) |
| fall | mast | 7 | 7 | 7 | yes | forgiven: runs back 2 % (3), shoots elsewhere 5 % (3) |
| fall | trees | 7 | 7 | 7 | yes | forgiven: runs back 6 % (1), shoots elsewhere 9 % (1) |
| fall | castle | 7 | 7 | 7 | yes | forgiven: runs back 35 % (2), shoots elsewhere 2 % (2) |
| fall | grid | 7 | 7 | 6 | yes | runs back: 49 % (3) |
| fall | look back | 7 | 7 | 7 | yes |  |

### 09-top-down
| step | seed 1 | seed 2 | seed 3 | passes | who misses it, and how much of it was in sight (seed) |
|---|---|---|---|---|---|
| splits | 7 | 7 | 7 | yes |  |
| slides | 6 | 6 | 7 | yes | runs back: 42 % (1); shoots elsewhere: 49 % (2) |
| hangs and falls | 7 | 6 | 7 | yes | runs back: 47 % (2) |

### 10-epiphany
| step | seed 1 | seed 2 | seed 3 | passes | who misses it, and how much of it was in sight (seed) |
|---|---|---|---|---|---|
| light | 7 | 7 | 7 | yes |  |
| whistle | 7 | 7 | 7 | yes |  |
| falls | 7 | 7 | 7 | yes | forgiven: runs back 3 % (3), shoots elsewhere 4 % (3) |
| bridge | 7 | 7 | 7 | yes |  |
| sinks | 7 | 7 | 7 | yes |  |
| planks | 7 | 7 | 7 | yes |  |
| down | 7 | 7 | 7 | yes |  |

### 14-office-hours
| step | seed 1 | seed 2 | seed 3 | passes | who misses it, and how much of it was in sight (seed) |
|---|---|---|---|---|---|
| hook | 7 | 7 | 6 | yes | stops: 6 % (3); forgiven: shoots elsewhere 44 % (2) |
| out | 7 | 7 | 7 | yes |  |
| round | 7 | 7 | 7 | yes | forgiven: runs back 2 % (3), shoots elsewhere 2 % (3) |
| rope | 7 | 7 | 7 | yes |  |
| street | 7 | 7 | 6 | yes | runs back: 49 % (3); forgiven: runs back 41 % (1), runs back 30 % (2), shoots elsewhere 43 % (2) |
| in | 7 | 6 | 7 | yes | runs back: 2 % (2) |
| quiet | 7 | 7 | 7 | yes |  |
