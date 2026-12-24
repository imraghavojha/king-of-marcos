# Working on a cloud machine

For sessions that run in the cloud, one task each. The coordinator on the Mac takes your work into `build`, tests it there and takes the pictures you ask for.

## Start

```sh
git fetch origin build && git checkout -B cloud/<task> origin/build     # your task's name is in your brief
tools/cloud/setup.sh                # about two minutes: packages, built inputs, type check, tests, lab 01. Add --blender only if your scripts import bpy
```

Then write `STATUS.md` (below), commit, and `git push -u origin cloud/<task>`. Push only to that branch, whatever other branch name the session suggests. No pull requests.

Read `docs/PLAYBOOK.md`, `docs/QUALITY.md`, the working rules in `docs/ARCHITECTURE.md`, and what your brief names. Look at the state of your folders before you begin: somebody may have been halfway through.

## Rules

- Write only in the folders your brief gives you. Everything else is being edited by others right now. If you need a change there, describe it exactly under "Needs from others" in STATUS.md, and work around it meanwhile.
- Small steps. Commit and push after every step that works, at least every 20 minutes: a machine can disappear. Never force-push.
- Keep going until the whole brief is done. Do not stop for questions: choose something sensible, write it down, carry on. Do not end your turn while there is work left that needs nobody.
- `*.glb`, `data/` and `assets/built/` never go into a commit. Models are made again on the Mac from your scripts, so a script must give the same result every time and must not need the network.
- No photos, no names of real people, no keys, no copied code or art without a free licence (CC0, CC-BY, MIT, Apache). Record every outside source.
- Brands and names in the game differ from the real ones by exactly one letter.
- There is no graphics chip here. Look at your own work with `tools/cloud/look.mjs` (below) before you report `ready`. Ask for pictures only for what it cannot show.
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

## Pictures of the real game

```sh
node tools/cloud/look.mjs --stage north-colorado,north-pecos --views views.json --out /tmp/pictures
```

The game itself, in Chromium, drawn by the processor: the real shaders, light, sky, weather and collision-tested models, 960x600. The first picture of a run is there after about 30 seconds, each further one takes 12 to 20, so put all your cameras into one file. It runs `model.py` of the buildings named, stages them in a private copy of the city (`/tmp/king-of-marcos-look-…`, never your `/tmp/stage`), and leaves nothing running. Without `--stage` you see the city as it is in `assets/built`. It exits with 1 when the page reported any error, and prints it.

`views.json` is a list. Only `id`, `from` and `to` are needed; the values shown are the defaults:

```json
[{ "id": "porch", "from": [-6.5, -24.5, -213], "to": [-16.3, -25.9, -205.1], "fov": 60, "hour": 14, "day": 5, "weather": "clear", "set": null, "lamps": true, "eval": "" }]
```

- World metres, x east, y **up**, z south. From a hero's own axes (x, y, z up) with `origin` o and `yaw` a in its `hero.json`: `[o0 + x cos a - y sin a, o1 + z, o2 - x sin a - y cos a]`. Eyes are 1.65 m above the floor.
- `set`: `{ "north-colorado": "occupied" }` shows that set, a list shows several, `true` shows all. Everything not named is hidden.
- `lamps`: `true` hangs the lamps from `lights.json` of the buildings in `--stage`, also those the game itself does not load yet; `false` for a power cut; or your own list of `{ position, color, candela, radius }`.
- `eval`: JavaScript to run before the picture, with `game` in scope.
- Options: `--samples 1` for a quick, grainy look, 8 for a clean one (4 is normal), `--detail 1` for small lettering (twice the time), `--size`, `--no-plants`, `--time` for what each pass costs.

Good for: shape, proportions, colours, materials, curtains, lettering, things that float or stick through a wall, trees in the way, sun and shade, day against night, rain.

It cannot show:

- **How fast anything is.** Times here say nothing about a graphics chip.
- **Movement:** flicker, shimmer, z-fighting that comes and goes, fading between levels of detail, cloth, leaves, smoke. It is a still of a stopped game.
- **People, vehicles, weapons, the mission's own props and films.** Only ground, buildings and plants are loaded.
- **The baked light of rooms** (`probes`), which is made on the Mac. Rooms look flatter and at night a little darker in the corners than they will.
- **Finer tiers.** It is `low`: smaller shadows and textures, no contact shadows, no reflections on dry ground. `--tier high` works but takes several times as long.
- **Wall textures and plants while the pack `looks` is missing** (`tools/cloud/setup.sh --looks`). The tool then says so: walls are plain, in their true colours, and there are no trees. Brick, block and boards all look like paint; do not judge materials without the pack.
- Edges are a little softer and shade a little grainier than on the Mac.

What costs the time, measured on 4 cores: shading the pixels, 80 % of a frame. So nothing is drawn while the world loads, the eye adapts on frames a fifth the size, and a picture is the mean of four frames at two thirds of the size, each shifted by part of a pixel. Texture filtering, lamps and drawing the depth first made almost no difference.

## Checking

| | |
|---|---|
| Types | `npx tsc --noEmit` |
| One group of tests | `node --test --experimental-strip-types --no-warnings 'tests/sim/*.test.ts'` |
| A mission | `npm run lab -- 10`, a longer look with `--seeds 3 --minutes 3 --budget 300` |
| A building, in a private copy of the city | `GAME_ROOT=/tmp/stage node --experimental-strip-types --no-warnings tools/city/heroes/quad-kit/stage.ts <slug>` |
| Walk through that building | `tools/city/heroes/quad-kit/walk.ts`, `tools/city/heroes/science-kit/walk.sh`, both with `GAME_ROOT=/tmp/stage` |

Known on 23 December, not yours: five tests in `tests/stage/stage.test.ts`, some in `tests/missions` for missions that are being rewritten, and `tools/perf/load.test.mjs`, which needs files that stay on the Mac.

A run that plays no games, skips a file or prints nothing has shown nothing. Say so instead of calling it a pass.
