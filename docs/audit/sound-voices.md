# Voice sheets

Write UTF-8 JSON to `~/.t3/king-of-marcos-assets/sound/directors/<team>/sheet.json`. Save via a temporary file and rename when ready. One array, one object per voice file, in priority order. Example using a real key from `now/voice.tsv`:

```json
[
  {
    "key": "line.raghav.all-of-them-and-the-late-fees",
    "text": "All of them. And the late fees.",
    "speaker": "raghav",
    "wants": "Get his friend to crack a smile without the guard hearing.",
    "how": "whispering",
    "distance": 0.5,
    "pace": "quick",
    "direction": "Hide a half laugh on late. No pause after and.",
    "language": "en"
  }
]
```

* Required `key` is the exact unique game key including dots, colons and case. Use the exact spoken `text`, no stage directions or model tags. Give each playable friend their own row and key. For wordless efforts use empty text and describe the sound in `direction`.
* Required `speaker` is the case-sensitive ID in `tools/audio/voice/script.py` or a stable new ID for a distinct part. Required `wants` is a short playable intention, including who hears it.
* Required `how` selects one of `calm`, `urgent`, `shouting`, `whispering`, `hurt`. Required `distance` is metres to the listener, a nonnegative number. Required `pace` is `slow`, `normal`, `quick` or `rushed`.
* Optional `direction` is free English, including breath, focus, interruption or what happened just before. Optional `language` defaults to `en` (use the spoken language code, e.g. `es`). Extra fields are preserved. Give interruptions separate keys and stems. Put overlap timing in your scene, never bake it into either take.

The casting team writes dry mono takes and a manifest outside the game. An entry in a sheet does not guarantee a usable performance. Reference status goes in `~/.t3/king-of-marcos-assets/sound/casting/READY.md`.
