state: ready
step: 1 of 6 finished (the table). Now 2, tests that describe missions as they were
## Take over
- `tests/run.mjs` (new): runs any or all test files, each in its own process, and says how long each took and why it failed
- `tests/TABLE.md` (new, written by it): all 84 files with seconds, passes, failures and reasons
## Tested
`node tests/run.mjs --table`: 84 files, 686 pass, 12 fail, 8 skip, 63 s with four at once. `npm test` covers only 47 of these files: it leaves out `src/`, `tools/` and every `.mjs`.

| Fails | Whose fault |
|---|---|
| `tests/missions/all`: 14 stands on ground that can be walked on | **real fault**, see below |
| `tests/missions/c-signals`: 13, `film/topple` | **missing line** in SIGNALS.md |
| `tests/missions/c-signals`: 14 has no section | **missing section** in SIGNALS.md |
| `tests/missions/command`: `actors/rope` | **missing line** in SIGNALS.md |
| `tests/missions/gladiator`: two tests | old test, belongs to the mission's author |
| `tests/stage/stage`: five tests | old tests: missions 3, 7 and 16 were rewritten, and missions are looked up by their number in a list that has grown |
| `tools/perf/load`: first-view texture chains | missing input, `refs/` stays on the Mac |
## Pictures, please
None: this task changes only tests.
## Needs from others
Follows with step 2.
## Open
Steps 2 to 6.
