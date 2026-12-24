state: pictures
step: 1, the cost: building an offline bench. No pictures wanted, but please send the sound pack named below; I carry on meanwhile with a synthetic stand-in
## Take over
Nothing yet.
## Tested
`tools/cloud/setup.sh`: inputs, packages, simulation tests and lab 01 ran. It ends with NOT READY because of one type error that was there before me: `tests/missions/c-pilot.ts(5,10): Module '"../../content/missions/12-quiet-floor/places.ts"' has no exported member 'soundSources'`.
## Pictures, please
None. This task is sound.
## Needs from others
**The sound pack, to hear in numbers.** From `assets/built/audio` on the Mac, as they are:
- `sounds.json`, `sfx.bin`, `voice.bin` (and `extra.bin` if the folder has one). All of them, because the mix is judged with everything in it. If it must be less, these ids matter most: `mass.*`, `crowd.*`, `gun.*.close`, `tail.*`, `hit.*`, `imp.*`, `kick*`, `drag.loop`, `foot.*`, `drum.*`, `special.*`, `break.*`, `collapse.*`, `rain.*`, `tone.*`, `line.*`.
- `low/*.bin` and `medium-high/{combat,seven,approach,dread,stadium,finale,library,chase}.bin`.
An extra archive `audio` in the release that `tools/cloud/inputs.json` names, unpacked to `assets/built/audio`, is enough.
## Open
