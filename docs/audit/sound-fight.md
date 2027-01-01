# Shared combat voices

Developer listening on 948060b03 with built-2, 1 January. No pack changes. Evidence lives under `~/.t3/king-of-marcos-assets/sound/directors/fight/` (called **fight** below). Read `manifest.json` there. Only `selected` goes to the independent listener. The first three render jobs and their listening passes are complete. See the retake section for later work.

## What I heard

I listened twice, once shuffled and once in script order, to 611 packed takes. That includes the mission bosses for continuity, four retired cues and the other caller at the pub. All 164 current mission boss lines belong to their mission directors. They also have the opening three phone cuts. I heard those cuts and the five boss sound signatures separately in `sfx.wav`. The signatures are effects, outside this voice sheet. The first call races through “thirty-five”. Both interruptions are intentional.

| Group | Old takes worth comparing | What fails |
|---|---|---|
| Raghav | Behind, horses, roof and the low lift on “I got you” | Barks carry, then a much older, grainier man explains the danger. “I’m down” jumps into a different register. |
| Aadin | Close revive and the breath before “I need help” | A private voice when his warning needs to travel. Smoke and spears lose their first consonant. |
| Dhruv | Short grenade, roof and behind | Light and fast, much like Mohit on the repeat. Even his downed request usually sounds unhurt. |
| Mohit | Arrows and grenade | Little change from reload to distress. Cover me starts almost like a laugh. |
| Friend on phone | Still there, lighting a car | Close hiss fits, but the same neat pause and descending answer recur while she is supposed to be listening. |
| Red Boar | Bread, the window, short shield orders | One oddly bright schoolroom voice, one low and papery. Wagen restarts and cuts off. |
| Guild | Hammer, the short ladder crew responses, Crolla | The 7.46 s Dentro has faint babbling and a long rumble. Tira has a knock. The first Scale loses its S. |
| Household | Pas de quartier, the bridge, Jette ton arme | A third alert, extra fragments of sire and a barrage of noises after reculez. |
| Orsola | Chargez, the first rally and the taunts | The strongest projected French. Other orders grow extra words. The dogs question ends in a mechanical roar. |
| Pilgrims | First and third quiet prayers, second rally, Vieni fuori | The prayer at a charge is read aloud. An alarm ends in a whistle. |
| Specialists | Second duel, the surgeon and second Archivist whisper | The looter stumbles on Donnerrohr. A noise follows the bird. The Archivist changes identity between his whispers and the current rescue lines. |
| Bosses | Quartermaster’s dry calculation, Herald’s asides, Champion’s “Go on”, King’s greeting | The Quartermaster counts and warns about fire in the same cadence. The Herald suddenly changes on the tower. The Champion and King have hollow lows. The Pilgrim Captain addresses his court even when hurt. |

