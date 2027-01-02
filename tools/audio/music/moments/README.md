# Four coats on the rail, the mission moments

[Spotting and old-take notes](PLAN.md). The theme team supplied the tune and the measured room. This pass uses the four players in its palette. These tools render off line. They leave the installed packs, shared cache and runtime alone.

Use the existing audio venv. The player reads the prepared pitch indices for reso, piano and celloSolo in the audio cache. The two MAIR front channels go under room in the team folder as M01_S03_FL.wav and M02_S03_FR.wav. Their [source folder](https://github.com/APL-Huddersfield/MAIR-Library-and-Renderer/tree/ef37a42552e6b17d94611856cbd3404e308e10f5/MainArrays/2ch_ORTF) is part of the credit. The author and licence records in hand_in.py travel with any pack made from these sounds.

From the checkout root, with the original team directory available, run one at a time.

```sh
export MOMENTS="$HOME/.t3/king-of-marcos-assets/sound/moments"
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
P="$HOME/.cache/kingofmarcos-audio/venv/bin/python"
D=tools/audio/music/moments
tools/heavy.sh "$P" "$D/render.py"
tools/heavy.sh "$P" "$D/picture.py"
tools/heavy.sh "$P" "$D/bank_check.py" flight turns sunRun eightBelow
tools/heavy.sh "$P" "$D/hand_in.py"
```

Render and picture accept individual cue names. The alternate stage film is stageFall-mock. To recut the source films use prepare.py with the same interpreter and heavy runner. It takes clip names from its LAB table, trestle or mast. It searches the local reports, the main project reports and sibling worktree reports. Set R to the original project’s reports directory and W to the worktrees parent to redirect the search. The named report folders include date stamps, so keep the extracted source directory to repeat an audition elsewhere.

## What goes into the pack

The section header and named floating-point WAVs in music per cue match the inputs to tools/audio/pack.py. A quarter-gain export preserves the packer’s gain convention. The full mix in 0.all.wav is for listening only. Allow the written rests. NearEnd reserves enough time for a late player to catch the chain without replaying the initial ram. Section headers count musical time, including rests. The files include another 3.5 seconds for tails. The low bank folds lead into bed and pulse into power.

The review films use the gains from spotting.ts at the corresponding signals. Listen to the full game separately for load latency, ducking, other cues, voices and effects. A level rise in decoded AAC measures the attack in that film. An event selected from an obscured action or a lab step remains an inference, however precise the number. A player may delay the wave, look back later, or take longer at the bridge. The music never drives the simulation.

## Coverage

The quiet-score part covers stair in 01, handhold in 02, spoon in 03, away and awayEnd in 04, homeSide in 06, understudy in 08, candle and list in 10, keepPlace in 12, trade in 13 and stand in 16. All the other big-moment cues are here. At the bench in 14, big/rule and big/end intentionally cut the music. Leave the master's question, the silent answer and the prisoner to the room.

## Credit

D. Smolken’s Shinyguitar and Kamila Borowiak’s cello from Karoryfer and bigcat, and Versilian Studios’ Knight upright and frame drums from VCSL, are CC0. The response of St Paul’s Hall in Huddersfield comes from Hyunkook Lee and Connor Millns’ MAIR, ORTF S03, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The response was aligned, filtered, shortened, attenuated at the direct arrival and convolved with each part. Keep this credit and the source link above. Source notices and licence texts were retained on 1 January 2027.
