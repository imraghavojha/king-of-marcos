# Mission 05–08 voice direction

Source build `948060b03`, 1 January 2027. The [sheet](../../tools/audio/voice/directors/m05-08/sheet.json) and [56 suggested cuts](../../tools/audio/voice/directors/m05-08/lines.md) are ready for writers and casting. No mission edits. Exact game keys and text stay together. A separate speaker names the intended part where the game uses one ID for several people. Distances are acting targets in metres for a representative player position. Before and after describe the local action, which can branch or be interrupted.

* The four mission tables match all 300 lines extracted from these missions by `script.missions()`. The film dialogue in this group is scheduled by mission code. On the bus in 08, the page reader starts at 7.4 seconds and the prompter at 10.2, with black at 13.
* I heard all 299 available Ogg files twice in order with gaps. I heard the 20 provisional holds again grouped by part. 223 need new readings, 56 need writing attention. Mohit’s 08 `menFirst` has a fight trigger but no file in the current pack. Two other 08 keys, `hintFlats` and `hintCurtain`, have files but no mission call sites. Those stay off the recording schedule.
* In 05 the wall warning acquires an extra sibilant and the boardwalk escape sounds like repeated “runs”. In 06 the father at the wall sounds like a young woman. In 08 the prompter changes voice between the mast and low wave cues. Blind pairs of eight packed and cached plain files matched by ear on both passes, including those faults. Re-encoding alone will not cure them.
* The working folder is `~/.t3/king-of-marcos-assets/sound/directors/m05-08/`. See `manifest.json` for the recording inventory, `now0.wav` through `now24.wav` and `index.json` for the ordered listens, and `dry.key` for the two shuffled comparison reels. The writer should check text-based mouth assignments on adoption. The audio lead owns pack changes and an independent listener judges final takes. No speaker playback or in-game mix test.

## First recording batch

I rendered three readings each for 42 lines through the casting team's VoxCPM2 renderer with the shared synthetic references. `round1a/manifest.json` records the seeds and prompts. The intended roles are in the sheet. Some share an actor for auditions, including the prompter with reader, the father with Walt, and the page reader with neighbour. The reference name in each take records that substitution.

I listened to all 126 twice, shuffled with the old takes when available. Of the first 31 candidates in `original-candidates.json`, 28 passed directly and three needed a pause edit. The final bus exchange runs 2.522 and 2.667 seconds. The father's horn report runs 4.720 seconds before a reply five seconds later. I shortened only interior gaps with 5 ms fades, then listened twice at cue spacing in `check0.wav`. The unedited sources and cut points remain in the manifest. No automatic recognizer decision substitutes for the listening.

## Independent listen

The listener chose 16 new recordings and 14 existing ones. Use only the 16 in the local `reviewed.json` as replacements. The manifest records independent decisions by file. The listener kept the bus reader and declined the prompter for changing voice. After the initial review I compared nine more pause edits twice in shuffled order. Four went back to the listener. Only Mohit’s missing castle warning passed. The others still had a growl, changed register or lost the whisper.

The father’s two lines need a casting decision. The listener wanted continuity with the bright neighbour voice. The mission explicitly assigns both lines to the father, so I recommend testing an older Texan with a lighter register in the entire exchange. The other priorities are a consistent prompter, a lower Aadin and the driver's fourth count. The lead’s push instruction in `63143bc11` supersedes the original branch brief.

## Cutoff and next step

The second batch acquired the lane as usage reached 88% at 17:44 Central. I stopped the renderer immediately and the lane released. No jobs remain. One raw take of 05 `listen` was written in `round1b/manifest.json` before termination. It is unheard and excluded from the replacement list. The 236 active recording requests beyond the first 42 have no new takes. When work resumes, skip the accepted castle warning, compare that partial take blind with the other readings, then continue the remaining scene requests in `round1b.json` through the shared lane. No game pack was changed.
