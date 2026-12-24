# Mission 12, the fire, as its author has just changed it

`cloud/try-11-12`, commit c6c73111, clean checkout, `tools/cloud/setup.sh --no-check`. Measured on a cloud machine with four cores. Nothing repaired, nothing changed.

## 1. Tests
`node --experimental-strip-types --no-warnings --test tests/missions/fire-12.test.ts tests/missions/quiet-floor.test.ts`

**27 of 27 pass, 0 fail, 0 skipped**, 112 s. Nothing to name.

## 2. The big moment, seeds 1 to 3
`npm run lab -- moments 12 --draw --seed 1`, then `2`, then `3`, each kind of player by itself (`moments` ignores `--seeds`). 21 games, all played, 20 saw it, 1 missed it. Share in view in per cent; more than 50 is needed. Bold: `slide`, and everything at 50 or below.

| seed | player | nods | line | beam | spark | far | banner | **slide** | smoke | rows | cane | sheet | bell | pages | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | plays along | 100 | 100 | 100 | 100 | 97 | 100 | **90** | 89 | 100 | 94 | 98 | 100 | 100 | saw it |
| 1 | looks away | 55 | 84 | 93 | 95 | 57 | 84 | **70** | 62 | 62 | 78 | 88 | 65 | 80 | saw it |
| 1 | stops | 100 | 100 | 100 | 95 | 93 | 100 | **73** | 89 | 100 | 91 | 100 | 100 | 100 | saw it |
| 1 | runs back | 90 | 100 | 100 | 100 | 97 | 100 | **90** | **23** | 100 | 89 | 98 | 100 | 100 | saw it (refused smoke, allowed) |
| 1 | shoots elsewhere | 74 | 88 | 100 | 100 | 97 | 100 | **90** | 62 | 100 | 94 | 96 | 100 | 100 | saw it |
| 1 | goes down | 100 | 100 | 100 | 100 | 97 | 100 | **52** | 100 | 100 | 93 | 100 | 100 | 69 | saw it |
| 1 | stays behind | 100 | 100 | 100 | 100 | 76 | 100 | **93** | 87 | 100 | 100 | 94 | 100 | 100 | saw it |
| 1 | stays behind, 2nd | 100 | 100 | 100 | 94 | 98 | 100 | **72** | 89 | 100 | 94 | 100 | 100 | 100 | saw it |
| 2 | plays along | 100 | 100 | 100 | 100 | 97 | 100 | **91** | 89 | 100 | 83 | 99 | 100 | 100 | saw it |
| 2 | looks away | 55 | 84 | 93 | 95 | 57 | 84 | **70** | 62 | 62 | 78 | 88 | 65 | 80 | saw it |
| 2 | stops | 100 | 100 | 100 | 95 | 93 | 100 | **73** | 89 | 100 | 91 | 100 | 100 | 100 | saw it |
| 2 | runs back | 95 | 100 | 97 | 81 | 95 | 100 | **95** | **15** | 100 | 100 | 98 | 100 | 100 | saw it (refused smoke, allowed) |
| 2 | shoots elsewhere | 69 | 100 | 100 | 100 | 97 | 100 | **95** | 71 | 70 | 97 | 99 | 100 | 100 | saw it |
| 2 | goes down | 100 | 100 | 100 | 100 | 97 | 100 | **91** | 89 | 100 | 97 | 100 | 100 | 100 | saw it |
| 2 | stays behind | 100 | 100 | 100 | 100 | 80 | 100 | **94** | 100 | 100 | 100 | 94 | 100 | 100 | saw it |
| 2 | stays behind, 2nd | 100 | 100 | 100 | 94 | 98 | 100 | **76** | 88 | 100 | 94 | 100 | 100 | 100 | saw it |
| 3 | plays along | 100 | 100 | 100 | 100 | 97 | 100 | **96** | 89 | 100 | 89 | 94 | 100 | 98 | saw it |
| 3 | looks away | 55 | 84 | 93 | 95 | 57 | 84 | **70** | 62 | 62 | 78 | 88 | 65 | 80 | saw it |
| 3 | stops | 100 | 100 | 100 | 95 | 93 | 100 | **73** | 89 | 100 | 91 | 100 | 100 | 100 | saw it |
| 3 | runs back | 90 | 100 | 100 | 100 | 93 | 100 | **91** | 89 | **9** | 100 | 99 | 100 | 100 | saw it (refused rows, allowed) |
| 3 | shoots elsewhere | 74 | 100 | 99 | 94 | 95 | 100 | **90** | 89 | **2** | 76 | 99 | 100 | 100 | saw it (refused rows, allowed) |
| 3 | goes down | 100 | 100 | 100 | 100 | 97 | 100 | **96** | 89 | 100 | 76 | 97 | 100 | 100 | saw it |
| 3 | stays behind | 100 | 100 | 100 | 100 | **42** | 100 | **95** | 87 | 100 | 100 | 94 | 100 | 100 | **MISSED**: `far`, first player |
| 3 | stays behind, 2nd | 100 | 100 | 100 | 94 | 98 | 100 | **67** | 99 | 100 | 94 | 100 | 100 | 100 | **MISSED**: `far`, first player |

- **`slide` passes everywhere, but "goes down" with seed 1 only just: 52 % (93 of 180 ticks, 51.7 %).** That is not room to spare. Everybody else has 67 % or more.
- **One miss, not in `slide`:** "stays behind", seed 3, first player: `"far" in sight for 42% of the 5.0 s, more than half is needed`. The commit before (b588af37) has the same 42 % with this seed, so it does not come from this change.
- "looks away" and "stops" give the same figures with every seed: for these two, three seeds are one measurement.
