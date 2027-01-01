# Fight score

First listen, build 948060b03, section zero from the installed bank, all layers. Second pass from 4 s.

| Cue | Where the director asks for it | What I hear |
|---|---|---|
| approach | More than two in the host or tension over .16, after the mission and rest exceptions | The same low knock with little taps already sounds like a fight. No space to draw nearer. |
| combat | Peak, lift or usually tension over .42, alternating with seven | Choir, strings, brass and a drum roll rush in together. The beat is buried. |
| chase | 11 under pressure or in a vehicle | Bright guitar strikes at fixed intervals keep coming back over a busy chug. |
| captains | Other boss types including the judge in 10 and surviving captains in 16 | Vowels fill every gap and I lose the count. |
| champion | 04, initially on horseback | Sweeping strings and brass make a parade. I hear no change of gait. |
| herald | 08 on stage | The high clang in triple time keeps landing at the same level, right where a line should cut through. |
| archivist | 12 in the dark | More choir, now with bells. A constant mass of sound under a man who hunts by ear. |
| king | 16 after the single question cue, if installed | The choir is as thick as the captains' and the low attack disappears in it. |
| stadium | 04 under pressure outside the duel | Guitar over snare and strings sounds like the chase slowed down. No sense of the width of the bowl. |

The boss check is within 60 m and over .2 tension, held 12 s after contact. A fight has no fixed duration. After six seconds of fighting the director remembers pressure for seven seconds. It allows 2.5 or 14 seconds of fade if pressure eases. A champion can spend a minute mounted before falling automatically. Films, being downed and scripted edits take priority. For example midnight in 04 cuts to the mast sequence and higher in 11 goes to kerb. Warnings hush for 4 or 9 s, first and worse lift for 14 and 22 s, finish and after hush for 6 and 13 s.

The drum build can expose pulse alone for 7 s, then add bed for 5 s. Other builds open on bed with lead held back and power closed. Peak can drop to pulse for 2.6 s, break for a bar or open all four. Few pursuers suppress lead and power, clearing shuts power and nearly removes pulse. Every eighth busy bar eases. Goal, relief and listening change gains continuously. Low tier folds lead into bed, pulse into power. The director schedules the next start on a bar and lets the previous recording ring over it.

## Handing over · 1 January

Developer tested on top of 948060b03. Tools in [music/fights](../../tools/audio/music/fights/README.md) and the ordered bank change through e06c39d90 are ready for review. No pack installed. The first 8 bars of each cue and its drum mix are in `~/.t3/king-of-marcos-assets/sound/fights` as *.demo.wav and *.drums.wav. I heard them off speakers. The shared fill and the coasting chase needed changes. The score now has a driving foot through chase gaps, different endings, a quieter lead in four cues, and US Army roll fragments in captains and stadium. The archive says public domain in the US. For other territories see the omission option in the README.

Playback used to skip ahead on lifts and repeat after two other sections. Combat and chase now each have five 20-bar performances (333.33 s), split for memory. Preserve ordered on all ten entries per cue when replacing the arrays. An ordered splice keeps the lead up. All 17 music tests passed including five uninterrupted minutes with a lift and no internal fade. Type check passed. See phrase.log and type.log in the team folder. Mission 04, seed 1, The bowl, from 0 to 85 s, dry replay build 1aebd74c-592cb6ca, no divergence or clips. Under the old score schedule approach started at 3.07 s and champion at 7.97, still playing at 85. Tape and log in reports/fights/dry. No gun in that tape. A first mission 01 run hit the quick lane timeout before making a tape.

**Stopped before rendering.** The background shell exited with status -1. At 17:45 both 2348 and 31889 were gone, with no queue entry, replacement worker, render log content or final output directories. Only the pilots exist. The lead's 88% usage stop is in force, so I did not requeue. Next, when work resumes, check for a replacement worker and run the following once from this worktree with its asset and node_modules links intact.

```sh
F="$HOME/.t3/king-of-marcos-assets/sound/fights"
P="$HOME/.cache/kingofmarcos-audio/venv/bin/python"
export PYTHONPATH=tools/audio PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
tools/heavy.sh sh -ec '"$1" -m music.fights.render combat chase champion approach captains herald archivist king stadium && "$1" -m music.fights.listen' sh "$P" > "$F/render.log" 2>&1
```

Next check render.log, music/<cue>/bank.json, pack/{low,medium-high}/<cue>.bin, listen/*.wav and reports/fights/live. Reels and the new private pack have not been heard yet. The first manifest.json lists the 18 pilot files only. Once all levels are metered, the reel run replaces it with the final bank catalogue, pilot listening notes and any replay errors. Run soundpack.py, update notes.json after final listening and regenerate with python -m music.fights.manifest. The lead owns pack exchange and an independent listener decides.
