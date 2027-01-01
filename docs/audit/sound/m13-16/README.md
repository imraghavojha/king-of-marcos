# Missions 13–16 · spoken dialogue

[Direction and listening notes](sheet.json) · [Proposed lines and the agreed jailer key](lines.md)

**Source** `948060b03`. Developer listening pass only. The working folder is `~/.t3/king-of-marcos-assets/sound/directors/m13-16/`. It contains the same sheet and proposals, a status manifest and `timing.tsv`. No mission, subtitle or packed sound changes.

| Mission | Keep | Redo | Words | Missing | Keys |
|---|---:|---:|---:|---:|---:|
| Bus Loop | 2 | 41 | 8 | 0 | 51 |
| Office Hours | 7 | 61 | 17 | 0 | 85 |
| Open Gym | 5 | 32 | 18 | 0 | 55 |
| First Day | 4 | 43 | 3 | 1 | 51 |
| Total | 18 | 177 | 46 | 1 | 242 |

Each row has the exact line, intended listener, action, lead-in, next beat and a note about the current take. The distance is a staging estimate in metres. The key changes only for the former jailer. `current.key` there records the shared file heard. The missing line is the surgeon’s offer to take the rope or sit with the king. The four calls for the flag and numbered queue come from [audio detail](../../../../src/client/audio/detail.ts). Mohit’s firing pins line occurs twice with one key. The window warning also occurs in mission 9 with the same Dhruv key. Use only one final file for that key.

**Evidence.** Matched the script to the current voice table. Decoded 241 files, 530.43 s in all, and heard each twice without speakers. Replayed the count, firing pins and classroom at their scripted starts. All eight fit. No picture, effects, mix or multiplayer playback was assessed. File time alone cannot tell us whether someone sounds frightened.

* At the crane, “Step onto the beams” has 1.00 s before the first active block. “Supple” ends its last active block at 3.99 s. Both exceed their nominal [speech intervals](../../../../content/missions/14-office-hours/voice.ts) of 2.95 and 3.35 s respectively. These are scheduling risks. The measurement uses 10 ms blocks within 30 dB of the strongest block in each file.
* If the master catches the player looking at the tank twice, [the bench](../../../../content/missions/14-office-hours/bench.ts) shortens the boiler fuse from seven seconds to three. “Run” ends a 3.4 s recording. Put it first. The climbing and fire warnings need to carry over noise.
* Three rows marked `inactive` have no active caller in this checkout. Mission 15 only tracks saddles for its outstanding jobs and has an empty field reminder. Mission 16 defines the dust question without calling it. Keep them out of priority batches.
* On the roof each helper slot is 2.6 units of pull apart. Multiple hands advance the counter faster. Check the spacing with more than one player. The seat question starts at 3.2 s, the bag moves at 3.91–5.25 s, and Dhruv answers at 6 s. Keep the teacher ordinary after the quiet until 11.5 s.

**Handoff.** The casting team supplies the model and references. Only auditioned choices in the working manifest may be considered for replacement. A separate listener should compare those with the current files and check the accepted ones in play. The lead handles speaker changes and pack exchange.

## Recording status

The first scene batch is queued through the shared audio lane. No new performance has yet been selected. The restart at 16:53 replaced a dead queue entry with no files. The working folder contains `round1a.json`, `round1a.log`, and the listening tools. Check for live work and rendered files there before resuming. The renderer writes `round1a/manifest.json` incrementally. At submission, references covered 49 of the 79 priority cues, with three deliveries per cue. Several supporting speakers still need casting, including the king, master, surgeon and former jailer.

Next, compare completed WAVs twice against the current files with the order shuffled. Write choices and rejection reasons into the working manifest. Hold any missing, misread or weak material. Do not replace the mission 9 window warning twice. No speaker output, mission edits or changes to the built pack.
