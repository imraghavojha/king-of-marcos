# Working on a cloud machine

For sessions that run in the cloud, one task each. The coordinator on the Mac takes your work into `build`, tests it there and takes the pictures you ask for.

## Start

```sh
git fetch origin build && git checkout -B cloud/<task> origin/build     # your task's name is in your brief
tools/cloud/setup.sh                # about two minutes: packages, built inputs, type check, tests, lab 01. Add --blender only if your scripts import bpy
```

Then write `STATUS.md` (below), commit, and `git push -u origin cloud/<task>`. Push only to that branch, whatever other branch name the session suggests. No pull requests.

Read `docs/PLAYBOOK.md`, `docs/GAMEPLAY.md`, `docs/QUALITY.md`, the working rules in `docs/ARCHITECTURE.md`, and what your brief names. Look at the state of your folders before you begin: somebody may have been halfway through.

## Rules

- Write only in the folders your brief gives you. Everything else is being edited by others right now. If you need a change there, describe it exactly under "Needs from others" in STATUS.md, and work around it meanwhile.
- Small steps. Commit and push after every step that works, at least every 20 minutes: a machine can disappear. Never force-push.
- Keep going until the whole brief is done. Do not stop for questions: choose something sensible, write it down, carry on. Do not end your turn while there is work left that needs nobody.
- `*.glb`, `data/` and `assets/built/` never go into a commit. Models are made again on the Mac from your scripts, so a script must give the same result every time and must not need the network.
- No photos, no names of real people, no keys, no copied code or art without a free licence (CC0, CC-BY, MIT, Apache). Record every outside source.
- Brands and names in the game differ from the real ones by exactly one letter.
- There is no graphics chip here, and nothing is rendered in software: the Mac takes all pictures and films. Ask for them, a few that decide something, not many.
- `docs/GAMEPLAY.md` is the measure for everything a player does, `docs/QUALITY.md` for how it looks. Before you build an encounter, a boss or a scene, study how the best games and films do it, and write down what you took from where.
- Bring `build` into your branch when told to, or when you need something from it: `git fetch origin build && git merge origin/build`.

## STATUS.md

At the top of your branch. The coordinator's watcher reads the first line after every push and acts when it is not `working`.

```
state: working | pictures | ready | blocked | done
step: what you are doing, one line
## Take over
Folders and files that are finished and tested, exactly as paths. Only what is really done.
## Tested
Commands and their result, with numbers. Also what failed.
## Pictures, please
Places with camera and target in world metres, hour, weather, and what you want to know.
## Needs from others
## Open
What is unfinished, guessed or looks wrong.
```

- `pictures`: you want to see something. Carry on with other parts meanwhile.
- `ready`: a step can go into `build`. Carry on with the next step; do not wait.
- `blocked`: nothing can go on without an answer. Rare.
- `done`: the whole brief is finished.

Answers come as messages in your session.

## Checking

| | |
|---|---|
| Types | `npx tsc --noEmit` |
| One group of tests | `node --test --experimental-strip-types --no-warnings 'tests/sim/*.test.ts'` |
| A mission | `npm run lab -- 10`, a longer look with `--seeds 3 --minutes 3 --budget 300`. Can the big moment be missed: `npm run lab -- moments 10 --draw` |
| A building, in a private copy of the city | `GAME_ROOT=/tmp/stage node --experimental-strip-types --no-warnings tools/city/heroes/quad-kit/stage.ts <slug>` |
| Walk through that building | `tools/city/heroes/quad-kit/walk.ts`, `tools/city/heroes/science-kit/walk.sh`, both with `GAME_ROOT=/tmp/stage` |

Known on 23 December, not yours: five tests in `tests/stage/stage.test.ts`, some in `tests/missions` for missions that are being rewritten, and `tools/perf/load.test.mjs`, which needs files that stay on the Mac.

A run that plays no games, skips a file or prints nothing has shown nothing. Say so instead of calling it a pass.

## Borrow a processor

Tests, lab games and measurements that need no graphics chip don't have to run on the Mac:

```sh
tools/cloud/send.sh node --test --experimental-strip-types --no-warnings tests/sim/acts.test.ts
tools/cloud/send.sh npm run -s lab -- moments 13
SEND_FILES='src/sim tests/sim' tools/cloud/send.sh ...   # only these changes on top of the last commit
```

It pushes the code as it lies here now (tracked files and new source files, never `refs/`, `data/` or built files), without files whose changes hold a home path, a private address, a key or a mail address (it names them: those go as they were in the last commit), as a branch `run/<id>`, waits, prints what the command said, ends with its code and deletes the branches. Whatever the command puts into `$OUT_DIR` comes back to `reports/ran/<id>/`. Quote a command with `;` or `*` as `sh -c '...'`. Split long suites into several sends, they run side by side.

On a cloud machine, once `tools/cloud/setup.sh --no-check` has run: `tools/cloud/runner.sh`, nine minutes in the foreground, again and again. Three jobs at a time per machine, one runner per machine.

Not for: pictures, films and timings (they need the Mac or the XPS), and tests of built files that you have only just made yourself.
