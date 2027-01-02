# Quiet score · spotting notes

Source build `948060b03`. Times below are seconds. The numbers come from the mission steps and `src/client/audio/{spotting,music,picture}.ts`. They describe the music's opportunity, before loading time, lost focus, a film, a player going down, or a picture hush. `big/` is implicit. A take can end on any bar in director play and at any instant in a scripted scene. The layer names describe faders. A bed can be a single pluck.

| Cue | Where and how long | What the player should feel and where silence wins |
|---|---|---|
| dread | Low pressure without hope, including 01 after waking. Up to two 34.29 s sections then 25–60 s out. A late build can wait 40 s. | Home is intact and somebody has been here. Leave the gutter and the dogs room to contradict the guitar. |
| library | 12 outside combat, up to two 35.56 s sections then the same rest. | Someone can hear the page move. Silence wins most of each section, especially after a high piano note. |
| water | 05 outside combat, up to two 38.40 s sections then the same rest. | A second boat answers the first. Keep the hull and far oar audible between replies. |
| question | 16 king in range, one 32 s question before king while threat holds. Boss memory lasts 12 s. | He knows a tune belonging to the friends. Let him run out of things to say before the fight. |
| quarter | 03 quartermaster nearby and dangerous, 18.46 s variants while engaged plus boss memory. | He is counting people even as he fights. Break the count and let his warning through. |
| seven | General battle alternating with combat after six sections, 19.09 s except the 25.45 s turn. Missions 04, 11 and 16 choose other battles. | Rush, stumble, keep moving. Let the seventh eighth go missing under their feet. |
| stair | 01 run, front to slab (1.5–35), lot (another 1–35) then wing (another 4–32), 28 s loop. | Get out before the next floor goes. The bed must run by itself. Stop for the wing. |
| handhold | 02 climb to truck (1–14), hand (+3), falls (+0.8–14), 16.8 s loop. | Reach for someone whose grip may give. A single bow on power can last through the hand. Let the fall have the rest. |
| spoon | 03 sign/lean to roof, about 3.65 of 6 s. | The whole table looks up. Prefer silence if the creak reads on its own. Offer the smallest possible musical reaction. |
| away | 04 mast to tips, 7.5 of 8.89 s. | Steel flexing under your feet. Leave a hole for the slam 5.1 s in. |
| awayEnd | 04 thousands to tunnel at 7.55 then 8–22 to look back, 22.22 s loop. | Run with the crowd. Leave the upper stands behind as the tunnel closes over you. |
| homeSide | 06 snaps to board/hits, nominally 14.9 of 21.43 s plus cable delays. Drops at +11.4 and runs at +12.6 on the board clock. | A game clock that will not stop. The cables and impact get the loudest moments. |
| understudy | 08 rise to theirs, 6.5–18, 8.08 s loop. | Relief and disbelief as the stage king gets up. Give the house the last word. |
| candle | 10 light to whistle, 11 s, 10.91 s solo lead. | Remember Christmas for the length of a match. End early so the whistle arrives alone. |
| list | 10 falls to down, bridge near +4.8, sinks by +7.7 or on entry. Planks close all but bed, 27.27 s once. | You must walk along the thing that is falling. Sink with it, then leave it alone. |
| keepPlace | 12 spark to banner (5–9) to smoke (+1–3.4), rows to cane (4.4–12), two starts of 17.78 s. | Someone has lost the place in the book. Separate questions on lead and bed, silence for the cane. |
| trade | 13 tips to falls, 5.2–26, 13.85 s loop. | You got the bus clear and the bridge is going. Answer the first frantic crossing with a shorter one, then leave the crash bare. |
| stand | 16 hold to turns, 14–28, 30 s. | The ridge costs something. Let them hear each other, withhold the major answer for turns. |

## Recording credits

Original arrangements of the team's Four coats on the rail. Samples checked 1 January 2027. [D. Smolken, Shinyguitar](https://github.com/sfzinstruments/karoryfer.shinyguitar/tree/57243cca85277dbcc120ce17c6178032f93c80f3), [Karoryfer × bigcat, Kamila Borowiak, cello](https://github.com/sfzinstruments/karoryfer-bigcat.cello/tree/6fd75fbfc1dbb3109bf26220ba1adea46188a18b), [Versilian Studios, VCSL Knight upright and frame drum](https://github.com/sgossner/VCSL/tree/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e) under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

