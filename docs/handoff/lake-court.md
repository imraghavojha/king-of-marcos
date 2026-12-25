# Handoff: lake-court, mission 5 "Still Water", branch cloud/play-05

## 1. Who and what
King of Marcos is a browser co-op shooter for one to four players; a session of its own looks after each mission. This one has mission 5, now in the gameplay pass: make the three tame acts `lake`, `house` and `reeds` as dangerous or as full as ordered, act by act, each one a commit that can go in by itself.
**My files:** `content/missions/05-still-water/`, `tests/missions/still-water.test.ts`, the part "05" of `content/missions/SIGNALS.md`, `STATUS.md` on this branch. `src/client/stage/missions/05.ts` only where an act needs something to be seen, each time as a small commit of its own; others add to it too.
**Files of others:** mission 6 (`06-home-court/`, `06.ts`, its test) belongs to the session command-performance. Mission 5 imports `small.ts` and `host.ts` from there: use them, do not change them. The look of the lake and the rooms (`waters.ts`, `room-water.ts`, `under.ts`, `drowned.ts`, `terrain/water.ts`, the look in `stage/missions/05.ts`) is being rewritten by somebody else. The big moment `hall` belongs to Set pieces. The engine (`src/sim`, `src/shared`, server) belongs to Level engine.

## 2. Finished
All on this branch; `cloud/next` (6da7fa3f) is merged in. `lake`, the plank and the ground around the current are in `cloud/next` already. Still to be taken: 60be0f1d, then `house`, then `reeds`.
| what | commits |
|---|---|
| plank with an invalid angle (took the ground away from all players) | 078c89d2 |
| riders came for whoever the current carried off the ground | ff31ec82 |
| the arrow at the steps of the boardwalk (red test 44/2.4), on top of `cloud/next` | 60be0f1d |
| act `lake` | 33e9b222 |
| act `house` | df27b15f, d44ad370, e18447c6 (c32c0e6e only tidies up); stage b5a4bcc5 |
| act `reeds`, needs 078c89d2 | ecb499a5; stage d5252fd9 |

Official counter, before (bf858cc6) and after (9787ab88, `cloud/next` merged in), eight games alone / four with four. All finished, nobody helped on, no restart.
| act | enemy near | attacked | health lost a minute | longest nothing alone, median (max) |
|---|---|---|---|---|
| `lake` | 22 to 35 % / 40 to 47 % | 10.1 to 9.5 % / 8.1 to 5.1 % | 59 to 26 / 33 to 7 | 12 (15) to 10 (13) s |
| `house` | 9 to 29 % / 12 to 28 % | 0 to 0.9 % / 0.3 to 0.3 % | 0 to 9 / 0 to 1 | 60 (99) to 20 (39) s |
| `reeds` | 0 to 94 % / 5 to 66 % | 0 to 7.2 % / 0 to 3.5 % | 0 to 5 / 0 to 13 | 29 (56) to 11 (14) s |

Same state: `still-water.test.ts` 89 of 89, big moment 7 of 7 with seeds 1 and 2, types clean, network, lab and neighbours green except what section 6 names. Disobedient players, three games each, `house` to the end of `reeds`: 12 of 12 finish, table in `STATUS.md`.

## 3. Half done
No act is half done, and no file is. Very next step, small: `house` for one who runs past (`run.sh x1 sky far past "1,3"`). In one of three games he swims about on the surface beside the theatre for 92 s and nothing happens. `another()` in `house.ts` is meant to send a boat with a lamp after 4 s on the surface; find out whether it does not come, or comes and does not reach him. The cause is a guess, not measured. After that there is no open order for this mission.
What does not reach its bar: see 7. Do not raise it by putting in more men, and do not touch the big moment for it.

