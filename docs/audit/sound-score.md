# Four coats on the rail

**Locked for all composers.** D minor, 72 quarter notes per minute, 4/4, concert pitch. One four-bar phrase. Beat offsets count from zero. Raise B-flat and F by a semitone for the D major answer.

| Offset | 0 | 1½ | 2 | 4 | 4½ | 8 | 9½ | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pitch | D4 | A4 | Bb4 | A4 | F4 | E4 | A3 | D4 |
| MIDI | 62 | 69 | 70 | 69 | 65 | 64 | 57 | 62 |
| Quarters | 1½ | ½ | 2 | ½ | 2½ | 1½ | ½ | 4 |

Leave beat 7 and beats 14–15 empty. Let the high B-flat catch in the throat. The last A is an octave below the first. The last D arrives early. In Python use `[(0,62,1.5),(1.5,69,.5),(2,70,2),(4,69,.5),(4.5,65,2.5),(8,64,1.5),(9.5,57,.5),(10,62,4)]`.

* D. Smolken's miked archtop (Karoryfer Shinyguitar acoustic). Thumb on the open bass, single melody, keep the finger lifts. One player within reach.
* Kamila Borowiak's solo cello (Karoryfer x bigcat). The soldiers. A bow pressed hard, then released. When they march, double the opening three pitches in octaves at 144 and let the drum inherit the rhythm.
* Knight upright (VCSL). The empty town. A high note left ringing across the change of bass. For loss, omit the first A and final D, keep the rests.
* VCSL frame drum. Palm and muted edge. Play the missing notes. Save the open stroke for a turn.

Use the tune as little as possible. The leap and the half step suffice. Recorded room is the ORTF pair in St Paul's Hall, Huddersfield, MAIR by Hyunkook Lee and Connor Millns, CC BY 4.0. Keep attribution with any use.

## Handover

All four cues are ready for independent review in `~/.t3/king-of-marcos-assets/sound/theme/`. Use `theme.wav` for the shared tune and `theme.full.wav` for the menu. The production choice is (a) so the lead can change individual notes and the director can open any layer. The manifest names all 95 WAVs including the listening mixes. No live bank has changed. The private bank check passed on 6db2f160d. The four title trials are in the same folder. The musical choice below is a developer recommendation. The next step is an independent in-game listen.

## Which minute to use

Use **(a), take 4**, for the score. I listened twice in mono at −21 LUFS with the filenames shuffled, first 2, 3, 4, 1 and then 4, 3, 2, 1. I wrote the preference in `listen.txt` before opening `key.json`. I recognized my own tune and one of the other guitarists, so this is no independent blind review.

* **4, written.** Three bare guitar notes come back high on the upright. That change made the street feel empty. I could still sing it after the other three. The bow obscured part of the middle, so the production mix tames that swell.
* **1, ACE-Step.** Best blend of steel strings and bow, especially the first rough bow entrance. Bright chiming notes keep leading me back to a safe, warm scene. The top line goes watery. This take has no independent layers. The MPS run used seed 2612 and took 25.375 seconds of reported computation. I retained the WAV and log and removed the unused model weights by name.
* **3, edited performance with Cowboy Dreams.** Best thumb rhythm. I can hear the room change when the fast picking drops out. The edit back to the same high answer draws attention to itself.
* **2, edited Freesound performances.** The most worrying low sound. The low figure repeats too often before the sliding answer and sounds submerged by the end.

## What I heard in the installed score

Two private passes on the openings in `sound/now/music/*.0.all.wav`, 1 January 2027.

1. The title hits with a hard metallic tick, then a high, continuous vowel. I lose the string almost immediately.
2. Every long note rocks in pitch in much the same way, even the quiet answers.
3. The backing keeps swelling through the title's rests. I can't hear anyone take a breath.
4. Dread starts with a good hollow rumble. Then the same bright title attack gives away the trick.
5. Its low chord fills the gap between calls so completely that the second call feels safe.
6. Combat starts at a shout. There is nowhere for the next wave to go.
7. The choir changes vowels as a block over a rolling low drum. They occupy the space I'd need to hear a shout from a friend.
8. Chase has a promising dry clack. The identical short spacing and bright twang soon sound like a sequencer.
9. Victory stacks a second fast picking figure under the tune. Both fight for the downbeat.
10. The finale begins like victory with a little less percussion. Closing my eyes I can't tell which ending I've earned.

## Printing and credits

Use this worktree and the existing pitch measurements in `~/.cache/kingofmarcos-audio/work/index`. Everything written below stays in the team folder. Do not feed the `.all.wav` files to the game. In `music/<cue>/` the numbered JSON files and four FLOAT WAVs per page follow `tools/audio/music/render.py`, including its quarter-amplitude storage gain. The audition mixes play at normal level. All are 48 kHz stereo. Check that `pack.py` preserves the gain when the lead exchanges the banks.

```sh
P=~/.cache/kingofmarcos-audio/venv/bin/python
T=~/.t3/king-of-marcos-assets/sound/theme
M=tools/audio/music
"$P" "$M/rail_sources.py"
tools/heavy.sh "$P" "$M/rail.py"
tools/heavy.sh "$P" "$M/rail_render.py" theme victory defeat finale
tools/heavy.sh "$P" "$M/rail_render.py" check
```

The table gives rounded seconds and bar lengths, with no column for musical key. I used the original tempos and keys in `music/cues.py`. All sections last eight 4/4 bars, rounded once to the nearest sample. Theme is D minor at 72, victory D major at 80, defeat D minor at 63. Finale moves through 76, 80, 84, 88, 88, 84 and 72 in D major, turning to D minor in section 3 and back in 4. `music.ts` can rest after two quiet sections. It opens the finale in sequence and shuffles the others after their first pass. The menu has a separate player in `title.ts` that cycles the four sections in order at unity between layers. `spotting.ts` leaves these four cues to the director.

