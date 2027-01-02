# Playing the real game, turn by turn

For two to four real pages in one room, see [Playing together](TOGETHER.md).

`play.mjs` opens the game people get (same loop, worker, renderer, key and mouse listeners) in a silent hidden browser and stops its time between two orders. Whoever plays sees pictures and the text on the screen, and nothing else.

```sh
node tools/play/play.mjs start anna --mission 03-dine-in          # --act lane begins there, --menu opens the title screen
node tools/play/play.mjs start me --mission 04-new-year --act "The bowl" --beside golfCart   # only for whoever checks: at the left door of that vehicle
node tools/play/play.mjs start me --mission 02-toll-road --act strip --beside prop:bar:1.8   # the same before a thing one uses: metres, and after another : the degrees round it. A gun to take: prop:gun.leverAction
node tools/play/play.mjs beside me prop:life/receipt              # on to the next thing in the same session (only one begun with --act or --beside)
node tools/play/play.mjs beside me unhurt                       # only to look at a thing in peace: nothing hurts him from now on. Never for judging how a place plays
node tools/play/play.mjs beside me alone                        # the same for a picture of one thing: no army and no people in the way
node tools/play/play.mjs start me --mission 11-last-mile --act chase --beside sedan.5 --wall sedan.2:0:65   # for a crash: the fifth sedan looks at the second, which stands before the nearest wall (metres to the right, degrees to its way)
node tools/play/play.mjs beside me "spawn:cavalry*8:20"         # eight riders 20 m ahead of where he looks. They stand until something wakes them
node tools/play/play.mjs do anna "w+shift 2 turn 45 0; e; rmb+lmb 0.4; wait 1"
node tools/play/play.mjs facts anna --last 40                     # only for whoever checks a session
node tools/play/play.mjs stop anna
```

- **An order** is a row of steps with `;` between them: keys joined by `+`, then seconds (0.12 without a number), then `turn <degrees right> <degrees up>` spread over that time. Also `wait 1`, `click x y`, `wheel 1`. At most 30 seconds. Keys: w a s d shift space c x r b f e g q tab esc enter 1–9 lmb rmb.
- **With a pad**: begin the session with `--pad`, then `pad down; pad a; pad lup 2; pad lt+rt 0.4`. Buttons: a b x y lb rb lt rt view menu l3 r3 up down left right. Sticks: lup ldown lleft lright rup rdown rleft rright.
- **The answer**: `picture` (the last one), `sheet` (up to twelve moments of the order, left to right), `reads` (text that can be read on the screen, with its place), `errors`.
- **`--film`** (at most 12 seconds): every step of the game becomes one frame. `film` is the recording at the speed the player sees, `strips` are its moments a tenth of a second apart, left to right, top to bottom. Use it for anything about motion: steps, turns, jumps, doors, cars, cameras, hits, films. A single picture proves nothing about motion.
- 20 seconds of play take about 10. A session ends by itself after 12 minutes without an order. **Stop it as soon as you have your film**: an open page holds 6 GB, and only six may be open on this Mac, everybody's together. The next one waits for a place.

## Two kinds of session
**Blind.** You are somebody who has just bought the game. You know the keys from the Controls page and nothing about the mission. You read no code, no notes, no facts. Play as people do: look round, walk into things, turn while running, stop in doorways, get into every car, press the key at everything, run back, stand still in a fight. For each thing that is wrong, note: what you did, what you expected, what happened, the picture. Say where you did not know what to do, after how many seconds, and what you tried.

**Check.** You know the rule and test it in many places: the same with `facts`, and always with the picture beside it. A number without a picture proves nothing here, and neither does a bot that knows the way.

## Film with sound

Run from the checkout you want to see. A single command opens a muted game, plays the keys, records the screen and the game's own stereo mix and closes the page. No separate start or stop.

```sh
node tools/play/sound.mjs --mission 03 --act lane --keys "rmb 1; rmb+lmb 0.1; wait 1" --out reports/sound/shot.mp4
node tools/play/sound.mjs --mission 05 --at 0 --seconds 12 --out reports/sound/opening.mp4
node tools/play/sound.mjs --report reports/sound/opening.tapes/05-still-water --at 3 --seconds 6 --out reports/sound/cut.mp4
```

- Use the same keys as above, up to 30 s per step, 180 s total. With no keys, the lab pilot makes a tape under `<output stem>.tapes/`. Or give a folder containing `recording.json` with `--report`. Tape times start at zero. The default is the first 12 seconds. A clip warms up the preceding 13 seconds where available. A different build or divergent tape is refused.
- Defaults are seed 1, High, 960×540. Use `--tier low` for the lean game or `--size 1280x720` for more detail. Use a distinct output name per job. The script queues its own CPU and graphics work.
- The page advances one game step per frame at 30 fps. A 48 kHz offline context renders the final mix on that clock, including voices, music and effects. No speakers. It shows play at game speed and cannot measure wall-clock performance. The adjacent JSON lists `positions` by picture (tick, act, x, y, z, music), `sounds` (seconds, name, gain, bus) and page errors. Negative sound times belong to the warm-up.

For a sync check, find the first visible flash of each isolated shot in the encoded film, counting frames from zero. Run `node tools/play/sync.mjs reports/sound/sync.mp4 32 3635` with those frame numbers. The flash must be the fourth picture in each nine-frame strip. Each CSV shows 1 ms RMS levels relative to that frame. A negative offset means the sound came first. A loud background can mask the attack, so check the strips and the waveform before treating the number as evidence. See [the two-minute check](../../docs/audit/film-with-sound.md).
