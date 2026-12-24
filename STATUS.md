state: working
step: calm voices for all 843 lines without one, and the silent signals of missions 7, 5, 6
## Take over
Nothing yet from this brief.
## Tested
- `tools/cloud/setup.sh`: packs fetched, 664 sounds and 464 voices. NOT READY because of 11 tests in `tests/sim`, before I had changed anything: 16, 22, 26 (two), 28, 45, 5, 55, 56, 8, 9 in the list of their files (hiding men, a driver turning a boat, an empty sedan, contingents, a column that turns, panels of a piece, a player who leaves, being found on the floor, a shot that brings the nearest, half are down, the Guild gives up).
- Models: Kokoro 82M comes from a release on GitHub (`thewh1teagle/kokoro-onnx`, the same weights and voices as ONNX). 1.4 to 2.2 s for a line of 2 to 3 s on one processor, four at a time.
- **Refused by the network of this machine:** `huggingface.co`, `cdn-lfs.huggingface.co`, `cas-bridge.xethub.hf.co`, `hf-mirror.com`, `download.pytorch.org`, `openaipublic.azureedge.net`. The weights of Chatterbox are only at the first, so there are no acted takes from here until it is allowed.
## Pictures, please
None.
## Needs from others
## Open
