state: ready
step: the signals of all life parts; next the voices for 3, 5, 6, 8, 9 and 10, then under water, then steps
## Take over
**Signals of the life parts (1, 3, 4, 10, 11, 12, 13, 14, 15, 16).** `src/client/audio/detail.ts` has the tables, `tools/audio/sfx/life.py` makes 39 new sounds, `sounds.ts` has their levels. On the Mac: `cd tools/audio && python sfx/life.py && python pack.py sfx`.
- 12: the chest is heard from `life/chest/up` to `/down` and walks along; the sleeper is in `cover.ts`, on the clock of the host (8 of 13 seconds, always under the blanket, never for 25 s after he wakes and not during the alarm); the ceiling has a chime and a voice; the tiny music is nine seconds long.
- 14: a shout and the flag, a hand bell and three numbers that are nobody's, wood that groans from the wedge until the barrel rests. 15: a pipe from both ends, three different snores, the dryer, the mare. 4: a horn that does not stop for ten seconds, the clicker, the dogs from their own place.
- Also what is on the branches and not in `build` yet: 1 (education-commons), 2, 3, 7, 8, 9, 10, 11 (streets), 13 (hines-chem-health).
- **Eleven new lines** (ceiling, sleeper, flagman, usher) are written in `detail.ts` and come with the next archive of voices. Until then one hears the chime, the bell and the shout without words.
**`lib/phone.py`: several phone lines at once.** Each call to the phone codec has a folder of its own under `work/call` and takes it away afterwards. `JOBS=8 python voice/finish.py` is safe again.
## Tested
- Nobody has listened to anything here. These are numbers.
- `tools/audio/listen/*.test.mjs`: 68 of 68. New: every signal that the code of a mission really sends has a sound or a written reason (`listen/sent.mjs`, not only what is in SIGNALS.md); the chest is heard where it is and ends; the snoring begins and ends in the seconds of the host; what covers a foot is louder than the foot.
- At the distance at which the host stops counting feet, against your own step on carpet (-41 dBFS): the sleeper -24 at 7.5 m, the chest -21 at 5.5 m, the books -13 at 22 m, the music -24 at 30 m, the ceiling -22 at 80 m.
- Phone lines: the fault came up here with the old file and `JOBS=8` ("Command ffmpeg ... friend.ogg" failed). With the new one all 15 phone lines were made one at a time and five times with eight at once: the same to the last sample every time, nothing left in `work/call`.
## Pictures, please
None.
## Needs from others
- 12: `SIGNALS.md` does not say that the sleeper snores without a signal. If his times change (`snores` in `life.ts`), a test here says so.
- 15: `SIGNALS.md` says `life/beds/snoren`, the code sends `life/beds/snore0` to `snore2`. The sound follows the code.
- 14 (`way/*`, mitte-joann) and 15 (`hall/*`, blanco) send names that are not in `SIGNALS.md` yet.
## Open
