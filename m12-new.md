# Mission 12, the fire, as its author has just changed it

`cloud/try-11-12`, commit c6c73111, clean checkout, `tools/cloud/setup.sh --no-check`. Measured on a cloud machine with four cores. Nothing repaired, nothing changed.

- **Standing still in `fire` and `dark`: gone.** 6 of 6 pairs get through; on the commit before, 4 of 6 never do and a fifth waits 692 s.
- **`slide` is not safe yet.** With seeds 1 to 3 it is above 50 % for everybody, "goes down" with 52 %. With more seeds that same fall gives 47 % twice, which is a miss.
- **Tests: 27 of 27.**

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

### More seeds for "goes down" (not asked for)
This player falls in a different step with each seed, and in `slide` itself only with every ninth: 1, 10, 19 and so on. So seeds 1 to 3 hold one such fall. Eleven of them, before (b588af37) and now:

| seed | 1 | 10 | 19 | 28 | 37 | 46 | 55 | 64 | 73 | 82 | 91 | missed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| before | **44** | 99 | 99 | **40** | 57 | **47** | **40** | **44** | 53 | 55 | 62 | 5 of 11 |
| now | 52 | 98 | 98 | **47** | 66 | 54 | **47** | 51 | 62 | 54 | 73 | 2 of 11 |

- Message with seeds 28 and 55: `goes down: after the fall in "nods", "slide" in sight for 47% of the 6.0 s, more than half is needed`. Four more are between 51 and 54 %.
- Where the time goes (seeds 1, 28, 55, 64): about 0.5 s right after the fall, and **the last 2.2 to 2.5 s, when the player is up again, stands, and does not have it in view.** In eight of the eleven the time in view is the same tick for tick as before; the step is only a second shorter.
- When the fall is in another step (the 22 other seeds up to 25), `slide` has 89 to 96 %.
- Two other misses among those seeds, both in `cane` after a fall there: seed 4 with 34 % (the same before the change) and seed 22 with 48 % (not compared).

## 3. Two players, six seeds
`npm run lab -- 12 --who pair --seeds 6 --budget 420`. **With the default budget only 3 of the 7 games are played** ("No time for 4 more"), so I gave it more.

The lab: control 1 of 1, pair 5 of 5 finished, no broken rule. **Pair 5 did not count:** `more than 180 s of computing, stopped at 350 s of play in "door"`, so after the fire. Played again by itself without that limit it finishes, after 372 s.

**Does anybody stand still in `fire` or `dark`? No.** The lab does not list who stands where, so I played the same six games again with a stopwatch on both players, and the same six on the commit before:

| seed | `dark` | wait in `fire` until it begins, before | now | hauled together while waiting, now | whole `fire`, now | game, before | game, now |
|---|---|---|---|---|---|---|---|
| 1 | 46 s | **never** | 45 s | 6 times | 135 s | cannot finish | finished |
| 2 | 48 s | 7 s | 7 s | 0 | 94 s | finished | finished |
| 3 | 47 s | **692 s** | 8 s | once | 92 s | finished | finished |
| 4 | 49 s | **never** | 22 s | 3 times | 109 s | cannot finish | finished |
| 5 | 47 s | **never** | 12 s | once | 95 s | cannot finish | finished |
| 6 | 48 s | **never** | 26 s | 4 times | 117 s | cannot finish | finished |

- Longest time anybody now stays within 0.8 m: 7.3 s in `fire` (seed 4, during `spark`) and 7.2 s in `dark` (seed 5). In both, that player hardly pressed a direction (5 % and 0 % of the time), so nothing held them.
- "Never" is the lab's `cannot finish`: `left at "fire", nothing new for 4 minutes in "fire"`.
- **One haul is not always enough.** With seeds 1, 4 and 6 the two are fetched three to six times before it begins, 2.5 to 7 s apart. These two run off on purpose for the first 180 s of a game. Why one fetch does not start it I have not looked into.
- The hauls are long when somebody is far away: 524 m in one tick with seed 1, 516 m with seed 3, 502 m with seed 5.

## What I could not judge
Nothing here was seen as a picture: how a haul across 500 m or six in a row look and feel, and whether the end of `slide` looks empty to somebody who has just got up, needs eyes on a real screen.
