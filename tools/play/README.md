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
- **The answer**: `picture` (the last one), `sheet` (up to twelve moments of the order, left to right), `reads` (text that can be read on the screen, with its place), `errors`.
- **`--film`** (at most 12 seconds): every step of the game becomes one frame. `film` is the recording at the speed the player sees, `strips` are its moments a tenth of a second apart, left to right, top to bottom. Use it for anything about motion: steps, turns, jumps, doors, cars, cameras, hits, films. A single picture proves nothing about motion.
- 20 seconds of play take about 10. A session ends by itself after 12 minutes without an order. **Stop it as soon as you have your film**: an open page holds 6 GB, and only six may be open on this Mac, everybody's together. The next one waits for a place.

## Two kinds of session
**Blind.** You are somebody who has just bought the game. You know the keys from the Controls page and nothing about the mission. You read no code, no notes, no facts. Play as people do: look round, walk into things, turn while running, stop in doorways, get into every car, press the key at everything, run back, stand still in a fight. For each thing that is wrong, note: what you did, what you expected, what happened, the picture. Say where you did not know what to do, after how many seconds, and what you tried.

**Check.** You know the rule and test it in many places: the same with `facts`, and always with the picture beside it. A number without a picture proves nothing here, and neither does a bot that knows the way.
