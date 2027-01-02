# The new score in the game

1 January 2027, pack `built-5`. Put together and measured, **heard by nobody in the assembled game**. The judge heard each piece alone or in an excerpt.

## In

| Cue | Sections | Where |
|---|---|---|
| theme | 0, 1, 3 of the new four | the title, quiet stretches among friends |
| victory | 0, 1, 3 | after a goal, the end of a mission |
| defeat | all four | when you are down |
| water | all three, the render the judge heard (its director has a later one) | 5 |
| airPocket | 1 | 5, the room slides |
| cables | 1 | 14, out on the rope |
| outGlass, sunRun | 1 each, one after the other as they were heard | 15, the ride |
| candle | 1 | 10, the light |
| keepPlace | 1 | 12, spark and banner. Low folds its two hands into one layer |
| spoon | 1 | 3, the sign leans |
| mastFall | the new stageFall | 8, the burning mast only |

## Old, although something new was accepted

* **finale, all seven.** 2 to 4 were refused, and it always plays from 0 to 6: new ones would stand beside old ones at two seams nobody has heard.
* **flight (11).** It follows kerb directly. The new kerb was refused, and the new flight after the old kerb was never heard.
* **stageFall at the other fall of 8.** The judge: "Fire film only." So the mast has a cue of its own, `mastFall` in `src/client/audio/spotting.ts`. A pack without it plays stageFall there, as before.
* theme 2 and victory 2 were refused and are left out, so these two have three sections instead of four.

## Seams

Every pair of sections that can meet, in both banks, as the game decodes them: [score.json](score.json), old and new.

* theme, victory and defeat: each new section dies away to below −70 dB before the next begins. No click: the step at the seam is at least 19 dB below the steps the music makes around it. The old sections played through the seam, **so there is now a breath of silence between two sections.** With three sections after one another in the title one will notice it.
* The judge heard theme 0, 1, 2 in a row. The pairs with 3, and 3 back to 0, are measured and not heard.
* water: every section begins and ends in silence. The third is 5 to 6 dB quieter than the other two (−37.5 against −32.6 and −31.1). It was accepted like that.
* The single pieces stand between silences. Their edges are being measured.

Loudness of each cue is brought to the same target the old one had (`CUES` in `tools/audio/music/cues.py`), one gain for the whole cue.

## Build and check

```sh
P=~/.cache/kingofmarcos-audio/venv/bin/python
$P tools/audio/exchange_score.py build OUT/audio                   # after exchange.py build
$P tools/audio/exchange_score.py prove BASE/audio OUT/audio [CUE…] # untouched cues byte for byte, seams into score.json
```

It reads the accepted files from `sound/exchange/judged`, a copy made on 1 January because a later render of the same pieces writes over the originals.

## Radio and sounds of places: not in

The judge accepted 11 radio tracks and 9 pieces for places. The game has no radio and no player for music at a place. The plan in [sound-radio.md](../sound-radio.md) needs a new key, a station in the state of each car, a new version of the save and network format and two more voices in the mixer. That is a feature for the lead to decide, not loading, so nothing was added and the pack does not carry 20 unused files.

Licences, from the pages kept beside the files: 18 of the 20 may be used worldwide (17 CC0, "Puer natus est" released by its owner). **Two are free in the United States only and should stay out of a worldwide release until that is settled:** "Haratanaya Sree" (Veena Kinhal) and "Simple Gifts" (US Army Old Guard).

Six signals for the army (bowl, summons, east-watch, crossing, about-face, embers) were accepted too. They were not in the order and are not in the pack.

## Credits

[tools/audio/CREDITS.md](../../../tools/audio/CREDITS.md) names everything that went in. New is the hall, MAIR by Hyunkook Lee and Connor Millns, CC BY 4.0, which has to be named. The instruments are CC0. Do not run `credits.py` as it is: it writes the page anew and knows neither the hall nor the newer voice models.
