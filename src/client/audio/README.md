# Sound

The mix is worked out from sim events and snapshots only. Nothing here changes play.

| File | Job |
|---|---|
| `index.ts` | The client module. Opens the audio context and wakes it on the first click or key |
| `engine.ts` | `Scene`: owns everything below, places the ear, reads the settings, pauses with the game |
| `bank.ts` | Opus files in memory, decoded on first use, oldest dropped at 110 MB (Low) or 220 MB |
| `sounds.ts` | The mix as one table: loudness, reach, priority and copies for every kind of sound |
| `mixer.ts` | Fixed channels, priorities, distance, delay by the speed of sound, walls, loops |
| `space.ts` | Rays that tell a stairwell from a street, reverb per place, muffling |
| `master.ts` | Worklet: guns push the rest down, limiter below -1 dB true peak, night mode, mono |
| `fight.ts`, `host.ts`, `body.ts`, `place.ts` | Events, the army, players and vehicles, weather and rooms |
| `cues.ts` | Mission signals and spoken lines. Add a rule here for a new signal |
| `music.ts` | Which cue plays, which of its layers are open, changes on bar lines |

## Working on it

Nobody may play sound on the shared Mac. Listen with files:

```sh
tools/heavy.sh node tools/audio/listen/scenes.mjs --out /tmp/scenes --scenes fight,library   # scripted, offline
node tools/audio/listen/game.mjs --mission yard --seconds 25 --out /tmp/yard.wav             # the real game with a bot
python3 tools/audio/listen/names.py                                                       # names without a sound
```

`?audio=file` keeps a running game away from the speakers, `?audio=off` skips sound.

A sound is a WAV in the build cache with an entry in its catalogue. `tools/audio/sfx/*.py` make them, `music/render.py` renders the score, `voice/generate.py`, `check.py` and `finish.py` make the voices, and `pack.py` writes `assets/built/audio`.

## Levels

Measured with volume at 1. The default of 0.7 is about 5 dB lower.

| | LUFS |
|---|---|
| Quiet street | -29 |
| Library | -29 |
| Street fight | -16 |
