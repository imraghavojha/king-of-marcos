# Shared mix follow-up

[First pass and exact reproduction windows](sound-mix.md). Baseline is 90c9438d9. Code through ec6fcaa0e passed 60 focused tests and the type check. Its horn suppression is too strong. An announced threat must still reach the ear. Do not integrate that version alone.

1. Every local round needs its own close attack. See fight.ts, focusOf in mixer.ts and ATTACK in dsp.ts. Compare the first 41 ms of all eight shots in m13rain from 16.53 s. Use matched replays with the same game gain and the same events. Measure RMS of the local attack relative to everything else, in dB. The logged source gain alone is insufficient.
2. A direction takes priority. At the audio clock a new horn can wait up to 1.5 s for the words, then play low and recover. Preserve the timing of film horns. A horn already sounding must duck. Test short and long lines, picture cues, both sample rates and overlaps. Compare m9start at 15.82 s.
3. Captions belong to admitted lines. Inspect the line layer outside the HUD through the captive view, skips, asset decode and speech expiry. Check that the displayed line follows the words, including shouts that miss their turn.
4. Keep rain, wind and street tone across the cut. Keep the speaker alive at natural release, silence only film dialogue on skip. Ensure urgent shouts interrupt conversation and stale calls disappear before the UI sees them. Listen for repeated lantern, murmurs, skid and masonry. Code and remaining cases are in the first pass.

The review recordings are in local reports/seen* across the review worktrees. Their JSON has keys and positions, not a simulation recording. tools/play/sound.mjs records with keys, tools/audio/listen/recording.mjs takes a lab recording with replay checks. Both must be muted. Recheck by ear twice. No independent acceptance.
