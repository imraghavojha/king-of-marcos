# Listening to lab tapes

Use the same checkout and city as the film. The following commands run a muted headless browser and a stereo 48 kHz OfflineAudioContext. Each writes a WAV and a JSON event log with the mission name into the chosen directory. Use a different directory for each comparison.

For a finished film, pass its film.json. The command finds the matching recording under reports, uses the recorded camera, and follows the first displayed picture for each tick, including jumps and stalls. The WAV starts at the first picture and lasts the recorded elapsed time.

    tools/heavy.sh node --experimental-strip-types tools/audio/listen/recording.mjs --film reports/films/01-quiet-hours/STAMP/film.json --out reports/listen

For an existing tape at simulation speed, point to the folder containing recording.json. The film range in meta.json is used by default. Supply --at and --seconds to choose another portion.

    tools/heavy.sh node --experimental-strip-types tools/audio/listen/recording.mjs --report reports/film-01-quiet-hours-STAMP --at 30 --seconds 90 --out reports/listen

To make a tape with the lab pilot and hear it in one command, use the mission number. The command keeps the inputs and metadata in the output's tapes folder. With --moment it tries the named seed, centres the window on the lab's big moment and prints the steps it reached. If none is confirmed, it reports that and plays the beginning of the chosen act. Without --moment the lab film planner chooses the range. Use --act to select an act.

    tools/heavy.sh node --experimental-strip-types tools/audio/listen/recording.mjs --mission 01 --seed 1 --moment --seconds 90 --out reports/listen

The renderer checks replay fingerprints and rejects a different build unless --anyway was given. Even then it refuses a divergent replay. It warms up to 13 seconds of preceding audio, marked by negative times in the event and sound logs. The raw meter includes that warm-up. Set --pack DIR for a private sound pack, --tier low for lean, or --old DIR to use a previous audio engine in DIR/client.

The renderer uses the real simulation, stage scripts, positioned lines and cue tracks. A tape without film rows uses the recorded look and an approximate chase camera. The renderer does not draw bodies or debris, so contacts that require animation callbacks use the engine's distance and time fallbacks. A recording alone cannot verify animation sync.
