# The new voices in the game

1 January 2027, `t3/new-voices-and-score-into-the-game`. Put together and measured, **heard by nobody in the assembled game.** Each take was heard alone by the judge and by its director, never with the effects, the score and the other voices around it.

* [What goes in, what is held, what stays, what waits for the judge](voices.md): per line the file, the words, who accepted it and why ([data](voices.json)).
* [Every line of every mission and the take it plays](missions.md) · [loudness, gain, length](levels.json).

## The pack

| Folder | What is in it |
|---|---|
| `built-3` | the old pack, not touched |
| `built-4` | the 123 voices, **and by my mistake the new score as well**: theme (3 sections), victory (3), defeat (4), water (3), airPocket, cables, outGlass, sunRun, candle, keepPlace, spoon, and the new file mastFall. Written before its seams were measured, heard by nobody in the game. Not to be released; it stays as it is because tests read it |
| `built-5` | the pack to take: the voices and the score. The score counts as handed over only here, see [score.md](score.md) |

Link `assets/built` to one of them. **`built-3/audio` is a link into an installed release:** a plain copy of it would have been written through. In the newer two the audio folder is a real one, the rest are the same links.

123 takes are in: 116 replace a recording, 7 lines had none. 2,212 other voices and all effects are byte for byte as before (`exchange.py prove`), and so are 33 of the music cues (`exchange_score.py prove`), `soundpack.py` is green.

```sh
P=~/.cache/kingofmarcos-audio/venv/bin/python
$P tools/audio/exchange.py decide                       # judge and directors -> voices.json, voices.md
$P tools/audio/exchange.py build BASE/audio OUT/audio   # OUT: a real copy, never a link
$P tools/audio/exchange.py prove BASE/audio OUT/audio
$P tools/audio/takes.py --write                         # which mission plays what, what is missing
```

`pack.py voice` bakes the old takes again: run `build` after it. It leaves the score in OUT alone, which is `exchange_score.py`'s.

## Held, and why

What has to be heard or recorded is one list: [for 7 January](voices.md#for-7-january).

* **22 calls of the friends and 3 of the friend on the phone** (`player:…`, crew lines), although the judge accepted them: their director writes "Do not mix voices across a character without a continuity listen", and nobody has made one. The lead decided on 1 January that they wait for it. To let them in afterwards, take the line `elif a['team'] == 'fight'` out of `decide` and build again.
* **Six takes of the night guard in 9.** They are a man, the twelve other lines are a woman's voice. The judge asks for the same worker throughout the building. The lead decided the same.
* Held as the directors ask: four of the student in 14, the driver's cable call in 13, Dhruv's engine plea.
* Aadin's "Let's check downstairs" is the judge's choice, not the director's: [sound.md](../sound.md) lets the judge name the winner of the five retakes.
* The jailer of 16 has no recording of his own yet. His key stays, or the line would fall silent.

## Words

No line in the code had to change. All 123 takes speak the sentence the game has today: the directors' rewritten lines were proposals and were not recorded. Keys and captions are as they were, so replays are not touched. Two engine pleas in 1 differ from the caption in punctuation only ("No no no no, come on!").

Whisper wrote down all 121 takes with words. It confirms the English ones apart from homophones, names (Kellam, Vega) and three it does not get: Okafor's "They're four watts" comes out as "Therefore, what", "They hit the flag" without "They", and "Mohit, stop walking" as "Moe". The judge heard the watts clearly. In the foreign calls it stumbles over six: `calm:household.calm.10`, `calm:orsola.wait.10`, `v:guild.charge.20`, `v:guild.spot.10`, `v:household.taunt.10`, `v:orsola.spot.10`. No fluent speaker has checked any of them.

The `text` of soldiers' calls in the pack is an English summary shared by several sentences. Nothing shows it on the screen, it only spaces out repeats, so it stays.

## Loudness

Each take against the same speaker's other lines (soldiers: the same call of the same contingent): integrated loudness after BS.1770 brought to their median, gain only, true peak at most −1 dB before encoding. 118 of 123 lie within 1 dB. Five stay 1.1 to 2.3 dB below because a peak is in the way, all quiet ones: Dhruv's "Don't. Don't shoot", "Let's check downstairs" and "They're behind us, too", Mohit's "I did stop", a pilgrim's whisper. Largest peak after encoding −0.7 dB.

New takes are often longer, up to 1.4 s. All with a known window fit it, and the three new engine pleas in 1 now fit their 1.50 s, where the old ones ran over. Four begin with about half a second of breath: "I'm not stopping" (Dhruv), "Give me that list", "Somebody has to go up the ladder", "Don't move. Don't even—". That is how they were accepted.

## Still without a recording

"Hey! Take the sedan!" (1), "Cut the ropes by the lamps!" and "Watchtower! Up the lit ladder!" (4), "Are you smiths?" (14).

## The telephone in 1

Left out. The three accepted pieces (`directors/m01-04/phone-edits/breathe1`, `breathe2`, `slot3`) work only together and only with another picture. What `src/client/stage/film/scenes/wake.ts` needs:

| | now | needed |
|---|---|---|
| "Hey. You up? …" | 4.15 s, 2.00 s long | 3.466 s, 2.269 s |
| "There's people walking on it. …" | 6.35 s, 1.45 s | 5.851 s, 2.000 s |
| "Why are there horses …" | 7.95 s, 1.35 s | 7.956 s, 1.344 s |
| the line goes dead | 9.30 s | 9.30 s |

He takes the phone at 3.08 s and has it at his ear at 4.35 s, so the first word would come 0.9 s too early: he has to be quicker, or hold the set away from his ear and let us hear it there. The captions move with the three lines. The pieces are dry and still need the telephone filter. `tools/audio/sfx/film.py call` runs again since 1 January (it gave the filter an argument too many).

## Tests

On the build of 1 January, 21:10: types, all of `tools/audio/listen` and the audio tests in `tests/client` are green. `exchange.py prove` and `soundpack.py` (6,289 pieces) are green on `built-5`, and `built-3` has the checksums it had before.

Four tests of how missions run were red in a run that ended before 20:30 (141 of 145 passed): `quiet-hours.test.ts:266`, `still-water.test.ts:555`, `:1372`, `:1750`. This branch changes only the sound of the client, and the run was before the last merge of `build`. Not repeated since.

## Films with sound

180 s each from the first second, lab pilot, seed 1, Low, pack `built-5`, game build `15e16fc4-462573c4`. They and their logs are in `sound/exchange/films`. No page errors. Read from the log (take, second) and the picture (caption); **nobody has listened to them.**

| Mission | New lines, second, caption in the picture | New score |
|---|---|---|
| 1 | "Duck under it! Keep going!" 122.5, "Get under the shutter!" 147.0, both shown. A pilgrim's "Via!" 87.9 and a cry 158.0, which have no caption | none: this stretch plays approach, stair and combat, which are old |
| 5 | "Mohit, stop walking when I stop." 30.6, "I did stop." 33.3, "My cousin worked here. …" 34.8, "Is there water under us?" 134.7, "Get off the wall. Get off the wall!" 141.7, all shown | water 14.6 to 86.4 and 132.9, airPocket 141.6 to 166.3 |
| 9 | "They’re not aiming at us. They hit the flag." 15.8, "Kellam roof? Nobody’s landing in this wind, honey. …" 77.4, both shown. 14 calls and cries of soldiers between 10.0 and 139.3, which have no caption | none: combat and dread, which are old |

So no film shows the new theme, victory, defeat or the pieces of 3, 8, 10, 12, 14 and 15 in play.
