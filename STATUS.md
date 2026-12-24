state: ready
step: done up to build b8bc33e0: signals, voices, under water, steps; the fire of 12 is ready before it is in build
## Take over
**50 more voices** for the new lines of `build` b8bc33e0: `voices-calm-3.tar` in the conversation, 3.4 MB, sha256 `ed5769979e23d6c0508913cebf17449ffedc8fecbe0647e3a68807956ddb426b`. It comes on top of `voices-calm-2.tar` and is taken in the same way. With both, every line of b8bc33e0 has a calm voice. Not a prerelease: creating one was refused (403), so it goes by the conversation like the others. The acted takes stay with the Mac.
**The fire of 12** (`fire/*`, river-side): `sfx/blaze.py` makes six new sounds, first of all the bell that falls through the house. Not in `build` yet, the sounds are ready.
**6, `cobbler/stands`** was silent and is heard now: it ends the nine seconds in which his keys can be taken. Both it and `cobbler/kneels` come from where he is.
**264 new voices** as a file in the conversation: `voices-calm-2.tar`, 15.7 MB, 11.3 minutes, 28 speakers, sha256 `2aa3e7536b532121357276f798dca306e6cb72a25133cf6402d5458e7e682e14`. All new lines of 3, 5, 6, 8, 9 and 10 in `build` c18095e3, and eleven that belong to a place (the ceiling and the sleeper of 12, the usher and the flagman of 14). With them every line of `build` has a voice. The new speakers are cast in `voice/script.py`. On the Mac: `cd tools/audio && python voice/cloud.py take voices-calm-2.tar && JOBS=8 python voice/finish.py && python pack.py voice`.
**Signals of the life parts (1, 3, 4, 10, 11, 12, 13, 14, 15, 16).** `src/client/audio/detail.ts` has the tables, `tools/audio/sfx/life.py` makes 39 new sounds, `sounds.ts` has their levels. On the Mac: `cd tools/audio && python sfx/life.py && python sfx/under.py && python sfx/blaze.py && python pack.py sfx`.
- 12: the chest is heard from `life/chest/up` to `/down` and walks along; the sleeper is in `cover.ts`, on the clock of the host (8 of 13 seconds, always under the blanket, never for 25 s after he wakes and not during the alarm); the ceiling has a chime and a voice; the tiny music is nine seconds long.
- 14: a shout and the flag, a hand bell and three numbers that are nobody's, wood that groans from the wedge until the barrel rests. 15: a pipe from both ends, three different snores, the dryer, the mare. 4: a horn that does not stop for ten seconds, the clicker, the dogs from their own place.
- Also what is on the branches and not in `build` yet: 1 (education-commons), 2, 3, 7, 8, 9, 10, 11 (streets), 13 (hines-chem-health), 14 in front of the gun (mitte-joann) and 15 inside Blanco Hall (blanco): the pans on the string, the scaffold, the bell, and at which stair the watch stands now.
**Under water.** `src/client/audio/under.ts`, ten new sounds in `sfx/under.py` (needs the packing above). The world goes dull, one hears one's own arms, bubbles and heart, the chest asks from two fifths of the breath on, and the first breath afterwards is as long as it was missing. It works with `dive.ts` of `build` and with `under.ts` of `cloud/bosses`, where the fields have other names.
**Steps.** `src/client/audio/steps.ts`. Without the line below nothing gets worse: steps go by distance as before, only now in the rhythm of docs/LOCOMOTION.md at every speed, and louder the faster he is.
**`lib/phone.py`: several phone lines at once.** Each call to the phone codec has a folder of its own under `work/call` and takes it away afterwards. `JOBS=8 python voice/finish.py` is safe again.
## Tested
- Nobody has listened to anything here. These are numbers.
- `tools/audio/listen/*.test.mjs`: 86 of 86 (18 of them for water and steps). New: every signal that the code of a mission really sends has a sound or a written reason (`listen/sent.mjs`, not only what is in SIGNALS.md); the chest is heard where it is and ends; the snoring begins and ends in the seconds of the host; what covers a foot is louder than the foot.
- At the distance at which the host stops counting feet, against your own step on carpet (-41 dBFS): the sleeper -24 at 7.5 m, the chest -21 at 5.5 m, the books -13 at 22 m, the music -24 at 30 m, the ceiling -22 at 80 m.
- Under water, loudest 0.3 s before the dull filter: pressure on the ears -31 dBFS, own arms -30, bubbles -32, heart -35 with full lungs and -21 with empty ones, chest -32 to -23, choking -20, first breath after 7 s -19, after 12 s -14.
- Steps by distance: 1.7 to 2.1 a second at 1.6 m/s, 2.5 to 2.9 at 3.5, 3.3 to 3.8 at 6. With feet: every step at the moment and in the place of its foot, none besides.
- Voices: 257 of 264 were understood by a recogniser (Whisper small) at three quarters or better, 229 nearly word for word. The other seven are single words (Two, Three twice, Four, Phil), a number it wrote in digits, and "Got it. Got it, got it!" of Mohit, which it did not understand at any pace: listen to that one first. The archive was taken, finished and packed in a private copy: 264 of 264, peak 0.85, every speaker within 2 dB.
- Voices of the third archive: all 50 understood at three quarters or better, one of them at the second take. Taken, finished with `JOBS=8` and packed in a private copy: 50 of 50, peak 0.91.
- The fire at the distance of the act: the bell -4 dBFS and the loudest of the mission, floors -8, shelves -9, the stick in the smoke -11 at 4 m and -13 at 12 m, the pen that starts it all -37.
- `built.mjs`: plays as it is shipped. `cost.mjs --tier low`: 7.4 million cycles a frame in a battle, 2.4 in the quiet.
- Phone lines: the fault came up here with the old file and `JOBS=8` ("Command ffmpeg ... friend.ogg" failed). With the new one all 15 phone lines were made one at a time and five times with eight at once: the same to the last sample every time, nothing left in `work/call`.
## Pictures, please
None.
## Needs from others
- **Locomotion:** `import { footfall } from '../../audio/steps.ts'` and one call at the moment a foot begins to carry him, `footfall(playerId, 0 | 1, x, y, z)` with the place of the sole in the world: today that is where `stand()` in `animator.ts` sets `f.planted = true`, in `motion/feet.ts` where `step` ends with `f.down = true`. Call it for every such moment and for all four players; what is no step the sound leaves out itself, and speed, stance and ground it knows.
- 12: `SIGNALS.md` does not say that the sleeper snores without a signal. If his times change (`snores` in `life.ts`), a test here says so.
- 15: `SIGNALS.md` says `life/beds/snoren`, the code sends `life/beds/snore0` to `snore2`. The sound follows the code.
- 15 (`hall/*`, blanco): 23 names that stand in the code and not in `SIGNALS.md`. They have their sounds already.
## Open
- Voices of lines that are only on the branches yet. They come with the next archive, when the branches are in `build`.
- The simulation tests were not run again: nothing outside `src/client/audio` and `tools/audio` was changed.
