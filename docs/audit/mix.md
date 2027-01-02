# Shared mix follow-up

[First pass and exact reproduction windows](sound-mix.md). Baseline is 90c9438d9. Code through ec6fcaa0e passed 60 focused tests and the type check. Its horn suppression is too strong. An announced threat must still reach the ear. Do not integrate that version alone.

1. Every local round needs its own close attack. See fight.ts, focusOf in mixer.ts and ATTACK in dsp.ts. Compare the first 41 ms of all eight shots in m13rain from 16.53 s. Use matched replays with the same game gain and the same events. Measure RMS of the local attack relative to everything else, in dB. The logged source gain alone is insufficient.
2. A direction takes priority. At the audio clock a new horn can wait up to 1.5 s for the words, then play low and recover. Preserve the timing of film horns. A horn already sounding must duck. Test short and long lines, picture cues, both sample rates and overlaps. Compare m9start at 15.82 s.
3. Captions belong to admitted lines. Inspect the line layer outside the HUD through the captive view, skips, asset decode and speech expiry. Check that the displayed line follows the words, including shouts that miss their turn.
4. Keep rain, wind and street tone across the cut. Keep the speaker alive at natural release, silence only film dialogue on skip. Ensure urgent shouts interrupt conversation and stale calls disappear before the UI sees them. Listen for repeated lantern, murmurs, skid and masonry. Code and remaining cases are in the first pass.

The review recordings are in local reports/seen* across the review worktrees. Their JSON has keys and positions, not a simulation recording. tools/play/sound.mjs records with keys, tools/audio/listen/recording.mjs takes a lab recording with replay checks. Both must be muted. Recheck by ear twice. No independent acceptance.

**Repair.** 4980ba78d replaces both ways a horn could be suppressed. The mixer reserves the slot and the worklet defers the read head, capped at 1.5 s, or plays a picture horn immediately. During speech the level is 0.32, with a 180 ms recovery. Six failures on the old worklet and 20 passing checks with the new one, including short/long lines and film horns at 44.1 and 48 kHz (reports/mix/checks/old-horn.log, horn.log). The UI now waits until the audio update has accepted or expired the event before showing its fallback. A WeakSet keyed by that event prevents stale captions without blocking later repeats. All nine handover tests pass (expiry.log). Types clean.

**Level transitions.** 0d293b18a begins the reduction on sustained sounds up to 60 ms before the scheduled line and glides over 12 ms. New competing hits enter quietly from the first sample. A steady 22 Hz note failed the advance check before the repair. Now all 20 horn, focus and handoff tests pass, including sample-to-sample slope through speech onset. Types clean.

**Attack measurement.** tools/audio/listen/attack-replay.mjs replays a subset of the reviewers' sound logs through the actual game mixer and worklet with stock decoded samples. First take, fixed seed, original event times and logged trims for the competing sounds. Mono. No score, room, moving listener, surrounding world, or randomized takes in this experiment. Separate passes silence the other sample buffers while retaining scheduled starts. Their limiter and adaptive EQ run separately. These are comparative RMS levels in that controlled replay, not isolated tracks of the finished film. Local results in reports/mix/{before,after}/shots.{json,wav}. On m13rain the median 41 ms local rifle margin over the other selected events at the first eight attacks went from −0.8 dB to +17.9 dB. Smallest was −3.6 dB before and +8.1 dB after. Heard both twice. The rifle has distinct strokes now and the horn still comes through.

Reproduce with the audio cache in place, a complete baseline source directory at 90c9438d9 as OLD and the review log as LOG.

```sh
tools/heavy.sh node --experimental-strip-types tools/audio/listen/attack-replay.mjs "$LOG" reports/mix/before "$OLD"
tools/heavy.sh node --experimental-strip-types tools/audio/listen/attack-replay.mjs "$LOG" reports/mix/after
```