Keep this credit with the music. [MAIR, St Paul's Hall, Huddersfield, ORTF S03](https://github.com/APL-Huddersfield/MAIR-Library-and-Renderer/tree/ef37a42552e6b17d94611856cbd3404e308e10f5/MainArrays/2ch_ORTF) by Hyunkook Lee and Connor Millns, Applied Psychoacoustics Lab, University of Huddersfield, [CC BY 4.0, supplied without warranty](https://creativecommons.org/licenses/by/4.0/). Impulses resampled, trimmed, filtered and convolved with the performances. Licence copies in the delivery folder.

## Handoff · developer auditions in progress

On `t3/score-quiet-and-dread`, from `886fad54b` onwards. The owner subsequently asked for pushes, superseding the no-push line in the original brief. Tools and notes only. The shared bank and runtime have not changed. The old first-minute dread opened under a continuous wash. The old escape repeated blunt low bow attacks. Try the first doorway in 01 and compare the new dry thumb with the old score under `sound/now`.

Delivery folder `~/.t3/king-of-marcos-assets/sound/quiet/`. One job, shell PID **62009** (`resume.pid`), log `resume.log` there. At the lead’s request, leave that one job running. PID 2412 exited with the turn before writing any audio. After confirming its exit and the empty log, I requeued that same command independently of the session at 17:46 Central. Check the log and PID before starting a replacement. From the project root the exact job is

```sh
Q="$HOME/.t3/king-of-marcos-assets/sound/quiet"
P="$HOME/.cache/kingofmarcos-audio/venv/bin/python"
tools/heavy.sh "$P" tools/audio/music/quiet.py stair away awayEnd handhold homeSide list understudy trade stand question quarter seven dread library water >"$Q/resume.log" 2>&1
```

`quiet_score.py` contains all 37 sections. The source and fold tests in `quiet_test.py` passed before the low-guitar revision. `quiet.py` writes `music/<cue>/<section>.json` and FLOAT stems at one-quarter level for the existing packer, then `quiet_check.py` makes `<section>.all.wav` for listening and checks the exits and folds. Schedule at JSON len and overlap the extra 3.5 s. Do not pack the listening files.

At handoff `manifest.json` contains 17 sections. I heard each of those exports across the seam and against wet footsteps, rain and a noise-vocoded whispered line. Each subsequent complete cue updates the inventory from `pending.json`. The `pendingListening` list names new exports still to hear. Expect 37 sections when the log ends with `water 3 passed` and an inventory of 37 sections.

**Ready for review.** `candle`, `keepPlace` and the optional `spoon` are ready for a listener. The sign sounded clearer unscored in two shuffled auditions with its metal sounds. Do not just omit the bank because scoreInstalled checks the whole mission. The 14 first-pass dread, water and library sections are superseded as the job writes quieter lifts and bow releases. `earlier/` retains their listening mixes.

**Preview only.** Heard entrance tests of the other twelve cues under `listening/*.head.wav`, including the long turn of seven. The low guitar beat the first escape bow. A frame drum scrape sounded like a shoe in the empty gym and has been lowered and darkened for the render. All twelve scene entrance tests also heard twice with rain, steps and the whispered proxy (`*.trial.wav`). All 34 new section boundaries heard before mastering (`*.edge.wav` from `quiet_edges.py`). No click heard. Watch the hard palm on awayEnd and high guitar of trade. `auditions.json` indexes the comparisons. No finished scene renders from this job heard yet.

**Codec check.** The three short cues passed a separate Opus round trip at the packer's bitrates (`codec.log`, `*.low.wav`, `*.full.wav`). The low tier folds the two hands of keepPlace together at both entrances, losing the intended distinction. No in-game or independent result.

Next, listen to `listening/<cue>.<section>.{seam,field}.wav` and the corresponding full mixes for the 34 pending sections. Replace each pending description in `notes.json`, remove its `pending` flag only after listening, then run `python3 tools/audio/music/quiet_manifest.py` without `--partial`. The lead owns pack exchange and independent review.