Every surrender has the same bursts of hiss made in `army.py`. Every argument waits a similar beat for its answer. Record each speaker separately. Keep the human weight shift, grunt or loss of air on impact, reserve a long broken cry for the rare collapse, and keep one pitch per performance. The shared pain pool can fire every 0.22 s and cannot distinguish injury from death. The 60 ms 399626g1 is a click. Pitch twins, cheers and long screams give the repeat away. I rejected all eleven extra death and effort source auditions. Three shorter impacts from Halgrimm’s [human grunts 2](https://freesound.org/people/Halgrimm/sounds/218894/) survived from the separate 22-cut test. [FSD50K](https://zenodo.org/records/4060432) (Fonseca et al., 2022) identifies each uploader and licence. I saved those records and the [CC0 text](https://creativecommons.org/publicdomain/zero/1.0/legalcode.en) under `licences/`. No voice training or cloning from recordings.

## Test and limits

In `battle.wav` each 4.2 s example puts the whole voice against the same two close carbine bursts and a three-part crowd, using the actual game DSP and sound banks. Behind reaches me at 7 m. I get “inside” far more easily than “arrows” at 12 m. Empty is faint at 20 m. Down and the nearby lift come through better. At 30 m the reload request becomes fragments. The phone cuts through. An ordinary order disappears in the same band as the crowd. `test-efforts.wav` lost five of eight shortlisted efforts. These are scripted, frontal listening tests with no walls, music, live play or room preset. In play danger cuts enemy speech 80 ms before the friend enters. Calls can also send an order to the protected bus 350 ms after a signal. The mass holds back individual talk during a warning.

The pack contains English summaries shared by different soldier lines. The voice picker uses that field for the eight-second rest, so several different sentences become one choice. Keep the subtitles for display and give the picker a separate spoken sentence identity when the pack changes. The sheet uses the actual French, German, Italian and Latin from `lines.py`, with Italian pronunciation for Latin like the generator. Cross-check by a fluent listener remains open.

From `tools/audio/voice/fight/`, run `sheet.py`, `review.py`, `efforts.py`, `rescue.py`, `handoff.py`, then `check.py` with the audio Python environment. The first four rebuild inputs. The last two compile and check the handover. `blind.py` shuffles level-matched comparisons twice. `mix.mjs` writes WAV only. The sheet covers 387 shared game keys with 404 separate stems and two alternate directions each. Fifteen arguments have individual parts under a parent key. Wordless efforts are sourced separately. Of 34 tail edits tested in `blind-tails/`, thirteen retained the delivery and lost the unrelated sounds. All still need the lead’s independent listen and final mix.

## Selection and remaining work

An independent listener kept six edits (Boar heard 20, Guild spot 10, Household calm 10, Orsola heard 10 and wait 10, Pilgrims calm 10) and two impacts (218894g0 and g3). See `judge/fight-results.json` beside the directors folder. The other eight are excluded. The protected bus made the Guild’s work order legible in `test-orders.wav`, but the listener still heard no effort in the pulls. Cutting the synthetic hiss from 25 pleas did not save the performances. All of those edits failed.

The first 70 VoxCPM2 auditions against Qwen-designed voices were compared twice in `r1a` and `r1b`. Ten won twice. Six also survived both listens to `test-first.wav`, with 11 m to the caller and 1 m to the rescuer. Mohit’s grenade, down, collapse and roof, Dhruv’s revive and Raghav’s reload await an independent ear. Aadin sounds too young when raised. Dhruv’s projected warnings turn into whispers. No whole friend cast is ready. Do not mix voices across a character without a continuity listen.

The interrupted first batch resumed at take 72 and finished. All 166 friend barks heard twice with their old versions. Seven additional Mohit takes survived the mix in `test-more.wav` (empty, horse, second behind, second down, second grenade, cover me and reload 3). Across the 83 keys only thirteen replacements are worth passing on to the judge. Aadin’s high, unstable voice needs the second anchor. Dhruv often whispers where there is danger. The phone’s 28 auditions were heard twice in `r1f`. Of nine tried in `test-phone.wav` with the game codec and gunfire, seven kept the words clear. The quiet end of “say something” was lost. “Breathe” exceeded the test window. Of 104 crew auditions in `cr`, sixteen survived the two comparisons. Their battle mix remains untested.

All 212 new field takes were heard in two shuffled orders (`f1`, `f2`). Thirty are worth independent comparison. The best improvement was in short Italian instructions, particularly the warning about fingers and the loss of breath between Maestro and Aiuto. German sightings occasionally carry, French orders often acquire an English accent and the Latin prayers drift in pronunciation. A few produced crowd noise, music-like tones or additional syllables. No new surrender passed. Soldiers used invented voice descriptions, with no fixed identity across lines. I did not generate the two-person quarrels or the Champion and Archivist specials without matching voices. No second or third round attempted. No automatic transcription.

**Handover.** Total 510 new model takes plus 92 source and edit auditions. `manifest.json` has 74 candidates (72 dry, two levelled), 528 refusals. Eight candidates have an independent keep. The remaining 66 all need the independent ear before any exchange. No claim of a continuous cast or of hearing them in play. The six steps for another director are to read the sheet, use the same casting renderer from cd64c331e saved under `fight/tool/`, run `blind.py OUT FOLDER --current`, record two ballots and listening notes under `decisions.json`, run `decide.py` then `handoff.py`, and check with `check.py`. Use `refs-v2.json` for a fresh Aadin test only after a continuity comparison. The current auditions use `refs.json`.


## Retakes with the lower Aadin reference

`retakes.py` prepares ten Aadin calls, two batches of 13 and 12 pleas, and 15 failed orders, attacks and sightings. The listener approved the urgent and hurt references for Aadin in `refs-listener.json`. The army reference test uses only the old synthetic Kokoro voices retained under `synthetic/`. The audition tool is still `perform.py` through `tools/audio/lane.sh`. Aadin is first (`close`, job 78107). `projection.py` compares the dry take to added upper harmonics at the same 300 ms level, then `mix.mjs` places each at 12 m. Keep only unprocessed mono originals for the judge.
