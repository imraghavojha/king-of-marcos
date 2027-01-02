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

**First batch complete.** The casting renderer produced 147 dry mono WAVs for 49 priority cues, three per cue, using VoxCPM2 8-bit and invented references. I heard all 147 twice in random order alongside the current take. I then replayed the candidates in character groups and the three closing exchanges at cue time. That disqualified seven student takes and one driver take. The student suddenly sounds much younger at the table and on “There were twelve.” The roof call sounds unlike the driver at the bus.

| First round | Cues |
|---|---:|
| Independent listener and director both chose the replacement | 9 |
| Independent listener liked the replacement alone, director held it in sequence | 5 |
| No common replacement, including six independent refusals from the shortlist | 35 |
| Active cues without new takes | 190 |
| No caller found | 3 |

**Nine audio picks.** In mission 14, Mohit’s snapped cable, Raghav’s gun on the right and Dhruv’s gap. In 15, Raghav’s admission on horseback. In 16, Raghav’s torch carrier and rope, Mohit’s wall warning, Dhruv’s horse and “No. Go ahead.” None has been checked in play. These were the initial replacement files in `candidates.json` and the `selected` list in `manifest.json`.

**Still open.** No replacement cleared both passes in mission 13. The independent listener heard an even count and a jump to a younger voice at eighteen. In six blind edit tests, giving seventeen more space helped the count. Both alternate endings still sounded like a question or a fresh order. All six stayed out. See `count_trials` in the manifest. The student’s school question and thanks exceed the nominal bench intervals by 0.61 and 0.27 s. Her wolves and twelve lines change age against the existing scene. The driver’s roof call also changes age. All five stay on hold despite good individual readings. The first round had no surgeon, king or master. The stampede needs a real shout.

**Evidence and next step.** In the working folder, `manifest.json` records the 147 performances and rejection reasons, including independent decisions from `judge/accepted.json` and `judge/refused.json` at 17:24. The keep column above records first impressions only. `verify.py` checked every WAV’s length and channel count, reference path, review coverage, and applicable film windows. The per-render manifest is `round1a/manifest.json`.

## Second pass

The lead lifted the first stop and requested short batches. The original 32-cue queue entry never rendered. Its directions carry forward into smaller groups. The working folder holds each input JSON beside an output folder of the same name and a log. The sound team’s `casting/refs-v2.json` and synthetic `casting/newroles` auditions supply the local reference index `cast-local.json`.

* `roof.json` produced 36 dry takes for 12 cues. All heard twice blind, then the proposed sequence twice. The listener accepted the king’s greeting, request for hands and last promise. The teacher sounds too young. The master’s bass overwhelms his commands, the cook slips into narration and the mechanic lost to the existing take. The surgeon’s early death plea turns into a public cry and his later mourning line ran long or gained extra words. No replacement submitted for those.
* The listener heard disconnected phrases in the missing surgeon offer and the wounded king’s reply. I compared four edits twice blind against the original auditions. `linked/17-1.wav` removes 0.51 s of silence and lowers the second offer by 4 dB. `linked/12-0.wav` removes two gaps totalling 1.03 s. The independent listener accepted both edits. Use the edits instead of the refused originals. All four king lines and the previously missing surgeon offer now have independent audio picks. The manifest records the exact source takes, cut intervals and tapers.
* Casting details for the roof. Two original surgeon designs sounded too high. The alternate is the lighter unused male design from the mechanic auditions. The mechanic uses the darker voice. Check them together.
* `calls.json` was rendering when the 96% stop arrived. It completed 39 takes for 13 opening cues. I heard each twice in shuffled comparisons. Eight went into the manifest for review, two per mission. The machine shop, crane question, two stable remarks and rising lights count still sound read, too loud or out of character.
* **Stop at 96%.** No jobs remain. The working manifest covers 222 generated takes and four edits for 74 cues. All 226 files passed the metadata and coverage check. At handoff, 14 picks had independent audio approval, eight awaited review, and 165 active cues had no new recording. No in-game testing or packing. The next group is `alarms.json`, 14 retakes including the count and roof orders. The former jailer still needs a voice. Refresh the judge decisions with `log.py` before using the list and hold any pending or refused files.

Run only one batch at a time. From a checkout containing the casting renderer, set the batch to the next outstanding group. Check its log and render manifest before resuming.

```sh
C="$HOME/.t3/king-of-marcos-assets/sound/casting"
D="$C/../directors/m13-16"
batch=alarms
HF_HUB_OFFLINE=1 tools/audio/lane.sh "$C/v/bin/python" -B tools/audio/voice/perform.py "$D/$batch.json" "$D/$batch" --model vox --refs "$D/cast-local.json" --concise --minutes 5 --takes 3 --salt "m13-16-$batch" --no-check
```

Shuffle completed takes together with the current files and record two listens before revealing names. Update the working manifest immediately for the independent listener. Check identity in sequence and timing in play before integration.