**Credit to carry into the game.** The stereo ambience uses [Microphone Array Impulse Responses (MAIR)](https://github.com/APL-Huddersfield/MAIR-Library-and-Renderer/tree/ef37a42552e6b17d94611856cbd3404e308e10f5), Hyunkook Lee and Connor Millns, Applied Psychoacoustics Lab, University of Huddersfield, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). St Paul's Hall, main ORTF S03, M01 FL and M02 FR. Direct arrival removed, resampled, filtered, levelled and convolved with the instruments. The two source WAVs are in `sources/`, with the licence in `licences/MAIR`.

**Performances checked 1 January 2027.** [D. Smolken, Shinyguitar](https://github.com/sfzinstruments/karoryfer.shinyguitar), [Kamila Borowiak, Karoryfer x bigcat cello](https://github.com/sfzinstruments/karoryfer-bigcat.cello) and [Versilian Studios, VCSL](https://github.com/sgossner/VCSL) Knight upright and frame drums, all [CC0](https://creativecommons.org/publicdomain/zero/1.0/). See `licences/CC0`, `Cello` and `VCSL.md`. The old player combines several velocity layers and may repeat a slice of a note. Here each note uses one unlooped take. Different fingers, bow directions, string releases and palm strokes change the sound before room processing.

The cut-up trial uses CC0 performances by [timcam](https://freesound.org/people/timcam/sounds/97769/), [Smukey9](https://freesound.org/people/Smukey9/sounds/415378/), [violinsimma](https://freesound.org/people/violinsimma/sounds/429671/) and [leewarner](https://freesound.org/people/leewarner/sounds/367533/). I cut their phrases, changed speed and pitch, reversed one slide and mixed them in the same room. The Freesound pages are saved by sound number beside the licence. I also auditioned [afleetingspeck](https://freesound.org/people/afleetingspeck/sounds/151178/), CC0. Its clipped rhythmic ending competed with the slower picking.

**Model trial.** I chose [ACE-Step 1.5 Turbo](https://huggingface.co/ACE-Music/Ace-Step1.5/tree/19671f406d603126926c1b7e2adc169acbcade22) for the MPS test. The model card declares MIT, the [code](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/LICENSE) is MIT and the [text encoder](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B) is Apache 2.0. [AbstractMusic](https://github.com/lpalbou/AbstractMusic/blob/main/LICENSE) 0.8.0 runs the eight diffusion steps directly on MPS. This avoids the extra planner weights. [XL](https://github.com/ACE-Music/ACE-Step-1.5) would take a larger download on this shared Mac. [Flash](https://huggingface.co/ACE-Music/ACE-Music-V1-Flash) has its own community licence outside the brief. I found no independent result establishing which model is best at this scene. Local copies are in `licences/ACE-card.md`, `ACE-Step-1.5`, `AbstractMusic`, `Qwen` and `Qwen-card.md`.

```sh
"$P" -m pip install --no-deps --target="$T/local" abstractmusic==0.8.0
export PYTHONPATH="$T/local"
"$P" "$M/rail_trial.py" download
tools/audio/lane.sh "$P" "$M/rail_trial.py" model
tools/heavy.sh "$P" "$M/rail_trial.py" collage
tools/heavy.sh "$P" "$M/rail_render.py" trial
tools/heavy.sh "$P" "$M/rail_trial.py" blind
```

The second cut version uses the finder's local CC0 copy of [John Bartmann's Cowboy Dreams](https://freemusicarchive.org/music/John_Bartmann/western-skies/cowboy-dreams/), retrieved 1 January 2027. Its page is `licences/dreams.html`. The trial takes sections near 0 and 99 seconds, slows them down and edits them against the other performances. The listening key is in `key.json`. Running `blind` creates a fresh key. The original `written.wav` trial is from dc56bbc29, before trimming the slow bow swells in the production version.

### Pack check

```sh
tools/heavy.sh "$P" "$M/rail_bank.py"
"$P" tools/audio/soundpack.py "$T/proof/audio"
```

The bank check redirects both working and output paths before importing the production packer. It prints isolated copies in `proof/audio`, decodes every piece with libsndfile and checks lengths and boundary steps. These test banks contain only the four cues. The shared installation stays untouched.

**Developer tested on 1 January 2027.** Render 014cbe1d7 on 948060b03, bank checker 549cb5cac. All 19 numbered sections matched the durations and bars in `now/music.tsv` to its printed precision. All 76 stereo FLOAT stems reconstruct their 24-bit reference mixes after the storage gain is removed. The dry files join at zero. The production encoder and `soundpack.py` reported 114 Opus pieces, zero wrong. Decoded lengths matched the nearest sample. Across every ordered pair within a cue the largest channel step was below 0.000184 full scale. These are measurements of the isolated pack.

I listened to the 19 mixes and their returns in `<cue>.seams.wav`, the adjacent pairs including last to first in `<cue>.next.wav` and the decoded self-joins on both tiers in `proof/audio/<cue>.<tier>.wav`. Listen in the middle of each eight-second raw excerpt or six-second decoded excerpt. Cuts between excerpts are edits in the listening reel. No clicks at the actual joins. The release at the end of finale 6 still comes through on low. The bow gets reedy in theme 2, quite hard at the top of finale 4 and close to covering the upright in victory 1. I heard summed mixes in mono, not every solo stem, every possible shuffle, or the score under live dialogue and gunfire. The lead still needs an independent listen in play, especially to the first title minute and the transition from the last fight to the ending.
