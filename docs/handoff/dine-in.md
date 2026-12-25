# Handoff: dine-in (mission 3, "Dine In")

## 1. Who and what
You write mission 3 of King of Marcos: four students at the supper of the Quartermaster, a negotiation without a shot, until the sign of the house comes through the roof. The mission is finished; now it is in the gameplay pass (tension of the acts), and its big moment gets small repairs.
- Branch: **`cloud/play-03`** (local `play-03`, `git push origin play-03:cloud/play-03`). `cloud/dine-in` is the older finished state. No pull requests, no force-push.
- Yours: `content/missions/03-dine-in/`, `src/client/stage/missions/03.ts`, `src/client/stage/film/scenes/dine-in.ts`, `tests/missions/dine-in.test.ts`, section 03 of `content/missions/SIGNALS.md`, `STATUS.md`, this file.
- Read first: `tools/cloud/README.md`, `STATUS.md`, `content/missions/03-dine-in/NOTES.md` (how it is built, what did not work).
- **Agreed with "Soldiers who fight back":** they write `src/sim/shock.ts` (the men react when something big strikes, three seconds, also in a truce) and call it in mission 3 at `T.roof` and `T.hangs`. Until their patch is there, `signTick()` in `sign.ts` and `dazed()` in `hall.ts` stay word for word as they are, and nobody here builds the same thing. My answers a, b, c are in STATUS.md, "For Soldiers".

## 2. Finished
| Commit | What | Proof |
|---|---|---|
| e2298a54, de227d40, f54c5058, 6827d152 | acts `keys`, `ride`, `hide`, and the lamps in `hide` | already in `cloud/next`; numbers before and after in STATUS.md |
| 4f97e623 | merge of `cloud/next` (fb54fb29) with the new walk | no conflict |
| 7a2dfc7a, 8cb8aef7 | `roof` lasts 3.5 s instead of 2.3 s. It breaks through 1.2 s later, everything after that is at its old second | test "the sign: it leans" |
| d7b40bd3 | nobody awake beside the table while the sign comes down: the man who brought the boy was let loose too early and stood within 2 m of the player | `roof` seen by 7, 7, 5 of 7 before, by 7, 6, 7 with only the longer time, by **7, 7, 7** with both (seeds 1 to 3), and 7, 7, 7 in seeds 4 to 6 |

Tests of the mission 103 of 103, `tests/stage/stage.test.ts` and `meet.test.ts` 52 of 52, `tsc` clean. 12 of 12 whole games finished on d7b40bd3 (8 alone, 4 with four), and all 43 of the lab run.

## 3. Half done
Nothing is half done. **Next step:** look whether the patch of the Soldiers has come. Then merge it, run the tests and `moments 03`, look at the scene and say what you see (their wish d). If not, wait for the coordinator's next order. Do not begin a new act on your own, do not build a reaction of the men yourself.

## 4. Orders that still hold
From the coordinator, in their words where they are quoted:
- "You work on the logic of the acts only: content/missions of your missions, their tests, their NOTES.md; the staging file in src/client/stage/missions only where an act needs something to be seen, each time as a small change of its own. Nothing in src/sim or src/shared; what you need there goes into STATUS.md under Needs from others, with place and reason."
- "Whoever wants to touch the engine or the director (…) asks first, under 'Needs from others' in STATUS.md: mission, act, what should happen, what happens now." `quiet: 'no waves'` and `send` with a plan often do it without any change.
- "A finished act is one commit that can go into build by itself, named at the top of STATUS.md under Take over with its files and its numbers before and after."
- "New spoken lines only if the act cannot be understood without them; list them."
- "A step of a big moment needs 5 s from its first sound to its end, or 3.5 s if it begins where people look already or a warning has drawn the view there. It passes if six of seven see it in two of three seeds." Only the impatient one ("runs back") may miss. The first hit and the finish may never be missed. (docs/SETPIECES.md, "How long a step has to be")
- Rules for an act: find out why the planned danger does not arrive; pressure before numbers; one hears or sees it coming 2 s before; two ways through, one without a shot where it is quiet; nothing takes control away twice in a row, nobody appears in view, guns stay deadly; no new line at the top of the screen; the big moment stays the largest thing.
- Bars, dangerous acts: enemy near 60 % or more, somebody attacks 8 to 20 %, longest nothing 15 s, 20 to 60 hp a minute alone. Quiet acts: 25 s at most with nothing, no health lost for the careful. Downs per 10 minutes 1 to 2.5 alone, 2 to 4.5 with four. Finished as often as before, no standstill. Then the four who do not obey: runs past, stands still, goes back, shoots at once.
- Never commit `*.glb`, `data/`, `assets/built/`. No real names, no keys, brands differ by a letter. No GPU here, nothing is rendered. "A run that plays no games, skips a file or prints nothing has shown nothing."
- The owner saves usage: hand over at a stopping point, do not let a session grow long.

