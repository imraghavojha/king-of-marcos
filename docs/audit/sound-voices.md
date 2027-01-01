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

## What has to change

I listened twice to thirty packed clips on 1 January. The numbered order and keys are in `casting/old.txt`. Durations below are the pack's. These are my listening tests for the auditions.

1. Raghav's “late fees” (1) goes muffled and distant halfway through a sentence. Keep the same mouth in the same place.
2. Aadin (2) and Mohit (4) run straight through the thought. Let “that thing” irritate him and let the second thought about the door arrive late.
3. Dhruv (3) gets through three discoveries in 3.06 seconds in one hollow metallic register. He should have to look for the ladder.
4. All four “back to the truck” calls (5–8) land on TRUCK, reset, then punch ON. Change the intention and the breath between friends.
5. Aadin almost whispers “arrows” (9). Dhruv's “behind you” (10) sounds like a new accent. Keep both identities when they have to project.
6. Mohit (11) has the rhythm of a drill. Raghav (12) actually yells, but the top frays and there's no pain or scramble for air between calls.
7. The neighbour changes age and room (13–14). The student asks for something real and explains the wolves (15–16) with the same untroubled downward steps.
8. The driver's warning (17) sounds piped through a tin can. Walt (18–19) gasps at the punctuation. Rosa (20) counts beautifully but hardly reacts to the missing man.
9. The quartermaster and levy (21–22) sound like demonstrations of diction. The two men settling a debt (23) have processed bass and wait politely for each other.
10. The sentry (24), charge, flight, order and injury (26–29) sound read, even “my leg”. The plea (25) has bursts of noise on both sides. Keep the rough breath of the rally (30) without its growl swallowing words.
