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

## Audition setup, 1 January 2027

I counted `line.` keys by the second component, retaining case, and `player:` calls separately. In pack order by volume, Raghav has 257 + 21, Dhruv 236 + 21, Aadin 226 + 20, Mohit 222 + 21. Next come student 89, quartermaster 83, neighbour 77, levy 58, driver 56, herald 48, Walt 47, reader 42, mate 40, Okafor 38 and marshal 36. The first call also needs phone. Army subtitles in the TSV can be translations. Use the words in `lines.py` and the director's language for recognition.

Source checks and copies of the cards and licences are in `casting/licences/`. The selected inference runtime is [MLX Audio](https://github.com/Blaizzy/mlx-audio/blob/main/LICENSE), MIT, Prince Canuma. Model descriptions are claims to test.

| Voice design | Weights | Upstream code | Reason to try |
|---|---|---|---|
| OpenBMB | [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2), [8-bit](https://huggingface.co/mlx-community/VoxCPM2-8bit), Apache 2.0 | [Apache 2.0](https://github.com/OpenBMB/VoxCPM/blob/main/LICENSE) | Can take a synthetic voice and a new acting direction together |
| Alibaba | [Qwen3-TTS VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign), [8-bit](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit), Apache 2.0 | [Apache 2.0](https://github.com/QwenLM/Qwen3-TTS/blob/main/LICENSE) | Explicit language, prosody and timbre direction, no recording |
| OpenMOSS | [VoiceGenerator](https://huggingface.co/OpenMOSS-Team/MOSS-VoiceGenerator) and [audio tokenizer](https://huggingface.co/OpenMOSS-Team/MOSS-Audio-Tokenizer), Apache 2.0 | [Apache 2.0](https://github.com/OpenMOSS/MOSS-TTS/blob/main/LICENSE) | Free-form acting instructions on each turn |
| Existing control | [Resemble AI Chatterbox](https://huggingface.co/ResembleAI/chatterbox) MIT with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) Apache 2.0 synthetic voices | [MIT](https://github.com/resemble-ai/chatterbox/blob/master/LICENSE) and [Apache 2.0](https://github.com/hexgrad/kokoro/blob/main/LICENSE) | Same words through the old system with one intensity setting by mode |

[Fish S2 Pro](https://fish.audio/s2/) and [Breeze TTS 2](https://huggingface.co/BreezeBlue/Breeze-TTS-2) restrict use. [Dramabox](https://huggingface.co/ResembleAI/Dramabox) uses the LTX-2 Community License. [ZONOS3 Mini](https://huggingface.co/Zyphra/ZONOS3-Mini) exposes rate, level and bandwidth controls. [Small](https://huggingface.co/mlx-community/ZONOS3-Small-nvfp4) accepts richer instructions but its compact conversion alone peaks around 41 GB on a different Mac. I excluded that one from this shared machine for memory and disk. [Maya2 native](https://huggingface.co/maya-research/maya2-native) depends heavily on speaker conditioning and cautions about short turns. These were desk exclusions, no listening comparison.

`casting.py` has descriptions and twelve original sides. The last is two stems. `audition.py` shuffles each side independently, mixes the last pair with a 380 ms overlap for listening only, and keeps the answer key separate. All dry takes target −21 LUFS with a sample peak ceiling of 0.89. The match field compares normalized word sequences. Review any disagreement by ear, especially names and repeated words. Whisper missed one of four consecutive “back to the truck” calls on the original reel.

## Running the tools

On the Mac use the isolated `casting/v` (Python 3.12, mlx-audio 0.6.13, soundfile, scipy, pyloudnorm). The existing `vtts` environment runs Whisper-small separately. The runner uses the local Hugging Face cache. Download the selected entries in `perform.MODELS` with `huggingface_hub.snapshot_download(repo, revision=rev, allow_patterns=perform.WEIGHTS)` first, plus `perform.CODEC` for MOSS. Whisper needs `openai/whisper-small` with the same patterns. The weights stay out of the game and git.

```sh
C="$HOME/.t3/king-of-marcos-assets/sound/casting"
P="$C/v/bin/python"
D=tools/audio/voice
"$P" "$D/perform.py" "$C/opening.json" "$C/opening" --refs "$C/refs.json" --validate
tools/audio/lane.sh "$P" "$D/perform.py" "$C/opening.json" "$C/opening" --refs "$C/refs.json" --takes 3
tools/heavy.sh "$P" "$D/test_perform.py"
```

Use one directory per batch. Rerunning the same command resumes from saved WAVs and transcripts. Change `--salt` for new seeds and keep old batches in separate directories. For the fight sheet, `alternatives` is an optional array with `direction` and/or `pace` overrides for take two, three and so on. `--concise` uses only delivery and direction when a reference is present. Wordless efforts, inactive rows and missing roles are explicitly deferred. `--no-check` postpones transcription to a separate lane run of `recognize.py manifest.json` in the existing vtts environment.

For the blind comparison, redirect `casting.py` with no arguments to a sheet, render three takes with each of `--model qwen`, `--model vox` and `--model moss` without references, then run `audition.py OUT QWEN_FOLDER VOX_FOLDER MOSS_FOLDER` with sibling directories. For the actual first side only I included three old-system controls as well, via the extra shuffle in `casting/listen.py`. Their slow MPS run stopped after the first side. No controls from the old system on the other eleven. MLX memory grew to 32 GB on the first Qwen run. Exhausting generators and bounding the cache held the resumed batch to 6.3 GB reported peak in MLX. Do not revert to taking only the first yield.

## Decision and evidence

**Developer tested, failed as a complete replacement.** On the casting branch, `daadbf976` through `ba64efd24` rendered all 117 full-comparison stems plus three Chatterbox controls. I heard the twelve shuffled scenes twice before opening the answer key. In `casting/blind/` the WAV number is the side, `notes.json` holds one-based choices and every rejection, and `answers.json` maps slots to original files. The pairs at the end overlap only in the reel.

| Side | Closest slot | What I heard |
|---|---|---|
| 01 deposit | Qwen 6 | Quiet reproach under his breath. Other takes had clicks, a growl or an audible change of room. |
| 02 street | Vox 8 | Two quick projected attacks, no waiting for the return fire. |
| 03 sprint | Qwen 4 | Small intake after the first thought. Still too clean. Better panting came with an extra word. |
| 04 pain | Vox 8 | Catches before “don't”, then goes too high. |
| 05 hidden fear | Qwen 6 | Air escapes on the first yes, he hurries through the second. |
| 06 door | Vox 3 | Tired catch, little drawl. |
| 07 knight | Vox 6 | Hoarse, older, accented command. This is the marshal's anchor. |
| 08 whisper | Qwen 3 | Hissed and hurried, still partly voiced. |
| 09 Duck | Qwen 8 | Abrupt, short and intelligible. |
| 10 fork | Qwen 7 | Laugh starts too early but sounds involuntary. |
| 11 father | MOSS 2 | The memory turns into another thought without resetting. Thin recording. |
| 12 lock | Qwen 4 | Exasperated exhale and convincing cut-in. Slightly crushed answer. |

Qwen came closest on seven scenes but changes identity even within the same description. Use it to invent a calm voice, then give that synthetic sound and a performance direction to VoxCPM2. MOSS regularly added a hum, dead air, a syllable or a change of room. Its one good long line did not justify restoring those weights when the shared cache was cleared. All three ran on this Mac via MLX. Whisper-small ran in MPS.

`casting/READY.md` and `refs.json` list the four friends and twelve supporting roles. The individual descriptions are in `casting.py`. I heard both alternatives twice for each reference. The marshal's two calm designs failed and his order was used to build the four other modes. The independent listener in `judge/casting-trials.json` kept only Raghav urgent and whispering and Mohit urgent and hurt. Every shout failed. Aadin sounds like a child when pushed. Most whispers have tone and the mate changes accent. These files are working references for experiments only.

`cd64c331e` made the opening test from the 01–04 sheet. Three takes each of four lines per friend plus ten shorter edits for the engine dying in the overpass scene. The originals all exceeded the 1.5 s window. `casting/tight.py` kept consonants around internal gaps and used ffmpeg atempo only when still too long. Exact cuts, speed and duration in `engine/manifest.json`. I listened twice to all 58 and Whisper checked the 48 originals. At 16:48 `judge/opening-winners.json` preferred new engine edits for Raghav and Dhruv and Dhruv's kitchen direction. Six old takes won and seven keys had no winner. The actor test does not establish timing, mix or fit in play. Nothing was packed or installed.

## Handoff

Ready to merge through `167652b0d` as production tools and evidence. Six offline tests passed. All five active director sheets parse. A second pass over the same 48 Whisper transcripts removed twelve false alarms from curly apostrophes. Fourteen disagreements remain, including a missing “no”, a “Nope” heard as “Mop”, and homophones of “whose”. The local `casting/manifest.json` initially indexed 338 takes and edits. It refers to per-batch manifests for exact settings and to the shuffled reels for listening. No finished voice pack. The directors are making their own additional batches after my first sixteen keys. Do not render those batches twice.

The first reference index stays fixed for the directors. The alternate `casting/refs-v2.json` uses a second, lower Aadin and shorter delivery prompts for the twelve refused modes. `167652b0d` produced 51 retakes in `casting/recast/`. I heard all three variants twice in shuffled order (`retest/notes.json`) and checked transcripts with Whisper. Aadin's engine plea now fits at 1.4551 s, Mohit's at 1.2802 s. The words stayed the same, punctuation changed to keep the breath running through the four refusals. Aadin's urgent voice catches at the right point. Shouts still fall short and the whispers still have pitch. The independent listener chose new performances for all five opening retests (`judge/retry-winners.json`). The latest `judge/references-winners.json` retains seven retaken delivery references, in addition to the four kept earlier. `casting/refs-listener.json` contains only those eleven. All four shouts and Dhruv's whisper remain refused. The combined manifest now covers 389 files.

The separate `refs-extra.json` adds three calm-only options for missions 9–12. I twice compared sixteen unused Qwen designs in shuffled order (`spares0.wav` through `spares2.wav`, one-based positions across reels, key in `spares.json`). For kellamGuard, slot 11 was too old for Raghav but has a tired sigh suitable for the guard. For mason, 16 has the clipped consonants of a different adult. For pubCaller, 14 goes very quiet and leaves space for the other end of the phone. No independent listen or other modes yet. No one in refs-v2 uses these anchors.

At handoff no casting job is running or waiting. The extra Qwen batch finished all 34 calm candidates for 17 roles in `casting/newroles/`. I heard both takes twice for kellamGuard, mason and pubCaller. The new guard's sigh is more convincing, the mason's accent weak and the caller quieter. The picks are slots 1, 2 and 2 respectively in `newblind/notes.json`. They are provisional and separate from the earlier alternates. The remaining 28 clips are unheard. No Whisper pass on this design batch. The final local manifest indexes 423 files. Next listen twice to the remaining pairs in `newblind/`, make four other modes from the usable anchors, then repeat the five refused friend deliveries. No game pack changed, no in-play verification. The owner superseded the original no-push rule for code and text.
