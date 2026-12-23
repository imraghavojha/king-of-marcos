# Sound

The mix is worked out from sim events and snapshots only. Nothing here changes play.

| File | Job |
|---|---|
| `index.ts` | The client module. Opens the audio context and wakes it on the first click or key |
| `engine.ts` | `Scene`: owns everything below, places the ear, reads the settings, pauses with the game |
| `bank.ts` | Opus files in memory, decoded on first use, oldest dropped at 110 MB (Low) or 220 MB |
| `sounds.ts` | The mix as one table: loudness, reach, priority and copies for every kind of sound |
| `mixer.ts` | Fixed channels, priorities, distance, delay by the speed of sound, walls, loops |
| `space.ts` | Rays and the hero building's name pick one of 21 rooms, each with its own reverb. Muffling through walls |
| `master.ts` | Worklet: guns push the rest down, limiter below -1 dB true peak, night mode, mono |
| `fight.ts`, `host.ts`, `body.ts`, `place.ts` | Events, the army, players and vehicles, weather and rooms |
| `cues.ts` | Mission signals and spoken lines. Add a rule here for a new signal |
| `film.ts` | Sound for the scenes in `src/client/stage/film`: picks the sample for each cue, stops on a skip, and holds the silence after the opening |
| `music.ts` | Which cue plays, which of its layers are open, changes on bar lines |

## Working on it

Nobody may play sound on the shared Mac. Listen with files:

```sh
tools/heavy.sh node tools/audio/listen/scenes.mjs --out /tmp/scenes --scenes fight,library   # scripted, offline
node tools/audio/listen/game.mjs --mission yard --seconds 25 --out /tmp/yard.wav             # the real game with a bot
python3 tools/audio/listen/names.py                                                       # names without a sound
tools/heavy.sh node tools/audio/listen/play.mjs --out DIR --missions 1,5,8,11,15          # whole bot playthroughs, 8 times real time
python tools/audio/listen/report.py DIR                                                   # loudness curve, spectrogram, events, findings
python tools/audio/listen/film.py DIR                                                     # the opening scene, after scenes.mjs --scenes wake,skip
python tools/audio/listen/guns.py DIR                                                     # can the guns be told apart?
node tools/audio/listen/rooms.mjs                                                         # the room of every indoor area, and what it measures
```

`?audio=file` keeps a running game away from the speakers, `?audio=off` skips sound.

A sound is a WAV in the build cache with an entry in its catalogue. `tools/audio/sfx/*.py` make them (`guns.py`, `combat.py`, `army.py`, `world.py` and `moments.py` first, then `takes.py` for more takes and `character.py` for the guns), `music/render.py` renders the score, `voice/generate.py`, `check.py` and `finish.py` make the voices, and `pack.py` writes `assets/built/audio`.

## Levels

Measured with volume at 1. The default of 0.7 is about 5 dB lower.

| | LUFS |
|---|---|
| Quiet street | -29 |
| Library | -26 |
| Street fight | -16 |
