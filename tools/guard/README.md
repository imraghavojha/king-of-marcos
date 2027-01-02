# Battery and storage guard

The Mac this is built on has a weak charger and a full disk. macOS runs `guard.sh` once a minute; it reads the battery and ends within milliseconds. It works without any agent or thread being awake.

**Battery**

| Charge | Heavy jobs at once |
|---|---|
| normal | as always |
| below 10% | 4 in all, 2 new ones at a time, no timings |
| 8% and less | 2 |
| 6% and less | 1 |
| 5% and less | the shared folder is saved into git's store (`refs/guard/…`), nothing new starts, and after one more minute everything heavy is frozen where it is |
| above 15% again | one step back every few minutes, frozen jobs go on where they stopped |

Whoever only stands in line for the graphics chip is left alone.
Whoever has a turn on it stays awake first, those who may go first before the others, then the oldest job: a frozen one inside would block all who stand in line. File servers (`serve.mjs`, `http.server`) count as nothing.
Heavy means: whatever runs through `tools/heavy.sh` or the picture queue, and long tests, simulations, renders and encodes started in the project. Frozen jobs keep their memory and lose nothing. Agents, cloud sessions and the game server go on.
If your command says it is waiting, do nothing: it starts by itself. Don't work around it.

**Charging pause.** Filming takes up to 78 W and this charger gives 45. `echo $(( $(date +%s) + 1800 )) > ~/.cache/kingofmarcos/guard/hold` lets nothing heavy start for half an hour; `rm` of that file ends it at once. Only the lead does this, before a release.

**Memory.** While macOS warns that memory is short, `tools/heavy.sh` and the picture queue start nothing new. More than four git clean-ups at once are ended (they took the Mac down on 24 December; `gc.auto` and `maintenance.auto` are off in this repository for the same reason). The log names the three largest programs.

**Storage,** every 30 minutes. At least 15 GB stay free (30 until the owner lifted that on 31 December; a guard that still runs from an older checkout keeps saying "full" below 30, and the two queues no longer listen to that word but to the number in `free`). Removed are only: browser profiles of finished tests, raw frames of finished films, builds nobody serves, and folders whose maker gave them up:

    node tools/guard/guard.mjs done /tmp/my-old-copy

Please do that with every private copy, undo copy, cache and trial recording as soon as you don't need it. Private copies in /tmp are never removed otherwise, because they may hold unfinished work. Originals, references, source and comparison films are never touched. Below 45 GB it cleans sooner, below 15 GB new recordings and builds wait.

**Processor.** Tests and lab runs that were started without `tools/heavy.sh` are put at low priority every minute, so films get their time. `tools/heavy.sh` and `npm test` run two test files at once here. Run only the files your change touches; the whole suite runs in the cloud with every commit.

By hand: `node tools/guard/guard.mjs status`, `… storage --dry`. Log: `~/.cache/kingofmarcos/guard/guard.log`, `removed.log`, `battery.csv`.
Switch off for good: `launchctl bootout gui/$(id -u)/com.kingofmarcos.guard && rm ~/Library/LaunchAgents/com.kingofmarcos.guard.plist`.
