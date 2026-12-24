state: ready
step: 2 and 3 of 6 finished (old tests repaired, missing input says so). Now 4, speed
## Take over
- `tests/run.mjs` (new): runs any or all test files, each in its own process, and says how long each took and why it failed
- `tests/TABLE.md` (new, written by it): all 84 files with seconds, passes, failures and reasons
- `tests/needs/*.patch` (new): the changes described below, each tried here. Apply, then delete the folder
- `tests/stage/stage.test.ts`: looks missions up by name, the five old tests describe supper, rope, birds and sets as they are now, and the two rewind tests cover missions made of acts too
- `tests/missions/b-game.test.ts`: what stands in an objective of 06, 09 or 10 steps aside, with the reason, as soon as that mission is made of acts. The combined test for 06 and 10 is two tests now
- `tests/missions/c-signals.test.ts`: all missions instead of numbers 10 to 15 of the list. Since 14 was put in, 16-first-day was no longer looked at. It also reads `cue('…')`, and names everything that is missing at once
- `tests/missions/{all,caught,explore,quiet-hours}.test.ts`, `tests/net/explore.test.ts`, `tests/sim/water-and-traps.test.ts`, `src/client/characters/army/mounts.test.ts`: a skipped test says why
## Tested
`node tests/run.mjs --table`: 84 files, 723 pass, 13 fail, 8 skip, 60 s with four at once. **With the patches of `tests/needs` applied, all 13 are gone** (tried in a second checkout: the five files that fail give 110 of 110, 11 of 11, and 5 of 5 with one skipped).

| Still red | Why | Cure |
|---|---|---|
| `missions/all`: 14 stands on ground that can be walked on | **real fault** | `office-roof.patch` |
| `missions/c-signals`: 01, 03, 04, 07, 08, 13, 14, 16-first-day; `missions/command` | **missing lines** in SIGNALS.md | `signals.patch` |
| `missions/gladiator`: two tests | old test, belongs to the mission's author | `gladiator.patch` |
| `tools/perf/load`: first-view texture chains | needs `refs/`, not my folder | `load-refs.patch` |

The 8 skips are all "No built army pack". Nothing else in `tests/`, `src/` or `tools/city` needs `refs/`.
## Pictures, please
None: this task changes only tests.
## Needs from others
`git apply tests/needs/*.patch` does all of these. One by one:

1. **`content/missions/14-office-hours/places.ts:46`** — real fault. `roof` is at [-660.6, 22.23, 222.4], behind Ingram's parapet, which no stair or ladder reaches. The roofmen of act `forge` can never come down, and the grenade launcher that `setup` puts at `roof` cannot be fetched. Smallest change: `roof: spot([-653.5, 21.74, 230.5], 5)`, on the strip of roof that the stairs lead to. (`office-roof.patch`)
2. **`content/missions/SIGNALS.md`** — 14 has no section, and 01, 03, 04, 07, 08, 13 and 16-first-day send signals or have props without a line. `signals.patch` adds them, described from the source. The mission authors should read their lines. Most of the old lines of 07 and 16-first-day belong to missions that no longer exist (`dam/fall1`, `drum/beat`, `hill/relief`, `sky/sail` …) and could go.
3. **`tests/missions/gladiator.test.ts:62` and `:75`** — the evening is longer than the test waits. Four rounds, then midnight, and the mast eleven seconds later; and an evening that is broken early has its midnight after 100 s. (`gladiator.patch`)
4. **`tools/perf/load.test.mjs:96`** — skip with a reason when `refs/perf/dist` is not there. (`load-refs.patch`)
5. **Dead code**, harmless: `src/client/stage/blocking.ts:20-23` and `company.ts:67-69` ask for the phases `king/guard`, `king/passage` and `supper`, which no mission has any more.
## Open
Steps 4 to 6. Once mission 10 of `cloud/epiphany` is in, the old tests of 10 skip themselves and can be deleted.
