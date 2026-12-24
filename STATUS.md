state: ready
step: the silent signals of missions 2 to 10 are in, the voices are being checked and packed next
## Take over
**Silent signals, all missions.** `src/client/audio/` and `tools/audio/`.
- `detail.ts` is new: what the authors of 2, 3, 5, 6, 7, 8, 9, 10 have on their branches is in it already, so it sounds as soon as they come into `build`. What sends no signal yet does no harm.
- `two/listens`: there was no saw to fall silent. There is one now, and it stops when he lifts his hand and goes on when he nods. `bed` in `signals.ts` is for whatever goes on until something ends it.
- 39 new sounds in `sfx/detail.py`. `mute('why')` is the written reason for what is silent.
- Bosses: `first/<attack>`, and what the Archivist and the rider do in between (`slings`, `gone`, `dark`, `shelf`, `lays`; `broken`, `fetches`, `lance`, `sends`, `flushed` ...).

On the Mac, no recordings needed, about one minute:

```sh
cd tools/audio && python sfx/detail.py && python pack.py sfx
```
## Tested
- `tools/cloud/setup.sh`: packs fetched, 664 sounds and 464 voices. NOT READY because of 11 tests in `tests/sim`, before I had changed anything: 16, 22, 26 (two), 28, 45, 5, 55, 56, 8, 9 in the list of their files (hiding men, a driver turning a boat, an empty sedan, contingents, a column that turns, panels of a piece, a player who leaves, being found on the floor, a shot that brings the nearest, half are down, the Guild gives up).
- Models: Kokoro 82M comes from a release on GitHub (`thewh1teagle/kokoro-onnx`, the same weights and voices as ONNX). 1.4 to 2.2 s for a line of 2 to 3 s on one processor, four at a time.
- **Refused by the network of this machine:** `huggingface.co`, `cdn-lfs.huggingface.co`, `cas-bridge.xethub.hf.co`, `hf-mirror.com`, `download.pytorch.org`, `openaipublic.azureedge.net`. The weights of Chatterbox are only at the first, so there are no acted takes from here until it is allowed.
- Sound tests 63 of 63 in eight files, `tsc` clean. New in `signals.test.mjs`: every signal in SIGNALS.md, and on the authors' branches (`ahead.json`), has a sound or a written reason; the saws stop and go on; a checkpoint ends them. **Nobody has listened.**
## Pictures, please
None.
## Needs from others
## Open
