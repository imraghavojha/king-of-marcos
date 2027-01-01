# Game films with sound

Developer tested on 948060b03, simulation and city 1aebd74c-592cb6ca. The implementation brief asked for a tool alongside the review round. No gameplay or asset changes.

## What changed

- A `play.mjs do --film` shot gave a silent film. An audio-only replay could approximate the listener and miss animation contacts. [sound.mjs](../../tools/play/sound.mjs) runs the game's lab page, worker, stage, camera and final stereo mixer together. [Commands](../../tools/play/README.md#film-with-sound) cover keys, a new pilot tape or a clip of an existing one.
- A live MediaStream would continue during slow screenshots. Instead the muted page uses its own audio=file output on a 48 kHz OfflineAudioContext, stopping at each absolute picture boundary. Exact sample counts avoid accumulating render-quantum rounding. One frame per step, 30 fps. This measures game-time sync, not real-time performance.
- Shared commands, logs, MP4s and tapes are in `~/.t3/king-of-marcos-assets/sound/film-with-sound/`. Local evidence under `reports/sound/`. No speakers.

## Measured in the final MP4

Mission 05, lake, seed 1, Low, 768×432, standing at (884, −37.58, −518). Use the [film command](../../tools/play/README.md#film-with-sound) with `--mission 05 --act lake --tier low --size 768x432 --keys "rmb 1; rmb+lmb 0.1; wait 30; wait 30; wait 30; wait 29; rmb 1; rmb+lmb 0.1; wait 1.8" --out reports/sound/sync.mp4`.

| First flash, zero based | Video time | Decoded attack | Audio minus video |
|---|---|---|---|
| 32 | 1.066667 s | 1.036667 s | −30 ms |
| 3635 | 121.166667 s | 121.135667 s | −31 ms |

- [sync.mjs](../../tools/play/sync.mjs) reads frames 32 and 3635 in this take. Saw the first flash at the left of row two in both strips, a frame after the HUD changed. Decoded stereo AAC from the beginning. Onset is the first 1 ms RMS bin at least 6 dB above the maximum from −120 to −70 ms and within 18 dB of the local peak. See `sync-proof.json`, `sync-{32,3635}.jpg` and matching CSVs. Both offsets below 50 ms. Check the frames again on another take.
- [Calibration test](../../tools/play/sync.test.mjs) measured 10 ms and rejected 80 ms. The first trial, mission 03 lane at (2660.57, −32.29, −328.23), showed a pistol flash but the fight was too loud for this isolated-attack test. Kept as `smoke.mp4`, excluded from timing.

## Opening films

Seed 1, Low, 960×540, lab pilot from zero. Tool commits a7d217dfa to 29f7a0ddd. Watched sampled pictures and action windows, listened through the full tracks without speakers. All three MP4s have 5,400 frames, zero start times, 180 s each of H.264 and stereo AAC at 48 kHz. No replay divergence.

- `01-quiet-hours.mp4` — phone by the bed, instructions audible above the steps, then the garage. Saw and heard rifle fire at 156–158 s. The three-minute cut ends during a line. After an interrupted queue I encoded the existing 5,400 JPEGs and 34,560,000 PCM bytes with the same ffmpeg options.
- `05-still-water.mp4` — dock dialogue and steps, then the alarm and shots around 62–68 s. Heard the line about the glass at the bandstand as the hall flooded around 150 s. Saw the camera briefly behind broken roofing at 155 s. Stage and camera reviewers should check the transition.
- `09-top-down.mp4` — a heavy impact at 48 s during the rooftop ladder sequence (146.14, 9.23, 52). The falling structure is out of view. The phone repeatedly rings over the neighbour in the office from 155.6 s. At 174 s (138.47, −3.73, 67.51) the words are harder to follow. Check the call level with the sound team.
- The shared Vite cache reported an outdated dependency (504) once in 01, five times in 05 and once in 09. The logs did not name the resources. No obvious gap heard. 90e3b8930 adds resource names and checks track lengths after encoding.
- `clip.mp4` — replayed 01 from 153–159 s with the shared 90e3b8930 recorder. Both streams 6 s from zero. Matched ticks, acts and rounded positions on all 180 frames against the opening film. Heard the mechanic and rifle. Mixer logs put the three close shots at 3.200, 4.200 and 5.701 s relative to the cut in both runs. The mechanic line was scheduled 35 ms later in the cut. Replaying a tape makes a fresh mix, so individual variants and timing can change.
- All tool commits ready for review. No jobs left running. Next, an independent reviewer should repeat the isolated shots on High and check the first and last flash against the decoded audio. Only Low has the long sync measurement.