## 4. Orders that still hold, in their words
From `reports/gameplay/orders.md` (`git show origin/build:reports/gameplay/orders.md`), for every act:
1. "First find out why the danger that was planned does not arrive." 2. "Pressure before numbers. Nearer, from another side, with an aim of their own. More men come last." 3. "One can hear or see it coming, at least two seconds before it can hurt. Then it grows, turns once, and lets go." 4. "At least two ways through, one of them without a shot where the act is a quiet one." 5. "Nothing that takes control away twice in a row. Nobody appears in view. Guns stay deadly." 6. "No new line at the top of the screen. New spoken lines only if the act cannot be understood without them, short, serious; list them." 7. "The big moment of the mission stays the largest thing in it."
Bars (eight games alone, four with four): dangerous acts: enemy near 60 % or more, attacks 8 to 20 %, longest nothing 15 s, health lost alone 20 to 60 a minute. Quiet acts: as planned, longest nothing 25 s, no health lost for whoever is careful. Downs in the whole mission in ten minutes: 1 to 2.5 alone, 2 to 4.5 with four. "Finished as often as before, no standstill." Then four who disobey: runs past, stands still, goes back, shoots at once.
From the coordinator:
- "Change nothing in the big moment itself." "Nothing in src/sim or src/shared; what you need there goes into STATUS.md under Needs from others, with place and reason."
- "Whoever wants to touch the engine or the director (src/sim: director, acts, population, answers, crew, big, land, navigation; also server, transport, prediction) asks first: mission, act, what should happen, what happens now." `quiet: 'no waves'` and `send` with a plan often do it without any change. `gait.ts` and `movement.ts` are free again.
- "A step of a big moment needs 5 s from its first sound to its end, or 3.5 s if it begins where people look already or a warning has drawn the view there. It passes if six of seven see it in two of three seeds." (docs/SETPIECES.md)
- "Hand over act by act: a finished act is one commit that can go into build by itself, named at the top of STATUS.md under Take over with its files and its numbers before and after."
- "Lines are what somebody would really say; nobody describes what is on screen." Goals four words at most. "Say plainly what you could not judge."
- Always `tools/cloud/README.md`: push only to the own branch, no pull request, never force; no `*.glb`, `data/`, `assets/built/`; no real names, brands one letter off; no pictures made here, ask for them under "Pictures, please".

## 5. Learnt
- **Every place where the story takes them must lie in the region of some act**, or `hunt()` sends riders after four seconds. **Every key of a piece must be a number for every length** (a plank of 0.73 m).
- `sweep` takes effect 0.4 s after it is called: aim at where a swimmer will be, not at where he is.
- Acts are ticked after the army: `view.anim` and the place of a posed man set by content last until the picture. Wits capped at `WITS.sure - 40` keep a man asleep. Breaking planks make noise that wakes squads.
- The lab's player pulls every prop with a button near him. A pipe that was always active kept him for minutes; now it is only active for whoever has his head in that box.
- The lab start `reeds` puts people into the theatre and `house` lacks `counters.turned`; `part.ts` and the tests put that right. In tests `run(g, s, { at })` holds people in place, `{ look, forward: 1 }` lets them move.
- **Ruled out:** the red test 44/2.4 is not a matter of time and he can climb: with three times as long he still swam against the side of the steps, because the arrow turned 1.3 m too early. The players without a position were not caused by the glass room (edge 3), though they hung on it. The man who killed four on the far bank did not come from the lake but from `hunt()`. "Nobody near" in `reeds` was not a lack of men: the current threw the crew out beside the walk.
- `tests/net/server.test.ts` ("rewinding…") turns red when four other tests run beside it, and is green alone.
```
git fetch origin && git checkout play-05 && tools/cloud/setup.sh --no-check
node_modules/.bin/tsc --noEmit -p .
node --experimental-strip-types --no-warnings --test --test-name-pattern="boardwalk|current" tests/missions/still-water.test.ts    # without the pattern all of it, 4 min
npm run --silent lab -- moments 05 --draw --seed 1
docs/handoff/lake-court-tools/run.sh a1 whole                                          # official counter, 12 games, 9 min, in the background
docs/handoff/lake-court-tools/run.sh b1 sky far past "1,1 1,2 1,3"                     # single acts, a disobedient player
```
The scripts in `docs/handoff/lake-court-tools/` are for whoever goes on here, not for `build`.

## 6. Running or waiting
Nothing is running. Waiting for others: nine sounds and four pictures (exact lists in `STATUS.md`), and the taking of 60be0f1d, `house` and `reeds`. `tests/lab/shape.test.ts` is red in `cloud/next` as well: mission 16's act `breach` is missing from KINDS in `tools/lab/shape.ts`; not ours.

## 7. Not proven
- `lake` does not reach 60 % near, nor 8 % attacks with four. `house` is over 25 s without anything in some games (39 at most, 92 for one who runs past). Downs in the mission (none alone, 5 in four games with four) are far below the bar, and two of the three acts are quiet ones, so they cannot raise them.
- Nobody has seen any of it: no picture, no browser, no person. Whether the man in the reeds is noticed, whether one understands the knocking on the pipe, whether the end is a run worth telling of, only people can say.
- With two or three players nothing was measured. The careful player was measured before `cloud/next` was merged in, not after.
