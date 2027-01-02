# Four coats on the rail · fight variations

Work in the game audio environment. The sample library and measured indexes in the existing audio cache are inputs. The output folder is `~/.t3/king-of-marcos-assets/sound/fights`. Keep its room folder, licences and PALETTE.md. The project credits and the source commits in credits.json identify the players. For the ORTF pair, remove the Main_ORTF_ prefix from the two names in credits.json and place them in room. No model, borrowed performance of a piece or voice is required.

```sh
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1 PYTHONPATH=tools/audio
P="$HOME/.cache/kingofmarcos-audio/venv/bin/python"
F="$HOME/.t3/king-of-marcos-assets/sound/fights"
tools/heavy.sh "$P" -m music.fights.render
"$P" tools/audio/soundpack.py "$F/pack"
tools/heavy.sh node --test --import ./tests/fixtures/legacy-speed.mjs --experimental-strip-types --no-warnings tools/audio/listen/music.test.mjs
```

Render accepts individual cue names. Each directory under music contains one bank.json and numbered files like those of music/render.py. The WAVs have the project's quarter-scale headroom. The loudness and sample peak in each JSON describe the unscaled four-layer sum. For integration take the two encoded files per cue from pack/medium-high and pack/low and **replace each corresponding array** in the receiving sounds.json from bank.json. Everything else in the private pack is for local comparison only. Do not copy the entire private pack or follow its links into the installed audio.

For combat and chase keep ordered on the entries. Each of the five 20-bar performances comprises two 10-bar files. Pairs run 0–1, 2–3, 4–5, 6–7 and 8–9. A lift opens the power layer in place. All other cues have three independent 12-bar performances. The exact start interval is bars times 160,000 frames at 48 kHz. Start the next piece at len, allowing the old tail to ring. The interior join of each pair has an 18 ms complementary overlap. The end of a performance has three seconds for the hall.

For a private integrated tape use tools/audio/listen/REPLAY.md with `--pack "$F/pack"`. To obtain crowd and shot stems for masking checks, copy src/client/audio to reports/fights/dry/client and set this.music.volume to zero in that copy of engine.ts. Use the following commands once assets and dependencies are linked.

```sh
D=reports/fights/dry
tools/heavy.sh node --experimental-strip-types tools/audio/listen/recording.mjs --mission 04 --act 'The bowl' --at 0 --seed 1 --seconds 85 --old "$D" --out "$D"
tools/heavy.sh "$P" -m music.fights.listen
```

With the dry client prepared, listen uses the shared film-with-sound/tapes/01-quiet-hours recording from 150 to 174 seconds for the rifle shots, falling back to the first 32 seconds of armed if the tape is absent. It also renders the same mission 01 excerpt and the first 32 seconds of the bowl with the private pack in reports/fights/live. The reels use decoded Opus. Listen with the audio input tool only. Masks use 2.5 seconds per mix, with bed, pulse, lead and power as bits 1, 2, 4 and 8 in MASKS order, then low bed, low power, both. Joins use four seconds each, full then low. Short cues follow each piece with the next, previous, and same. Long cues play forward through the wrap. Field plays six seconds each of the herald and gunfire over the same takes. This last overlay omits live ducking. Continuous gain changes need the live director or a private replay.

Captains and stadium also use isolated drum attacks and rolls from the team's local found/originals/gifts.ogg. The archive identifies the US Army performance as public domain in the US only. For a build without those samples set `FIGHTS_OMIT_FIELD=1` and render those two cues again. The other seven use no part of it.
