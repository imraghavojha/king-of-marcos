state: ready
step: every line in `build` has a calm voice and every signal a sound or a reason; the voices are in a file, because this machine may not make releases
## Take over
**1. Silent signals, all missions.** `src/client/audio/` and `tools/audio/`.
- `detail.ts` is new: what the authors of 2, 3, 5, 6, 7, 8, 9, 10 have in `build` and on their branches, and the new small situations of 4 and 11. What sends no signal yet does no harm.
- `two/listens`: there was no saw to fall silent. There is one now, and it stops when he lifts his hand and goes on when he nods. `bed` in `signals.ts` is for whatever goes on until something ends it. `mute('why')` is the written reason for what is silent.
- What combat and destruction had asked for in the README: a wall in three steps, rubble by material and weight, an empty magazine on the ground, a dry trigger, a gun that comes up. A dry trigger and a drawn gun used to sound like a magazine being pulled out.
- Bosses: `first/<attack>`, and what the Archivist and the rider do in between.

53 new sounds. On the Mac, no recordings needed, about one minute:

```sh
cd tools/audio && python sfx/detail.py && python sfx/touch.py && python pack.py sfx
```

**2. Voices: 969 lines, calm.** With the 151 packed before, all 1120 lines in `build` are spoken.

**The prerelease `cloud-voices-1` does not exist.** GitHub answers "Creating, editing, or deleting releases is not permitted for this session type" (403). The archive `voices-calm.tar` was sent in the conversation of this task instead. Whoever has it can publish it from the Mac:

```sh
gh release create cloud-voices-1 voices-calm.tar --prerelease --target build --title "Cloud voices 1: a calm voice for every line" --notes "Kokoro 82M, Apache 2.0"
```

To unpack and pack it, with the Python that packs the sounds:

```sh
cd tools/audio && python voice/cloud.py take /path/to/voices-calm.tar && python voice/finish.py && python pack.py voice
```

`take` checks each file and leaves alone what the Mac has already, so an acted take stays. If the archive is lost, `tools/audio/voice/cloud.sh DIR IDS` makes the voices again in about ten minutes.
## Tested
- Voices: a recogniser has listened to all of them. 835 nearly word for word, 7 not understood, and those seven are mostly the recogniser's own doing ("Hm.", "Psst!", figures); worth an ear: `line.okafor.dale-pruitt`, `line.sergeant.sire-nobody-told-us-sire`.
- The way of the archive, from an empty cache to `voice.bin`: 969 taken, 969 finished, 969 packed, 43.7 minutes, 59 MB as FLAC and 9.5 MB as Opus. All 969 stand at -19 dB before the encoder, highest peak 0.90. sha256 of the archive: `751278c5346ae18285e7e83004357618ca28faeeab18f4576586109f3aa1761c`.
- Speed: 1.4 to 2.2 s for a line of 2 to 3 s on one processor, four at a time. `finish.py` now works on several lines at once, one minute instead of four; the results are the same to the last sample.
- Sound tests 64 of 64 in eight files, `tsc` clean. The shipped build plays on low and medium. Cost on low: 5.3 million cycles a frame in a battle, at most 36 voices.
- `tools/cloud/setup.sh` at the start: NOT READY because of 11 tests in `tests/sim`, before I had changed anything. With `build` as of now 658 pass and 6 fail: a player who leaves takes the mission along, being found on the floor, an empty sedan, one carried over the shoulder, a driver turning a boat, a shot that brings the nearest. None of them touches sound, and I have not looked into why they fail.
- **Nobody has listened to any of this.** Every statement here is a number.
## Pictures, please
None.
## Needs from others
- The Mac: publish the archive, see above.
- **Acted takes** need the weights of Chatterbox. Refused by the network of this machine: `huggingface.co`, `cdn-lfs.huggingface.co`, `cas-bridge.xethub.hf.co`, `hf-mirror.com`, `download.pytorch.org`, `openaipublic.azureedge.net`. None of them has been got round.
## Open
- About 340 lines on the branches of high-water, command-performance, toll-road, dine-in and epiphany have no voice yet. Their words are still changing, so they come after they are in `build`. Ten speakers there have to be cast.