## 5. Learnt
- **"Awake" for the lab is pose 0**, dead or not a danger does not matter (`passive` does not help). With one within 8 m the lab's player does not follow the view. To find who it is, print group, pose and distance in `watchFrom` of `tools/lab/moments.ts`, in a copy of the repo, and do not cut the line off: that hid the man from me once.
- **Moving `T.through` moves more than the picture.** The line "It's not done!" and the lowered hands hung on it, and the line then drowned one in `lane`. They now hang on `YET` and `T.roof`.
- `ride`: riders behind a car never reach it; an engine's lance strikes where the car was at the start of the blow; shorter pauses with four changed 5.8 % to 6.0 %, so they were taken back; letting the rest not flee at the narrow place carried them into the quiet `wash`.
- `hide`, `wash`: never start the lab directly in them, the car is then in the wrong place and the act is over at once. Play from the beginning.
- `keys`: started directly it plays the falling sign again; the party waits for that.
- Eight games are few: `house` looked twice as hard after the roof (34 → 60 hp a minute), and eight more seeds showed the opposite. Compare 16 before you look for a cause.
- A person in the lab gets bored after some seconds at a goal and walks to the nearest thing that can be used, here into the back rooms, and the engine fetches him (`brought`). That is no enemy, but it also costs the view.
- Commands (4 cores; over 2 minutes in the background):
  - setup after a merge: `tools/cloud/setup.sh --no-check`
  - one test: `node --experimental-strip-types --no-warnings --test --test-name-pattern="^the sign" tests/missions/dine-in.test.ts`; the whole file takes 8 minutes in one process, 2 in four with a quarter of the names each
  - big moment: `npm run lab -- moments 03 --draw --seeds 3` (3 minutes), one case: `--seed 2 --habit "plays along"`
  - whole mission: `npm run lab -- 03 --seeds 3 --budget 540`
  - acts, seconds and pressure: `git show origin/cloud/acts-558fd3ea:tools/lab/zz-acts.ts > tools/lab/zz-acts.ts` (never commit it), then `node --experimental-strip-types --no-warnings tools/lab/zz-acts.ts play 03-dine-in <players> <seed>`

## 6. Running or waiting
Nothing runs. Waiting: the Soldiers' patch (not for the build of 24 December); the sounds of the new signals in `src/client/audio/detail.ts`, above all `horse/blows` (STATUS.md, "Needs from others").

## 7. Not proven
- Nobody has seen any of this as a picture: the longer roof, the lamps, the man who gets off his horse in one step. In `03.ts` the dust under the roof lasts 2.4 s, so the last second of `roof` has none.
- `look back` was missed once by "plays along" (43 %, seed 6). "terms" is seen for only 49 % by "runs back", who may miss it.
- The riggers fall in awake and need up to 1.5 s until they sit. It cost no step so far.
- Whether people see how far the lantern reaches (`keys`), steer away from the lance (`ride`), and understand the noise of the horse as the time to move (`hide`). The lab's player never crouches: the quiet way through `hide` is proven by tests only.
- `ride` alone misses two bars: 52 to 59 % near instead of 60, and up to 23 s with nothing instead of 15.
- Open findings of the lab run: strangers lost in `among` (2 games, known, came with the new walk); a man walks on the spot for 10 s in `lane` at (2673, -32, -330) (2 games, new since the merge, not looked into); "stays behind" sees `down` for only 38 % in seed 1.
- Since the merge the mission takes about 25 s longer alone, mostly `hide` (30 → 49 s). It came with the merge, not with the roof: over seeds 9 to 16 the bare merge and the new roof both take 668 s. The bars of `hide` still hold (15 s with nothing at most).
