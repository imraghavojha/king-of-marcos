state: done
step: all six steps finished. 20 tests are red, each explained below; 19 of them are cured by the patches in tests/needs
## Take over
- `tests/run.mjs` (new): runs any or all test files, each in its own process, says how long each took and why it failed. `--quick`, `--table`, `--reverse`, or parts of paths
- `tests/quick.txt` (new): the slow files `--quick` leaves out. A new test is in from its first day
- `tests/TABLE.md` (new, written by `--table`): every test file with seconds, passes, failures and reasons
- `tests/reverse.mjs` (new): runs the tests of a file from the last to the first, to find those that lean on one another
- `tests/needs/*.patch` (new): the changes described below, each tried here. Apply, then delete the folder
- **New tests**: `tests/missions/every.ts` with `every-1` to `every-8.test.ts`, and `tests/net/clock.test.ts`
- **Repaired**: `tests/stage/stage.test.ts`, `tests/missions/{b-game,c-signals,gym}.test.ts`
- **Quicker**: `tests/net/{pack,install}.test.ts`, `tests/missions/{b-game.test,c-path}.ts`, `tools/city/buildings/facade.test.ts`
- **Did lean on order**: `tools/city/buildings/publish.test.ts`, `tests/net/pack.test.ts`
- **Skip with a reason**: `tests/missions/{all,caught,explore,quiet-hours}.test.ts`, `tests/net/explore.test.ts`, `tests/sim/water-and-traps.test.ts`, `tests/characters/players-whole.test.ts`, `src/client/characters/army/{mounts,life}.test.ts`
- **Taken out**, because what they described has left the game: nine old tests of mission 10 (it is made of acts now and has `epiphany.test.ts`) and one line about 16-quad. My merge kept my versions of `stage.test.ts` and `c-signals.test.ts` and took over the tests only `build` had
## Tested
- `node tests/run.mjs --table`: 101 files: 831 pass, 20 fail, 10 skip, in 102 s with 4 at once. Details in `tests/TABLE.md`.
- `node tests/run.mjs --reverse`: the same 20 are red, so no test leans on the order.
- `node tests/run.mjs --quick`: 82 of the 101 files and the type check, 40 s. It notices everything that has a patch, except the checkpoint in 04.
- **With `tests/needs/*.patch` applied, in a second checkout: only 13-bus-loop is left**, types clean. Six files were red there at first; five of them (four in `tools/city/buildings`, one in `strip-kit`) only missed inputs that checkout did not have, and passed once they were linked in.

| Red | Tests | Why | Cure |
|---|---|---|---|
| `missions/every-*`: looks the same to somebody who joins late | 11 missions | **real fault** | `late-joiner.patch` |
| `net/clock` | 1 | **real fault** | `late-joiner.patch` |
| `missions/every-4`: checkpoint in 04 | 1 | **real fault** | `checkpoint.patch` |
| `missions/gym` | 2 | **real faults** in 15 | `open-gym.patch` |
| `missions/every-5`: 13 holds four players | 1 | **over the limit**, 41 KB/s | a choice, number 7 below |
| `missions/c-signals`: 03, 04, 15 | 3 | missing lines | `signals.patch` |
| `tools/perf/load` | 1 | needs `refs/`, not my folder | `load-refs.patch` |

10 are skipped: nine need the built army pack, one needs newer players than the cloud pack holds (number 10 below).

### Speed
| | before | now |
|---|---|---|
| `net/pack` | 17 s | 6.8 s |
| `net/install` | 16 s | 7.4 s |
| jumper in `missions/quiet-hours` | 15 s | 5.6 s |
| `buildings/facade` | 6.7 s | 4.9 s |
| `missions/b-game` | 3.9 s | 1.0 s |

Each measured alone. Not quicker, because their time is the game itself or belongs to somebody else: `epiphany` (45 s) and `gladiator` (35 s) are now the two slowest and belong to their authors; `net/server` measures ten real seconds; `lots` and `stability` are being changed on `cloud/streets`. In `c-path.ts` ties between equally long ways fall differently now (18 of 880 ways); the players still finish.

### The new tests
Every mission of the campaign, on its real ground, act by act:
1. whoever joins late sees the same stage as whoever was there;
2. a checkpoint in the middle of an act goes on the same way each time it is loaded;
3. four players: one leaves and comes back in every act;
4. what is sent arrives, through the real encoder and decoder;
5. less than 40 KB/s for each player, by the lab's rule (first second left out, then five seconds of payload, nobody held back by a budget).

