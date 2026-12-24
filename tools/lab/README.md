# The lab

For people: `http://localhost:8080/?lab` or Lab in the menu. For machines: `npm run lab`.

| | |
|---|---|
| Start anywhere | Pick a mission, then an act. Weapons, hour, weather and soldiers are on the right. |
| In play | **L** panel, **P** stop and go, **.** one step, **F8** something is wrong here. |
| Reports | Click one to watch its last ten seconds. "Play on from here" takes over. Files are in `reports/`. |
| One mission | `npm run lab -- 01`, about a minute. |
| Before a release | `npm run lab -- all`, six minutes at most. Each run goes on with the players the last one had no time for. |
| The released game | Add `--game 8080`. Its reports keep matching, because nobody edits a release. |
| A film of real play | `npm run lab -- film 01`: 90 s on High, by a player who plays like a person. Also `--act truck`, `--at 210`, `--seconds 60`, `--game 8080`, `--recording <report>`. In `reports/films/`: `film.mp4`, stills, `worst.jpg`, `FILM.md`. |
| A film or sheet that outlives your shell | Add `--detach` to any lab command: `npm run lab -- film 01 --detach`. It runs by itself, prints where its log is (`reports/logs/`), and the last lines there say where the result is and how it ended. Use it for everything that waits for the graphics chip |
| Is this mission ready for a critic? | `npm run lab -- judge 01` (`--game 8080` for a released build). Plays the lab and the big moment, films 90 s on High (`--alone` for frame times that count: everybody else has to stop for it), and puts the film, the pictures next to the references, the worst moments and a short table into `reports/judge/<mission>/<time>/JUDGE.md`. About five minutes. The newest six of a mission are kept. On a busy Mac the time may run out before everybody has played: the table then says how many had time, and calls nothing good that nobody looked at. `--no-film`: the same page without pictures, for a cloud machine or a low battery. |
| What is there to do and to fear? | `npm run lab -- numbers 01`: named groups and the steps of their plans, repeats, longest stretch at one thing, how often the enemy drives somebody from a place or makes him change weapons, lost control and the time between, wounds without a tell, ways through each act, alone and with friends. People play it, nothing is made easier. No picture, no GPU. Not a word about whether it is fun |
| How does it rise and fall? | `npm run lab -- curve 01`: danger, noise, speed, talk and the big moment over the minutes, with every stretch marked in which nothing happens for a minute or the same fight goes on for three. `curve all` puts all sixteen on one sheet and names those that are flat or have the same curve; about half an hour. `--crews 1,2,4` adds a table: downs, time and players with nothing to do. Pictures in `reports/curves` |
| Do two contingents fight differently? | `npm run lab -- armies pilgrims redBoar`, or `armies` for all six. The same sixteen men of each, same ground, same player: distance kept, share hiding, charging, running round you, going back, praying, in line, time to the first blow, health lost. And how often somebody who has seen each of them three times knows after ten seconds who it is. Half a minute, no picture. What they are meant to do: [src/sim/MANNERS.md](../../src/sim/MANNERS.md) |
| Next to the references | `npm run lab -- beside 01`, or `beside ours.jpg theirs.mp4@72.5`, or `beside <film folder> <film folder>` for two builds. References are listed in `refs/references.json`. |
| All 240 games of a commit | In the cloud: `tools/cloud/lab.sh 2/4` on each of four machines, then `tools/cloud/lab.sh merge <commit>` on the Mac. By hand: `npm run lab -- all --share 2/4 --into <folder>` and `npm run lab -- merge <folder>`. Writes every LAB.md, the reports and `reports/ALL.md`, and names whatever is missing |
| Is the big moment good? | `npm run lab -- judge 01 --moment`: from ten seconds before its warning to five after its look back, by somebody who plays along, with a table of its steps and the best picture of each. `film 01 --moment` makes only the film. Its references have `"for": "moment"` and the `"step"` they are like |
| Can one get through unheard? | `npm run lab -- 12 --who quiet --seeds 6`. Somebody who never runs, ducks near anybody, looks round corners, keeps out of the ground in front of a man, waits, throws a bottle to his other side, and takes the knife only from behind. Says when it became loud, where, and what he was doing. Loud is the mission's alarm, or else a man who is up within 30 m. Runs by itself in missions with an alarm ([quiet.ts](quiet.ts)) |
| Does one find the way without the marker? | `npm run lab -- 05 --who stranger --seeds 2`; every full run plays two of them per mission. Somebody who knows nothing goes where it is brightest, where people look, where a voice comes from, and otherwise where he has not been. The lamps and people come from the same scripts as in the real game (`src/client/stage/missions`). Lost: 60 s without getting 3 m nearer (180 s with enemies about, 120 s with nothing new where there is no marker). The report says what he followed and what is missing at the goal, with a drawing of what he saw when he gave up and the goal in red. After that the marker leads him to the next act. He cannot die, and at the wheel he always has the marker ([stranger.ts](stranger.ts)) |
| Can the big moment be missed? | `npm run lab -- moments 09` (`--draw`: without the GPU). `npm run lab -- 09` and `all` check it as well. An act with `big` ([src/sim/SETPIECES.md](../../src/sim/SETPIECES.md)) is judged step by step, with the names and boxes from there. If nobody comes to its `place` within a minute the players are led there, and a place without any way to it is reported as "moment out of reach". |
| Is the computed camera still right? | `npm run lab -- optics 01`, after every change to the camera. |
| Are the bodies whole? | `npm run lab -- bodies 04` (also `--tier low`). Looks at the players and the nearest soldiers in the running game, then breaks three on purpose to be sure it would notice. Every film checks it too. |
| Look at a report without a window | `node tools/lab/watch.mjs <report> --port 8080` |
| Check a report without a browser | `node --experimental-strip-types tools/lab/verify.ts <report>` |
| Check the lab itself | `node tools/lab/hands.mjs play --port 8080`, also `panel` and `report` (counted in steps of the game, so a busy machine does not fail it); `node --test --experimental-strip-types 'tests/lab/*.test.ts'`. After a change to `film.ts` or `stage.ts` also `node --test --experimental-strip-types tests/lab/film.browser.ts`: the recorder on a stand-in page, without the graphics chip and without the line |

