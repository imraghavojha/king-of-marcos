# Sound round: voices and score

Read this and your task. Skip the three pages CLAUDE.md names, except [the owner's order](../owner/2027-01-01.md).

**The owner:** soundtrack and voices are bad, the voices most of all. He wants at least the level of The Last of Us and GTA. He has to hear the difference in the first minute.

**The game:** third-person shooter, one to four friends (Raghav, Aadin, Dhruv, Mohit, young Texans of Indian families, late teens, quick and dry with each other), home for Christmas in San Marcos, Texas, 26 December 2026, when a real medieval army occupies the town. Sixteen missions, 26 December to the first day of class. Played straight: funny because of the situation, never because somebody clowns. People of the town are ordinary Texans. The army speaks Latin-flavoured languages and learned English; none of them is a clown either.

## What good means
* **Voices:** a person who wants something from somebody, now, in this place. He breathes, hurries, holds back, runs out of air, half laughs. Fast lines overlap the moment. Nobody reads aloud, nobody announces, no two lines have the same tune, no robot edges, no wrong stress, no swallowed first or last sound, no studio voice in the middle of a fight. The four friends are told apart with eyes shut, and each is the same person in every line.
* **Score:** little, and each thing meant. An instrument one can name, played by hands, with a room round it. A tune one still hums tomorrow. It knows when to be silent. A fight drives without covering shots and words. Nothing that sounds like a keyboard demo, no wall of strings, no trailer booms on every bar, no loop one notices.

## How to hear
* Files on disk: `nodeRepl.emitAudio("data:audio/wav;base64,…")` in the node REPL tool, or the Video Understanding tools `get_metadata` and `video_view` with `modalities: ["audio"]` (mp4, webm; put sound into an mp4 with ffmpeg). Pictures of a film come from the same `video_view`.
* **Your ear has limits.** A test today: words, voice and the order of tones right, the longest tone named wrong. Lengths, loudness and timing come from ffprobe and meters. What you judge, you judge by listening, twice, and blind where two takes compete: let a script shuffle the names.
* **Never through the speakers.** No `afplay`, no `say` without `-o`, no browser that is not muted.

## What may be used
* Nothing that costs money, no account, no sign-up.
* Recordings and samples: CC0, public domain (the recording too, not only the piece), CC BY with credit. No NC, no ND, no "free for personal use", no YouTube rips, nothing whose licence you have not read on the page of its author or archive. Write down source address, author, licence, date, and keep a copy of the licence text.
* Models: weights and code under MIT, Apache 2.0 or BSD, so that what they make may be given away with an MIT game. **No voice of a real person is copied.** A reference speaker is one a model invented.
* Names, tunes and recordings of the games we measure ourselves against stay out.

## Where things are
* What the game has today, to listen to: `~/.t3/king-of-marcos-assets/sound/now/` (`voice.tsv`: key, file, seconds, language, text; `music.tsv`: cue, section, seconds, bar, layers; `music/<cue>.<n>.all.wav` all layers, `.bed` `.pulse` `.lead` `.power` alone). Read only.
* How it was made: `tools/audio` (`voice/script.py` finds every line in the code and has the cast, `voice/generate.py`, `finish.py`, `pack.py`; `music/`), instruments and old takes in `~/.cache/kingofmarcos-audio` (read only, 42 GB; its `venv` has torch and more; make your own environment elsewhere), how the game plays it: `src/client/audio` (`music.ts`, `picture.ts`, `spotting.ts`, `cues.ts`).
* Yours: `~/.t3/king-of-marcos-assets/sound/<your team>/`. At most 6 GB a team. Big files never into git. **Never write into `assets/built`:** everybody's tests read it. The lead exchanges the packs.

## The Mac
* A model that computes: `tools/audio/lane.sh <command>`, one at a time for everybody, twenty minutes at most, many takes per loading. Weights go to the usual Hugging Face cache, once for all. The owner empties that cache when he needs space (1 January, 16:22): fetch only what you use, delete by name what lost, and keep nothing of your own there.
* Other long computing: `tools/heavy.sh`. Downloads and listening need neither.
* Stop only what you started, by its number. Delete only files you can name.

## Handing over
`manifest.json` in your folder: for every file its key, text or cue, how it was made, what you heard, rejected takes with the reason. Commit tools and text on your branch. Your last message is at most 120 words: what is ready, what is still bad, where it lies. Say what you did not hear. Nobody judges his own takes finally: a listener who made none of them does.

## For the exchange of the packs (the lead)

A voice goes in only if the judge accepted it **and** its director hears it fit among its neighbours.
* 13 to 16: the nine in `directors/m13-16/candidates.json`. Held although accepted: four of the student in 14 (school, thanks, wolves, twelve) and the driver's call about the cable in 13. They change her age against the lines beside them, or last longer than the scene gives.
* 1: retakes of five opening lines, `casting/recast`; the judge names the winner.
* 16: the jailer gets the speaker `jailer`; the prisoner of 6 keeps `line.neighbour.…`.