And `net/clock`: the room's clock and the act's beginning still fit together after a checkpoint. The acts are entered by force and nobody is killed, so there are more men about than usual. The end card is not compared.
## Pictures, please
None: this task changes only tests.
## Needs from others
`git apply tests/needs/*.patch` does numbers 1 to 4 and 6 at once.

1. **`src/sim/runtime.ts:443`, `src/sim/index.ts`, `src/client/stage/score.ts:118` — whoever joins late, or comes back to a checkpoint, sees an old stage.** The stage learns signals only from events, and those are gone for a joiner; `Timeline.reset()` drops them after a checkpoint too. In 07 the dam stands again after it broke, and there is no wave. In 03 the Quartermaster sits at supper during the escape. Also in 02, 04, 05, 06, 08, 09, 10, 14 and 16-first-day. Smallest change: remember in the saved state when each signal was sent, put it into the snapshot as `cues`, and read it in `Timeline` the first time. (`late-joiner.patch`)
2. **`server/room.ts:185` — after a checkpoint or a second mission the acts are the wrong age online.** `snapshot.tick` becomes the room's own clock, which never runs back, but `objective.startTick` stays on the clock of the game. An act 15 ticks old is told as 55. Smallest change: move `startTick` (and `cues`) by the difference. (Also in `late-joiner.patch`)
3. **`src/sim/index.ts`, `restore()` — a checkpoint does not go on the same way twice.** `crowd` keeps the ways it worked out in the game that was left. Shows in 04, act Out. Smallest change: `this.crowd = new Crowd()` before `remap(this)`. (`checkpoint.patch`)
4. **`content/missions/15-open-gym/herd.ts` — horses jump up to 5.8 m in one tick** where their way turns, because the distance to the side turns with it at once. Smallest change: take the direction from a little before to a little after. **`index.ts`, act `officers`**: its region holds `field` and `west`, so whoever walks onto the field before the herd is out skips the whole act `field`, and the riders never charge. Smallest change: `region: ['blanco', 'heights']`. (`open-gym.patch`)
5. **`content/missions/14-office-hours/index.ts:69`** — a question, no test is red for it: `setup` puts a grenade launcher at `roof`, behind the parapet, where no stair or ladder leads. The roofmen stay up there on purpose now (`perch`). If the launcher is meant to be found, it needs another place, for example the strip of roof the stairs reach, [-653.5, 21.74, 230.5].
6. **`content/missions/SIGNALS.md`** — 15 has no section; `horn` of 03 and `mouth`, `grilleA`, `grilleB`, `grilleS` of 04 have no line. The authors should read what I wrote. (`signals.patch`) **`tools/perf/load.test.mjs`** — skip with a reason without `refs/perf/dist`. (`load-refs.patch`)
7. **13-bus-loop, act `counted`: 41 KB/s, 40 are allowed.** No patch, it is a choice. All of it is soldiers: 358 men alive and moving, steadily. The server holds everybody at 38, so men are shown a little less exactly and nothing breaks. Fewer men in that act is the cure; 0.0016 instead of 0.0014 in `server/interest.ts` only brings 40.7.
8. **15-open-gym has no stage**: nothing in `src/client/stage/missions.ts`, so herd, riders' horn and banner are not drawn by it. Perhaps still being made. No test asks for it yet.
9. **`package.json`**: `"check:quick": "node tests/run.mjs --quick"`. And a thought: `npm test` leaves out the tests in `tools/`; `node tests/run.mjs` runs all of them, and gives `net/server` a second run alone when it fails next to others.
10. **`tools/cloud/inputs.json`**: the players in the cloud pack are older than the program, `raghav_home` and the other three are missing. The next pack should hold them.
11. **Dead code**, harmless: `src/client/stage/blocking.ts:20-23` and `company.ts:93-95` ask for `king/guard`, `king/passage` and `supper`, which no mission has any more. `src/client/stage/missions/16-quad.ts` belongs to a mission that has left.
## Open
- The tests of 05, 06, 09, 11 and 12 that stand in an objective skip themselves, with that reason, once the mission is made of acts, and can then be deleted.
- `missions/LAB.md` exists only for 01 and names stacked soldiers. The lab checks that itself; I added nothing for it.