Each run writes `content/missions/<mission>/LAB.md` for the author, and `reports/maps/<mission>.svg`.

## The players
wanderer, jumper, runner (straight to the border), sitter, vandal (every second one carries explosives), driver, backtracker, speedrunner, pacifist, pair (two players who split up), trespasser (goes straight into a later act), the stranger, and the control, who behaves. After the misbehaviour somebody invincible tries to finish from exactly that state. Missions without acts are finished by the players that know their script.

## The rules
Cannot finish. Won by accident. Goal out of reach (3). Act does not begin, too few ways in (4). More than 3 s from being out to playing again (5). Fixed wait: an act takes the same time for everybody (6). Nothing happens for 25 s (2). Waiting at the goal with nothing to do. Stuck, inside a wall, below ground, soldiers frozen or stacked, not a number, snapshot over 40 KB/s, slow, crash.

"Stuck" and "goal out of reach" are confirmed with the real movement code before they are reported. "Slow" is replayed and reported only if it is slow a second time.

## The big moment
docs/SETPIECES.md, "The test". What matters is what the author points at with `{ gaze }`: the whole piece it names, or a place. Without a gaze it is every piece of the `course` that moves. Seven people play it: one who plays along, and six who look away, stop, run back, shoot at something else, are knocked out, or (in co-op) stay behind. They start at the first act in which something big begins within two and a half minutes.

For each part and each player's own camera, for more than half of the time: at least 60% of the rays to its near sides arrive, and its middle is inside the central 70%. At its peak it takes a quarter of the picture's height, or lies around the player. Whoever plays along has to move or fight for a third of the whole moment. Time with weapons down is left out of that: whether a talk asks something of the player only a person can tell. If the moment does not begin from the start of its act, it is tried again from the act before, the way a real player comes. Somebody who dies and plays it again is judged by his best attempt.

"Runs back" and "shoots elsewhere" keep a hand on the mouse for 12 s, and no pull helps against that. They do it twice in a moment: when the view is first led there, and again at a step in the middle (`--seed 2`: at another one). Each time may cost them one step, which is named in the output, but never more than a third of the moment, and never the first hit or the finish. Two short steps in a row that go on without them are a failure: let the second one wait with `faces`.

"Goes down" is knocked down twice, when the moment begins and again at a step in the middle, and nothing is forgiven. After each fall he has to be up again, or dragged by somebody, within 6 s, he has to see every step that comes then (what he saw before the fall does not count), and the moment has to go on to its end. The other habits start anew at every step.

The camera is the game's own code, with the soft pull of `gaze`. "Looks away" means turned away when it begins and then no hand on the mouse, so a pull or a trigger that waits passes, and nobody has to fight the mouse. The picture of a failure: `real.jpg` in the report, or the drawing, where the thing that mattered is red.

## When a film does not arrive
The files are frozen when the command starts, and the game's server starts only when at most two others are ahead in the line. A waiting film therefore costs little memory.

- **It failed after the recording was complete** (cutting, looking, writing). The recording stays as `master.mkv` in its folder, and the last lines of the log say where, and the command that makes the film from it without a new turn: `npm run lab -- film 01 --again <time>`. `judge 01 --again <time>` works as well. The newest three of a mission are kept, 400 MB each.
- **The page crashed.** It is filmed once more by itself, inside the same turn if there is time. `FILM.md` then says so, with the memory of the first try. After a second crash the command ends with 1.
- **How it is recorded.** Matroska, a piece every second. MP4 without key pictures stays in the page until the end (over 600 MB for 95 s), and key pictures cost 50 to 65 ms each, which looks like a stutter of the game.
- **"Everything stood still"** in `FILM.md`: one picture lasted more than three seconds. Usually memory or the battery guard, not the game.
- **No folder.** Whoever is stopped before the end takes the unfinished folder along. The newest ten *finished* films of a mission are kept, and runs that still wait do not count.

## How it stays exact
A recording is the mission, the act, the seed, every input, and every lab command. The simulation has no other source of chance. Browsers and Node round sines differently, so the lab brings its own (`src/lab/math.ts`). Every second the whole state is hashed; a replay that differs says since when. A recording belongs to one build of the simulation, the missions and the city, and says so when it is opened on another.

`src/lab/adapter.ts` is the only file here that knows how missions are built.
